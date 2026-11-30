"use client";

import { ClipboardCheck, Plus, Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { EvaluationCriterionItem } from "@/types/project-charter";
import { charterSectionStyles } from "./project-charter-styles";

interface CharterEvaluationTableProps {
  items: EvaluationCriterionItem[];
  isReadOnly: boolean;
  onAdd: () => void;
  onUpdate: (
    id: string,
    field: keyof Omit<EvaluationCriterionItem, "id">,
    value: string
  ) => void;
  onRemove: (id: string) => void;
}

const styles = charterSectionStyles();

export function CharterEvaluationTable({
  items,
  isReadOnly,
  onAdd,
  onUpdate,
  onRemove,
}: CharterEvaluationTableProps) {
  return (
    <section className={styles.card()} aria-labelledby="charter-section-5">
      <div className={styles.header()}>
        <div className={styles.titleGroup()}>
          <span className={styles.sectionIndex()}>5</span>
          <ClipboardCheck
            className="h-4 w-4 text-primary shrink-0"
            aria-hidden="true"
          />
          <h2 id="charter-section-5" className={styles.title()}>
            Critérios de Avaliação
          </h2>
        </div>

        {!isReadOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            className="w-full sm:w-auto gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Adicionar critério</span>
          </Button>
        )}
      </div>

      <div className={styles.body()}>
        {items.length === 0 ? (
          <div className={styles.emptyState()}>
            Nenhum critério de avaliação cadastrado.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="min-w-[180px] text-xs font-semibold">
                    Critério de Aceitação
                  </TableHead>
                  <TableHead className="min-w-[240px] text-xs font-semibold">
                    Testes e Avaliação
                  </TableHead>
                  <TableHead className="min-w-[170px] text-xs font-semibold">
                    Prazo de Entrega
                  </TableHead>
                  <TableHead className="min-w-[180px] text-xs font-semibold">
                    Departamento Responsável
                  </TableHead>
                  <TableHead className="min-w-[180px] text-xs font-semibold">
                    Revisão, Aprovação e Aceitação
                  </TableHead>
                  {!isReadOnly && (
                    <TableHead className="w-14 text-right text-xs font-semibold">
                      Ações
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((row, idx) => (
                  <TableRow key={row.id} className="align-top">
                    <TableCell>
                      <Input
                        value={row.acceptanceCriteria}
                        disabled={isReadOnly}
                        onChange={(e) =>
                          onUpdate(row.id, "acceptanceCriteria", e.target.value)
                        }
                        aria-label={`Critério de aceitação da linha ${idx + 1}`}
                        placeholder="Ex: Technical Compliance..."
                        className="bg-card text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Textarea
                        rows={2}
                        value={row.testingAndEvaluation}
                        disabled={isReadOnly}
                        onChange={(e) =>
                          onUpdate(
                            row.id,
                            "testingAndEvaluation",
                            e.target.value
                          )
                        }
                        aria-label={`Testes e avaliação da linha ${idx + 1}`}
                        placeholder="Como será avaliado..."
                        className="bg-card text-xs min-h-[60px]"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={row.deliveryDate}
                        disabled={isReadOnly}
                        onChange={(e) =>
                          onUpdate(row.id, "deliveryDate", e.target.value)
                        }
                        aria-label={`Prazo de entrega da linha ${idx + 1}`}
                        placeholder="Ex: 3 semanas antes..."
                        className="bg-card text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={row.responsibleDepartment}
                        disabled={isReadOnly}
                        onChange={(e) =>
                          onUpdate(
                            row.id,
                            "responsibleDepartment",
                            e.target.value
                          )
                        }
                        aria-label={`Departamento responsável da linha ${idx + 1}`}
                        placeholder="Ex: Engenharia / Marketing"
                        className="bg-card text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={row.reviewApprovalAndAcceptance}
                        disabled={isReadOnly}
                        onChange={(e) =>
                          onUpdate(
                            row.id,
                            "reviewApprovalAndAcceptance",
                            e.target.value
                          )
                        }
                        aria-label={`Revisão e aprovação da linha ${idx + 1}`}
                        placeholder="Ex: Técnico e Gestor"
                        className="bg-card text-xs"
                      />
                    </TableCell>
                    {!isReadOnly && (
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                              aria-label={`Ações para critério ${idx + 1}`}
                            >
                              <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem
                              onClick={() => onRemove(row.id)}
                              className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remover linha</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </section>
  );
}
