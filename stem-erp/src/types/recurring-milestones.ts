import type { DeliveryGroup } from "@prisma/client";

export interface RecurringSectorMilestoneDTO {
  id: string;
  deliveryGroup: DeliveryGroup | null;
  phaseName: string | null;
  title: string;
  description: string | null;
  defaultCriteria: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
