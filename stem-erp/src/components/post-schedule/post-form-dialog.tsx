"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createScheduledPostSchema,
  postChannelValues,
  postFormatValues,
  postStatusValues,
  type CreateScheduledPostInput,
  type UpdateScheduledPostInput,
} from "@/lib/validations/post-schedule";
import {
  POST_CHANNEL_LABELS,
  POST_FORMAT_LABELS,
  POST_STATUS_LABELS,
  type PostScheduleMemberOptionDTO,
  type ScheduledPostDTO,
} from "@/types/post-schedule";

interface PostFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPost: ScheduledPostDTO | null;
  prefilledDate: string;
  members: PostScheduleMemberOptionDTO[];
  isSubmitting: boolean;
  onSubmit: (
    values: CreateScheduledPostInput | UpdateScheduledPostInput
  ) => Promise<boolean>;
}

const UNASSIGNED = "__UNASSIGNED__";

export function PostFormDialog({
  open,
  onOpenChange,
  editingPost,
  prefilledDate,
  members,
  isSubmitting,
  onSubmit,
}: PostFormDialogProps) {
  const form = useForm<CreateScheduledPostInput>({
    resolver: zodResolver(createScheduledPostSchema),
    defaultValues: {
      title: "",
      scheduledDate: prefilledDate,
      scheduledTime: "",
      channel: "INSTAGRAM",
      format: "CAROUSEL_FEED",
      status: "IDEA",
      assigneeId: "",
      description: "",
      referenceUrl: "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    if (editingPost) {
      form.reset({
        title: editingPost.title,
        scheduledDate: editingPost.scheduledDate,
        scheduledTime: editingPost.scheduledTime ?? "",
        channel: editingPost.channel,
        format: editingPost.format,
        status: editingPost.status,
        assigneeId: editingPost.assigneeId ?? "",
        description: editingPost.description ?? "",
        referenceUrl: editingPost.referenceUrl ?? "",
      });
    } else {
      form.reset({
        title: "",
        scheduledDate: prefilledDate,
        scheduledTime: "",
        channel: "INSTAGRAM",
        format: "CAROUSEL_FEED",
        status: "IDEA",
        assigneeId: "",
        description: "",
        referenceUrl: "",
      });
    }
  }, [open, editingPost, prefilledDate, form]);

  const handleFormSubmit = form.handleSubmit(async (values) => {
    const payload = editingPost ? { ...values, id: editingPost.id } : values;
    await onSubmit(payload);
  });

  const { errors } = form.formState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingPost ? "Editar Post" : "Novo Post no Cronograma"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="post-title" className="text-xs font-semibold">
              Título do Post *
            </Label>
            <Input
              id="post-title"
              placeholder="Ex.: Bastidores da usinagem CNC"
              {...form.register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="post-date"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Data de Publicação *
              </Label>
              <div className="mt-auto">
                <Input id="post-date" type="date" {...form.register("scheduledDate")} />
              </div>
              {errors.scheduledDate && (
                <p className="text-xs text-destructive">
                  {errors.scheduledDate.message}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="post-time"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Horário Previsto
              </Label>
              <div className="mt-auto">
                <Input id="post-time" type="time" {...form.register("scheduledTime")} />
              </div>
              {errors.scheduledTime && (
                <p className="text-xs text-destructive">
                  {errors.scheduledTime.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Canal *
              </Label>
              <div className="mt-auto">
                <Controller
                  control={form.control}
                  name="channel"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Canal">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {postChannelValues.map((ch) => (
                          <SelectItem key={ch} value={ch}>
                            {POST_CHANNEL_LABELS[ch]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Formato *
              </Label>
              <div className="mt-auto">
                <Controller
                  control={form.control}
                  name="format"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Formato">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {postFormatValues.map((fmt) => (
                          <SelectItem key={fmt} value={fmt}>
                            {POST_FORMAT_LABELS[fmt]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Status *
              </Label>
              <div className="mt-auto">
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {postStatusValues.map((st) => (
                          <SelectItem key={st} value={st}>
                            {POST_STATUS_LABELS[st]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col justify-between space-y-1.5">
              <Label className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end">
                Responsável
              </Label>
              <div className="mt-auto">
                <Controller
                  control={form.control}
                  name="assigneeId"
                  render={({ field }) => (
                    <Select
                      value={field.value || UNASSIGNED}
                      onValueChange={(val) =>
                        field.onChange(val === UNASSIGNED ? "" : val)
                      }
                    >
                      <SelectTrigger aria-label="Responsável">
                        <SelectValue placeholder="Sem responsável" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>Sem responsável</SelectItem>
                        {members.map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-1.5">
              <Label
                htmlFor="post-ref-url"
                className="text-xs font-semibold leading-tight min-h-[2rem] flex items-end"
              >
                Link de Referência / Mídia
              </Label>
              <div className="mt-auto">
                <Input
                  id="post-ref-url"
                  type="url"
                  placeholder="https://..."
                  {...form.register("referenceUrl")}
                />
              </div>
              {errors.referenceUrl && (
                <p className="text-xs text-destructive">
                  {errors.referenceUrl.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-description" className="text-xs font-semibold">
              Briefing / Legenda
            </Label>
            <Textarea
              id="post-description"
              rows={3}
              placeholder="Ideia principal, CTA ou legenda..."
              {...form.register("description")}
            />
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Salvando..."
                : editingPost
                  ? "Salvar Alterações"
                  : "Agendar Post"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
