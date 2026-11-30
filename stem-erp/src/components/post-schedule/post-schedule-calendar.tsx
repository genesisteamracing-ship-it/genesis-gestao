"use client";

import * as React from "react";
import { Cake, ChevronLeft, ChevronRight, Flag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PT_BR_MONTH_NAMES,
  PT_BR_WEEKDAY_SHORT,
} from "@/lib/post-schedule-utils";
import type { CalendarDayBucketDTO, PostStatus } from "@/types/post-schedule";
import {
  calendarCellStyles,
  calendarPillStyles,
  type CalendarPillVariants,
} from "./post-schedule-styles";

interface PostScheduleCalendarProps {
  year: number;
  month: number;
  buckets: CalendarDayBucketDTO[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onSelectDay: (date: string) => void;
}

const MAX_VISIBLE_ITEMS = 3;

function getPostPillKind(status: PostStatus): CalendarPillVariants["kind"] {
  switch (status) {
    case "IN_PRODUCTION":
      return "postInProduction";
    case "IN_REVIEW":
      return "postInReview";
    case "SCHEDULED":
      return "postScheduled";
    case "PUBLISHED":
      return "postPublished";
    default:
      return "postIdea";
  }
}

export function PostScheduleCalendar({
  year,
  month,
  buckets,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSelectDay,
}: PostScheduleCalendarProps) {
  return (
    <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base sm:text-lg font-bold text-foreground">
            {PT_BR_MONTH_NAMES[month]} {year}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToday}
            className="h-8 text-xs"
          >
            Hoje
          </Button>
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onPrevMonth}
              aria-label="Mês anterior"
              className="h-8 w-8 rounded-none border-r border-border"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onNextMonth}
              aria-label="Próximo mês"
              className="h-8 w-8 rounded-none"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          <div className="grid grid-cols-7 border-b border-border bg-muted/40">
            {PT_BR_WEEKDAY_SHORT.map((label) => (
              <div
                key={label}
                className="px-2 py-2 text-center text-xs font-semibold text-muted-foreground"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {buckets.map((bucket) => {
              const styles = calendarCellStyles({
                isCurrentMonth: bucket.isCurrentMonth,
                isToday: bucket.isToday,
              });

              const renderedItems: React.ReactNode[] = [
                ...bucket.nationalHolidays.map((h) => (
                  <span
                    key={h.id}
                    className={calendarPillStyles({ kind: "nationalHoliday" })}
                    title={h.name}
                  >
                    <Flag className="h-3 w-3 shrink-0 text-warning" />
                    <span className="truncate">{h.name}</span>
                  </span>
                )),
                ...bucket.customHolidays.map((h) => (
                  <span
                    key={h.id}
                    className={calendarPillStyles({ kind: "customHoliday" })}
                    title={h.name}
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="truncate">{h.name}</span>
                  </span>
                )),
                ...bucket.birthdays.map((b) => (
                  <span
                    key={`bday-${b.userId}`}
                    className={calendarPillStyles({ kind: "birthday" })}
                    title={`Aniversário de ${b.memberName}`}
                  >
                    <Cake className="h-3 w-3 shrink-0 text-purple" aria-hidden="true" />
                    <span className="truncate">{b.memberName}</span>
                  </span>
                )),
                ...bucket.posts.map((p) => (
                  <span
                    key={p.id}
                    className={calendarPillStyles({ kind: getPostPillKind(p.status) })}
                    title={p.title}
                  >
                    <span className="truncate">
                      {p.scheduledTime ? `${p.scheduledTime} ` : ""}
                      {p.title}
                    </span>
                  </span>
                )),
              ];

              const visible = renderedItems.slice(0, MAX_VISIBLE_ITEMS);
              const overflowCount = renderedItems.length - visible.length;

              return (
                <button
                  key={bucket.date}
                  type="button"
                  onClick={() => onSelectDay(bucket.date)}
                  aria-label={`Dia ${bucket.date}`}
                  className={styles.cell()}
                >
                  <span className={styles.dayNumber()}>{bucket.dayNumber}</span>
                  <div className={styles.eventsList()}>{visible}</div>
                  {overflowCount > 0 && (
                    <span className={styles.moreLabel()}>
                      +{overflowCount} mais
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
