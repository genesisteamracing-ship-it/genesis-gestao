import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { AuthEventType, DeliveryGroup, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseSeasonDate } from "@/lib/season";
import {
  formatDateToIsoCalendar,
  parseIsoDateToUtcNoon,
} from "@/lib/post-schedule-utils";
import {
  ACTIVE_TEAM_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  getHttpOnlyCookieOptions,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth-token";
import type {
  CreateMemberInput,
  CreateTeamInput,
  DeleteMemberInput,
  DeleteTeamInput,
  LoginInput,
  ToggleUserModulePermissionInput,
  UpdateAllUserPermissionsInput,
  UpdateMemberAccessInput,
  ResetMemberPasswordInput,
} from "@/lib/validations/auth";
import type {
  AuthenticatedUserDTO,
  SystemModuleKey,
  TeamDTO,
  TeamManagementMetricsDTO,
  TeamMemberDTO,
  UserModulePermissionsDTO,
} from "@/types/auth";
import {
  canModifyUserModulePermission,
  getDefaultModulePermissionsByRole,
  getFirstAllowedRoute,
  SYSTEM_MODULES_META,
} from "@/lib/permissions";
import { canAccessTrainingAttendance } from "@/lib/attendance-permissions";

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutos
// Hash bcrypt válido para comparação em tempo constante quando o e-mail não existe
const DUMMY_BCRYPT_HASH =
  "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL2.7y0W.";

const DEFAULT_SECTOR_CATEGORIES: Array<{
  name: string;
  deliveryGroup: DeliveryGroup;
}> = [
  { name: "Licenças CAD / CFD", deliveryGroup: DeliveryGroup.ENGINEERING_CAD },
  { name: "Telemetria & Sensores", deliveryGroup: DeliveryGroup.ENGINEERING_CAD },
  { name: "Ensaios de Túnel de Vento", deliveryGroup: DeliveryGroup.ENGINEERING_CAD },
  { name: "Blocos de Poliuretano / Balsa", deliveryGroup: DeliveryGroup.MANUFACTURING_CNC },
  { name: "Usinagem CNC & Fresas", deliveryGroup: DeliveryGroup.MANUFACTURING_CNC },
  { name: "Impressão 3D & Filamentos SLA/FDM", deliveryGroup: DeliveryGroup.MANUFACTURING_CNC },
  { name: "Rolamentos Cerâmicos & Eixos", deliveryGroup: DeliveryGroup.MANUFACTURING_CNC },
  { name: "Pintura Automotiva & Acabamento", deliveryGroup: DeliveryGroup.MANUFACTURING_CNC },
  { name: "Estrutura & Marcenaria do Pit", deliveryGroup: DeliveryGroup.PIT_DISPLAY },
  { name: "Iluminação LED & Telas Interativas", deliveryGroup: DeliveryGroup.PIT_DISPLAY },
  { name: "Gráfica, Banners & Adesivagem", deliveryGroup: DeliveryGroup.PIT_DISPLAY },
  { name: "Uniformes & Vestuário Oficial", deliveryGroup: DeliveryGroup.MARKETING_SPONSOR },
  { name: "Mídia Digital & Captação de Patrocínio", deliveryGroup: DeliveryGroup.MARKETING_SPONSOR },
  { name: "Brindes & Press Kit", deliveryGroup: DeliveryGroup.MARKETING_SPONSOR },
  { name: "Taxas de Inscrição & Logística", deliveryGroup: DeliveryGroup.PROJECT_MANAGEMENT },
  { name: "Impressão de Portfólios Técnicos", deliveryGroup: DeliveryGroup.PROJECT_MANAGEMENT },
  { name: "Oficinas & Ações Comunitárias", deliveryGroup: DeliveryGroup.SOCIAL_PROJECT },
  { name: "Materiais Didáticos STEM", deliveryGroup: DeliveryGroup.SOCIAL_PROJECT },
];

function slugifyTeamName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function getRequestMetadata() {
  try {
    const hdrs = await headers();
    const forwardedFor = hdrs.get("x-forwarded-for");
    const ipAddress = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : hdrs.get("x-real-ip") ?? "127.0.0.1";
    const userAgent = hdrs.get("user-agent") ?? "Unknown";
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: "127.0.0.1", userAgent: "Server" };
  }
}

export async function authenticateUserService(input: LoginInput): Promise<{
  success: boolean;
  message: string;
}> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const { ipAddress, userAgent } = await getRequestMetadata();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { team: true },
  });

  if (!user) {
    // Mitigação de Timing Attack: consome o mesmo tempo de CPU de um usuário existente
    await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);

    await prisma.authAuditLog.create({
      data: {
        emailAttempt: normalizedEmail,
        event: AuthEventType.LOGIN_FAILED,
        ipAddress,
        userAgent,
        details: "Tentativa de login com e-mail não cadastrado.",
      },
    });

    return {
      success: false,
      message: "Credenciais inválidas. Verifique seu e-mail e senha.",
    };
  }

  if (!user.isActive) {
    await prisma.authAuditLog.create({
      data: {
        userId: user.id,
        emailAttempt: normalizedEmail,
        event: AuthEventType.LOGIN_FAILED,
        ipAddress,
        userAgent,
        details: "Tentativa de login em conta desativada pelo SuperAdmin.",
      },
    });

    return {
      success: false,
      message: "Sua conta está desativada. Contate o SuperAdmin da plataforma.",
    };
  }

  const now = new Date();
  if (user.lockedUntil && user.lockedUntil > now) {
    const remainingMinutes = Math.ceil(
      (user.lockedUntil.getTime() - now.getTime()) / 60000
    );

    await prisma.authAuditLog.create({
      data: {
        userId: user.id,
        emailAttempt: normalizedEmail,
        event: AuthEventType.ACCOUNT_LOCKED,
        ipAddress,
        userAgent,
        details: `Acesso recusado durante bloqueio anti-invasão (${remainingMinutes} min restantes).`,
      },
    });

    return {
      success: false,
      message: `Conta bloqueada temporariamente por segurança contra tentativas de invasão. Tente novamente em ${remainingMinutes} min ou solicite desbloqueio ao SuperAdmin.`,
    };
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

  if (!isPasswordValid) {
    const nextFailedAttempts = user.failedLoginAttempts + 1;
    const shouldLockAccount = nextFailedAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
    const lockedUntil = shouldLockAccount
      ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
      : null;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextFailedAttempts,
        lockedUntil,
      },
    });

    await prisma.authAuditLog.create({
      data: {
        userId: user.id,
        emailAttempt: normalizedEmail,
        event: shouldLockAccount
          ? AuthEventType.ACCOUNT_LOCKED
          : AuthEventType.LOGIN_FAILED,
        ipAddress,
        userAgent,
        details: shouldLockAccount
          ? `Conta bloqueada após ${nextFailedAttempts} tentativas consecutivas de senha inválida.`
          : `Senha incorreta (tentativa ${nextFailedAttempts}/${MAX_FAILED_LOGIN_ATTEMPTS}).`,
      },
    });

    if (shouldLockAccount) {
      return {
        success: false,
        message:
          "Limite de 5 tentativas excedido! Conta bloqueada por 15 minutos para proteção contra invasão.",
      };
    }

    return {
      success: false,
      message: `Credenciais inválidas. Restam ${
        MAX_FAILED_LOGIN_ATTEMPTS - nextFailedAttempts
      } tentativa(s) antes do bloqueio de segurança.`,
    };
  }

  // Login autorizado: reseta contador de falhas, cria sessão e emite cookie httpOnly
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_SECONDS * 1000);

  const session = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
    });

    const createdSession = await tx.session.create({
      data: {
        userId: user.id,
        ipAddress,
        userAgent,
        expiresAt,
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: user.id,
        emailAttempt: normalizedEmail,
        event: AuthEventType.LOGIN_SUCCESS,
        ipAddress,
        userAgent,
        details: `Sessão autenticada com cookie httpOnly (${user.team?.name ?? "Global"}).`,
      },
    });

    return createdSession;
  });

  const jwtToken = await signSessionToken({
    sub: user.id,
    jti: session.id,
    name: user.name,
    email: user.email,
    role: user.role,
    teamId: user.teamId,
    teamName: user.team?.name ?? null,
    deliveryGroup: user.deliveryGroup,
    jobTitle: user.jobTitle,
  });

  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    jwtToken,
    getHttpOnlyCookieOptions(expiresAt)
  );

  if (user.teamId) {
    cookieStore.set(
      ACTIVE_TEAM_COOKIE_NAME,
      user.teamId,
      getHttpOnlyCookieOptions(expiresAt)
    );
  }

  return {
    success: true,
    message: `Bem-vindo(a), ${user.name}!`,
  };
}

export async function logoutUserService(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const { ipAddress, userAgent } = await getRequestMetadata();

  if (token) {
    const payload = await verifySessionToken(token);
    if (payload) {
      await prisma.session
        .update({
          where: { id: payload.jti },
          data: { revokedAt: new Date() },
        })
        .catch(() => null);

      await prisma.authAuditLog
        .create({
          data: {
            userId: payload.sub,
            emailAttempt: payload.email,
            event: AuthEventType.LOGOUT,
            ipAddress,
            userAgent,
            details: "Logout realizado e sessão httpOnly encerrada.",
          },
        })
        .catch(() => null);
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(ACTIVE_TEAM_COOKIE_NAME);
}

export async function getCurrentUserFromSession(): Promise<AuthenticatedUserDTO | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const session = await prisma.session.findUnique({
      where: { id: payload.jti },
      include: {
        user: {
          include: { team: true },
        },
      },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      return null;
    }

    let effectiveTeamId = session.user.teamId;
    let effectiveTeamName = session.user.team?.name ?? null;

    // Apenas o SUPER_ADMIN pode alternar a visualização entre equipes diferentes
    if (session.user.role === UserRole.SUPER_ADMIN) {
      const switchedTeamId = cookieStore.get(ACTIVE_TEAM_COOKIE_NAME)?.value;
      if (switchedTeamId && switchedTeamId !== session.user.teamId) {
        const switchedTeam = await prisma.team.findUnique({
          where: { id: switchedTeamId },
          select: { id: true, name: true },
        });
        if (switchedTeam) {
          effectiveTeamId = switchedTeam.id;
          effectiveTeamName = switchedTeam.name;
        }
      }
    }

    return {
      id: session.user.id,
      sessionId: session.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
      teamId: effectiveTeamId,
      teamName: effectiveTeamName,
      deliveryGroup: session.user.deliveryGroup,
      jobTitle: session.user.jobTitle,
      permissions: {
        finance: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessFinance,
        roi: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessRoi,
        communication: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessCommunication,
        team: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessTeam,
        tasks: session.user.role === UserRole.SUPER_ADMIN || session.user.canAccessTasks,
        documents: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessDocuments,
        risks: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessRisks,
        postSchedule: session.user.role === UserRole.SUPER_ADMIN ? true : session.user.canAccessPostSchedule,
      },
    };
  } catch {
    return null;
  }
}

export async function requireAuthUser(): Promise<AuthenticatedUserDTO> {
  const user = await getCurrentUserFromSession();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireSuperAdmin(): Promise<AuthenticatedUserDTO> {
  const user = await requireAuthUser();
  if (user.role !== UserRole.SUPER_ADMIN) {
    redirect("/dashboard");
  }
  return user;
}

export async function createTeamService(
  superAdmin: AuthenticatedUserDTO,
  input: CreateTeamInput
) {
  const trimmedName = input.name.trim();
  const baseSlug = slugifyTeamName(trimmedName) || `equipe-${Date.now()}`;

  const existing = await prisma.team.findFirst({
    where: {
      OR: [{ name: trimmedName }, { slug: baseSlug }],
    },
  });

  if (existing) {
    throw new Error("Já existe uma equipe cadastrada com este nome.");
  }

  const { ipAddress, userAgent } = await getRequestMetadata();

  const seasonStart = parseSeasonDate(input.seasonStartDate);
  const seasonEnd = parseSeasonDate(input.seasonEndDate);
  if (!seasonStart || !seasonEnd) {
    throw new Error("Datas da temporada inválidas.");
  }

  return prisma.$transaction(async (tx) => {
    const createdTeam = await tx.team.create({
      data: {
        name: trimmedName,
        slug: baseSlug,
        schoolOrOrg: input.schoolOrOrg.trim(),
        season: input.season,
        seasonStartDate: seasonStart,
        seasonEndDate: seasonEnd,
        isActive: true,
      },
    });

    // Cria automaticamente as 15 categorias dos 5 setores internos para a nova equipe
    for (const cat of DEFAULT_SECTOR_CATEGORIES) {
      await tx.category.create({
        data: {
          teamId: createdTeam.id,
          name: cat.name,
          deliveryGroup: cat.deliveryGroup,
        },
      });
    }

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: superAdmin.email,
        event: AuthEventType.TEAM_CREATED,
        ipAddress,
        userAgent,
        details: `Equipe "${createdTeam.name}" (${createdTeam.schoolOrOrg}) criada com seus 5 setores internos.`,
      },
    });

    return createdTeam;
  });
}

export async function createTeamMemberService(
  superAdmin: AuthenticatedUserDTO,
  input: CreateMemberInput
) {
  const [existing, targetTeam] = await Promise.all([
    prisma.user.findUnique({
      where: { email: input.email },
    }),
    prisma.team.findUnique({
      where: { id: input.teamId },
    }),
  ]);

  if (existing) {
    throw new Error("Já existe um integrante cadastrado com este e-mail.");
  }

  if (!targetTeam) {
    throw new Error("A equipe selecionada não foi encontrada.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const { ipAddress, userAgent } = await getRequestMetadata();
  const defaultPermissions = getDefaultModulePermissionsByRole(input.role);
  const resolvedBirthDate =
    input.role === UserRole.SUPER_ADMIN || !input.birthDate
      ? null
      : parseIsoDateToUtcNoon(input.birthDate);

  return prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        teamId: targetTeam.id,
        role: input.role,
        deliveryGroup: input.deliveryGroup,
        jobTitle: input.jobTitle,
        birthDate: resolvedBirthDate,
        isActive: true,
        canAccessFinance: defaultPermissions.finance,
        canAccessRoi: defaultPermissions.roi,
        canAccessCommunication: defaultPermissions.communication,
        canAccessTeam: defaultPermissions.team,
        canAccessDocuments: defaultPermissions.documents,
        canAccessTasks: defaultPermissions.tasks,
        canAccessRisks: defaultPermissions.risks ?? true,
        canAccessPostSchedule: defaultPermissions.postSchedule ?? true,
        createdById: superAdmin.id,
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: createdUser.email,
        event: AuthEventType.USER_CREATED,
        ipAddress,
        userAgent,
        details: `Cadastrado na ${targetTeam.name} | Setor: ${input.deliveryGroup} | Permissão: ${input.role}.`,
      },
    });

    return createdUser;
  });
}

export async function updateTeamMemberAccessService(
  superAdmin: AuthenticatedUserDTO,
  input: UpdateMemberAccessInput
) {
  const [targetUser, targetTeam] = await Promise.all([
    prisma.user.findUnique({
      where: { id: input.userId },
    }),
    prisma.team.findUnique({
      where: { id: input.teamId },
    }),
  ]);

  if (!targetUser) {
    throw new Error("Integrante não encontrado.");
  }

  if (!targetTeam) {
    throw new Error("Equipe selecionada não encontrada.");
  }

  // Verifica unicidade de e-mail corporativo caso tenha sido alterado
  const normalizedEmail = input.email.toLowerCase().trim();
  if (normalizedEmail !== targetUser.email.toLowerCase()) {
    const existingEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingEmail && existingEmail.id !== targetUser.id) {
      throw new Error("Este e-mail corporativo já está sendo utilizado por outro integrante.");
    }
  }

  // Impede que o último SuperAdmin se desative ou remova seu próprio perfil de SuperAdmin
  if (
    targetUser.id === superAdmin.id &&
    (!input.isActive || input.role !== UserRole.SUPER_ADMIN)
  ) {
    const activeSuperAdminsCount = await prisma.user.count({
      where: {
        role: UserRole.SUPER_ADMIN,
        isActive: true,
      },
    });

    if (activeSuperAdminsCount <= 1) {
      throw new Error(
        "Você é o único SuperAdmin ativo e não pode remover seu próprio acesso de SuperAdmin."
      );
    }
  }

  const { ipAddress, userAgent } = await getRequestMetadata();
  const resolvedBirthDate =
    input.role === UserRole.SUPER_ADMIN || !input.birthDate
      ? null
      : parseIsoDateToUtcNoon(input.birthDate);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: input.userId },
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        teamId: targetTeam.id,
        role: input.role,
        deliveryGroup: input.deliveryGroup,
        jobTitle: input.jobTitle.trim(),
        birthDate: resolvedBirthDate,
        isActive: input.isActive,
      },
    });

    // Revoga sessões ativas para forçar atualização imediata de escopo de equipe/permissão
    await tx.session.updateMany({
      where: {
        userId: updated.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: updated.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Nome: ${updated.name} | E-mail: ${updated.email} | Equipe: ${targetTeam.name} | Setor: ${input.deliveryGroup} | Permissão: ${input.role} | Ativo: ${input.isActive}.`,
      },
    });

    return updated;
  });
}

export async function resetMemberPasswordService(
  superAdmin: AuthenticatedUserDTO,
  input: ResetMemberPasswordInput
) {
  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!targetUser) {
    throw new Error("Integrante não encontrado.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const { ipAddress, userAgent } = await getRequestMetadata();

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: input.userId },
      data: {
        passwordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // Revoga sessões ativas para exigir novo login com a nova credencial
    await tx.session.updateMany({
      where: {
        userId: updated.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: updated.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Senha de acesso redefinida pelo SuperAdmin ${superAdmin.name}. Sessões ativas revogadas por segurança.`,
      },
    });

    return updated;
  });
}

export async function unlockUserAccountService(
  superAdmin: AuthenticatedUserDTO,
  userId: string
) {
  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!targetUser) {
    throw new Error("Integrante não encontrado.");
  }

  const { ipAddress, userAgent } = await getRequestMetadata();

  return prisma.$transaction(async (tx) => {
    const unlocked = await tx.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        isActive: true,
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: unlocked.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Conta desbloqueada manualmente pelo SuperAdmin ${superAdmin.name}.`,
      },
    });

    return unlocked;
  });
}

export async function getTeamManagementMetricsService(): Promise<TeamManagementMetricsDTO> {
  const now = new Date();

  const [
    rawTeams,
    rawUsers,
    rawAuditLogs,
    activeSessionsCount,
    blockedAttemptsCount,
  ] = await Promise.all([
    prisma.team.findMany({
      include: {
        _count: {
          select: {
            users: true,
            budgetResources: true,
            transactions: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      include: {
        team: {
          select: { id: true, name: true },
        },
        sessions: {
          where: {
            revokedAt: null,
            expiresAt: { gt: now },
          },
          select: { id: true },
        },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
    prisma.authAuditLog.findMany({
      include: {
        user: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.session.count({
      where: {
        revokedAt: null,
        expiresAt: { gt: now },
      },
    }),
    prisma.authAuditLog.count({
      where: {
        event: {
          in: [AuthEventType.LOGIN_FAILED, AuthEventType.ACCOUNT_LOCKED],
        },
      },
    }),
  ]);

  const teams: TeamDTO[] = rawTeams.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    schoolOrOrg: t.schoolOrOrg,
    isActive: t.isActive,
    membersCount: t._count.users,
    resourcesCount: t._count.budgetResources,
    transactionsCount: t._count.transactions,
    createdAt: t.createdAt.toISOString(),
  }));

  const members: TeamMemberDTO[] = rawUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    teamId: u.teamId,
    teamName: u.team?.name ?? null,
    deliveryGroup: u.deliveryGroup,
    jobTitle: u.jobTitle,
    birthDate:
      u.role === UserRole.SUPER_ADMIN || !u.birthDate
        ? null
        : formatDateToIsoCalendar(u.birthDate),
    isActive: u.isActive,
    permissions: {
      finance: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessFinance,
      roi: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessRoi,
      communication: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessCommunication,
      team: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessTeam,
      tasks: u.role === UserRole.SUPER_ADMIN || u.canAccessTasks,
      documents: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessDocuments,
      risks: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessRisks,
      postSchedule: u.role === UserRole.SUPER_ADMIN ? true : u.canAccessPostSchedule,
    },
    failedLoginAttempts: u.failedLoginAttempts,
    lockedUntil: u.lockedUntil ? u.lockedUntil.toISOString() : null,
    isLocked: Boolean(u.lockedUntil && u.lockedUntil > now),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    activeSessionsCount: u.sessions.length,
    createdAt: u.createdAt.toISOString(),
  }));

  const auditLogs = rawAuditLogs.map((log) => ({
    id: log.id,
    userId: log.userId,
    userName: log.user?.name ?? null,
    emailAttempt: log.emailAttempt,
    event: log.event,
    ipAddress: log.ipAddress,
    details: log.details,
    createdAt: log.createdAt.toISOString(),
  }));

  return {
    teams,
    members,
    auditLogs,
    stats: {
      totalTeams: teams.length,
      totalMembers: members.length,
      activeMembers: members.filter((m) => m.isActive && !m.isLocked).length,
      activeSessions: activeSessionsCount,
      blockedInvasionAttempts: blockedAttemptsCount,
    },
  };
}

export async function deleteTeamService(
  superAdmin: AuthenticatedUserDTO,
  input: DeleteTeamInput
) {
  if (superAdmin.role !== "SUPER_ADMIN") {
    throw new Error("Apenas o SuperAdmin pode excluir equipes.");
  }

  if (input.confirmationText !== "EXCLUIR") {
    throw new Error('Confirmação inválida. Digite "EXCLUIR" em maiúsculas.');
  }

  const team = await prisma.team.findUnique({
    where: { id: input.teamId },
    select: { id: true, name: true },
  });

  if (!team) {
    throw new Error("Equipe não encontrada ou já foi removida.");
  }

  await prisma.$transaction(async (tx) => {
    // 1. Deletar os usuários não-SuperAdmin vinculados a essa equipe
    await tx.user.deleteMany({
      where: {
        teamId: team.id,
        role: { not: "SUPER_ADMIN" },
      },
    });

    // 2. Desvincular qualquer SuperAdmin que estivesse associado a ela
    await tx.user.updateMany({
      where: {
        teamId: team.id,
        role: "SUPER_ADMIN",
      },
      data: {
        teamId: null,
      },
    });

    // 3. Deletar a equipe (Cascade deleta categories, budgetResources e transactions)
    await tx.team.delete({
      where: { id: team.id },
    });

    // 4. Registrar trilha de auditoria
    const { ipAddress, userAgent } = await getRequestMetadata();
    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: superAdmin.email,
        event: AuthEventType.TEAM_CREATED,
        ipAddress,
        userAgent,
        details: `Equipe "${team.name}" e todos os seus registros foram excluídos permanentemente pelo SuperAdmin.`,
      },
    });
  });

  // 5. Se o SuperAdmin estava com essa equipe ativa no cookie, alternar ou limpar
  const cookieStore = await cookies();
  const currentActiveTeamId = cookieStore.get(ACTIVE_TEAM_COOKIE_NAME)?.value;
  if (currentActiveTeamId === team.id) {
    const nextAvailableTeam = await prisma.team.findFirst({
      select: { id: true },
    });

    if (nextAvailableTeam) {
      cookieStore.set(
        ACTIVE_TEAM_COOKIE_NAME,
        nextAvailableTeam.id,
        getHttpOnlyCookieOptions()
      );
    } else {
      cookieStore.delete(ACTIVE_TEAM_COOKIE_NAME);
    }
  }

  return team;
}

export async function deleteTeamMemberService(
  superAdmin: AuthenticatedUserDTO,
  input: DeleteMemberInput
) {
  if (superAdmin.role !== "SUPER_ADMIN") {
    throw new Error("Apenas o SuperAdmin pode excluir integrantes.");
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!targetUser) {
    throw new Error("Integrante não encontrado ou já foi excluído.");
  }

  if (targetUser.id === superAdmin.id) {
    throw new Error("Você não pode excluir sua própria conta de SuperAdmin.");
  }

  const { ipAddress, userAgent } = await getRequestMetadata();

  return prisma.$transaction(async (tx) => {
    await tx.user.delete({
      where: { id: targetUser.id },
    });

    await tx.authAuditLog.create({
      data: {
        userId: superAdmin.id,
        emailAttempt: targetUser.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Integrante "${targetUser.name}" (${targetUser.email}) foi excluído da plataforma pelo SuperAdmin.`,
      },
    });

    return targetUser;
  });
}

export async function requireModuleAccess(
  moduleKey: SystemModuleKey
): Promise<AuthenticatedUserDTO> {
  const user = await requireAuthUser();

  if (!user.permissions[moduleKey]) {
    const fallbackRoute = getFirstAllowedRoute(user.permissions);
    redirect(fallbackRoute);
  }

  return user;
}

export async function requireTrainingAttendanceAccess(): Promise<AuthenticatedUserDTO> {
  const user = await requireAuthUser();

  if (!canAccessTrainingAttendance(user)) {
    const fallbackRoute = getFirstAllowedRoute(user.permissions);
    redirect(fallbackRoute);
  }

  return user;
}

function assertTasksPermissionManager(admin: AuthenticatedUserDTO, targetTeamId: string | null) {
  if (admin.role === UserRole.AUDITOR || (admin.role !== UserRole.SUPER_ADMIN && (!admin.teamId || admin.teamId !== targetTeamId))) {
    throw new Error("Permissão negada para alterar o acesso a Tarefas deste integrante.");
  }
}

export async function toggleUserModulePermissionService(
  adminUser: AuthenticatedUserDTO,
  input: ToggleUserModulePermissionInput
): Promise<UserModulePermissionsDTO> {
  // Apenas quem possui acesso de Equipe & Acessos / SUPER_ADMIN pode gerenciar permissões
  if (
    adminUser.role !== UserRole.SUPER_ADMIN &&
    !adminUser.permissions.team
  ) {
    throw new Error("Permissão negada. Apenas administradores podem gerenciar acessos.");
  }

  const check = canModifyUserModulePermission({
    currentAdminUserId: adminUser.id,
    targetUserId: input.userId,
    moduleKey: input.moduleKey,
    nextAllowed: input.allowed,
  });

  if (!check.allowed) {
    throw new Error(check.reason || "Operação de permissão inválida.");
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!targetUser) {
    throw new Error("Usuário não encontrado.");
  }

  const fieldMap: Record<SystemModuleKey, string> = {
    finance: "canAccessFinance",
    roi: "canAccessRoi",
    communication: "canAccessCommunication",
    team: "canAccessTeam",
    documents: "canAccessDocuments",
    tasks: "canAccessTasks",
    risks: "canAccessRisks",
    postSchedule: "canAccessPostSchedule",
  };

  if (input.moduleKey === "tasks") {
    assertTasksPermissionManager(adminUser, targetUser.teamId);
  }

  const dbField = fieldMap[input.moduleKey];
  const { ipAddress, userAgent } = await getRequestMetadata();

  const updatedUser = await prisma.$transaction(async (tx) => {
    const userUpdated = await tx.user.update({
      where: { id: input.userId },
      data: {
        [dbField]: input.allowed,
      },
    });

    const statusLabel = input.allowed ? "SIM (Habilitado)" : "NÃO (Bloqueado)";
    const moduleLabel = SYSTEM_MODULES_META[input.moduleKey]?.label || input.moduleKey;

    await tx.authAuditLog.create({
      data: {
        userId: adminUser.id,
        emailAttempt: targetUser.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Permissão do módulo "${moduleLabel}" para "${targetUser.name}" alterada para ${statusLabel}.`,
      },
    });

    return userUpdated;
  });

  return {
    finance: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessFinance,
    roi: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessRoi,
    communication: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessCommunication,
    team: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessTeam,
    tasks: updatedUser.role === UserRole.SUPER_ADMIN || updatedUser.canAccessTasks,
    documents: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessDocuments,
    risks: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessRisks,
    postSchedule: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessPostSchedule,
  };
}

export async function updateAllUserPermissionsService(
  adminUser: AuthenticatedUserDTO,
  input: UpdateAllUserPermissionsInput
): Promise<UserModulePermissionsDTO> {
  if (
    adminUser.role !== UserRole.SUPER_ADMIN &&
    !adminUser.permissions.team
  ) {
    throw new Error("Permissão negada. Apenas administradores podem gerenciar acessos.");
  }

  // Previne auto-bloqueio administrativo
  if (adminUser.id === input.userId && input.team === false) {
    throw new Error(
      "Você não pode revogar seu próprio acesso ao módulo de Equipe & Permissões."
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!targetUser) {
    throw new Error("Usuário não encontrado.");
  }

  if (input.tasks !== undefined) {
    assertTasksPermissionManager(adminUser, targetUser.teamId);
  }

  const { ipAddress, userAgent } = await getRequestMetadata();

  const updatedUser = await prisma.$transaction(async (tx) => {
    const userUpdated = await tx.user.update({
      where: { id: input.userId },
      data: {
        canAccessFinance: input.finance,
        canAccessRoi: input.roi,
        canAccessCommunication: input.communication,
        canAccessTeam: input.team,
        canAccessDocuments: input.documents ?? true,
        canAccessTasks: input.tasks,
        canAccessRisks: input.risks ?? true,
        canAccessPostSchedule: input.postSchedule ?? true,
      },
    });

    await tx.authAuditLog.create({
      data: {
        userId: adminUser.id,
        emailAttempt: targetUser.email,
        event: AuthEventType.USER_ROLE_UPDATED,
        ipAddress,
        userAgent,
        details: `Permissões em lote atualizadas para "${targetUser.name}": Financeiro=${input.finance ? "SIM" : "NÃO"}, ROI=${input.roi ? "SIM" : "NÃO"}, Comunicação=${input.communication ? "SIM" : "NÃO"}, Equipe=${input.team ? "SIM" : "NÃO"}.`,
      },
    });

    return userUpdated;
  });

  return {
    finance: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessFinance,
    roi: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessRoi,
    communication: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessCommunication,
    team: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessTeam,
    tasks: updatedUser.role === UserRole.SUPER_ADMIN || updatedUser.canAccessTasks,
    documents: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessDocuments,
    risks: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessRisks,
    postSchedule: updatedUser.role === UserRole.SUPER_ADMIN ? true : updatedUser.canAccessPostSchedule,
  };
}
