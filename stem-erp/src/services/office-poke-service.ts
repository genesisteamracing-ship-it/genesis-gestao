import { UserRole } from "@prisma/client";
import {
  acknowledgeOfficePokesSchema,
  OFFICE_POKE_COOLDOWN_MS,
  OFFICE_POKE_MAX_BATCH,
  sendOfficePokeSchema,
} from "@/lib/office-poke";
import { prisma } from "@/lib/prisma";
import type { AuthenticatedUserDTO } from "@/types/auth";
import type { OfficePokeDTO } from "@/types/office";

export interface OfficePokeRecord {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  createdAt: Date;
}

export interface OfficePokeRepository {
  findActiveTeamMember(
    teamId: string,
    userId: string
  ): Promise<{ id: string; name: string } | null>;
  findLatestPokeBetween(
    teamId: string,
    senderId: string,
    recipientId: string
  ): Promise<{ id: string; createdAt: Date } | null>;
  createPoke(
    teamId: string,
    senderId: string,
    recipientId: string
  ): Promise<OfficePokeRecord>;
  findUnreadPokes(
    teamId: string,
    recipientId: string,
    limit: number
  ): Promise<OfficePokeRecord[]>;
  markPokesAsRead(
    teamId: string,
    recipientId: string,
    pokeIds: string[],
    readAt: Date
  ): Promise<number>;
}

const prismaOfficePokeRepository: OfficePokeRepository = {
  async findActiveTeamMember(teamId, userId) {
    return prisma.user.findFirst({
      where: {
        id: userId,
        teamId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
    });
  },

  async findLatestPokeBetween(teamId, senderId, recipientId) {
    return prisma.officePoke.findFirst({
      where: {
        teamId,
        senderId,
        recipientId,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
      },
    });
  },

  async createPoke(teamId, senderId, recipientId) {
    const created = await prisma.officePoke.create({
      data: {
        teamId,
        senderId,
        recipientId,
      },
      select: {
        id: true,
        senderId: true,
        recipientId: true,
        createdAt: true,
        sender: {
          select: {
            name: true,
          },
        },
      },
    });

    return {
      id: created.id,
      senderId: created.senderId,
      senderName: created.sender.name,
      recipientId: created.recipientId,
      createdAt: created.createdAt,
    };
  },

  async findUnreadPokes(teamId, recipientId, limit) {
    const rows = await prisma.officePoke.findMany({
      where: {
        teamId,
        recipientId,
        readAt: null,
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      select: {
        id: true,
        senderId: true,
        recipientId: true,
        createdAt: true,
        sender: {
          select: {
            name: true,
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      senderId: row.senderId,
      senderName: row.sender.name,
      recipientId: row.recipientId,
      createdAt: row.createdAt,
    }));
  },

  async markPokesAsRead(teamId, recipientId, pokeIds, readAt) {
    const result = await prisma.officePoke.updateMany({
      where: {
        id: { in: pokeIds },
        teamId,
        recipientId,
        readAt: null,
      },
      data: {
        readAt,
      },
    });
    return result.count;
  },
};

function isMissingPokeTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? (error as { code?: unknown }).code : undefined;
  return code === "P2021";
}

function toOfficePokeDTO(record: OfficePokeRecord): OfficePokeDTO {
  return {
    id: record.id,
    senderId: record.senderId,
    senderName: record.senderName,
    recipientId: record.recipientId,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function sendOfficePokeService(
  user: AuthenticatedUserDTO,
  teamId: string,
  recipientId: string,
  options?: {
    repository?: OfficePokeRepository;
    now?: Date;
    cooldownMs?: number;
  }
): Promise<{ poke: OfficePokeDTO; recipientName: string }> {
  if (user.role === UserRole.AUDITOR) {
    throw new Error(
      "Acesso negado: o perfil Auditor possui permissão somente de leitura."
    );
  }

  const parsed = sendOfficePokeSchema.safeParse({ recipientId });
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Integrante inválido para cutucar."
    );
  }

  const cleanRecipientId = parsed.data.recipientId;
  if (cleanRecipientId === user.id) {
    throw new Error("Você não pode cutucar a si mesmo.");
  }

  const repo = options?.repository ?? prismaOfficePokeRepository;
  const now = options?.now ?? new Date();
  const cooldownMs = options?.cooldownMs ?? OFFICE_POKE_COOLDOWN_MS;

  const recipient = await repo.findActiveTeamMember(teamId, cleanRecipientId);
  if (!recipient) {
    throw new Error("Colega não encontrado ou inativo nesta equipe.");
  }

  const latestPoke = await repo.findLatestPokeBetween(
    teamId,
    user.id,
    recipient.id
  );
  if (latestPoke) {
    const elapsedMs = now.getTime() - latestPoke.createdAt.getTime();
    if (elapsedMs >= 0 && elapsedMs < cooldownMs) {
      const remainingSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new Error(
        `Aguarde ${remainingSeconds}s antes de cutucar ${recipient.name} novamente.`
      );
    }
  }

  const created = await repo.createPoke(teamId, user.id, recipient.id);
  return {
    poke: toOfficePokeDTO(created),
    recipientName: recipient.name,
  };
}

export async function getUnreadOfficePokesService(
  userId: string,
  teamId: string,
  options?: {
    repository?: OfficePokeRepository;
    limit?: number;
  }
): Promise<OfficePokeDTO[]> {
  const repo = options?.repository ?? prismaOfficePokeRepository;
  const limit = options?.limit ?? OFFICE_POKE_MAX_BATCH;

  try {
    const rows = await repo.findUnreadPokes(teamId, userId, limit);
    return rows.map(toOfficePokeDTO);
  } catch (error) {
    if (isMissingPokeTableError(error)) {
      return [];
    }
    throw error;
  }
}

export async function acknowledgeOfficePokesService(
  userId: string,
  teamId: string,
  pokeIds: string[],
  options?: {
    repository?: OfficePokeRepository;
    now?: Date;
  }
): Promise<{ acknowledgedCount: number }> {
  const parsed = acknowledgeOfficePokesSchema.safeParse({ pokeIds });
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Lista de cutucadas inválida."
    );
  }

  const repo = options?.repository ?? prismaOfficePokeRepository;
  const readAt = options?.now ?? new Date();

  try {
    const acknowledgedCount = await repo.markPokesAsRead(
      teamId,
      userId,
      parsed.data.pokeIds,
      readAt
    );
    return { acknowledgedCount };
  } catch (error) {
    if (isMissingPokeTableError(error)) {
      return { acknowledgedCount: 0 };
    }
    throw error;
  }
}
