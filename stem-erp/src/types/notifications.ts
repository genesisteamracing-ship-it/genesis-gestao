import type { DeliveryGroup, TaskStatus } from "@prisma/client";
import type { OfficeTaskRole } from "@/types/office";

export interface HeaderPokeNotificationDTO {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  createdAt: string;
  isUnread: boolean;
}

export interface HeaderOverdueTaskNotificationDTO {
  id: string;
  title: string;
  endDate: string;
  status: TaskStatus;
  role: OfficeTaskRole | null;
  deliveryGroup: DeliveryGroup;
}

export interface HeaderNotificationsSnapshotDTO {
  pokes: HeaderPokeNotificationDTO[];
  overdueTasks: HeaderOverdueTaskNotificationDTO[];
  unreadPokesCount: number;
  overdueTasksCount: number;
  totalBadgeCount: number;
  generatedAt: string;
}
