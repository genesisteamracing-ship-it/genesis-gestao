# Tasks: Evolução Visual da Bancada em 7 Níveis por Marcos do Setor

**Input**: Design documents from `specs/014-workstation-desk-evolution/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/workstation-desk-contracts.md`, `quickstart.md`

**Tests**: Obrigatórios conforme Princípio IV da Constituição do Éden e Regra 7 (`npm test`, `npm run lint`, `npx tsc --noEmit`).

**Organization**: Tarefas agrupadas por User Story (P1 → P3) para entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`stem-erp/...`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Backup obrigatório do banco, animação CSS sutil do troféu Nv. 7 e tipos TypeScript.

- [X] T001 Executar backup obrigatório do banco de dados antes de alterar o schema (`npm run db:backup` em `stem-erp/`)
- [X] T002 [P] Adicionar keyframes `.office-anim-trophy-gleam` (com inclusão em `@media (prefers-reduced-motion: reduce)`) em `stem-erp/src/app/globals.css`
- [X] T003 [P] Adicionar `WorkstationDeskLevel` (`1..7`), `WorkstationDeskTierInfo`, `SectorMilestoneProgressItemDTO`, `DeskEvolutionProgressDTO` e extensões em `AvatarCustomizationDTO`, `OfficeMemberDTO` e `OfficeSnapshotDTO` em `stem-erp/src/types/office.ts`, além de criar `stem-erp/src/types/recurring-milestones.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema Prisma aditivo, motor puro de 7 níveis e contagem acumulativa de marcos, serviço de marcos recorrentes + sincronização no Gantt e enriquecimento do snapshot do escritório.

**⚠️ CRITICAL**: Nenhuma User Story pode iniciar antes da conclusão desta fase.

- [X] T004 Adicionar modelo `RecurringSectorMilestone` (`deliveryGroup`, `title`, `description?`, `defaultCriteria Json @default("[]")`, `isActive Boolean @default(true)`, `sortOrder Int @default(0)`, `createdById?`) e campos opcionais aditivos `GanttMilestone.recurringMilestoneId`, `GanttMilestone.deliveryGroup` e `UserAvatarConfig.deskLevel Int?` em `stem-erp/prisma/schema.prisma`, e sincronizar com segurança usando `npm run db:safe-push` e `npx prisma generate` em `stem-erp/`
- [X] T005 Criar motor puro em `stem-erp/src/lib/workstation-desk.ts` contendo os 7 níveis canônicos (`WORKSTATION_DESK_TIERS`: Calouro, Colaborador, Titular, Especialista, Referência, Lenda da Temporada, Mestre Gênesis), `computeUnlockedDeskLevel` (contagem acumulativa `min(7, 1 + marcosConcluídosDoSetor)` + override `7` para `SUPER_ADMIN`), `resolveEffectiveDeskLevel`, `isGanttMilestoneCompleted` e schemas Zod (`createRecurringMilestoneSchema`, `updateRecurringMilestoneSchema`)
- [X] T006 Estender `saveAvatarConfigSchema` em `stem-erp/src/lib/avatar-wardrobe.ts` com `deskLevel: z.number().int().min(1).max(7).nullable().optional()`
- [X] T007 Criar serviço `stem-erp/src/services/recurring-milestone-service.ts` implementando CRUD restrito a `SUPER_ADMIN` (`listRecurringMilestonesService`, `createRecurringMilestoneService`, `updateRecurringMilestoneService`, `toggleRecurringMilestoneStatusService`, `deleteRecurringMilestoneService`) e sincronização idempotente `syncRecurringMilestonesForTeamService(teamId)` criando `GanttMilestone` + `MilestoneCriterion` para cada marco recorrente ativo
- [X] T008 Estender `stem-erp/src/services/wardrobe-service.ts` e `stem-erp/src/services/office-service.ts` para sincronizar marcos recorrentes, calcular `DeskEvolutionProgressDTO` por integrante/setor (com override total 1..7 para `SUPER_ADMIN`), validar `deskLevel` no salvamento (`saveUserAvatarConfigService`) e popular `deskLevel`, `deskTitle` e `currentUserDeskProgress` no `OfficeSnapshotDTO`

**Checkpoint**: Fundação de banco, motor de 7 níveis, sincronização no Gantt e snapshot do escritório prontos.

---

## Phase 3: User Story 1 - Evolução visual das 7 bancadas no Escritório Virtual (Priority: P1) 🎯 MVP

**Goal**: Renderizar 7 variações visuais progressivas de bancada (`PixelWorkstationDesk`) e cadeira (`PixelWorkstationChair`) diretamente no mapa do Escritório Virtual, usando exclusivamente tokens CSS semânticos e preservando mãos digitando + luz azul suave no rosto.

**Independent Test**: Renderizar estações de Nível 1 (*Calouro*) a Nível 7 (*Mestre Gênesis*) no Escritório Virtual e confirmar elementos visuais distintos em cada nível nos temas claro e escuro.

### Implementation for User Story 1

- [X] T009 [P] [US1] Evoluir `PixelWorkstationDesk` (7 níveis: Nv.1 notebook simples, Nv.2 monitor widescreen + caderno/caneca, Nv.3 dual-monitor + mini carrinho, Nv.4 dual-monitor + plantinha/luminária, Nv.5 mesa executiva escura + friso do setor + troféu prateado, Nv.6 bancada Pit-Wall escura/dourada + triplo monitor + troféu dourado + filete luminoso, Nv.7 + emblema/flâmula Gênesis + brilho sutil no troféu) e criar `PixelWorkstationChair` (evolução da cadeira por nível) em `stem-erp/src/components/office/office-pixel-props.tsx`
- [X] T010 [US1] Atualizar `OfficeMemberNode` em `stem-erp/src/components/office/office-member-node.tsx` para usar `PixelWorkstationChair` e passar `level={member.deskLevel ?? 1}` e `sectorAccent` para a cadeira e para `PixelWorkstationDesk`

### Tests for User Story 1

- [X] T011 [P] [US1] Criar testes em `stem-erp/src/components/office/__tests__/workstation-desk-evolution.test.tsx` validando renderização distinta de todos os 7 níveis (`data-desk-level="1"`..`"7"`, `data-chair-level`) sem animações na carcaça do monitor

**Checkpoint**: As 7 bancadas e cadeiras evoluídas renderizam corretamente no Escritório Virtual.

---

## Phase 4: User Story 2 - Módulo SuperAdmin "Marcos Recorrentes" em Equipe & Acessos e Sincronização no Gantt (Priority: P2)

**Goal**: Permitir que exclusivamente o `SUPER_ADMIN` crie, edite, ative/desative e exclua marcos recorrentes por setor no módulo **"Marcos Recorrentes"** dentro de **Equipe & Acessos**, refletindo automaticamente no Gantt de todas as temporadas.

**Independent Test**: Acessar `/marcos-recorrentes` como `SUPER_ADMIN`, criar um marco recorrente para um setor, confirmar exibição na tabela paginada (10 itens + 4 controles + menu engrenagem `Settings`) e sincronização no Gantt; validar bloqueio para perfis não-`SUPER_ADMIN`.

### Implementation for User Story 2

- [X] T012 [P] [US2] Criar Server Actions restritas a `SUPER_ADMIN` (`listRecurringMilestonesAction`, `createRecurringMilestoneAction`, `updateRecurringMilestoneAction`, `toggleRecurringMilestoneStatusAction`, `deleteRecurringMilestoneAction`) em `stem-erp/src/actions/recurring-milestone-actions.ts`
- [X] T013 [P] [US2] Adicionar subitem **"Marcos Recorrentes"** (`/marcos-recorrentes`, visível apenas quando `isSuperAdmin === true`) dentro de **Equipe & Acessos** em `stem-erp/src/components/layout/app-sidebar.tsx` (e menu mobile se aplicável)
- [X] T014 [P] [US2] Criar estilos `tailwind-variants` (`tv`) em `stem-erp/src/components/recurring-milestones/recurring-milestone-styles.ts` e hook `useRecurringMilestones` (filtro por setor, paginação fixa `pageSize: 10`, CRUD otimista/reativo) em `stem-erp/src/components/recurring-milestones/use-recurring-milestones.ts`
- [X] T015 [US2] Criar modal responsivo `RecurringMilestoneDialog` (labels nivelados `min-h-[2rem] flex items-end`, criação/edição com setor, título, descrição e critérios padrão) em `stem-erp/src/components/recurring-milestones/recurring-milestone-dialog.tsx` e view paginada `RecurringMilestonesView` (`pageSize: 10`, 4 controles de navegação, menu de engrenagem `Settings` por linha, estados Loading/Error/Empty/Success) em `stem-erp/src/components/recurring-milestones/recurring-milestones-view.tsx`
- [X] T016 [US2] Criar página protegida server-side (`user.role === UserRole.SUPER_ADMIN`) envolvida em `<DashboardShell title="Marcos Recorrentes" subtitle="...">` em `stem-erp/src/app/marcos-recorrentes/page.tsx` e garantir chamada idempotente de `syncRecurringMilestonesForTeamService` no carregamento do Gantt em `stem-erp/src/services/task-service.ts` (ou serviço de marcos do Gantt)

### Tests for User Story 2

- [X] T017 [P] [US2] Criar testes unitários em `stem-erp/src/lib/__tests__/workstation-desk.test.ts` cobrindo contagem acumulativa de marcos por setor (`0..6`), conclusão fora de ordem, validação Zod de marcos recorrentes e bloqueio de compra de bancada
- [X] T018 [P] [US2] Criar testes de componente em `stem-erp/src/components/recurring-milestones/__tests__/recurring-milestones-view.test.tsx` cobrindo tabela paginada (10 itens + 4 controles), menu de engrenagem `Settings`, estado vazio e abertura do modal de criação

**Checkpoint**: SuperAdmin gerencia Marcos Recorrentes em Equipe & Acessos e eles sincronizam automaticamente no Gantt.

---

## Phase 5: User Story 3 & User Story 4 - Aba "Bancada" no Vestiário, Modo SuperAdmin e Título no Inspetor (Priority: P2/P3)

**Goal**: Integrar a 4ª aba **"Bancada"** no Vestiário (`AvatarWardrobeDialog`) exibindo os 7 níveis (*Calouro* a *Mestre Gênesis*) com pré-visualização ao vivo, progresso dos marcos do setor, zero opções de compra, liberação total para `SUPER_ADMIN` testar qualquer uma das 7 mesas e exibição discreta do título atual no `OfficeHudPanel`.

**Independent Test**: Abrir o Vestiário como `SUPER_ADMIN`, selecionar qualquer bancada (ex.: Nível 6 ou 7), salvar e ver a mudança imediata no mapa; abrir como integrante comum e confirmar bloqueio dos níveis não conquistados e ausência de botões de compra.

### Implementation for User Stories 3 & 4

- [X] T019 [US3] Estender `AvatarWardrobeCatalog` (`stem-erp/src/components/office/avatar-wardrobe-catalog.tsx`) com a 4ª aba **"Bancada"** listando os 7 níveis (*Calouro* a *Mestre Gênesis*), progresso de marcos do setor (`X / 6 marcos concluídos`), status desbloqueado/bloqueado sem opção de compra e seleção livre de todos os 7 níveis para `SUPER_ADMIN`
- [X] T020 [US3] Estender `useAvatarWardrobe` (`stem-erp/src/components/office/use-avatar-wardrobe.ts`), `AvatarWardrobeDialog` (`stem-erp/src/components/office/avatar-wardrobe-dialog.tsx`) e `OfficeView` (`stem-erp/src/components/office/office-view.tsx`) para suportar `deskLevel` no rascunho, exibir pré-visualização da bancada + cadeira no Vestiário e bloquear salvamento se um integrante comum pré-visualizar nível bloqueado
- [X] T021 [US4] Exibir o título da patente atual (`member.deskTitle`, ex.: *Calouro*..*Mestre Gênesis*) de forma discreta no inspetor do integrante em `stem-erp/src/components/office/office-hud-panel.tsx`

### Tests for User Stories 3 & 4

- [X] T022 [P] [US3] Expandir `stem-erp/src/components/office/__tests__/workstation-desk-evolution.test.tsx` testando aba **Bancada** (zero botões de compra, bloqueio de níveis acima do desbloqueado para integrante comum e seleção/salvamento de Nível 7 para `SUPER_ADMIN`)

**Checkpoint**: Todas as 4 User Stories concluídas e testadas.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Auditoria Design System/SOLID/a11y, quality gates completos e entrega via commit, push e Pull Request.

- [X] T023 [P] Auditar arquivos novos/alterados em `stem-erp/src/` garantindo zero cores hex/rgb/hsl, zero `any`, minimalismo visual (Regra 14), paginação fixa em 10 e engrenagem `Settings` em `/marcos-recorrentes`
- [X] T024 Executar `npx tsc --noEmit`, `npm run lint` e `npm test` em `stem-erp/` garantindo 100% de aprovação
- [X] T025 Realizar `git pull`, commit convencional (`feat(014-workstation-desk-evolution): ...`), `git push origin 014-workstation-desk-evolution` e abrir Pull Request para `main` conforme Regra 10
