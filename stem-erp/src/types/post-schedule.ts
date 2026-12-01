import type {
  DeliveryGroup,
  PostChannel,
  PostFormat,
  PostStatus,
} from "@prisma/client";

export type { PostChannel, PostFormat, PostStatus };

export const POST_CHANNEL_LABELS: Record<PostChannel, string> = {
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  LINKEDIN: "LinkedIn",
  YOUTUBE: "YouTube",
  X_TWITTER: "X / Twitter",
  OTHER: "Outro",
};

export const POST_FORMAT_LABELS: Record<PostFormat, string> = {
  CAROUSEL_FEED: "Feed / Carrossel",
  REELS_SHORT: "Reels / Vídeo Curto",
  STORIES: "Stories",
  LONG_VIDEO: "Vídeo Longo",
  TEXT_ARTICLE: "Post Texto / Artigo",
};

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  IDEA: "Ideia",
  IN_PRODUCTION: "Em Produção",
  IN_REVIEW: "Em Revisão",
  SCHEDULED: "Agendado",
  PUBLISHED: "Publicado",
};

export interface ScheduledPostDTO {
  id: string;
  teamId: string;
  season: string;
  title: string;
  description: string | null;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string | null; // HH:mm
  channel: PostChannel;
  format: PostFormat;
  status: PostStatus;
  assigneeId: string | null;
  assigneeName: string | null;
  referenceUrl: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomHolidayDTO {
  id: string;
  teamId: string;
  name: string;
  date: string; // YYYY-MM-DD (data cadastrada)
  projectedDate: string; // YYYY-MM-DD (projetada no ano exibido)
  isRecurring: boolean;
  notes: string | null;
  createdAt: string;
}

export interface NationalHolidayDTO {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  kind: "NATIONAL";
}

export interface MemberBirthdayDTO {
  userId: string;
  memberName: string;
  date: string; // YYYY-MM-DD projetado para o ano exibido
  deliveryGroup: DeliveryGroup | null;
}

export interface PostScheduleMemberOptionDTO {
  id: string;
  name: string;
  deliveryGroup: DeliveryGroup | null;
}

export interface PostScheduleDataDTO {
  year: number;
  season: string;
  posts: ScheduledPostDTO[];
  customHolidays: CustomHolidayDTO[];
  nationalHolidays: NationalHolidayDTO[];
  birthdays: MemberBirthdayDTO[];
  members: PostScheduleMemberOptionDTO[];
  canWrite: boolean;
}

export interface CalendarDayBucketDTO {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  nationalHolidays: NationalHolidayDTO[];
  customHolidays: CustomHolidayDTO[];
  birthdays: MemberBirthdayDTO[];
  posts: ScheduledPostDTO[];
}
