# Tasks: Presença nos Treinos — Faltas Justificadas e Filtro Mensal

**Input**: Design documents from `/specs/010-presenca-faltas-justificadas/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/attendance-justified-absences.md`, `quickstart.md`

**Tests**: Incluídos conforme Constituição do projeto (Princípio IV — Testes Automatizados Obrigatórios).

**Organization**: Tarefas agrupadas por User Story (`US1` a `US4`) para permitir entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Caminhos relativos à raiz do repositório (`stem-erp/...`)

---

## Phase 1: Setup & Banco de Dados Seguro (Zero Reset)

**Purpose**: Preparar a extensão aditiva do banco de dados respeitando estritamente o Guardrail de Zero Reset (Regra 12 da Constituição).

- [X] T001 Executar backup pré-migração (`npm run db:backup` em `stem-erp/`) antes de alterar o schema Prisma
- [X] T002 Adicionar enum `TrainingAttendanceStatus` (`PRESENT`, `JUSTIFIED_ABSENCE`) e campos aditivos `status` (`@default(PRESENT)`), `justifiedById` (`String?`, FK → `User.id`, `onDelete: SetNull`), `justifiedAt` (`DateTime?`) e relação inversa `justifiedAttendances` em `stem-erp/prisma/schema.prisma`
- [X] T003 Aplicar migração aditiva segura (`npm run db:safe-push` em `stem-erp/`) e regenerar o Prisma Client (`npx prisma generate`)

---

## Phase 2: Foundational (Tipos, Validações e Motor Base)

**Purpose**: Contratos de dados, schemas Zod e suporte ao novo status no snapshot e no motor analítico — pré-requisito para todas as User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes desta fase estar concluída.

- [X] T004 [P] Atualizar `OfficeAttendanceDTO` com `status: "PRESENT" | "JUSTIFIED_ABSENCE"`, `justifiedByName: string | null` e `justifiedAt: string | null` em `stem-erp/src/types/office.ts`
- [X] T005 [P] Expandir `AttendanceStatus` (`"PRESENT" | "JUSTIFIED_ABSENCE" | "ABSENT"`), adicionar `AttendanceMonthOptionDTO` e campos de faltas justificadas (`justifiedAbsences`, `justifiedAbsencesCount`, `totalJustifiedAbsences`, `latestTrainingJustifiedAbsences`, `justifiedByName`, `justifiedAt`) em `stem-erp/src/types/attendance.ts`
- [X] T006 [P] Adicionar schemas Zod `upsertJustifiedAbsenceSchema` (`userId` non-empty, `date` YYYY-MM-DD válida, `notes` opcional trim máx. 300 chars) e `removeJustifiedAbsenceSchema` (`userId`, `date`) em `stem-erp/src/lib/validations/attendance.ts`
- [X] T007 Atualizar `getOfficeSnapshotService` (incluindo `status`, `justifiedBy.name`, `justifiedAt`) e `markTrainingAttendanceService` (promovendo `JUSTIFIED_ABSENCE` para `PRESENT` ao marcar presença no dia) em `stem-erp/src/services/office-service.ts`
- [X] T008 Atualizar `buildTrainingAttendanceAnalytics` em `stem-erp/src/lib/training-attendance.ts` para contabilizar `JUSTIFIED_ABSENCE` separadamente de `ABSENT` e aplicar a fórmula neutra da taxa de frequência (`Presenças / (Total de Treinos - Faltas Justificadas)`, com fallback `100%` quando todos os treinos forem justificados e `0%` quando não houver treinos)

**Checkpoint**: Base de dados, tipos, validações e motor analítico prontos para receber as histórias de usuário.

---

## Phase 3: User Story 1 - Registrar e Gerenciar Faltas Justificadas por Gestor ou Admin (Priority: P1) 🎯 MVP

**Goal**: Permitir que Gestores, Admins e SuperAdmins registrem, editem o motivo e removam faltas justificadas para integrantes da equipe em datas de treino válidas.

**Independent Test**: Autenticado como Gestor/Admin/SuperAdmin em `/presenca`, registrar uma falta justificada para um aluno ausente, editar o motivo e depois remover a justificativa, confirmando persistência e atualização imediata na tela.

### Implementation for User Story 1

- [X] T009 [US1] Implementar `upsertJustifiedAbsenceService` e `removeJustifiedAbsenceService` com validação de multitenancy (`teamId`), verificação de data de treino válida, bloqueio de conflito quando `status === "PRESENT"` e gravação de `justifiedById` + `justifiedAt` em `stem-erp/src/services/attendance-service.ts`
- [X] T010 [US1] Criar Server Actions `upsertJustifiedAbsenceAction` e `removeJustifiedAbsenceAction` com validação Zod (`safeParse`) e `revalidatePath("/presenca")` / `revalidatePath("/office")` em `stem-erp/src/actions/attendance-actions.ts`
- [X] T011 [P] [US1] Criar modal responsivo `JustifiedAbsenceDialog` (usando `Dialog` do shadcn/ui, labels niveladas na grid conforme Regra 13, campos de integrante, data do treino e motivo opcional, além de botão de remover justificativa no modo edição) em `stem-erp/src/components/attendance/justified-absence-dialog.tsx`
- [X] T012 [US1] Adicionar estado de abertura/edição do modal e handlers de mutação (`handleUpsertJustifiedAbsence`, `handleRemoveJustifiedAbsence`) em `stem-erp/src/components/attendance/use-attendance-view.ts`
- [X] T013 [US1] Integrar botão `+ Justificar Falta`, `JustifiedAbsenceDialog` e feedback de sucesso/erro em `stem-erp/src/components/attendance/training-attendance-view.tsx`
- [X] T014 [US1] Adicionar opções "Justificar falta" (para ausentes) e "Editar justificativa" / "Remover justificativa" (para faltas justificadas) no menu de engrenagem (`Settings` + `DropdownMenu`) da tabela diária em `stem-erp/src/components/attendance/attendance-daily-table.tsx`

**Checkpoint**: User Story 1 funcional ponta a ponta (MVP entregável).

---

## Phase 4: User Story 2 - Controle de Acesso Restrito para Faltas Justificadas (Priority: P1)

**Goal**: Garantir que apenas Gestores, Admins e SuperAdmins possam visualizar controles e executar mutações de faltas justificadas, bloqueando integrantes comuns e auditores na UI e no servidor.

**Independent Test**: Validar com testes unitários e de componente que `SUPER_ADMIN`, `FINANCE_MANAGER`, setor `PROJECT_MANAGEMENT` e cargos de gestor/diretor/coordenador recebem permissão, enquanto `TEAM_LEAD` comum e `AUDITOR` não veem ações na UI e têm requisições rejeitadas no servidor.

### Implementation & Tests for User Story 2

- [X] T015 [US2] Exportar função `canManageJustifiedAbsences(user)` em `stem-erp/src/lib/attendance-permissions.ts` e aplicá-la como guarda obrigatória em `stem-erp/src/services/attendance-service.ts`
- [X] T016 [US2] Calcular `canManageJustifiedAbsences(user)` no Server Component e repassar como prop para `TrainingAttendanceView` em `stem-erp/src/app/presenca/page.tsx`
- [X] T017 [US2] Condicionar renderização do botão `+ Justificar Falta` e das ações de justificativa no menu de engrenagem ao flag `canManageJustifiedAbsences` em `stem-erp/src/components/attendance/training-attendance-view.tsx` e `stem-erp/src/components/attendance/attendance-daily-table.tsx`
- [X] T018 [P] [US2] Adicionar testes unitários cobrindo todos os perfis (`SUPER_ADMIN`, `FINANCE_MANAGER`, `PROJECT_MANAGEMENT`, cargo gestor, `TEAM_LEAD` comum e `AUDITOR`) para `canManageJustifiedAbsences` em `stem-erp/src/lib/__tests__/attendance-permissions.test.ts`

**Checkpoint**: Controle de acesso validado tanto no servidor quanto na interface.

---

## Phase 5: User Story 3 - Exibição de Faltas Justificadas em Amarelo nos Gráficos e Relatórios (Priority: P1)

**Goal**: Destacar faltas justificadas na cor amarela semântica (`var(--warning)`) nos gráficos de presença, KPIs, tabelas e relatórios individuais PDF/CSV.

**Independent Test**: Renderizar o painel com presenças, faltas injustificadas e faltas justificadas e confirmar que a série `Faltas Justificadas` aparece em `var(--warning)` nos gráficos "Presenças e Faltas por Treino", "Frequência por Integrante" e "Proporção Geral", além dos badges amarelos nas tabelas e contagens nos relatórios.

### Implementation & Tests for User Story 3

- [X] T019 [P] [US3] Adicionar variante semântica `JUSTIFIED_ABSENCE` (`bg-warning/15 text-warning border-warning/30`) em `stem-erp/src/components/attendance/attendance-styles.ts`
- [X] T020 [US3] Adicionar série `Faltas Justificadas` com cor `var(--warning)` nos gráficos "Presenças e Faltas por Treino", "Frequência por Integrante" e "Proporção Geral" em `stem-erp/src/components/attendance/attendance-charts.tsx`
- [X] T021 [P] [US3] Atualizar KPIs (`stem-erp/src/components/attendance/attendance-kpis.tsx`), tabela de integrantes (`stem-erp/src/components/attendance/attendance-members-table.tsx`) e badge/motivo na tabela diária (`stem-erp/src/components/attendance/attendance-daily-table.tsx`) para exibir faltas justificadas em amarelo separadas de faltas injustificadas
- [X] T022 [P] [US3] Incluir contagem e status de "Falta Justificada" no modal de relatório individual (`stem-erp/src/components/attendance/individual-attendance-report-dialog.tsx`) e na exportação PDF/CSV (`stem-erp/src/lib/attendance-pdf-layout.ts` e `stem-erp/src/lib/attendance-pdf-export.ts`)
- [X] T023 [P] [US3] Adicionar testes unitários para cálculo neutro da taxa de frequência e contagens de `JUSTIFIED_ABSENCE` em `stem-erp/src/lib/__tests__/training-attendance.test.ts`

**Checkpoint**: Faltas justificadas refletidas de forma consistente em amarelo em toda a experiência visual e exportações.

---

## Phase 6: User Story 4 - Filtro Mensal Obrigatório em "Presenças e Faltas por Treino" (Priority: P2)

**Goal**: Garantir que o gráfico "Presenças e Faltas por Treino" exiba sempre um único mês por vez, com seletor de mês/ano no cabeçalho do card e estado vazio claro quando o mês não possuir treinos.

**Independent Test**: Com treinos distribuídos em 2 meses diferentes (ex.: `2026-10` e `2026-11`), confirmar que o gráfico renderiza inicialmente apenas o mês selecionado por padrão, atualiza exclusivamente para o mês escolhido ao trocar o filtro e exibe estado vazio quando um mês sem treinos é selecionado.

### Implementation & Tests for User Story 4

- [X] T024 [US4] Implementar helpers puros `getAvailableAttendanceMonths(trainingDates, referenceIso)` e `buildMonthlyDailyAttendanceSeries(members, attendances, monthKey)` em `stem-erp/src/lib/training-attendance.ts`
- [X] T025 [US4] Adicionar estado `selectedChartMonth` (inicializado no mês de `todayIso`), lista `availableChartMonths` e série `monthlyDailySeries` em `stem-erp/src/components/attendance/use-attendance-view.ts`
- [X] T026 [US4] Adicionar seletor mensal (`Select` do shadcn/ui) no cabeçalho do card "Presenças e Faltas por Treino" e conectar `monthlyDailySeries` + estado vazio mensal em `stem-erp/src/components/attendance/attendance-charts.tsx` e `stem-erp/src/components/attendance/training-attendance-view.tsx`
- [X] T027 [P] [US4] Adicionar testes unitários de `getAvailableAttendanceMonths` e `buildMonthlyDailyAttendanceSeries` em `stem-erp/src/lib/__tests__/training-attendance.test.ts`
- [X] T028 [US4] Atualizar e expandir testes de integração de componente cobrindo permissões de falta justificada, série amarela e filtro mensal em `stem-erp/src/components/attendance/__tests__/training-attendance-view.test.tsx`

**Checkpoint**: Todas as 4 User Stories implementadas e testadas independentemente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificação final de qualidade, acessibilidade, tipagem, lint, testes e sincronização remota conforme Constituição.

- [X] T029 Validar responsividade mobile-first (`320px+`), zero cores literais/hex e alinhamento de labels no `JustifiedAbsenceDialog` e no cabeçalho do gráfico mensal
- [X] T030 Executar `npx tsc --noEmit`, `npm run lint` e `npm test` em `stem-erp/` garantindo 0 erros e 100% de aprovação
- [X] T031 Executar validação do guia `specs/010-presenca-faltas-justificadas/quickstart.md`, realizar commit semântico, `git pull`, `git push` e confirmar o Pull Request para `main`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup & DB)**: Inicia imediatamente. Bloqueia Phase 2.
- **Phase 2 (Foundational)**: Depende da Phase 1. Bloqueia US1–US4.
- **Phase 3 (US1 — Gestão de Faltas Justificadas)**: Depende da Phase 2.
- **Phase 4 (US2 — Controle de Acesso)**: Depende da Phase 2 (e integra com os arquivos de US1).
- **Phase 5 (US3 — Gráficos e Relatórios em Amarelo)**: Depende da Phase 2; pode rodar em paralelo com US1/US2 nos arquivos independentes (`attendance-styles.ts`, `attendance-kpis.tsx`, `attendance-members-table.tsx`, PDFs).
- **Phase 6 (US4 — Filtro Mensal)**: Depende da Phase 2 (e integra em `attendance-charts.tsx` e `use-attendance-view.ts` após US3).
- **Phase 7 (Polish)**: Depende de todas as stories concluídas.

### Parallel Opportunities

- Na **Phase 2**: `T004`, `T005` e `T006` podem rodar em paralelo.
- Na **Phase 5**: `T019`, `T021`, `T022` e `T023` podem rodar em paralelo.
- Testes unitários (`T018`, `T023`, `T027`) podem rodar em paralelo com tarefas de UI de arquivos distintos.

---

## Implementation Strategy

### MVP First (US1 + US2 + US3)
1. Concluir Phase 1 (backup + migração aditiva segura) e Phase 2 (tipos, Zod, motor neutro).
2. Entregar **US1** (registrar/editar/remover falta justificada) + **US2** (bloqueio estrito para não-gestores) + **US3** (exibição em amarelo nos gráficos e relatórios).
3. Entregar **US4** (filtro mensal obrigatório no gráfico "Presenças e Faltas por Treino").
4. Rodar Phase 7 (`tsc`, `lint`, `npm test`, commit, push e PR).
