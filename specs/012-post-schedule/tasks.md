---

description: "Lista de tarefas ordenada por dependência para implementação do módulo Post Schedule"
---

# Tasks: Módulo Post Schedule (Calendário Editorial, Feriados e Aniversários)

**Input**: Design documents from `specs/012-post-schedule/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/post-schedule-actions.md`, `quickstart.md`

**Tests**: Incluídos obrigatoriamente conforme Princípio IV da Constituição do Éden (testes unitários de lógica pura e Zod, testes de componentes/integração com Testing Library e testes E2E Playwright desktop + mobile).

**Organization**: Tarefas agrupadas por User Story (US1 → US2 → US3 → US4) para entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`stem-erp/...`)

---

## Phase 1: Setup (Shared Infrastructure & Database Guardrails)

**Purpose**: Preparação segura do banco de dados, tipos compartilhados e estrutura de pastas do módulo.

- [X] T001 Executar backup preventivo obrigatório do banco de dados (`npm run db:backup` em `stem-erp/`) antes de qualquer alteração no schema Prisma
- [X] T002 Estender `stem-erp/prisma/schema.prisma` adicionando `birthDate DateTime? @db.Date` e `canAccessPostSchedule Boolean @default(true)` em `User`, novos enums `PostChannel` (`INSTAGRAM`, `TIKTOK`, `LINKEDIN`, `YOUTUBE`, `X_TWITTER`, `OTHER`), `PostFormat` (`CAROUSEL_FEED`, `REELS_SHORT`, `STORIES`, `LONG_VIDEO`, `TEXT_ARTICLE`), `PostStatus` (`IDEA`, `IN_PRODUCTION`, `IN_REVIEW`, `SCHEDULED`, `PUBLISHED`), e novos modelos `ScheduledPost` (com `teamId`, `season`, `title`, `description`, `scheduledDate @db.Date`, `scheduledTime`, `channel`, `format`, `status`, `assigneeId`, `referenceUrl`, `createdById` e índices `[teamId, season, scheduledDate]`, `[teamId, season, status]`, `[teamId, assigneeId]`) e `CustomHoliday` (com `teamId`, `name`, `date @db.Date`, `isRecurring @default(true)`, `notes`, `createdById` e índice `[teamId, date]`)
- [X] T003 Aplicar alterações do schema de forma não-destrutiva executando `npm run db:safe-push` e `npx prisma generate` em `stem-erp/`
- [X] T004 [P] Criar tipos e constantes de rótulos do módulo (`ScheduledPostDTO`, `CustomHolidayDTO`, `NationalHolidayDTO`, `MemberBirthdayDTO`, `PostScheduleDataDTO`, `PostScheduleMemberOptionDTO`, `CalendarDayBucketDTO`) em `stem-erp/src/types/post-schedule.ts`
- [X] T005 [P] Estender `SystemModuleKey` (incluindo `"postSchedule"`), `UserModulePermissionsDTO` (`postSchedule?: boolean`) e `TeamMemberDTO` (`birthDate: string | null`) em `stem-erp/src/types/auth.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Utilitários puros, validações Zod, controle de acesso granular de módulo e camada de serviços/actions base que todas as User Stories consomem.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes da conclusão desta fase.

- [X] T006 [P] Implementar cálculo determinístico de feriados nacionais brasileiros fixos e móveis (Meeus/Jones/Butcher para Páscoa, Carnaval `-48`/`-47`, Sexta-feira Santa `-2`, Corpus Christi `+60` e todos os feriados fixos vigentes incluindo Dia da Consciência Negra em 20/11) em `stem-erp/src/lib/brazilian-holidays.ts`
- [X] T007 [P] Implementar utilitários puros de calendário mensal, formatação segura `YYYY-MM-DD` sem deslocamento UTC, projeção anual de aniversários (`projectBirthdayToYear`, mapeando `02-29` para `02-28` em anos não bissextos) e agregação de eventos por dia em `stem-erp/src/lib/post-schedule-utils.ts`
- [X] T008 [P] Criar schemas Zod (`createScheduledPostSchema`, `updateScheduledPostSchema`, `deleteScheduledPostSchema`, `createCustomHolidaySchema`, `updateCustomHolidaySchema`, `deleteCustomHolidaySchema`) com restrições exatas (`title` 2..140 chars, `scheduledDate` `YYYY-MM-DD` válida, `scheduledTime` opcional `HH:mm`, `description` até 4000 chars, `referenceUrl` URL http/https opcional, `name` 2..100 chars, `notes` até 500 chars) em `stem-erp/src/lib/validations/post-schedule.ts`
- [X] T009 [P] Atualizar permissões de módulo em `stem-erp/src/lib/validations/auth.ts`, `stem-erp/src/services/auth-service.ts`, `stem-erp/src/actions/auth-actions.ts`, `stem-erp/src/components/permissions/permissions-table.tsx` e `stem-erp/src/middleware.ts` para suportar `canAccessPostSchedule` / `"postSchedule"` e proteger a rota `/post-schedule`
- [X] T010 Criar camada de serviço Prisma isolada por `teamId` e `season` ativa (incluindo consulta de posts da temporada ativa, `customHolidays` da equipe, aniversários filtrados por `isActive: true`, `role: { not: "SUPER_ADMIN" }` e `birthDate: { not: null }`, e operações CRUD) em `stem-erp/src/services/post-schedule-service.ts`
- [X] T011 Criar Server Actions autenticadas (`getPostScheduleDataAction`, `createScheduledPostAction`, `updateScheduledPostAction`, `deleteScheduledPostAction`, `createCustomHolidayAction`, `updateCustomHolidayAction`, `deleteCustomHolidayAction`) com validação Zod (`safeParse`), checagem de acesso ao módulo (`canAccessPostSchedule || isSuperAdmin`), bloqueio de escrita para `AUDITOR` e `revalidatePath("/post-schedule")` em `stem-erp/src/actions/post-schedule-actions.ts`

**Checkpoint**: Fundação pronta — serviços, validações, permissões e utilitários puros disponíveis para todas as User Stories.

---

## Phase 3: User Story 1 - Calendário Unificado do Módulo Post Schedule (Priority: P1) 🎯 MVP

**Goal**: Disponibilizar o módulo dedicado **Post Schedule** na barra lateral (desktop e mobile) com calendário mensal unificado exibindo feriados nacionais, aniversários com ícone de bolinho (`Cake`), posts agendados, filtros por categoria e modal de detalhes do dia.

**Independent Test**: Acessar **Post Schedule** pela barra lateral, navegar entre meses/anos, retornar para "Hoje", filtrar categorias (Feriados, Aniversários, Posts) e clicar em um dia para abrir o detalhamento completo dos eventos daquele dia.

### Tests for User Story 1

- [X] T012 [P] [US1] Criar testes unitários para feriados fixos e móveis em múltiplos anos (2025, 2026, 2027, 2028) em `stem-erp/src/lib/__tests__/brazilian-holidays.test.ts`
- [X] T013 [P] [US1] Criar testes unitários para projeção de aniversários (incluindo `29/02` em ano bissexto vs. não bissexto, exclusão de `SUPER_ADMIN` e construção do grid mensal) em `stem-erp/src/lib/__tests__/post-schedule-utils.test.ts`

### Implementation for User Story 1

- [X] T014 [P] [US1] Adicionar item dedicado **Post Schedule** (`/post-schedule`, respeitando `permissions.postSchedule`) em `stem-erp/src/components/layout/app-sidebar.tsx` e `stem-erp/src/components/layout/mobile-nav-drawer.tsx`
- [X] T015 [P] [US1] Definir estilos `tailwind-variants` (`tv()`) com slots e tokens semânticos (zero hex/cores arbitrárias) para células do calendário, pílulas de feriado, aniversariante com bolinho e cards de post em `stem-erp/src/components/post-schedule/post-schedule-styles.ts`
- [X] T016 [US1] Criar Custom Hook `usePostSchedule` gerenciando mês/ano exibido, carregamento por ano (`getPostScheduleDataAction`), filtros de categoria (Feriados, Aniversários, Posts), filtros da tabela (busca, status, canal) e estado dos modais em `stem-erp/src/hooks/use-post-schedule.ts`
- [X] T017 [P] [US1] Criar componente de grid mensal responsivo (`PostScheduleCalendar`, <= 150 linhas) com navegação mês/ano, botão "Hoje", ícone `Cake` para aniversários, indicador de feriados, posts do dia e overflow `"+N mais"` em `stem-erp/src/components/post-schedule/post-schedule-calendar.tsx`
- [X] T018 [P] [US1] Criar modal de detalhes do dia (`PostScheduleDayDialog`, <= 150 linhas) exibindo feriados, aniversariantes (com `Cake`) e posts do dia selecionado, com botão de atalho `"+ Novo Post"` pré-preenchido com a data em `stem-erp/src/components/post-schedule/post-schedule-day-dialog.tsx`
- [X] T019 [US1] Criar container principal `PostScheduleView` (<= 150 linhas) com tratamento dos 4 estados de UI (Loading `<Skeleton />`, Error com retry, Empty State e Success), barra de filtros e abas `Calendário` / `Cronograma` em `stem-erp/src/components/post-schedule/post-schedule-view.tsx`
- [X] T020 [US1] Criar página RSC `/post-schedule` envolvida obrigatoriamente por `<DashboardShell>` com `title="Post Schedule"` e `subtitle` contextual explicativo em `stem-erp/src/app/post-schedule/page.tsx`

**Checkpoint**: User Story 1 funcional e testável de forma independente (MVP de visualização do calendário unificado na barra lateral).

---

## Phase 4: User Story 2 - Gestão do Cronograma de Posts (Priority: P1)

**Goal**: Permitir criar, listar, filtrar, editar, atualizar status e excluir posts no cronograma (vinculados à equipe e temporada ativa), refletindo imediatamente no calendário mensal e na visão tabular padronizada.

**Independent Test**: Criar um post via botão `"+ Novo Post"` ou via clique em um dia do calendário, verificar sua aparição imediata na célula correta do calendário e na aba `Cronograma` (tabela paginada em 10 itens com menu de engrenagem), editar data/status, excluir e confirmar bloqueio para perfil `AUDITOR`.

### Tests for User Story 2

- [X] T021 [P] [US2] Criar testes unitários para os schemas Zod de `ScheduledPost` e `CustomHoliday` (campos obrigatórios, limites de caracteres, horário `HH:mm` e URL de referência) em `stem-erp/src/lib/__tests__/post-schedule-validations.test.ts`

### Implementation for User Story 2

- [X] T022 [P] [US2] Criar modal de criação e edição de post (`PostFormDialog`, <= 150 linhas) com React Hook Form + Zod, alinhamento perfeito de labels/inputs (`min-h-[2rem] flex items-end` e `mt-auto`), responsividade mobile-first (`w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg`) e suporte a data pré-preenchida em `stem-erp/src/components/post-schedule/post-form-dialog.tsx`
- [X] T023 [P] [US2] Criar visão tabular do cronograma (`PostScheduleTable`, <= 150 linhas) usando `@tanstack/react-table` com `pageSize: 10` fixo, rodapé universal de paginação (4 botões: primeira, anterior, próxima, última), filtros de busca/status/canal e coluna de ações com botão de engrenagem (`Settings` + `DropdownMenu`) ocultando mutações para `AUDITOR` em `stem-erp/src/components/post-schedule/post-schedule-table.tsx`
- [X] T024 [US2] Integrar `PostFormDialog`, `PostScheduleTable` e confirmação de exclusão de post em `stem-erp/src/hooks/use-post-schedule.ts` e `stem-erp/src/components/post-schedule/post-schedule-view.tsx`, garantindo atualização imediata do calendário e respeito à temporada ativa

**Checkpoint**: User Stories 1 e 2 completas e integradas — ciclo editorial ponta a ponta funcional.

---

## Phase 5: User Story 3 - Data de Aniversário nos Cadastros de Usuários/Membros (Exceção Superadmin) (Priority: P2)

**Goal**: Adicionar o campo obrigatório **Data de Aniversário** na criação e edição de usuários não-Superadmin (mantendo `SUPER_ADMIN` completamente isento na UI, na validação e no calendário) e alimentar automaticamente os bolinhos de aniversário no Post Schedule.

**Independent Test**: Tentar criar ou editar um usuário `TEAM_LEAD`/`FINANCE_MANAGER`/`AUDITOR` sem data de aniversário (confirmar erro de validação); preencher uma data válida e confirmar o bolinho no calendário; abrir criação/edição de `SUPER_ADMIN` e confirmar ausência do campo e ausência no calendário.

### Tests for User Story 3

- [X] T025 [P] [US3] Adicionar casos de teste unitário em `stem-erp/src/lib/__tests__/post-schedule-validations.test.ts` validando que `createMemberSchema` e `updateMemberAccessSchema` exigem `birthDate` válida e `<= hoje` para perfis não-Superadmin e ignoram/permitem `null` para `SUPER_ADMIN`

### Implementation for User Story 3

- [X] T026 [US3] Estender `createMemberSchema` e `updateMemberAccessSchema` com `superRefine` para exigir `birthDate` (`YYYY-MM-DD`, ano >= 1920, `<= hoje`) quando `role !== "SUPER_ADMIN"` e forçar `null` quando `role === "SUPER_ADMIN"` em `stem-erp/src/lib/validations/auth.ts`
- [X] T027 [US3] Persistir e serializar `birthDate` (`YYYY-MM-DD` ou `null`, garantindo `null` para `SUPER_ADMIN`) em `createTeamMemberService`, `updateTeamMemberAccessService` e `getTeamManagementMetricsService` em `stem-erp/src/services/auth-service.ts` e revalidar `/post-schedule` em `stem-erp/src/actions/auth-actions.ts`
- [X] T028 [P] [US3] Adicionar campo obrigatório `Data de Aniversário` (alinhado com `min-h-[2rem]` e oculto/limpo automaticamente quando `role === "SUPER_ADMIN"`) em `stem-erp/src/components/modals/create-member-dialog.tsx`
- [X] T029 [P] [US3] Adicionar campo obrigatório `Data de Aniversário` (alinhado com `min-h-[2rem]`, exigindo preenchimento ao editar contas legadas não-Superadmin e oculto quando `role === "SUPER_ADMIN"`) em `stem-erp/src/components/modals/edit-member-dialog.tsx`

**Checkpoint**: User Story 3 concluída — cadastro de aniversários totalmente integrado ao calendário com exceção rigorosa de Superadmin.

---

## Phase 6: User Story 4 - Datas Comemorativas e Feriados Personalizados da Equipe (Priority: P3)

**Goal**: Permitir que a equipe cadastre, edite e exclua feriados locais (estaduais/municipais) ou datas comemorativas próprias (com opção de recorrência anual), exibindo-os no calendário junto aos feriados nacionais.

**Independent Test**: Cadastrar uma data comemorativa personalizada com recorrência anual, confirmar sua aparição no calendário (no ano atual e no próximo), editá-la, excluí-la e confirmar que os feriados nacionais permanecem intactos e que `AUDITOR` não pode alterar.

### Implementation for User Story 4

- [X] T030 [US4] Criar modal de gestão de datas comemorativas/feriados personalizados (`CustomHolidayDialog`, <= 150 linhas) com formulário RHF + Zod (nome, data, recorrência anual, observação) e lista com edição/exclusão em `stem-erp/src/components/post-schedule/custom-holiday-dialog.tsx`
- [X] T031 [US4] Integrar abertura do `CustomHolidayDialog` e sincronização das datas personalizadas no calendário e modal de detalhes do dia em `stem-erp/src/hooks/use-post-schedule.ts`, `stem-erp/src/components/post-schedule/post-schedule-view.tsx` e `stem-erp/src/components/post-schedule/post-schedule-day-dialog.tsx`

**Checkpoint**: Todas as 4 User Stories concluídas e integradas.

---

## Phase 7: Polish, Testes de Integração/E2E & Validação Final

**Purpose**: Cobertura de testes de componentes e E2E, verificação de acessibilidade/responsividade, quality gates (`tsc`, `lint`, `test`) e entrega sincronizada.

- [X] T032 [P] Criar testes de componente/integração cobrindo os 4 estados de UI (Loading, Error com retry, Empty State, Success), exibição de bolinho para aniversariantes, filtros do calendário, paginação fixa em 10 itens e bloqueio para `AUDITOR` em `stem-erp/src/components/post-schedule/__tests__/post-schedule-view.test.tsx`
- [X] T033 [P] Criar testes E2E Playwright cobrindo navegação pela barra lateral (desktop `1280x720` e mobile `375x667`), exibição de feriados e bolinho de aniversário, CRUD de post no cronograma, CRUD de data comemorativa e exceção de Superadmin em `stem-erp/e2e/post-schedule.spec.ts`
- [X] T034 Executar bateria completa de validação (`npx tsc --noEmit`, `npm run lint`, `npm test` em `stem-erp/`) e corrigir quaisquer pendências encontradas
- [X] T035 Revisar conformidade com `specs/012-post-schedule/quickstart.md` (zero cores hardcoded, zero `any`, componentes <= 150 linhas, minimalismo visual e isolamento multitenant) e concluir commit, push e pull request conforme Regra 10 do projeto

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — iniciar imediatamente (`T001` → `T002` → `T003`; `T004` e `T005` em paralelo após `T003`).
- **Phase 2 (Foundational)**: Depende da Phase 1 — BLOQUEIA todas as User Stories (`T006`, `T007`, `T008`, `T009` em paralelo → `T010` → `T011`).
- **Phase 3 (US1 - P1 MVP)**: Depende da Phase 2.
- **Phase 4 (US2 - P1)**: Depende da Phase 2 e integra-se aos componentes criados em US1 (`T021`, `T022`, `T023` em paralelo → `T024`).
- **Phase 5 (US3 - P2)**: Depende da Phase 2 (independente de US1/US2 para backend e modais de membros; `T025`, `T028`, `T029` paralelizáveis após `T026`/`T027`).
- **Phase 6 (US4 - P3)**: Depende da Phase 2 e integra-se ao container da US1.
- **Phase 7 (Polish & E2E)**: Depende de todas as User Stories concluídas.

### Parallel Opportunities

- **Phase 1**: `T004` e `T005` em paralelo.
- **Phase 2**: `T006`, `T007`, `T008` e `T009` em paralelo.
- **US1**: `T012`, `T013`, `T014`, `T015`, `T017` e `T018` em paralelo.
- **US2**: `T021`, `T022` e `T023` em paralelo.
- **US3**: `T028` e `T029` em paralelo.
- **Phase 7**: `T032` e `T033` em paralelo.

---

## Parallel Example: User Story 1

```text
# Em paralelo após Phase 2:
- T012: stem-erp/src/lib/__tests__/brazilian-holidays.test.ts
- T013: stem-erp/src/lib/__tests__/post-schedule-utils.test.ts
- T014: stem-erp/src/components/layout/app-sidebar.tsx + mobile-nav-drawer.tsx
- T015: stem-erp/src/components/post-schedule/post-schedule-styles.ts
- T017: stem-erp/src/components/post-schedule/post-schedule-calendar.tsx
- T018: stem-erp/src/components/post-schedule/post-schedule-day-dialog.tsx
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Completar Phase 1 (Setup + Backup/Safe-Push do Prisma) e Phase 2 (Foundational).
2. Entregar Phase 3 (**US1** — Módulo na barra lateral + Calendário unificado com feriados e bolinhos).
3. Entregar Phase 4 (**US2** — Criação/edição/exclusão do cronograma de posts integrado ao calendário).
4. Validar o fluxo principal antes de avançar para US3 (aniversários no formulário de membros) e US4 (datas comemorativas personalizadas).

### Incremental Delivery

1. Setup + Foundational → Fundação pronta.
2. US1 → Calendário visível na barra lateral com feriados nacionais e aniversários.
3. US2 → Cronograma completo de posts (Calendário + Tabela paginada).
4. US3 → Data de aniversário obrigatória nos cadastros de usuários (exceção Superadmin).
5. US4 → Feriados locais / datas comemorativas personalizadas da equipe.
6. Polish → Testes de componente, E2E Playwright, `tsc`, `lint`, `npm test`, commit, push e PR.
