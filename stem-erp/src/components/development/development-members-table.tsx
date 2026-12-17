"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FileDown,
  Loader2,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import {
  DEVELOPMENT_LEVEL_META,
  DEVELOPMENT_LEVEL_ORDER,
} from "@/lib/member-development";
import type {
  DevelopmentLevelKey,
  MemberDevelopmentSummaryDTO,
} from "@/types/member-development";
import { levelBadgeStyles } from "./development-styles";

export interface DevelopmentMembersTableProps {
  members: MemberDevelopmentSummaryDTO[];
  totalFiltered: number;
  currentPage: number;
  totalPages: number;
  startRow: number;
  endRow: number;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  levelFilter: DevelopmentLevelKey | "ALL";
  onLevelFilterChange: (value: DevelopmentLevelKey | "ALL") => void;
  sectorFilter: string;
  onSectorFilterChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onSelectMember: (member: MemberDevelopmentSummaryDTO) => void;
  onCreateGoalForMember: (
    memberId: string,
    level: DevelopmentLevelKey
  ) => void;
  onExportMemberPdf?: (member: MemberDevelopmentSummaryDTO) => void;
  exportingMemberId?: string | null;
  canManage: boolean;
}

export function DevelopmentMembersTable({
  members,
  totalFiltered,
  currentPage,
  totalPages,
  startRow,
  endRow,
  searchTerm,
  onSearchTermChange,
  levelFilter,
  onLevelFilterChange,
  sectorFilter,
  onSectorFilterChange,
  onPageChange,
  onSelectMember,
  onCreateGoalForMember,
  onExportMemberPdf,
  exportingMemberId,
  canManage,
}: DevelopmentMembersTableProps) {
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  return (
    <Card className="rounded-2xl border border-border bg-card shadow-2xs">
      <CardHeader className="flex flex-col gap-3 p-4 sm:p-6 border-b border-border lg:flex-row lg:items-center lg:justify-between">
        <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
          <Users className="h-5 w-5 text-primary shrink-0" />
          <span>Evolução dos Integrantes</span>
        </CardTitle>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              placeholder="Buscar integrante..."
              aria-label="Buscar integrante por nome, e-mail ou cargo"
              className="pl-9 h-9 text-xs sm:text-sm"
            />
          </div>

          <Select
            value={levelFilter}
            onValueChange={(value) =>
              onLevelFilterChange(value as DevelopmentLevelKey | "ALL")
            }
          >
            <SelectTrigger
              className="h-9 w-full sm:w-44 text-xs sm:text-sm"
              aria-label="Filtrar por nível"
            >
              <SelectValue placeholder="Todos os níveis" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os níveis</SelectItem>
              {DEVELOPMENT_LEVEL_ORDER.map((level) => (
                <SelectItem key={level} value={level}>
                  {DEVELOPMENT_LEVEL_META[level].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sectorFilter} onValueChange={onSectorFilterChange}>
            <SelectTrigger
              className="h-9 w-full sm:w-48 text-xs sm:text-sm"
              aria-label="Filtrar por setor"
            >
              <SelectValue placeholder="Todos os setores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os setores</SelectItem>
              {Object.entries(DELIVERY_GROUP_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {totalFiltered === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-foreground">
              Nenhum integrante encontrado
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-sm">
              Ajuste os filtros de busca, nível ou setor para visualizar os
              integrantes da equipe.
            </p>
          </div>
        ) : (
          <>
            {/* Tabela Desktop */}
            <div className="hidden lg:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[260px]">Integrante</TableHead>
                    <TableHead className="w-[180px]">Setor</TableHead>
                    <TableHead className="w-[150px]">Nível Atual</TableHead>
                    <TableHead className="w-[220px]">
                      Progresso no Nível
                    </TableHead>
                    <TableHead className="w-[140px]">Metas / Tarefas</TableHead>
                    <TableHead className="text-right w-[80px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow
                      key={member.memberId}
                      className="hover:bg-muted/40 transition-colors"
                    >
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => onSelectMember(member)}
                          className="text-left group min-w-0 block w-full cursor-pointer"
                        >
                          <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                            {member.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {member.jobTitle || member.email}
                          </p>
                        </button>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {member.deliveryGroup
                          ? DELIVERY_GROUP_LABELS[member.deliveryGroup]
                          : "—"}
                      </TableCell>

                      <TableCell>
                        <span
                          className={levelBadgeStyles({
                            level: member.currentLevel,
                          })}
                        >
                          {member.currentLevelLabel}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">
                              {member.currentLevelProgressPercent}%
                            </span>
                            <span className="text-muted-foreground">
                              {member.currentLevelCompletedTasks}/
                              {member.currentLevelTotalTasks} tarefas
                            </span>
                          </div>
                          <Progress
                            value={member.currentLevelProgressPercent}
                            className="h-2"
                          />
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {member.totalGoals}
                        </span>{" "}
                        {member.totalGoals === 1 ? "meta" : "metas"} ·{" "}
                        {member.completedTasks}/{member.totalTasks}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                                aria-label={`Ações para ${member.name}`}
                              >
                                <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuItem
                                onClick={() => onSelectMember(member)}
                                className="cursor-pointer gap-2 text-xs font-medium"
                              >
                                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Abrir Trilha</span>
                              </DropdownMenuItem>
                              {onExportMemberPdf && (
                                <DropdownMenuItem
                                  disabled={exportingMemberId === member.memberId}
                                  onClick={() => onExportMemberPdf(member)}
                                  className="cursor-pointer gap-2 text-xs font-medium"
                                >
                                  {exportingMemberId === member.memberId ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                  ) : (
                                    <FileDown className="h-3.5 w-3.5 text-muted-foreground" />
                                  )}
                                  <span>Exportar PDF</span>
                                </DropdownMenuItem>
                              )}
                              {canManage && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    onCreateGoalForMember(
                                      member.memberId,
                                      member.currentLevel
                                    )
                                  }
                                  className="cursor-pointer gap-2 text-xs font-medium"
                                >
                                  <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span>Nova Meta</span>
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Cards Mobile */}
            <div className="block lg:hidden divide-y divide-border">
              {members.map((member) => (
                <div key={member.memberId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectMember(member)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="font-semibold text-sm text-foreground truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {member.deliveryGroup
                          ? DELIVERY_GROUP_LABELS[member.deliveryGroup]
                          : member.email}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={levelBadgeStyles({
                          level: member.currentLevel,
                        })}
                      >
                        {member.currentLevelLabel}
                      </span>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
                            aria-label={`Ações para ${member.name}`}
                          >
                            <Settings className="h-4 w-4 text-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => onSelectMember(member)}
                            className="cursor-pointer gap-2 text-xs font-medium"
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Abrir Trilha</span>
                          </DropdownMenuItem>
                          {onExportMemberPdf && (
                            <DropdownMenuItem
                              disabled={exportingMemberId === member.memberId}
                              onClick={() => onExportMemberPdf(member)}
                              className="cursor-pointer gap-2 text-xs font-medium"
                            >
                              {exportingMemberId === member.memberId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                              ) : (
                                <FileDown className="h-3.5 w-3.5 text-muted-foreground" />
                              )}
                              <span>Exportar PDF</span>
                            </DropdownMenuItem>
                          )}
                          {canManage && (
                            <DropdownMenuItem
                              onClick={() =>
                                onCreateGoalForMember(
                                  member.memberId,
                                  member.currentLevel
                                )
                              }
                              className="cursor-pointer gap-2 text-xs font-medium"
                            >
                              <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Nova Meta</span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        Progresso: {member.currentLevelProgressPercent}%
                      </span>
                      <span className="text-muted-foreground">
                        {member.currentLevelCompletedTasks}/
                        {member.currentLevelTotalTasks} tarefas
                      </span>
                    </div>
                    <Progress
                      value={member.currentLevelProgressPercent}
                      className="h-2"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Rodapé Padrão Universal de Paginação (Fixa em 10) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-border">
              <p className="text-xs sm:text-sm font-medium text-muted-foreground text-center sm:text-left">
                Mostrando {startRow}-{endRow} de {totalFiltered} integrantes
              </p>

              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">
                  Página {currentPage} de {Math.max(1, totalPages)}
                </span>
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
                  <button
                    type="button"
                    onClick={() => onPageChange(1)}
                    disabled={!canPrev}
                    aria-label="Primeira página"
                    title="Primeira página"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={!canPrev}
                    aria-label="Página anterior"
                    title="Página anterior"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={!canNext}
                    aria-label="Próxima página"
                    title="Próxima página"
                    className="flex h-8 w-8 items-center justify-center border-r border-border text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPageChange(totalPages)}
                    disabled={!canNext}
                    aria-label="Última página"
                    title="Última página"
                    className="flex h-8 w-8 items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
