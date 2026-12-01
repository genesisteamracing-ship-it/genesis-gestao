"use client";

import {
  MessageSquareText,
  PenLine,
  ShieldAlert,
  Users,
  Wallet,
} from "lucide-react";
import { formatCurrencyBRL } from "@/lib/financial-statement-pdf-layout";
import type { StakeholderWithRelations } from "@/types/communication";
import type { BudgetResourceDTO } from "@/types/financial";
import type { ProjectCharterMemberDTO } from "@/types/project-charter";
import type { RiskItemDTO } from "@/types/risks";
import {
  charterIntegratedCardStyles,
  charterSectionStyles,
} from "./project-charter-styles";

interface CharterIntegratedPreviewProps {
  risks: RiskItemDTO[];
  stakeholders: StakeholderWithRelations[];
  budgetResources: BudgetResourceDTO[];
  members: ProjectCharterMemberDTO[];
}

const sectionStyles = charterSectionStyles();
const integratedStyles = charterIntegratedCardStyles();

export function CharterIntegratedPreview({
  risks,
  stakeholders,
  budgetResources,
  members,
}: CharterIntegratedPreviewProps) {
  const totalBudgetCents = budgetResources.reduce(
    (sum, item) => sum + item.plannedAmountCents,
    0
  );
  const communicationCount = stakeholders.reduce(
    (sum, s) => sum + Math.max(1, s.plans.length),
    0
  );

  return (
    <div className="space-y-4">
      <div className={integratedStyles.grid()}>
        {/* Seção 8: Risks */}
        <section className={sectionStyles.card()} aria-labelledby="charter-section-8">
          <div className={sectionStyles.header()}>
            <div className={sectionStyles.titleGroup()}>
              <span className={sectionStyles.sectionIndex()}>8</span>
              <ShieldAlert className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <h2 id="charter-section-8" className={sectionStyles.title()}>
                Riscos
              </h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {risks.length} {risks.length === 1 ? "registro" : "registros"}
            </span>
          </div>
          <div className={sectionStyles.body()}>
            {risks.length === 0 ? (
              <div className={sectionStyles.emptyState()}>
                Nenhum risco cadastrado para esta equipe.
              </div>
            ) : (
              <div className={integratedStyles.rowList()}>
                {risks.slice(0, 4).map((risk) => (
                  <div key={risk.id} className={integratedStyles.rowItem()}>
                    <span className="font-medium text-foreground truncate">
                      {risk.title}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {risk.priorityLevel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Seção 9: Stakeholders */}
        <section className={sectionStyles.card()} aria-labelledby="charter-section-9">
          <div className={sectionStyles.header()}>
            <div className={sectionStyles.titleGroup()}>
              <span className={sectionStyles.sectionIndex()}>9</span>
              <Users className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <h2 id="charter-section-9" className={sectionStyles.title()}>
                Stakeholders
              </h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {stakeholders.length} {stakeholders.length === 1 ? "registro" : "registros"}
            </span>
          </div>
          <div className={sectionStyles.body()}>
            {stakeholders.length === 0 ? (
              <div className={sectionStyles.emptyState()}>
                Nenhum stakeholder cadastrado para esta equipe.
              </div>
            ) : (
              <div className={integratedStyles.rowList()}>
                {stakeholders.slice(0, 4).map((s) => (
                  <div key={s.id} className={integratedStyles.rowItem()}>
                    <span className="font-medium text-foreground truncate">
                      {s.name}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {s.organization || s.group}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Seção 10: Communication Plan */}
        <section className={sectionStyles.card()} aria-labelledby="charter-section-10">
          <div className={sectionStyles.header()}>
            <div className={sectionStyles.titleGroup()}>
              <span className={sectionStyles.sectionIndex()}>10</span>
              <MessageSquareText className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <h2 id="charter-section-10" className={sectionStyles.title()}>
                Plano de Comunicação
              </h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {stakeholders.length === 0 ? 0 : communicationCount} entradas
            </span>
          </div>
          <div className={sectionStyles.body()}>
            {stakeholders.length === 0 ? (
              <div className={sectionStyles.emptyState()}>
                Nenhum plano de comunicação cadastrado.
              </div>
            ) : (
              <div className={integratedStyles.rowList()}>
                {stakeholders.slice(0, 4).map((s) => (
                  <div key={s.id} className={integratedStyles.rowItem()}>
                    <span className="font-medium text-foreground truncate">
                      {s.name}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {s.plans[0]?.channel ?? s.group}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Seção 12: Budget */}
        <section className={sectionStyles.card()} aria-labelledby="charter-section-12">
          <div className={sectionStyles.header()}>
            <div className={sectionStyles.titleGroup()}>
              <span className={sectionStyles.sectionIndex()}>12</span>
              <Wallet className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <h2 id="charter-section-12" className={sectionStyles.title()}>
                Orçamento
              </h2>
            </div>
            <span className="text-xs font-semibold text-foreground">
              {formatCurrencyBRL(totalBudgetCents)}
            </span>
          </div>
          <div className={sectionStyles.body()}>
            {budgetResources.length === 0 ? (
              <div className={sectionStyles.emptyState()}>
                Nenhum item de planejamento orçamentário cadastrado.
              </div>
            ) : (
              <div className={integratedStyles.rowList()}>
                {budgetResources.slice(0, 4).map((item) => (
                  <div key={item.id} className={integratedStyles.rowItem()}>
                    <span className="font-medium text-foreground truncate">
                      {item.resourceName}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground shrink-0">
                      {formatCurrencyBRL(item.plannedAmountCents)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Seção 13: Signatures and Approval */}
      <section className={sectionStyles.card()} aria-labelledby="charter-section-13">
        <div className={sectionStyles.header()}>
          <div className={sectionStyles.titleGroup()}>
            <span className={sectionStyles.sectionIndex()}>13</span>
            <PenLine className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <h2 id="charter-section-13" className={sectionStyles.title()}>
              Assinaturas e Aprovação
            </h2>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {members.length} {members.length === 1 ? "assinante" : "assinantes"}
          </span>
        </div>
        <div className={sectionStyles.body()}>
          {members.length === 0 ? (
            <div className={sectionStyles.emptyState()}>
              Nenhum integrante ativo cadastrado nesta equipe.
            </div>
          ) : (
            <div className={integratedStyles.signatureGrid()}>
              {members.map((member) => (
                <div key={member.id} className={integratedStyles.signatureBox()}>
                  <div className={integratedStyles.signatureLine()} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {member.roleLabel}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
