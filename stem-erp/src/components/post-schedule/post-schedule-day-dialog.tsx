"use client";

import * as React from "react";
import { Cake, Clock, ExternalLink, Flag, Pencil, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatIsoDateBr } from "@/lib/post-schedule-utils";
import {
  POST_CHANNEL_LABELS,
  POST_FORMAT_LABELS,
  POST_STATUS_LABELS,
  type CalendarDayBucketDTO,
  type ScheduledPostDTO,
} from "@/types/post-schedule";
import { postStatusBadgeStyles } from "./post-schedule-styles";

interface PostScheduleDayDialogProps {
  bucket: CalendarDayBucketDTO | null;
  canWrite: boolean;
  onClose: () => void;
  onSchedulePostForDay: (date: string) => void;
  onEditPost: (post: ScheduledPostDTO) => void;
}

export function PostScheduleDayDialog({
  bucket,
  canWrite,
  onClose,
  onSchedulePostForDay,
  onEditPost,
}: PostScheduleDayDialogProps) {
  if (!bucket) return null;

  const hasAnyEvent =
    bucket.nationalHolidays.length > 0 ||
    bucket.customHolidays.length > 0 ||
    bucket.birthdays.length > 0 ||
    bucket.posts.length > 0;

  return (
    <Dialog open={Boolean(bucket)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Agenda de {formatIsoDateBr(bucket.date)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {!hasAnyEvent && (
            <p className="text-sm text-muted-foreground">
              Nenhum feriado, aniversário ou post agendado para este dia.
            </p>
          )}

          {(bucket.nationalHolidays.length > 0 || bucket.customHolidays.length > 0) && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Feriados e Datas Comemorativas
              </h3>
              <ul className="space-y-1.5">
                {bucket.nationalHolidays.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm font-medium text-foreground"
                  >
                    <Flag className="h-4 w-4 shrink-0 text-warning" />
                    <span>{h.name}</span>
                  </li>
                ))}
                {bucket.customHolidays.map((h) => (
                  <li
                    key={h.id}
                    className="rounded-lg border border-border bg-secondary/50 px-3 py-2 text-sm text-foreground"
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <Sparkles className="h-4 w-4 shrink-0 text-primary" />
                      <span>{h.name}</span>
                    </div>
                    {h.notes && (
                      <p className="mt-1 text-xs text-muted-foreground">{h.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {bucket.birthdays.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Aniversariantes
              </h3>
              <ul className="space-y-1.5">
                {bucket.birthdays.map((b) => (
                  <li
                    key={b.userId}
                    className="flex items-center gap-2 rounded-lg border border-purple/30 bg-purple/10 px-3 py-2 text-sm font-medium text-foreground"
                  >
                    <Cake className="h-4 w-4 shrink-0 text-purple" />
                    <span>Aniversário de {b.memberName}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {bucket.posts.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Posts Programados ({bucket.posts.length})
              </h3>
              <ul className="space-y-2">
                {bucket.posts.map((post) => (
                  <li
                    key={post.id}
                    className="rounded-xl border border-border bg-card p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {post.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {POST_CHANNEL_LABELS[post.channel]} •{" "}
                          {POST_FORMAT_LABELS[post.format]}
                          {post.assigneeName ? ` • ${post.assigneeName}` : ""}
                        </p>
                      </div>
                      <span className={postStatusBadgeStyles({ status: post.status })}>
                        {POST_STATUS_LABELS[post.status]}
                      </span>
                    </div>

                    {post.scheduledTime && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{post.scheduledTime}</span>
                      </p>
                    )}

                    {post.description && (
                      <p className="text-xs text-muted-foreground whitespace-pre-line">
                        {post.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      {post.referenceUrl ? (
                        <a
                          href={post.referenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Referência</span>
                        </a>
                      ) : (
                        <span />
                      )}

                      {canWrite && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1.5 text-xs"
                          onClick={() => {
                            onClose();
                            onEditPost(post);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Editar</span>
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {canWrite && (
            <Button
              type="button"
              onClick={() => {
                const targetDate = bucket.date;
                onClose();
                onSchedulePostForDay(targetDate);
              }}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Novo Post</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
