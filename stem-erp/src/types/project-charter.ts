import type { UserRole } from "@prisma/client";
import type { StakeholderWithRelations } from "@/types/communication";
import type { BudgetResourceDTO } from "@/types/financial";
import type { RiskItemDTO } from "@/types/risks";

export interface EvaluationCriterionItem {
  id: string;
  acceptanceCriteria: string;
  testingAndEvaluation: string;
  deliveryDate: string;
  responsibleDepartment: string;
  reviewApprovalAndAcceptance: string;
}

export interface ProjectCharterMemberDTO {
  id: string;
  name: string;
  roleLabel: string;
  userRole: UserRole;
}

export interface ProjectCharterDataDTO {
  id: string | null;
  teamId: string;
  seasonLabel: string;
  memberResponsibilities: Record<string, string>;
  projectDescription: string;
  projectJustification: string;
  keyMilestones: string;
  evaluationCriteria: EvaluationCriterionItem[];
  assumptions: string[];
  constraints: string[];
  resources: string[];
  updatedAt: string | null;
}

export interface SaveProjectCharterInput {
  memberResponsibilities: Record<string, string>;
  projectDescription: string;
  projectJustification: string;
  keyMilestones: string;
  evaluationCriteria: EvaluationCriterionItem[];
  assumptions: string[];
  constraints: string[];
  resources: string[];
}

export interface ProjectCharterTeamMetaDTO {
  id: string;
  name: string;
  schoolOrOrg: string | null;
  seasonLabel: string;
  monthLabels: Record<number, string>;
}

export interface ProjectCharterBundleDTO {
  team: ProjectCharterTeamMetaDTO;
  charter: ProjectCharterDataDTO;
  members: ProjectCharterMemberDTO[];
  risks: RiskItemDTO[];
  stakeholders: StakeholderWithRelations[];
  budgetResources: BudgetResourceDTO[];
}
