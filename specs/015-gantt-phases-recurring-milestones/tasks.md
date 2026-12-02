# Tasks: Fases no Gantt e Marcos Recorrentes por Fase e Todos os Setores

**Input**: Design documents from `/specs/015-gantt-phases-recurring-milestones/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

## Phase 1: Setup & Backup (Database Safety)

**Purpose**: Garantir proteção de banco antes de qualquer alteração de schema (Regra 12).

- [X] T001 Executar `npm run db:backup` em `stem-erp/` antes de modificar o schema do Prisma

---

## Phase 2: Foundational (Schema, Tipos e Utilitários Compartilhados)

**Purpose**: Base de dados, tipos TypeScript e utilitários puros compartilhados por todas as histórias.

- [X] T002 Atualizar `stem-erp/prisma/schema.prisma` adicionando enum `GanttPhaseColor` (`PRIMARY`, `SUCCESS`, `PURPLE`, `WARNING`, `MAGENTA`, `AMBER`, `PEACH`, `DESTRUCTIVE`), modelo `GanttPhase` (com `teamId`, `name`, `startDate`, `endDate`, `color`, `sortOrder`, relação em `Team`), `phaseId`/`phase` opcional em `GanttMilestone`, `deliveryGroup` nullable (`DeliveryGroup?`) e `phaseName String?` em `RecurringSectorMilestone`
- [X] T003 Executar `npm run db:safe-push` e `npx prisma generate` em `stem-erp/` para aplicar o schema aditivo e gerar o client Prisma
- [X] T004 [P] Criar `stem-erp/src/lib/gantt-phases.ts` com constantes semânticas (`GANTT_PHASE_COLOR_VALUES`, `GANTT_PHASE_COLOR_OPTIONS`), validação Zod (`ganttPhaseInputSchema` com `name` 2..80 chars e `endDate >= startDate`), normalização de nome (`normalizePhaseName`) e helpers de posicionamento/matching
- [X] T005 [P] Atualizar tipos em `stem-erp/src/types/tasks.ts` (adicionar `GanttPhaseColor`, `TaskPhaseRecord`, `TaskMilestoneRecord.phaseId`, `TaskWorkspace.phases`) e `stem-erp/src/types/recurring-milestones.ts` (`deliveryGroup: DeliveryGroup | null`, `phaseName: string | null`)
- [X] T006 [P] Atualizar `stem-erp/src/lib/workstation-desk.ts` para aceitar `deliveryGroup: z.enum(DELIVERY_GROUP_VALUES).nullable()` e `phaseName: z.string().trim().min(2).max(80).nullable().optional()` em `createRecurringMilestoneSchema` e `updateRecurringMilestoneSchema`

---

## Phase 3: User Story 1 - Definir e visualizar fases do projeto no Gantt (Priority: P1) 🎯 MVP

**Goal**: Permitir criar, editar e excluir fases no Gantt e exibi-las na linha `FASES` abaixo da linha de datas com faixas coloridas translúcidas sobre as tarefas.

**Independent Test**: Criar `Fase 1 - ONBOARDING` no Gantt em `/tarefas`, verificar a linha `FASES` abaixo das datas, a faixa azul translúcida sobre as linhas de tarefas e edição/exclusão.

### Implementation for User Story 1

- [X] T007 [US1] Atualizar `stem-erp/src/services/task-service.ts` para carregar `phases` ordenadas no `getTaskWorkspace` e implementar `saveGanttPhase` e `deleteGanttPhase` (com isolamento por `teamId` e validação Zod)
- [X] T008 [US1] Adicionar Server Actions `saveGanttPhaseAction` e `deleteGanttPhaseAction` em `stem-erp/src/actions/tasks.actions.ts` com verificação de `canEdit` e `revalidatePath("/tarefas")`
- [X] T009 [P] [US1] Criar `stem-erp/src/components/tasks/use-gantt-phases.ts` gerenciando estado de modal (criação/edição), salvamento e exclusão de fases via Server Actions
- [X] T010 [P] [US1] Criar `stem-erp/src/components/tasks/task-gantt-phase-track.tsx` com `tailwind-variants` semântico para a linha `FASES` (abaixo das datas) e componente de overlay translúcido `TaskGanttPhaseOverlay` para as linhas de tarefas
- [X] T011 [P] [US1] Criar `stem-erp/src/components/tasks/task-gantt-phase-dialog.tsx` com formulário responsivo (`DialogContent`, labels nivelados) para nome, data de início, data de término, seletor visual de cor semântica e exclusão com confirmação
- [X] T012 [US1] Integrar `useGanttPhases`, `TaskGanttPhaseTrack`, `TaskGanttPhaseOverlay`, `TaskGanttPhaseDialog`, botão `Nova fase` e expansão do intervalo de datas em `stem-erp/src/components/tasks/task-gantt.tsx` e repassar `workspace.phases` em `stem-erp/src/components/tasks/tasks-view.tsx`

### Tests for User Story 1

- [X] T013 [P] [US1] Criar testes unitários em `stem-erp/src/lib/__tests__/gantt-phases.test.ts` validando schema Zod (incluindo `endDate < startDate`), normalização de nomes e paleta semântica
- [X] T014 [P] [US1] Criar testes de componente em `stem-erp/src/components/tasks/__tests__/task-gantt-phases.test.tsx` cobrindo renderização da linha `FASES`, overlay translúcido, modo somente leitura (`canEdit=false`) e interação do modal `TaskGanttPhaseDialog`

---

## Phase 4: User Story 2 - Vincular marcos recorrentes a todos os setores (Priority: P1)

**Goal**: Permitir selecionar **"Todos os setores"** no cadastro/edição de marcos recorrentes, exibindo-o na tabela, sincronizando marco único no Gantt e contabilizando sua conclusão para todos os setores.

**Independent Test**: Cadastrar marco com "Todos os setores" em `/marcos-recorrentes`, verificar exibição na tabela, filtro e contagem em `getTeamSectorMilestoneProgressService`.

### Implementation for User Story 2

- [X] T015 [US2] Atualizar `stem-erp/src/services/recurring-milestone-service.ts` para persistir `deliveryGroup: null` ("Todos os setores"), distribuir marcos globais para todos os 6 setores em `getTeamSectorMilestoneProgressService` e manter `GanttMilestone.deliveryGroup` sincronizado
- [X] T016 [US2] Atualizar `stem-erp/src/components/recurring-milestones/use-recurring-milestones.ts` para suportar filtro por `"ALL"`, `"GLOBAL"` ("Todos os setores") e setor individual (exibindo marcos exclusivos do setor e marcos de todos os setores)
- [X] T017 [US2] Atualizar `stem-erp/src/components/recurring-milestones/recurring-milestone-dialog.tsx` e `stem-erp/src/components/recurring-milestones/recurring-milestones-view.tsx` para suportar seleção e exibição de **"Todos os setores"**

### Tests for User Story 2

- [X] T018 [P] [US2] Atualizar testes em `stem-erp/src/lib/__tests__/workstation-desk.test.ts` e `stem-erp/src/components/recurring-milestones/__tests__/recurring-milestones-view.test.tsx` cobrindo `deliveryGroup: null` ("Todos os setores") no schema, formulário e tabela

---

## Phase 5: User Story 3 - Vincular marcos recorrentes às fases e posicioná-los no final da fase (Priority: P2)

**Goal**: Permitir vincular marcos recorrentes (e manuais) a uma fase do projeto para que apareçam automaticamente na data final da fase no Gantt e acompanhem alterações na data final da fase.

**Independent Test**: Vincular um marco recorrente à fase `Fase 1 - ONBOARDING`, verificar posicionamento automático no `endDate` da fase no Gantt e confirmar reposicionamento automático ao editar o `endDate` da fase.

### Implementation for User Story 3

- [X] T019 [US3] Atualizar `stem-erp/src/services/recurring-milestone-service.ts` para persistir `phaseName`, listar sugestões de nomes de fases cadastradas (`listAvailablePhaseNamesService`) e, em `syncRecurringMilestonesForTeamService` e `create/updateRecurringMilestoneService`, resolver `phaseId` e `targetDate = phase.endDate` quando houver fase correspondente na equipe
- [X] T020 [US3] Atualizar `saveGanttPhase` e `saveMilestone` em `stem-erp/src/services/task-service.ts` para sincronizar automaticamente `targetDate = phase.endDate` e `phaseId` em todos os marcos vinculados à fase (por `phaseId` ou por `recurringMilestone.phaseName` correspondente) e suportar `phaseId` opcional em `TaskGanttMilestoneFormDialog`
- [X] T021 [US3] Atualizar `stem-erp/src/app/marcos-recorrentes/page.tsx`, `stem-erp/src/components/recurring-milestones/recurring-milestone-dialog.tsx` e `stem-erp/src/components/recurring-milestones/recurring-milestones-view.tsx` para incluir o campo **Fase vinculada** (com sugestões via datalist/select das fases existentes) e exibir a coluna/informação de fase na tabela
- [X] T022 [US3] Atualizar `stem-erp/src/components/tasks/task-gantt-milestone-form-dialog.tsx`, `stem-erp/src/components/tasks/use-gantt-milestones.ts` e `stem-erp/src/components/tasks/task-gantt.tsx` para permitir vincular opcionalmente marcos do Gantt a uma fase (preenchendo automaticamente a data alvo com o final da fase)

### Tests for User Story 3

- [X] T023 [P] [US3] Expandir `stem-erp/src/lib/__tests__/gantt-phases.test.ts` e `stem-erp/src/components/recurring-milestones/__tests__/recurring-milestones-view.test.tsx` cobrindo matching case-insensitive de fase, vínculo de `phaseName` e atualização de data alvo para o final da fase

---

## Phase 6: Polish, Quality Gates & Delivery

**Purpose**: Garantir zero erros de TypeScript, lint e testes, além de commit, push e abertura de Pull Request.

- [X] T024 Executar `npx tsc --noEmit`, `npm run lint` e `npm test` em `stem-erp/` e corrigir quaisquer pendências
- [X] T025 Realizar `git pull origin main`, `git commit`, `git push origin 015-gantt-phases-recurring-milestones` e abrir Pull Request para `main`
