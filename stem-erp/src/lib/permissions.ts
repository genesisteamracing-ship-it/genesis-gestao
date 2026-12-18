import { UserRole } from "@prisma/client";
import type { SystemModuleKey, UserModulePermissionsDTO } from "@/types/auth";

export interface SystemModuleMetadata {
  key: SystemModuleKey;
  label: string;
  description: string;
  defaultRoute: string;
}

export const SYSTEM_MODULES_META: Record<SystemModuleKey, SystemModuleMetadata> = {
  finance: {
    key: "finance",
    label: "Financeiro",
    description: "Dashboard Financeiro, Planejamento Orçamentário e Livro Caixa",
    defaultRoute: "/dashboard",
  },
  roi: {
    key: "roi",
    label: "ROI & Patrocínio",
    description: "Visão Geral, Contrapartidas e Ações de Retorno",
    defaultRoute: "/roi",
  },
  communication: {
    key: "communication",
    label: "Comunicação",
    description: "Mapa Hierárquico, Relatórios, Diretório, Agendamentos e Matriz",
    defaultRoute: "/comunicacao",
  },
  team: {
    key: "team",
    label: "Equipe & Acessos",
    description: "Gestão de Equipes, Integrantes e Permissões de Acesso",
    defaultRoute: "/equipe",
  },
  tasks: {
    key: "tasks",
    label: "Tarefas",
    description: "Tarefas por setor, Gantt, riscos e RACI",
    defaultRoute: "/tarefas",
  },
  documents: {
    key: "documents",
    label: "Documentos",
    description: "Estrutura Analítica do Projeto (WBS / EAP) e Governança de Escopo",
    defaultRoute: "/documentos",
  },
  risks: {
    key: "risks",
    label: "Gestão de Riscos",
    description: "Registro de riscos e oportunidades, matriz cartesiana, planos e revisões",
    defaultRoute: "/riscos",
  },
  postSchedule: {
    key: "postSchedule",
    label: "Post Schedule",
    description: "Calendário editorial de posts, feriados e aniversários da equipe",
    defaultRoute: "/post-schedule",
  },
  development: {
    key: "development",
    label: "Desenvolvimento",
    description: "Trilha de evolução por níveis, metas e tarefas dos integrantes",
    defaultRoute: "/desenvolvimento",
  },
  portfolio: {
    key: "portfolio",
    label: "Portfólios",
    description: "Avaliação assistida por IA, gestão de rubricas e revisão integrada ao Canva",
    defaultRoute: "/portfolio",
  },
};

export const SYSTEM_MODULE_KEYS: SystemModuleKey[] = [
  "finance",
  "roi",
  "communication",
  "documents",
  "tasks",
  "risks",
  "postSchedule",
  "development",
  "portfolio",
  "team",
];

export function hasFullTeamAccessRole(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.TEAM_COACH;
}

export function getAssignableRolesForActor(actorRole: UserRole): UserRole[] {
  if (actorRole === UserRole.SUPER_ADMIN) {
    return [
      UserRole.SUPER_ADMIN,
      UserRole.TEAM_COACH,
      UserRole.FINANCE_MANAGER,
      UserRole.TEAM_LEAD,
      UserRole.AUDITOR,
    ];
  }

  if (actorRole === UserRole.TEAM_COACH) {
    return [
      UserRole.TEAM_COACH,
      UserRole.FINANCE_MANAGER,
      UserRole.TEAM_LEAD,
      UserRole.AUDITOR,
    ];
  }

  return [];
}

export function assertCanManageTargetMember(params: {
  actorRole: UserRole;
  actorTeamId: string | null;
  targetTeamId: string | null;
  currentTargetRole?: UserRole | null;
  nextTargetRole?: UserRole | null;
}): { allowed: boolean; reason?: string } {
  const {
    actorRole,
    actorTeamId,
    targetTeamId,
    currentTargetRole,
    nextTargetRole,
  } = params;

  if (actorRole === UserRole.SUPER_ADMIN) {
    return { allowed: true };
  }

  if (actorRole !== UserRole.TEAM_COACH) {
    return {
      allowed: false,
      reason: "Apenas SuperAdmin ou Técnico da Equipe podem gerenciar integrantes.",
    };
  }

  if (!actorTeamId) {
    return {
      allowed: false,
      reason: "Sua conta de Técnico precisa estar vinculada a uma equipe.",
    };
  }

  if (!targetTeamId || targetTeamId !== actorTeamId) {
    return {
      allowed: false,
      reason: "O Técnico só pode gerenciar integrantes da sua própria equipe.",
    };
  }

  if (
    currentTargetRole === UserRole.SUPER_ADMIN ||
    nextTargetRole === UserRole.SUPER_ADMIN
  ) {
    return {
      allowed: false,
      reason: "O Técnico não pode criar, alterar ou excluir contas SuperAdmin.",
    };
  }

  return { allowed: true };
}

export function getDefaultModulePermissionsByRole(
  role: UserRole
): UserModulePermissionsDTO {
  if (hasFullTeamAccessRole(role)) {
    return {
      finance: true,
      roi: true,
      communication: true,
      team: true,
      documents: true,
      tasks: true,
      risks: true,
      postSchedule: true,
      development: true,
      portfolio: true,
    };
  }

  return {
    finance: true,
    roi: true,
    communication: true,
    team: false,
    documents: true,
    tasks: false,
    risks: true,
    postSchedule: true,
    development: true,
    portfolio: true,
  };
}

export function canModifyUserModulePermission(params: {
  currentAdminUserId: string;
  targetUserId: string;
  moduleKey: SystemModuleKey;
  nextAllowed: boolean;
}): { allowed: boolean; reason?: string } {
  const { currentAdminUserId, targetUserId, moduleKey, nextAllowed } = params;

  // Trava de segurança inegociável: Auto-bloqueio administrativo
  if (
    currentAdminUserId === targetUserId &&
    moduleKey === "team" &&
    nextAllowed === false
  ) {
    return {
      allowed: false,
      reason:
        "Você não pode revogar seu próprio acesso ao módulo de Equipe & Permissões.",
    };
  }

  return { allowed: true };
}

export function getFirstAllowedRoute(
  permissions?: UserModulePermissionsDTO | null
): string {
  if (!permissions) return "/login";

  if (permissions.finance) return "/dashboard";
  if (permissions.roi) return "/roi";
  if (permissions.communication) return "/comunicacao";
  if (permissions.documents) return "/documentos";
  if (permissions.tasks) return "/tarefas";
  if (permissions.team) return "/equipe";
  if (permissions.risks !== false) return "/riscos";
  if (permissions.postSchedule !== false) return "/post-schedule";
  if (permissions.development !== false) return "/desenvolvimento";
  if (permissions.portfolio !== false) return "/portfolio";

  return "/dashboard";
}

export function hasModuleAccess(
  permissions: UserModulePermissionsDTO | null | undefined,
  moduleKey: SystemModuleKey
): boolean {
  if (!permissions) return false;
  if (
    (moduleKey === "risks" && permissions.risks === undefined) ||
    (moduleKey === "postSchedule" && permissions.postSchedule === undefined) ||
    (moduleKey === "development" && permissions.development === undefined) ||
    (moduleKey === "portfolio" && permissions.portfolio === undefined)
  ) {
    return true;
  }
  return Boolean(permissions[moduleKey]);
}
