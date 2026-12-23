import type {
  AcquisitionStrategy,
  DeliveryGroup,
  ResourceClassification,
  ReturnActionCategory,
  SponsorTier,
  TrackingMethod,
  TransactionType,
} from "@prisma/client";
import type { AuthenticatedUserDTO } from "./auth";

export interface SeasonMonthDTO {
  index: number;
  key: string;
  label: string;
}

export interface SeasonDTO {
  label: string;
  startDate: string;
  endDate: string;
}

export interface ActiveTeamSummaryDTO {
  id: string;
  name: string;
  slug: string;
  schoolOrOrg: string | null;
  senderEmail?: string;
  hasSmtpPassword?: boolean;
  season: SeasonDTO;
}

export interface CategoryDTO {
  id: string;
  name: string;
  deliveryGroup: DeliveryGroup;
}

export interface OwnFundsMethodDTO {
  id: string;
  name: string;
}

export interface SponsorStakeholderOptionDTO {
  id: string;
  name: string;
  organization: string | null;
  roleOrJobTitle: string | null;
  sponsorId?: string | null;
}

export interface TeamMemberOptionDTO {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  deliveryGroup: DeliveryGroup | null;
}

export interface BudgetResourceDTO {
  id: string;
  code: string;
  deliveryGroup: DeliveryGroup;
  categoryId: string;
  categoryName: string;
  resourceName: string;
  classification: ResourceClassification;
  acquisitionStrategy: AcquisitionStrategy;
  ownFundsMethodId?: string | null;
  ownFundsMethodName?: string | null;
  stakeholderId?: string | null;
  stakeholderName?: string | null;
  stakeholderOrganization?: string | null;
  allocatedTo: string;
  plannedMonth: number;
  utilizationForecast: number;
  plannedAmountCents: number;
  realizedAmountCents: number;
  transactionsCount: number;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt: string;
}

export interface TransactionDTO {
  id: string;
  date: string;
  referenceMonth: number;
  type: TransactionType;
  deliveryGroup: DeliveryGroup;
  categoryId: string;
  categoryName: string;
  budgetResourceId: string | null;
  budgetResourceCode: string | null;
  budgetResourceName: string | null;
  acquisitionStrategy: AcquisitionStrategy | null;
  description: string;
  trackingMethod: TrackingMethod;
  documentRef: string | null;
  amountCents: number;
  sponsorId: string | null;
  sponsorName: string | null;
  sponsorTier: SponsorTier | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt: string;
}

export interface SponsorDTO {
  id: string;
  name: string;
  tier: SponsorTier;
  contactName: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ReturnActionDTO {
  id: string;
  sponsorId: string;
  sponsorName: string;
  sponsorTier: SponsorTier;
  date: string;
  title: string;
  category: ReturnActionCategory;
  reachCount: number | null;
  returnCents: number;
  description: string | null;
  createdAt: string;
}

export interface SponsorRoiSummaryDTO {
  id: string;
  name: string;
  tier: SponsorTier;
  contactName: string | null;
  notes: string | null;
  investedCents: number;
  deliveredReturnCents: number;
  netReturnCents: number;
  roiPercent: number;
  returnMultiple: string;
  transactionsCount: number;
  actionsCount: number;
}

export interface CashFlowMonthPoint {
  month: number;
  monthLabel: string;
  originsCents: number;
  applicationsCents: number;
  netBalanceCents: number;
  accumulatedBalanceCents: number;
}

export interface CashFlowSummaryDTO {
  months: CashFlowMonthPoint[];
  totalOriginsCents: number;
  totalApplicationsCents: number;
  totalNetBalanceCents: number;
  finalAccumulatedBalanceCents: number;
}

export type ScheduleAlertStatus = "OK" | "WARNING" | "DESTRUCTIVE";

export interface DeliveryGroupMonthCell {
  month: number;
  plannedCents: number;
  realizedCents: number;
}

export interface DeliveryGroupScheduleRow {
  deliveryGroup: DeliveryGroup;
  label: string;
  months: DeliveryGroupMonthCell[];
  totalPlannedCents: number;
  totalRealizedCents: number;
  varianceCents: number; // Previsto - Realizado
  executionPercentage: number; // 0 to 100+
  status: ScheduleAlertStatus;
  statusLabel: string;
}

export interface DashboardKPIsDTO {
  totalPlannedBudgetCents: number;
  totalOriginsCents: number;
  totalApplicationsCents: number;
  currentCashBalanceCents: number;
  totalResourcesCount: number;
  totalTransactionsCount: number;
}

export interface DashboardMetricsDTO {
  currentUser: AuthenticatedUserDTO;
  activeTeam: ActiveTeamSummaryDTO;
  availableTeams: ActiveTeamSummaryDTO[];
  kpis: DashboardKPIsDTO;
  cashFlow: CashFlowSummaryDTO;
  schedule: DeliveryGroupScheduleRow[];
  categories: CategoryDTO[];
  ownFundsMethods: OwnFundsMethodDTO[];
  sponsorStakeholders: SponsorStakeholderOptionDTO[];
  teamMembers: TeamMemberOptionDTO[];
  seasonMonths: SeasonMonthDTO[];
  budgetResources: BudgetResourceDTO[];
  transactions: TransactionDTO[];
  sponsors: SponsorDTO[];
  sponsorRoiSummaries: SponsorRoiSummaryDTO[];
  returnActions: ReturnActionDTO[];
}
