import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DeliveryGroup } from "@prisma/client";
import {
  assignNatanToDesign,
  DESIGN_DELIVERY_GROUP,
  isNatanUserName,
  selectTargetNatanUser,
  type AssignableUserRecord,
  type AssignNatanRepository,
} from "../../../scripts/assign-natan-design";

function makeUser(
  overrides: Partial<AssignableUserRecord> = {}
): AssignableUserRecord {
  return {
    id: "user-natan",
    name: "Natan Silva",
    email: "natan@genesisracing.com",
    deliveryGroup: DeliveryGroup.ENGINEERING_CAD,
    isActive: true,
    ...overrides,
  };
}

describe("assign-natan-design script logic", () => {
  it("identifica corretamente nomes do Natan sem falsos positivos", () => {
    assert.equal(isNatanUserName("Natan"), true);
    assert.equal(isNatanUserName("natan"), true);
    assert.equal(isNatanUserName("  NATAN Henrique  "), true);
    assert.equal(isNatanUserName("Nátan Souza"), true);

    assert.equal(isNatanUserName("Jonathan Silva"), false);
    assert.equal(isNatanUserName("Natanael Costa"), false);
    assert.equal(isNatanUserName("Marina Silva"), false);
    assert.equal(isNatanUserName("   "), false);
  });

  it("seleciona o único usuário Natan ou desempata por registro ativo", () => {
    const natan = makeUser();
    const jonathan = makeUser({
      id: "user-jonathan",
      name: "Jonathan Oliveira",
      email: "jonathan@genesisracing.com",
    });

    const matched = selectTargetNatanUser([jonathan, natan]);
    assert.equal(matched.status, "matched");
    assert.equal(matched.user.id, "user-natan");

    const inactiveNatan = makeUser({
      id: "user-natan-old",
      name: "Natan Antigo",
      isActive: false,
    });
    const disambiguated = selectTargetNatanUser([inactiveNatan, natan]);
    assert.equal(disambiguated.status, "matched");
    assert.equal(disambiguated.user.id, "user-natan");

    const anotherActiveNatan = makeUser({
      id: "user-natan-2",
      name: "Natan Costa",
      email: "natan.costa@genesisracing.com",
      isActive: true,
    });
    const ambiguous = selectTargetNatanUser([natan, anotherActiveNatan]);
    assert.equal(ambiguous.status, "ambiguous");
    assert.equal(ambiguous.matches.length, 2);

    const notFound = selectTargetNatanUser([jonathan]);
    assert.equal(notFound.status, "not_found");
  });

  it("atualiza apenas o deliveryGroup do Natan para PIT_DISPLAY (Design)", async () => {
    const natan = makeUser({ deliveryGroup: null });
    const other = makeUser({
      id: "user-other",
      name: "Jonathan Lima",
      deliveryGroup: DeliveryGroup.MARKETING_SPONSOR,
    });
    const updatedCalls: Array<{ userId: string; deliveryGroup: DeliveryGroup }> =
      [];

    const repository: AssignNatanRepository = {
      findCandidateUsers: async () => [other, natan],
      updateUserDeliveryGroup: async (userId, deliveryGroup) => {
        updatedCalls.push({ userId, deliveryGroup });
        return { ...natan, id: userId, deliveryGroup };
      },
    };

    const outcome = await assignNatanToDesign(repository);
    assert.equal(outcome.status, "updated");
    assert.equal(outcome.targetGroup, DESIGN_DELIVERY_GROUP);
    assert.equal(outcome.previousGroup, null);
    assert.equal(outcome.user.deliveryGroup, DeliveryGroup.PIT_DISPLAY);
    assert.deepEqual(updatedCalls, [
      { userId: "user-natan", deliveryGroup: DeliveryGroup.PIT_DISPLAY },
    ]);
  });

  it("é idempotente e não executa update quando Natan já está em PIT_DISPLAY", async () => {
    const natan = makeUser({ deliveryGroup: DeliveryGroup.PIT_DISPLAY });
    let updateCount = 0;

    const repository: AssignNatanRepository = {
      findCandidateUsers: async () => [natan],
      updateUserDeliveryGroup: async () => {
        updateCount += 1;
        return natan;
      },
    };

    const outcome = await assignNatanToDesign(repository);
    assert.equal(outcome.status, "already_assigned");
    assert.equal(outcome.targetGroup, DeliveryGroup.PIT_DISPLAY);
    assert.equal(updateCount, 0);
  });

  it("não altera nenhum registro quando Natan não existe ou há ambiguidade", async () => {
    let updateCount = 0;
    const baseUpdate: AssignNatanRepository["updateUserDeliveryGroup"] = async (
      userId,
      deliveryGroup
    ) => {
      updateCount += 1;
      return makeUser({ id: userId, deliveryGroup });
    };

    const notFoundOutcome = await assignNatanToDesign({
      findCandidateUsers: async () => [],
      updateUserDeliveryGroup: baseUpdate,
    });
    assert.equal(notFoundOutcome.status, "not_found");
    assert.equal(updateCount, 0);

    const ambiguousOutcome = await assignNatanToDesign({
      findCandidateUsers: async () => [
        makeUser({ id: "u1", name: "Natan A" }),
        makeUser({ id: "u2", name: "Natan B" }),
      ],
      updateUserDeliveryGroup: baseUpdate,
    });
    assert.equal(ambiguousOutcome.status, "ambiguous");
    assert.equal(updateCount, 0);
  });
});
