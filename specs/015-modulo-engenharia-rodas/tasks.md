---

description: "Task list for Módulo de Engenharia e Comparador de Rodas"
---

# Tasks: Módulo de Engenharia e Comparador de Rodas

**Input**: Design documents from `/specs/015-modulo-engenharia-rodas/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Obrigatórios pela Constituição IV do projeto (testes unitários para cálculos/validações e testes de componentes/fluxos).

**Organization**: Tasks agrupadas por User Story para entrega incremental e testável de forma independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de task incompleta)
- **[Story]**: User Story correspondente (`US1`, `US2`, `US3`, `US4`)
- Caminhos exatos a partir da raiz do repositório (`stem-erp/...`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparação de dependências, ambiente e tipagem base do módulo

- [X] T001 Instalar `@supabase/supabase-js` em `stem-erp/package.json`
- [X] T002 [P] Documentar variáveis `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_ENGINEERING_BUCKET` em `stem-erp/.env.example` (ou verificar existência)
- [X] T003 [P] Criar tipos e DTOs do módulo (`EngineeringWheelReadingDTO`, `EngineeringWheelDTO`, `WheelComparisonHighlightDTO`, `ActionResult`) em `stem-erp/src/types/engineering.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema de banco de dados (com backup e push seguro), storage externo, matemática pura e validações Zod que bloqueiam todas as histórias

**⚠️ CRITICAL**: Nenhuma User Story de dados começa antes desta fase

- [X] T004 Adicionar relação `engineeringWheels` em `model Team` e criar modelos `EngineeringWheel` (`@@unique([teamId, normalizedName])`, `@@index([teamId])`, `imageUrl` e `imagePath` obrigatórios) e `EngineeringWheelReading` (`@@index([wheelId, timeSeconds])`, `onDelete: Cascade`) em `stem-erp/prisma/schema.prisma`
- [X] T005 Executar `npm run db:backup` e `npm run db:safe-push` em `stem-erp/` para sincronizar o schema de forma não-destrutiva e gerar o Prisma Client
- [X] T006 [P] Implementar cliente servidor do Supabase Storage (`uploadEngineeringImage`, `deleteEngineeringImage`, validação MIME `image/jpeg|image/png|image/webp` e tamanho `<= 5 MB`) em `stem-erp/src/lib/supabase-storage.ts`
- [X] T007 [P] Implementar funções puras `normalizeWheelName`, `calculateWheelMetrics` (`peakRpm`, `spinDurationSec`, `decayRateRpmPerSec`), `parseTachometerPaste`, `buildComparisonChartData` e `computeComparisonHighlights` em `stem-erp/src/lib/engineering-wheel-metrics.ts`
- [X] T008 [P] Implementar esquemas Zod (`wheelReadingSchema`, `createEngineeringWheelSchema`, `updateEngineeringWheelSchema`: `name` 2..100 chars, `weightGrams` >0..10000, `diameterMm` >0..1000, `notes` <=500, `imageUrl`/`imagePath` obrigatórios, `readings` 2..500 pontos com `timeSeconds >= 0`, `rpm >= 0` e ao menos 2 tempos distintos) em `stem-erp/src/lib/validations/engineering-wheel.ts`
- [X] T009 [P] Criar testes unitários cobrindo 100% de `engineering-wheel-metrics.ts` em `stem-erp/src/lib/__tests__/engineering-wheel-metrics.test.ts`
- [X] T010 [P] Criar testes unitários cobrindo todos os esquemas Zod e casos de borda em `stem-erp/src/lib/__tests__/engineering-wheel-validation.test.ts`

**Checkpoint**: Banco sincronizado, storage pronto, cálculos e validações 100% testados.

---

## Phase 3: User Story 1 - Navegação pelo Módulo de Engenharia (Priority: P1) 🎯 MVP Estrutural

**Goal**: Disponibilizar o grupo Engenharia na barra lateral com os 4 sub-módulos (`Rodas`, `Corpo`, `Aerofólio`, `Carro Completo`), cada um com `<DashboardShell>`, título e subtítulo próprios.

**Independent Test**: Navegar pelo menu lateral e abrir `/engenharia/rodas`, `/engenharia/corpo`, `/engenharia/aerofolio` e `/engenharia/carro-completo`, verificando títulos/subtítulos e estados estruturados.

- [X] T011 [P] [US1] Criar componente de estado vazio estruturado reutilizável para sub-módulos futuros em `stem-erp/src/components/engineering/engineering-placeholder-view.tsx`
- [X] T012 [P] [US1] Criar páginas `/engenharia/corpo/page.tsx`, `/engenharia/aerofolio/page.tsx` e `/engenharia/carro-completo/page.tsx` em `stem-erp/src/app/engenharia/` usando `<DashboardShell>` com `title` e `subtitle` específicos
- [X] T013 [US1] Adicionar grupo colapsável `Engenharia` (`ENGINEERING_SUB_ITEMS` com Rodas, Corpo, Aerofólio e Carro Completo) na barra lateral e navegação mobile em `stem-erp/src/components/layout/app-sidebar.tsx`

**Checkpoint**: Navegação completa de Engenharia funcional em desktop e mobile.

---

## Phase 4: User Story 2 - Cadastro e Gestão de Versões de Rodas com Foto e Leituras do Tacômetro (Priority: P1)

**Goal**: Permitir criar, listar, editar e excluir versões de rodas com nome único por equipe, peso, diâmetro, foto obrigatória no Supabase Storage (com limpeza automática ao substituir/excluir) e leituras `Tempo × RPM` (manual + colagem em lote).

**Independent Test**: Cadastrar uma roda com foto e leituras, verificar métricas calculadas na tabela, editar (trocando foto) e excluir o registro.

- [X] T014 [P] [US2] Implementar Route Handler `POST /api/engenharia/upload` (autenticação, bloqueio de `AUDITOR`, validação de arquivo <= 5 MB e retorno `{ imageUrl, imagePath }`) em `stem-erp/src/app/api/engenharia/upload/route.ts`
- [X] T015 [P] [US2] Implementar Server Actions `getEngineeringWheelsAction`, `createEngineeringWheelAction`, `updateEngineeringWheelAction` e `deleteEngineeringWheelAction` (com unicidade case-insensitive por `teamId`, isolamento multi-tenant, bloqueio de `AUDITOR` e remoção de foto antiga no bucket) em `stem-erp/src/actions/engineering-wheels.ts`
- [X] T016 [P] [US2] Definir estilos `tailwind-variants` (`tv`) e paleta semântica de 6 séries em `stem-erp/src/components/engineering/wheel-styles.ts`
- [X] T017 [US2] Implementar Custom Hook `useEngineeringWheels` (busca, paginação fixa 10, seleção persistente entre páginas de 2..6 rodas, modais de criação/edição/exclusão e disparo de actions) em `stem-erp/src/hooks/use-engineering-wheels.ts`
- [X] T018 [P] [US2] Implementar editor de leituras do tacômetro (inserção linha a linha + colagem em lote CSV/tabela + prévia ao vivo de RPM Máx, Duração e Decaimento) em `stem-erp/src/components/engineering/wheel-readings-editor.tsx`
- [X] T019 [US2] Implementar modal responsivo de cadastro/edição com alinhamento perfeito de labels/inputs, upload de foto obrigatória com preview e integração do editor de leituras em `stem-erp/src/components/engineering/wheel-form-dialog.tsx`
- [X] T020 [P] [US2] Implementar menu de ações por linha (botão de engrenagem `Settings` com Editar e Excluir, oculto para `AUDITOR`) em `stem-erp/src/components/engineering/wheel-row-actions.tsx`
- [X] T021 [US2] Implementar tabela padronizada (TanStack Table, `pageSize: 10`, 4 controles de paginação, busca, miniatura da foto com fallback, checkbox de seleção com teto de 6 rodas) em `stem-erp/src/components/engineering/wheels-table.tsx`

**Checkpoint**: CRUD completo de Rodas funcional com foto obrigatória, unicidade de nome e leituras do tacômetro.

---

## Phase 5: User Story 3 - Comparação Visual de Duas ou Mais Rodas (Priority: P1)

**Goal**: Permitir selecionar de 2 até 6 rodas e abrir o painel comparativo com curvas `Tempo × RPM` sobrepostas, gráficos de barras por métrica e cards lado a lado com fotos e destaques.

**Independent Test**: Selecionar 2+ rodas na tabela, abrir o comparador, validar sobreposição de curvas com durações distintas, barras comparativas, destaques e atualização imediata ao remover uma roda.

- [X] T022 [US3] Implementar painel comparativo com Recharts (`LineChart` com eixo X numérico contínuo `Tempo (s) × RPM`, `BarChart` de Peso/Diâmetro/RPM Máx/Decaimento e cards lado a lado com foto e destaques de melhor desempenho) em `stem-erp/src/components/engineering/wheel-comparator-panel.tsx`
- [X] T023 [US3] Implementar componente orquestrador `WheelsPageClient` (estados Loading/Error/Empty/Success, barra de seleção e alternância/exibição do comparador) em `stem-erp/src/components/engineering/wheels-page-client.tsx`
- [X] T024 [US3] Implementar página Server Component `stem-erp/src/app/engenharia/rodas/page.tsx` carregando sessão, rodando `getEngineeringWheelsAction` e renderizando `<DashboardShell>` + `<WheelsPageClient>`

**Checkpoint**: Fluxo completo de listagem + cadastro + comparação visual de 2 a 6 rodas operacional.

---

## Phase 6: User Story 4 - Isolamento por Equipe, Controle de Acesso & Testes de UI (Priority: P2)

**Goal**: Garantir e validar via testes automatizados o isolamento por equipe, comportamento somente leitura para `AUDITOR`, os 4 estados de UI e o limite de seleção (2 a 6 rodas).

**Independent Test**: Executar suíte de testes validando renderização em modo `AUDITOR`, estados vazio/erro/sucesso, bloqueio da 7ª seleção e abertura do comparador.

- [X] T025 [US4] Criar testes de integração/UI cobrindo estados (Empty, Error com retry, Success), modo somente leitura `AUDITOR`, seleção 2..6 rodas com bloqueio na 7ª e renderização do comparador em `stem-erp/src/components/engineering/__tests__/wheels-ui.test.tsx`

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validação final de tipagem, lint, testes, checklist e sincronização remota

- [X] T026 Executar `npx tsc --noEmit`, `npm run lint` e `npm test` em `stem-erp/` garantindo 100% de aprovação sem erros
- [X] T027 Revisar conformidade com `AGENTS.md` (zero cores hardcoded, `<DashboardShell>` com `title`/`subtitle`, paginação fixa 10, menu de engrenagem, alinhamento de labels) e atualizar checkboxes em `specs/015-modulo-engenharia-rodas/tasks.md`
- [X] T028 Realizar commit semântico (`feat(engenharia-rodas): ...`), `git pull` + `git push origin 015-modulo-engenharia-rodas` e abrir/confirmar Pull Request para `main`

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → bloqueia Phases 3–6.
- **Phase 3 (US1)** pode ser executada em paralelo à **Phase 4 (US2)** após Phase 2.
- **Phase 5 (US3)** depende de T016, T017, T019 e T021 (Phase 4).
- **Phase 6 (US4)** valida toda a UI montada na Phase 5.
- **Phase 7 (Polish)** depende de todas as fases anteriores concluídas.

## Implementation Strategy

Entrega integral de todas as 7 fases na sequência definida, executando tasks `[P]` em paralelo dentro de cada fase e marcando `[X]` em `tasks.md` conforme o progresso.
