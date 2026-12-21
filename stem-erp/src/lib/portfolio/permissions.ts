import type { UserRole } from "@prisma/client";

export interface PortfolioActor {
  id: string;
  role: UserRole;
  teamId: string | null;
}

export function canManageGlobalContext(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageTeamContext(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "TEAM_COACH";
}

export function canManageCanvaConnection(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "TEAM_COACH";
}

export function canArchivePortfolioThread(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "TEAM_COACH";
}

export function canMutatePortfolio(role: UserRole): boolean {
  return role !== "AUDITOR";
}

export function canEditContextDocument(params: {
  actor: PortfolioActor;
  docTeamId: string | null;
}): { allowed: boolean; reason?: string } {
  const { actor, docTeamId } = params;

  if (actor.role === "SUPER_ADMIN") {
    return { allowed: true };
  }

  if (actor.role !== "TEAM_COACH") {
    return {
      allowed: false,
      reason:
        "Apenas Administrador Global ou Técnico da Equipe podem gerenciar documentos de contexto.",
    };
  }

  if (docTeamId === null) {
    return {
      allowed: false,
      reason:
        "Documentos globais só podem ser alterados pelo Administrador Global.",
    };
  }

  if (!actor.teamId || actor.teamId !== docTeamId) {
    return {
      allowed: false,
      reason: "Você só pode gerenciar documentos de contexto da sua equipe.",
    };
  }

  return { allowed: true };
}

export function canAccessTeamResource(params: {
  actor: PortfolioActor;
  resourceTeamId: string;
}): boolean {
  const { actor, resourceTeamId } = params;
  if (actor.role === "SUPER_ADMIN") {
    return true;
  }
  return Boolean(actor.teamId && actor.teamId === resourceTeamId);
}
