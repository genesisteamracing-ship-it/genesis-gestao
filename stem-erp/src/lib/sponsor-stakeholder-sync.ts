import type { SponsorDTO, SponsorStakeholderOptionDTO } from "@/types/financial";

export interface StakeholderCompanyOption {
  key: string;
  companyName: string;
  contactName: string | null;
  stakeholderId: string;
  isRegisteredInRoi: boolean;
}

export function normalizeCompanyName(value: string): string {
  return value.trim().toLocaleLowerCase("pt-BR");
}

export function formatSuggestedContactName(
  stakeholder: Pick<
    SponsorStakeholderOptionDTO,
    "name" | "organization" | "roleOrJobTitle"
  >
): string | null {
  const org = stakeholder.organization?.trim() || "";
  const personName = stakeholder.name.trim();
  const role = stakeholder.roleOrJobTitle?.trim() || "";

  if (!personName) return null;
  if (org && normalizeCompanyName(org) === normalizeCompanyName(personName)) {
    return role || null;
  }

  return role ? `${personName} (${role})` : personName;
}

/**
 * Consolida empresas únicas cadastradas como Stakeholders na Matriz de Comunicação
 * e identifica quais já estão registradas no módulo de ROI.
 */
export function extractStakeholderCompanyOptions(
  stakeholders: SponsorStakeholderOptionDTO[],
  existingSponsors: Pick<SponsorDTO, "id" | "name">[] = []
): StakeholderCompanyOption[] {
  const existingSponsorNames = new Set(
    existingSponsors.map((sponsor) => normalizeCompanyName(sponsor.name))
  );
  const existingSponsorIds = new Set(existingSponsors.map((sponsor) => sponsor.id));

  const companiesByKey = new Map<string, StakeholderCompanyOption>();

  for (const stakeholder of stakeholders) {
    const rawCompany =
      stakeholder.organization?.trim() || stakeholder.name.trim();
    if (!rawCompany) continue;

    const key = normalizeCompanyName(rawCompany);
    const suggestedContact = formatSuggestedContactName(stakeholder);
    const isRegisteredInRoi =
      existingSponsorNames.has(key) ||
      Boolean(
        stakeholder.sponsorId && existingSponsorIds.has(stakeholder.sponsorId)
      );

    const existing = companiesByKey.get(key);
    if (!existing) {
      companiesByKey.set(key, {
        key,
        companyName: rawCompany,
        contactName: suggestedContact,
        stakeholderId: stakeholder.id,
        isRegisteredInRoi,
      });
      continue;
    }

    companiesByKey.set(key, {
      ...existing,
      contactName: existing.contactName || suggestedContact,
      isRegisteredInRoi: existing.isRegisteredInRoi || isRegisteredInRoi,
    });
  }

  return Array.from(companiesByKey.values()).sort((a, b) => {
    if (a.isRegisteredInRoi !== b.isRegisteredInRoi) {
      return a.isRegisteredInRoi ? 1 : -1;
    }
    return a.companyName.localeCompare(b.companyName, "pt-BR");
  });
}
