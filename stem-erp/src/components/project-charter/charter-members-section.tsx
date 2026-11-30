"use client";

import { Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProjectCharterMemberDTO } from "@/types/project-charter";
import { charterSectionStyles } from "./project-charter-styles";

interface CharterMembersSectionProps {
  members: ProjectCharterMemberDTO[];
  responsibilities: Record<string, string>;
  isReadOnly: boolean;
  onChangeResponsibility: (memberId: string, value: string) => void;
}

const styles = charterSectionStyles();

export function CharterMembersSection({
  members,
  responsibilities,
  isReadOnly,
  onChangeResponsibility,
}: CharterMembersSectionProps) {
  return (
    <section className={styles.card()} aria-labelledby="charter-section-1">
      <div className={styles.header()}>
        <div className={styles.titleGroup()}>
          <span className={styles.sectionIndex()}>1</span>
          <Users className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <h2 id="charter-section-1" className={styles.title()}>
            Integrantes e Suas Funções
          </h2>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {members.length} {members.length === 1 ? "membro" : "membros"}
        </span>
      </div>

      <div className={styles.body()}>
        {members.length === 0 ? (
          <div className={styles.emptyState()}>
            Nenhum integrante ativo cadastrado nesta equipe.
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member) => {
              const inputId = `member-responsibility-${member.id}`;
              return (
                <div
                  key={member.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-xl border border-border bg-background/40 p-3.5 items-end"
                >
                  <div className="md:col-span-4 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {member.roleLabel}
                    </p>
                  </div>

                  <div className="md:col-span-8 flex flex-col justify-between space-y-1.5">
                    <Label
                      htmlFor={inputId}
                      className="text-xs font-semibold leading-tight min-h-[1.25rem] flex items-end text-muted-foreground"
                    >
                      Responsabilidades no projeto
                    </Label>
                    <div className="mt-auto">
                      <Input
                        id={inputId}
                        value={responsibilities[member.id] ?? ""}
                        disabled={isReadOnly}
                        onChange={(event) =>
                          onChangeResponsibility(member.id, event.target.value)
                        }
                        placeholder="Descreva as responsabilidades deste integrante..."
                        className="bg-card"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
