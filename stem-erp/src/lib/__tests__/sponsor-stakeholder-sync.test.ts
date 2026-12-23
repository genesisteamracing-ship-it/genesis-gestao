import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractStakeholderCompanyOptions,
  formatSuggestedContactName,
} from "../sponsor-stakeholder-sync";
import type { SponsorDTO, SponsorStakeholderOptionDTO } from "@/types/financial";

describe("Sincronização Empresas ROI x Stakeholders da Matriz de Comunicação", () => {
  it("deve extrair empresas únicas, deduplicar por nome case-insensitive e priorizar as ainda não cadastradas no ROI", () => {
    const stakeholders: SponsorStakeholderOptionDTO[] = [
      {
        id: "st-1",
        name: "Carlos Mendes",
        organization: "Bosch",
        roleOrJobTitle: "Diretor de Marketing",
        sponsorId: null,
      },
      {
        id: "st-2",
        name: "Ana Costa",
        organization: "bosch",
        roleOrJobTitle: "Analista",
        sponsorId: null,
      },
      {
        id: "st-3",
        name: "SENAI",
        organization: "SENAI",
        roleOrJobTitle: null,
        sponsorId: "sp-1",
      },
      {
        id: "st-4",
        name: "Metalúrgica Alpha",
        organization: null,
        roleOrJobTitle: "Parceiro CNC",
        sponsorId: null,
      },
    ];

    const existingSponsors: Pick<SponsorDTO, "id" | "name">[] = [
      { id: "sp-1", name: "SENAI" },
    ];

    const result = extractStakeholderCompanyOptions(
      stakeholders,
      existingSponsors
    );

    assert.equal(result.length, 3);
    // Ainda não cadastradas no ROI vêm primeiro, em ordem alfabética
    assert.equal(result[0].companyName, "Bosch");
    assert.equal(result[0].isRegisteredInRoi, false);
    assert.equal(result[0].contactName, "Carlos Mendes (Diretor de Marketing)");

    assert.equal(result[1].companyName, "Metalúrgica Alpha");
    assert.equal(result[1].isRegisteredInRoi, false);
    assert.equal(result[1].contactName, "Metalúrgica Alpha (Parceiro CNC)");

    // Já cadastrada no ROI fica por último
    assert.equal(result[2].companyName, "SENAI");
    assert.equal(result[2].isRegisteredInRoi, true);
    assert.equal(result[2].contactName, null);
  });

  it("deve formatar o contato sugerido sem repetir o nome da própria organização", () => {
    assert.equal(
      formatSuggestedContactName({
        name: "Bosch",
        organization: "Bosch",
        roleOrJobTitle: "Patrocinador Master",
      }),
      "Patrocinador Master"
    );

    assert.equal(
      formatSuggestedContactName({
        name: "Bosch",
        organization: "Bosch",
        roleOrJobTitle: null,
      }),
      null
    );
  });
});
