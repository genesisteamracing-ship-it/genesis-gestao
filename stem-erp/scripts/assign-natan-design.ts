import path from "node:path";
import { fileURLToPath } from "node:url";
import { DeliveryGroup, PrismaClient } from "@prisma/client";

export const DESIGN_DELIVERY_GROUP: DeliveryGroup = DeliveryGroup.PIT_DISPLAY;
export const TARGET_MEMBER_NAME = "natan";

export interface AssignableUserRecord {
  id: string;
  name: string;
  email: string;
  deliveryGroup: DeliveryGroup | null;
  isActive: boolean;
}

export interface AssignNatanRepository {
  findCandidateUsers: (query: string) => Promise<AssignableUserRecord[]>;
  updateUserDeliveryGroup: (
    userId: string,
    deliveryGroup: DeliveryGroup
  ) => Promise<AssignableUserRecord>;
}

export type SelectTargetNatanResult =
  | { status: "matched"; user: AssignableUserRecord }
  | { status: "not_found" }
  | { status: "ambiguous"; matches: AssignableUserRecord[] };

export type AssignNatanOutcome =
  | {
      status: "updated";
      user: AssignableUserRecord;
      previousGroup: DeliveryGroup | null;
      targetGroup: DeliveryGroup;
    }
  | {
      status: "already_assigned";
      user: AssignableUserRecord;
      targetGroup: DeliveryGroup;
    }
  | {
      status: "not_found";
      query: string;
    }
  | {
      status: "ambiguous";
      query: string;
      matches: AssignableUserRecord[];
    };

function normalizeNameToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/**
 * Verifica se o nome informado pertence ao integrante Natan (comparação por token
 * completo, case-insensitive e insensível a acentos), evitando falsos positivos
 * como "Jonathan" ou "Natanael".
 */
export function isNatanUserName(name: string): boolean {
  const normalized = normalizeNameToken(name);
  if (!normalized) return false;
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return tokens.includes(TARGET_MEMBER_NAME);
}

/**
 * Seleciona de forma determinística o registro único do Natan entre os candidatos.
 * Caso exista mais de um candidato com o mesmo nome, prioriza o único registro ativo;
 * se ainda houver ambiguidade, aborta sem alterar dados.
 */
export function selectTargetNatanUser(
  candidates: readonly AssignableUserRecord[]
): SelectTargetNatanResult {
  const matches = candidates.filter((candidate) =>
    isNatanUserName(candidate.name)
  );

  if (matches.length === 0) {
    return { status: "not_found" };
  }

  if (matches.length === 1) {
    return { status: "matched", user: matches[0] };
  }

  const activeMatches = matches.filter((candidate) => candidate.isActive);
  if (activeMatches.length === 1) {
    return { status: "matched", user: activeMatches[0] };
  }

  return { status: "ambiguous", matches };
}

/**
 * Atualiza de forma segura e idempotente o `deliveryGroup` do Natan para a sala
 * de Design (`DeliveryGroup.PIT_DISPLAY`), sem tocar em outros usuários.
 */
export async function assignNatanToDesign(
  repository: AssignNatanRepository,
  targetGroup: DeliveryGroup = DESIGN_DELIVERY_GROUP
): Promise<AssignNatanOutcome> {
  const candidates = await repository.findCandidateUsers(TARGET_MEMBER_NAME);
  const selection = selectTargetNatanUser(candidates);

  if (selection.status === "not_found") {
    return { status: "not_found", query: TARGET_MEMBER_NAME };
  }

  if (selection.status === "ambiguous") {
    return {
      status: "ambiguous",
      query: TARGET_MEMBER_NAME,
      matches: selection.matches,
    };
  }

  const { user } = selection;

  if (user.deliveryGroup === targetGroup) {
    return {
      status: "already_assigned",
      user,
      targetGroup,
    };
  }

  const updated = await repository.updateUserDeliveryGroup(user.id, targetGroup);

  return {
    status: "updated",
    user: updated,
    previousGroup: user.deliveryGroup,
    targetGroup,
  };
}

async function runAssignNatanDesignCli(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const repository: AssignNatanRepository = {
      findCandidateUsers: (query) =>
        prisma.user.findMany({
          where: {
            name: {
              contains: query,
              mode: "insensitive",
            },
          },
          select: {
            id: true,
            name: true,
            email: true,
            deliveryGroup: true,
            isActive: true,
          },
          orderBy: { name: "asc" },
        }),
      updateUserDeliveryGroup: (userId, deliveryGroup) =>
        prisma.user.update({
          where: { id: userId },
          data: { deliveryGroup },
          select: {
            id: true,
            name: true,
            email: true,
            deliveryGroup: true,
            isActive: true,
          },
        }),
    };

    const outcome = await assignNatanToDesign(repository, DESIGN_DELIVERY_GROUP);

    if (outcome.status === "updated") {
      console.log(
        `✅ Integrante "${outcome.user.name}" (${outcome.user.email}) alocado na sala Design (${outcome.targetGroup}). Setor anterior: ${outcome.previousGroup ?? "Nenhum"}.`
      );
      return;
    }

    if (outcome.status === "already_assigned") {
      console.log(
        `ℹ️ Integrante "${outcome.user.name}" (${outcome.user.email}) já está alocado na sala Design (${outcome.targetGroup}). Nenhuma alteração necessária.`
      );
      return;
    }

    if (outcome.status === "not_found") {
      console.error(
        `❌ Nenhum integrante correspondente a "${outcome.query}" foi encontrado no banco de dados.`
      );
      process.exitCode = 1;
      return;
    }

    console.error(
      `❌ Múltiplos integrantes correspondentes a "${outcome.query}" encontrados. Nenhuma alteração foi realizada por segurança:`
    );
    for (const match of outcome.matches) {
      console.error(
        `   - ${match.name} (${match.email}) | id=${match.id} | ativo=${match.isActive} | setor=${match.deliveryGroup ?? "null"}`
      );
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  runAssignNatanDesignCli().catch((error) => {
    console.error("❌ Erro ao alocar Natan na sala de Design:", error);
    process.exit(1);
  });
}
