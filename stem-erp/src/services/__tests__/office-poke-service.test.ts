import assert from "node:assert/strict";
import test from "node:test";
import { UserRole } from "@prisma/client";
import {
  canPokeOfficeMember,
  formatOfficePokeMessage,
  formatOfficePokeSentMessage,
  OFFICE_POKE_COOLDOWN_MS,
} from "@/lib/office-poke";
import {
  acknowledgeOfficePokesService,
  getUnreadOfficePokesService,
  sendOfficePokeService,
  type OfficePokeRecord,
  type OfficePokeRepository,
} from "@/services/office-poke-service";
import type { AuthenticatedUserDTO } from "@/types/auth";

function makeUser(
  overrides: Partial<AuthenticatedUserDTO> = {}
): AuthenticatedUserDTO {
  return {
    id: "u-1",
    sessionId: "sess-1",
    name: "João Silva",
    email: "joao@genesis.dev",
    role: UserRole.TEAM_LEAD,
    teamId: "team-1",
    teamName: "Equipe Gênesis",
    deliveryGroup: "ENGINEERING_CAD",
    jobTitle: "Engenheiro",
    permissions: {
      finance: true,
      roi: true,
      communication: true,
      team: false,
      documents: true,
      tasks: true,
      risks: true,
      postSchedule: true,
    },
    ...overrides,
  };
}

function makeInMemoryRepository(
  members: Array<{ id: string; name: string; teamId: string }>
): {
  repo: OfficePokeRepository;
  records: Array<OfficePokeRecord & { teamId: string; readAt: Date | null }>;
} {
  const records: Array<
    OfficePokeRecord & { teamId: string; readAt: Date | null }
  > = [];
  let seq = 1;

  const repo: OfficePokeRepository = {
    async findActiveTeamMember(teamId, userId) {
      const found = members.find((m) => m.teamId === teamId && m.id === userId);
      return found ? { id: found.id, name: found.name } : null;
    },
    async findLatestPokeBetween(teamId, senderId, recipientId) {
      const matching = records
        .filter(
          (r) =>
            r.teamId === teamId &&
            r.senderId === senderId &&
            r.recipientId === recipientId
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      const latest = matching[0];
      return latest ? { id: latest.id, createdAt: latest.createdAt } : null;
    },
    async createPoke(teamId, senderId, recipientId) {
      const sender = members.find((m) => m.id === senderId);
      const record: OfficePokeRecord & { teamId: string; readAt: Date | null } =
        {
          id: `poke-${seq++}`,
          teamId,
          senderId,
          senderName: sender?.name ?? "Colega",
          recipientId,
          createdAt: new Date("2026-12-11T14:00:00.000Z"),
          readAt: null,
        };
      records.push(record);
      return record;
    },
    async findUnreadPokes(teamId, recipientId, limit) {
      return records
        .filter(
          (r) =>
            r.teamId === teamId &&
            r.recipientId === recipientId &&
            r.readAt === null
        )
        .slice(0, limit);
    },
    async markPokesAsRead(teamId, recipientId, pokeIds, readAt) {
      let count = 0;
      for (const rec of records) {
        if (
          rec.teamId === teamId &&
          rec.recipientId === recipientId &&
          rec.readAt === null &&
          pokeIds.includes(rec.id)
        ) {
          rec.readAt = readAt;
          count += 1;
        }
      }
      return count;
    },
  };

  return { repo, records };
}

test("formatOfficePokeMessage formata exatamente '<Nome> cutucou você'", () => {
  assert.equal(formatOfficePokeMessage("João"), "João cutucou você");
  assert.equal(
    formatOfficePokeMessage("  Marina Silva  "),
    "Marina Silva cutucou você"
  );
  assert.equal(formatOfficePokeMessage("   "), "Alguém cutucou você");
  assert.equal(formatOfficePokeSentMessage("Lucas"), "Você cutucou Lucas!");
});

test("canPokeOfficeMember bloqueia auto-cutucada e usuários sem permissão", () => {
  assert.equal(canPokeOfficeMember("u-1", "u-2", true), true);
  assert.equal(canPokeOfficeMember("u-1", "u-1", true), false);
  assert.equal(canPokeOfficeMember("u-1", "u-2", false), false);
  assert.equal(canPokeOfficeMember(null, "u-2", true), false);
});

test("sendOfficePokeService registra cutucada para colega ativo da mesma equipe", async () => {
  const { repo } = makeInMemoryRepository([
    { id: "u-1", name: "João", teamId: "team-1" },
    { id: "u-2", name: "Maria", teamId: "team-1" },
  ]);

  const result = await sendOfficePokeService(makeUser({ id: "u-1", name: "João" }), "team-1", "u-2", {
    repository: repo,
    now: new Date("2026-12-11T14:00:00.000Z"),
  });

  assert.equal(result.recipientName, "Maria");
  assert.equal(result.poke.senderId, "u-1");
  assert.equal(result.poke.senderName, "João");
  assert.equal(result.poke.recipientId, "u-2");
});

test("sendOfficePokeService bloqueia auto-cutucada e perfil Auditor", async () => {
  const { repo } = makeInMemoryRepository([
    { id: "u-1", name: "João", teamId: "team-1" },
    { id: "u-2", name: "Maria", teamId: "team-1" },
  ]);

  await assert.rejects(
    () =>
      sendOfficePokeService(makeUser({ id: "u-1" }), "team-1", "u-1", {
        repository: repo,
      }),
    /Você não pode cutucar a si mesmo\./
  );

  await assert.rejects(
    () =>
      sendOfficePokeService(
        makeUser({ id: "u-1", role: UserRole.AUDITOR }),
        "team-1",
        "u-2",
        { repository: repo }
      ),
    /Acesso negado/
  );
});

test("sendOfficePokeService rejeita colega inexistente/outra equipe e aplica cooldown", async () => {
  const { repo } = makeInMemoryRepository([
    { id: "u-1", name: "João", teamId: "team-1" },
    { id: "u-2", name: "Maria", teamId: "team-1" },
    { id: "u-3", name: "Carlos", teamId: "team-2" },
  ]);

  await assert.rejects(
    () =>
      sendOfficePokeService(makeUser({ id: "u-1" }), "team-1", "u-3", {
        repository: repo,
      }),
    /Colega não encontrado/
  );

  const firstNow = new Date("2026-12-11T14:00:00.000Z");
  await sendOfficePokeService(makeUser({ id: "u-1" }), "team-1", "u-2", {
    repository: repo,
    now: firstNow,
    cooldownMs: OFFICE_POKE_COOLDOWN_MS,
  });

  await assert.rejects(
    () =>
      sendOfficePokeService(makeUser({ id: "u-1" }), "team-1", "u-2", {
        repository: repo,
        now: new Date(firstNow.getTime() + 5_000),
        cooldownMs: OFFICE_POKE_COOLDOWN_MS,
      }),
    /Aguarde 10s antes de cutucar Maria novamente\./
  );
});

test("getUnreadOfficePokesService e acknowledgeOfficePokesService consomem cutucadas sem repetir", async () => {
  const { repo } = makeInMemoryRepository([
    { id: "u-1", name: "João", teamId: "team-1" },
    { id: "u-2", name: "Maria", teamId: "team-1" },
  ]);

  const created = await sendOfficePokeService(
    makeUser({ id: "u-1", name: "João" }),
    "team-1",
    "u-2",
    { repository: repo }
  );

  const unreadBefore = await getUnreadOfficePokesService("u-2", "team-1", {
    repository: repo,
  });
  assert.equal(unreadBefore.length, 1);
  assert.equal(
    formatOfficePokeMessage(unreadBefore[0].senderName),
    "João cutucou você"
  );

  const ack = await acknowledgeOfficePokesService(
    "u-2",
    "team-1",
    [created.poke.id],
    { repository: repo }
  );
  assert.equal(ack.acknowledgedCount, 1);

  const unreadAfter = await getUnreadOfficePokesService("u-2", "team-1", {
    repository: repo,
  });
  assert.equal(unreadAfter.length, 0);
});

test("getUnreadOfficePokesService retorna lista vazia se tabela ainda não existir (P2021)", async () => {
  const { repo } = makeInMemoryRepository([]);
  repo.findUnreadPokes = async () => {
    const err = new Error("Table does not exist") as Error & { code: string };
    err.code = "P2021";
    throw err;
  };

  const result = await getUnreadOfficePokesService("u-2", "team-1", {
    repository: repo,
  });
  assert.deepEqual(result, []);
});
