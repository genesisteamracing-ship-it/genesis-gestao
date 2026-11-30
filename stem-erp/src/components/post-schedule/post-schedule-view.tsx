"use client";

import * as React from "react";
import {
  AlertCircle,
  Cake,
  CalendarDays,
  Flag,
  ListChecks,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePostSchedule } from "@/hooks/use-post-schedule";
import type { PostScheduleDataDTO } from "@/types/post-schedule";
import { CustomHolidayDialog } from "./custom-holiday-dialog";
import { PostFormDialog } from "./post-form-dialog";
import { PostScheduleCalendar } from "./post-schedule-calendar";
import { PostScheduleDayDialog } from "./post-schedule-day-dialog";
import { filterChipStyles } from "./post-schedule-styles";
import { PostScheduleTable } from "./post-schedule-table";

interface PostScheduleViewProps {
  initialData: PostScheduleDataDTO;
}

export function PostScheduleView({ initialData }: PostScheduleViewProps) {
  const schedule = usePostSchedule({ initialData });

  return (
    <section aria-label="Post Schedule" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => schedule.setShowHolidays((v) => !v)}
            className={filterChipStyles({ active: schedule.showHolidays })}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Feriados</span>
          </button>
          <button
            type="button"
            onClick={() => schedule.setShowBirthdays((v) => !v)}
            className={filterChipStyles({ active: schedule.showBirthdays })}
          >
            <Cake className="h-3.5 w-3.5" />
            <span>Aniversários</span>
          </button>
          <button
            type="button"
            onClick={() => schedule.setShowPosts((v) => !v)}
            className={filterChipStyles({ active: schedule.showPosts })}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Posts ({schedule.data.posts.length})</span>
          </button>
        </div>

        {schedule.data.canWrite && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => schedule.setIsHolidayDialogOpen(true)}
            >
              <Sparkles className="h-4 w-4" />
              <span>Datas Comemorativas</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => schedule.openCreatePost()}
            >
              <Plus className="h-4 w-4" />
              <span>Novo Post</span>
            </Button>
          </div>
        )}
      </div>

      {schedule.errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{schedule.errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={schedule.retryLoad}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Tentar novamente</span>
          </Button>
        </div>
      )}

      <Tabs defaultValue="calendar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="calendar" className="gap-1.5">
            <CalendarDays className="h-4 w-4" />
            <span>Calendário</span>
          </TabsTrigger>
          <TabsTrigger value="schedule" className="gap-1.5">
            <ListChecks className="h-4 w-4" />
            <span>Cronograma</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-0">
          {schedule.isLoading ? (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-24 w-full rounded-lg" />
                ))}
              </div>
            </div>
          ) : (
            <PostScheduleCalendar
              year={schedule.currentYear}
              month={schedule.currentMonth}
              buckets={schedule.calendarBuckets}
              onPrevMonth={() => schedule.navigateMonth(-1)}
              onNextMonth={() => schedule.navigateMonth(1)}
              onToday={schedule.goToToday}
              onSelectDay={(date) => schedule.setSelectedDayDate(date)}
            />
          )}
        </TabsContent>

        <TabsContent value="schedule" className="mt-0">
          {schedule.isLoading ? (
            <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <PostScheduleTable
              posts={schedule.filteredPosts}
              canWrite={schedule.data.canWrite}
              searchTerm={schedule.searchTerm}
              onSearchChange={schedule.setSearchTerm}
              statusFilter={schedule.statusFilter}
              onStatusFilterChange={schedule.setStatusFilter}
              channelFilter={schedule.channelFilter}
              onChannelFilterChange={schedule.setChannelFilter}
              onCreatePost={() => schedule.openCreatePost()}
              onEditPost={schedule.openEditPost}
              onDeletePost={schedule.handleDeletePost}
            />
          )}
        </TabsContent>
      </Tabs>

      <PostScheduleDayDialog
        bucket={schedule.selectedDayBucket}
        canWrite={schedule.data.canWrite}
        onClose={() => schedule.setSelectedDayDate(null)}
        onSchedulePostForDay={(date) => schedule.openCreatePost(date)}
        onEditPost={schedule.openEditPost}
      />

      {schedule.data.canWrite && (
        <>
          <PostFormDialog
            open={schedule.isPostFormOpen}
            onOpenChange={schedule.setIsPostFormOpen}
            editingPost={schedule.editingPost}
            prefilledDate={schedule.prefilledDate}
            members={schedule.data.members}
            isSubmitting={schedule.isSubmitting}
            onSubmit={schedule.handleSavePost}
          />

          <CustomHolidayDialog
            open={schedule.isHolidayDialogOpen}
            onOpenChange={schedule.setIsHolidayDialogOpen}
            holidays={schedule.data.customHolidays}
            isSubmitting={schedule.isSubmitting}
            onSave={schedule.handleSaveCustomHoliday}
            onDelete={schedule.handleDeleteCustomHoliday}
          />
        </>
      )}
    </section>
  );
}
