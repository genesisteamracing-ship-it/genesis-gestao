import type { AuthEventType, DeliveryGroup, UserRole } from "@prisma/client";

export type SystemModuleKey =
  | "finance"
  | "roi"
  | "communication"
  | "team"
  | "documents"
  | "tasks"
  | "risks"
  | "postSchedule"
  | "development"
  | "portfolio";

export interface UserModulePermissionsDTO {
  finance: boolean;       // Módulo Financeiro (/dashboard, /planejamento, /lancamentos)
  roi: boolean;           // Módulo ROI & Patrocínio (/roi, /roi/acoes)
  communication: boolean; // Módulo Comunicação (/comunicacao)
  team: boolean;          // Módulo Equipe & Acessos (/equipe, /permissoes)
  tasks?: boolean;
  documents?: boolean;    // Módulo Documentos & WBS (/documentos)
  risks?: boolean;        // Módulo Gestão de Riscos (/riscos)
  postSchedule?: boolean; // Módulo Post Schedule (/post-schedule)
  development?: boolean;  // Módulo Desenvolvimento de Membros (/desenvolvimento)
  portfolio?: boolean;    // Módulo Portfólio IA & Canva (/portfolio)
}

export interface TeamDTO {
  id: string;
  name: string;
  slug: string;
  schoolOrOrg: string | null;
  isActive: boolean;
  membersCount: number;
  resourcesCount: number;
  transactionsCount: number;
  createdAt: string;
}

export interface AuthenticatedUserDTO {
  id: string;
  sessionId: string;
  name: string;
  email: string;
  role: UserRole;
  teamId: string | null;
  teamName: string | null;
  deliveryGroup: DeliveryGroup | null;
  jobTitle: string | null;
  permissions: UserModulePermissionsDTO;
}

export interface TeamMemberDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  teamId: string | null;
  teamName: string | null;
  deliveryGroup: DeliveryGroup | null;
  jobTitle: string | null;
  birthDate?: string | null;
  isActive: boolean;
  permissions: UserModulePermissionsDTO;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  isLocked: boolean;
  lastLoginAt: string | null;
  activeSessionsCount: number;
  createdAt: string;
}

export interface AuthAuditLogDTO {
  id: string;
  userId: string | null;
  userName: string | null;
  emailAttempt: string;
  event: AuthEventType;
  ipAddress: string | null;
  details: string | null;
  createdAt: string;
}

export interface TeamManagementMetricsDTO {
  teams: TeamDTO[];
  members: TeamMemberDTO[];
  auditLogs: AuthAuditLogDTO[];
  stats: {
    totalTeams: number;
    totalMembers: number;
    activeMembers: number;
    activeSessions: number;
    blockedInvasionAttempts: number;
  };
}
