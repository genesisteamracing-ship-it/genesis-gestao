---

description: "Actionable, dependency-ordered task list for Módulo Portfólio com Agentes Avaliadores e Integração Canva"
---

# Tasks: Módulo Portfólio com Agentes Avaliadores e Integração Canva

**Input**: Design documents from `/specs/017-modulo-portfolio-ia-canva/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-contracts.md`, `quickstart.md`

**Tests**: Obrigatórios conforme Princípio IV da Constituição Éden e Regra 7 do `AGENTS.md` (unitários, integração Testing Library nos 4 estados UI e E2E Playwright desktop + mobile).

**Organization**: Tarefas agrupadas por User Story (`US1`–`US5`) para permitir implementação, teste e entrega incrementais independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`, `[US5]`)
- Todos os caminhos são relativos à raiz do repositório (`stem-erp/...` e `render.yaml`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependências, variáveis de ambiente e registro do módulo na navegação/permissões do Éden.

- [X] T001 Instalar dependências `@google/genai` e `@modelcontextprotocol/sdk` em `stem-erp/package.json`
- [X] T002 [P] Documentar variáveis de ambiente (`GEMINI_API_KEY`, `SUPABASE_PORTFOLIO_BUCKET`, `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI`, `CANVA_TOKEN_ENCRYPTION_KEY`) em `render.yaml`
- [X] T003 [P] Registrar o módulo `portfolio` em `SYSTEM_MODULES_META` e `SYSTEM_MODULE_KEYS` em `stem-erp/src/lib/permissions.ts`, adicionar tipo `portfolio` em `stem-erp/src/types/auth.ts` e atualizar o mapeamento de rotas/permissões em `stem-erp/src/middleware.ts` (e `UserModulePermissions` onde aplicável)
- [X] T004 [P] Adicionar item de navegação "Portfólios" (`/portfolio`) na barra lateral fixa e menu gaveta mobile em `stem-erp/src/components/layout/app-sidebar.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema Prisma (7 models + 7 enums), tipos compartilhados, criptografia, RBAC, schemas Zod, storage Signed URL e registry dos 4 agentes.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes desta fase estar concluída.

- [X] T005 Executar backup obrigatório (`npm run db:backup` em `stem-erp/`) e adicionar enums (`PortfolioCategory`, `ContextDocType`, `PortfolioSourceType`, `PortfolioThreadStatus`, `PortfolioMessageRole`, `CanvaEditOperationType`, `EditProposalStatus`) e models (`CanvaConnection`, `PortfolioContextDocument`, `PortfolioContextCache`, `PortfolioThread`, `PortfolioMessage`, `PortfolioEvaluation`, `CanvaEditProposal`) com relações `Team`/`User` e índices em `stem-erp/prisma/schema.prisma`, aplicando via `npm run db:safe-push` e `npx prisma generate`
- [X] T006 [P] Criar tipos e DTOs estritos (sem `any`) do Módulo Portfólio em `stem-erp/src/types/portfolio.ts`
- [X] T007 [P] Implementar criptografia/descriptografia `AES-256-GCM` (formato `iv:authTag:ciphertext`, chave 32 bytes via `CANVA_TOKEN_ENCRYPTION_KEY`) em `stem-erp/src/lib/portfolio/crypto.ts`
- [X] T008 [P] Implementar matriz RBAC do módulo (`canManageGlobalContext`, `canManageTeamContext`, `canManageCanvaConnection`, `canMutatePortfolio`, `canArchiveThread` bloqueando `AUDITOR` em toda mutação e isolando `teamId`) em `stem-erp/src/lib/portfolio/permissions.ts`
- [X] T009 [P] Criar schemas Zod para todos os DTOs, validação de PDF (`mimeType === "application/pdf"`, `1 <= fileSizeBytes <= 52428800`, `title` 3–140 chars, `season` formato `YYYY/YYYY`), Scorecard (`criteriaBreakdown`, `priorityActions`) e tool call `propose_canva_edit` em `stem-erp/src/lib/portfolio/schemas.ts`
- [X] T010 [P] Implementar helper do Supabase Storage (bucket privado `portfolio-context`, `createSignedUploadUrl`, `downloadFileBuffer`, `deleteStorageObject`, path `${scope}/${category}/${uuid}.pdf`) em `stem-erp/src/lib/portfolio/storage.ts`
- [X] T011 [P] Implementar rate limiter por `userId` e `teamId` (janela deslizante configurável para chat e scorecards) em `stem-erp/src/lib/portfolio/rate-limit.ts`
- [X] T012 [P] Criar contrato `AgentDefinition` (incluindo `quickPrompts` e diretiva anti-Prompt Injection `<portfolio_content>`) em `stem-erp/src/lib/portfolio/agents/agent.interface.ts`
- [X] T013 [P] Implementar os 4 agentes fixos (`PROJECT_MANAGEMENT`, `ENTERPRISE`, `ENGINEERING`, `SOCIAL_PROJECT`) e `agent.registry.ts` em `stem-erp/src/lib/portfolio/agents/project-management.agent.ts`, `stem-erp/src/lib/portfolio/agents/enterprise.agent.ts`, `stem-erp/src/lib/portfolio/agents/engineering.agent.ts`, `stem-erp/src/lib/portfolio/agents/social-project.agent.ts` e `stem-erp/src/lib/portfolio/agents/agent.registry.ts`
- [X] T014 [P] Escrever testes unitários de `crypto.ts`, `permissions.ts`, `schemas.ts`, `rate-limit.ts` e `agent.registry.ts` em `stem-erp/src/lib/portfolio/__tests__/foundation.test.ts`

**Checkpoint**: Fundação pronta — schema sincronizado com segurança, RBAC/criptografia/Zod/agents validados por testes unitários.

---

## Phase 3: User Story 1 - Gestão de Documentos de Contexto por Agente (Priority: P1) 🎯 MVP

**Goal**: Permitir que `SUPER_ADMIN` e `TEAM_COACH` cadastrem, ativem/desativem e removam PDFs de referência (Rubricas, Benchmarks, Regulamentos, Modelos) por disciplina e temporada usando Signed Upload URLs, com sync automático para Gemini Files API e invalidação de `PortfolioContextCache`.

**Independent Test**: Acessar `/portfolio/contexto` como `TEAM_COACH`/`SUPER_ADMIN`, subir PDF <= 50 MB, alternar ativo/inativo, validar paginação fixa de 10 itens + menu de engrenagem e confirmar bloqueio para `AUDITOR`/`TEAM_LEAD`.

### Tests for User Story 1

- [X] T015 [P] [US1] Escrever testes unitários do `ContextSyncService` (expiração 48h com margem de 60 min, cálculo de `contextHash` SHA-256 e invalidação de `PortfolioContextCache`) em `stem-erp/src/lib/portfolio/__tests__/context-sync.service.test.ts`
- [X] T016 [P] [US1] Escrever testes de componente Testing Library para `ContextDocumentsTable` e `ContextUploadDialog` cobrindo estados `loading`, `error`, `empty`, `success`, validação Zod e paginação de 10 itens em `stem-erp/src/components/portfolio/__tests__/context-manager.test.tsx`

### Implementation for User Story 1

- [X] T017 [US1] Implementar `ContextSyncService` (re-upload transparente Supabase -> Gemini Files API quando expirado ou <1h, criação/reuso/invalidação de `PortfolioContextCache` >32k tokens) em `stem-erp/src/lib/portfolio/services/context-sync.service.ts`
- [X] T018 [P] [US1] Implementar `POST /api/portfolio/context/upload-url` (Signed Upload URL validando RBAC, `isGlobal` exclusivo para `SUPER_ADMIN`, `application/pdf` e `<= 50 MB`) em `stem-erp/src/app/api/portfolio/context/upload-url/route.ts`
- [X] T019 [P] [US1] Implementar `GET` (paginação fixa `pageSize: 10`, filtros `category`/`docType`/`season`/`isActive`/`search`, escopo global + `teamId`) e `POST` (persiste `PortfolioContextDocument` e invalida cache) em `stem-erp/src/app/api/portfolio/context/route.ts`
- [X] T020 [P] [US1] Implementar `PATCH` (toggle `isActive`, editar `title`/`season`) e `DELETE` (remove registro + objeto no Supabase Storage e invalida cache) em `stem-erp/src/app/api/portfolio/context/[docId]/route.ts`
- [X] T021 [P] [US1] Criar service HTTP de contexto (incluindo upload direto `PUT` na Signed URL com progresso e cálculo SHA-256 no cliente) em `stem-erp/src/services/portfolio/portfolio-context.service.ts`
- [X] T022 [US1] Criar hook `usePortfolioContext` (React Query, filtros, paginação fixa 10, mutations de upload/toggle/delete) em `stem-erp/src/hooks/portfolio/use-portfolio-context.ts`
- [X] T023 [P] [US1] Criar `ContextUploadDialog` (React Hook Form + Zod, `DialogContent` responsivo e labels nivelados `min-h-[2rem] flex items-end`) em `stem-erp/src/components/portfolio/context-upload-dialog.tsx`
- [X] T024 [P] [US1] Criar `ContextDocumentsTable` (`@tanstack/react-table` com `pageSize: 10`, 4 controles de paginação, menu de engrenagem `Settings` + `DropdownMenu`, `tv()` sem cores hardcoded e 4 estados de UI) em `stem-erp/src/components/portfolio/context-documents-table.tsx`
- [X] T025 [US1] Criar página `/portfolio/contexto` envolvida em `<DashboardShell>` com `title` e `subtitle` explícitos integrando `ContextDocumentsTable` e `ContextUploadDialog` em `stem-erp/src/app/portfolio/contexto/page.tsx`

**Checkpoint**: Gestão de Contexto funcional e testável de forma independente.

---

## Phase 4: User Story 2 - Hub de Portfólios e Análise Assistida por Chat com Fallback PDF (Priority: P1) 🎯 MVP

**Goal**: Permitir que a equipe crie conversas compartilhadas escolhendo obrigatoriamente um dos 4 agentes com upload de PDF (e re-upload de v2/v3), converse via streaming SSE com Quick Prompts e `AbortController`, respeitando isolamento de equipe e modo somente leitura para `AUDITOR`.

**Independent Test**: Criar thread PDF em `/portfolio`, conversar via SSE usando Quick Prompt, interromper geração, subir PDF v2 mantendo histórico, validar visibilidade por outro membro da equipe e bloqueio de mutação para `AUDITOR`.

### Tests for User Story 2

- [X] T026 [P] [US2] Escrever testes unitários do `AgentOrchestratorService` (sliding window >14 mensagens, encapsulamento `<portfolio_content>`, sync do fallback PDF 48h e política de seleção de modelo) em `stem-erp/src/lib/portfolio/__tests__/agent-orchestrator.service.test.ts`
- [X] T027 [P] [US2] Escrever testes de componente Testing Library para `ThreadsTable`, `NewThreadDialog` e `ChatMessageList` (4 estados UI, modo somente leitura para `AUDITOR`, Quick Prompts e paginação 10) em `stem-erp/src/components/portfolio/__tests__/portfolio-chat.test.tsx`

### Implementation for User Story 2

- [X] T028 [US2] Implementar `AgentOrchestratorService` (orquestração de `ContextSyncService`, sync de `fallbackPdfGeminiUri`, sliding window com `conversationSummary`, proteção anti-Prompt Injection e gerador assíncrono de eventos SSE `status`/`delta`/`done`/`error`) em `stem-erp/src/lib/portfolio/services/agent-orchestrator.service.ts`
- [X] T029 [P] [US2] Implementar `POST /api/portfolio/threads/upload-url` (Signed Upload URL para PDFs de portfólio da equipe) em `stem-erp/src/app/api/portfolio/threads/upload-url/route.ts`
- [X] T030 [P] [US2] Implementar `GET` (listagem paginada 10 itens filtrada por `teamId`/`category`/`season`/`status`/`search`) e `POST` (criação de `PortfolioThread` bloqueando `AUDITOR`) em `stem-erp/src/app/api/portfolio/threads/route.ts`
- [X] T031 [P] [US2] Implementar `GET` (detalhes da thread, mensagens, scorecards, propostas e `contextStatus: { hasActiveRubric, activeDocsCount, missingDocTypes }` com validação de `teamId`) e `PATCH` (arquivar/reativar para `SUPER_ADMIN`/`TEAM_COACH`; re-upload PDF incrementando `fallbackPdfVersion` e gravando mensagem `SYSTEM`) em `stem-erp/src/app/api/portfolio/threads/[threadId]/route.ts`
- [X] T032 [US2] Implementar `POST /api/portfolio/threads/[threadId]/messages` com SSE (`Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`, heartbeat a cada 15s, rate limiting e gravação de `tokenUsage`/`latencyMs`) em `stem-erp/src/app/api/portfolio/threads/[threadId]/messages/route.ts`
- [X] T033 [P] [US2] Criar service HTTP e leitor SSE com `AbortController` em `stem-erp/src/services/portfolio/portfolio-chat.service.ts`
- [X] T034 [P] [US2] Criar hooks `usePortfolioHub` e `usePortfolioChat` (React Query com polling leve para sincronizar mensagens da equipe, streaming SSE, abort e upload de nova versão PDF) em `stem-erp/src/hooks/portfolio/use-portfolio-hub.ts` e `stem-erp/src/hooks/portfolio/use-portfolio-chat.ts`
- [X] T035 [P] [US2] Criar `AgentSelectorCards`, `NewThreadDialog` e `ThreadsTable` (cards com `tv()`, modal responsivo com labels alinhados `min-h-[2rem]`, tabela com `pageSize: 10` e menu de engrenagem) em `stem-erp/src/components/portfolio/agent-selector-cards.tsx`, `stem-erp/src/components/portfolio/new-thread-dialog.tsx` e `stem-erp/src/components/portfolio/threads-table.tsx`
- [X] T036 [P] [US2] Criar `ChatMessageList` (Markdown, indicadores de etapa SSE, aviso não-bloqueante quando `contextStatus.hasActiveRubric === false`, Quick Prompts, botão "Parar geração", upload de PDF v2 e restrição visual para `AUDITOR`) em `stem-erp/src/components/portfolio/chat-message-list.tsx`
- [X] T037 [US2] Criar páginas `/portfolio` (`PortfolioHubPage`) e `/portfolio/[threadId]` (`PortfolioChatPage`) envolvidas em `<DashboardShell>` com `title` e `subtitle` específicos em `stem-erp/src/app/portfolio/page.tsx` e `stem-erp/src/app/portfolio/[threadId]/page.tsx`

**Checkpoint**: MVP completo (US1 + US2) operacional ponta a ponta com fallback PDF.

---

## Phase 5: User Story 3 - Scorecard Estruturado por Critério da Rubrica e Exportação em PDF (Priority: P2)

**Goal**: Gerar avaliações estruturadas (`PortfolioEvaluation`) validadas por Zod com nota por critério, páginas de evidência, plano de ação priorizado, histórico comparativo entre versões e exportação em PDF via `jspdf`.

**Independent Test**: Acionar geração de Scorecard dentro de uma thread, verificar detalhamento por critério e histórico comparativo, clicar em "Exportar PDF" e validar geração do arquivo.

### Tests for User Story 3

- [X] T038 [P] [US3] Escrever testes unitários do layout/cálculo de pontuação e validação Zod do Scorecard em `stem-erp/src/lib/portfolio/__tests__/scorecard-pdf.test.ts`
- [X] T039 [P] [US3] Escrever testes de componente Testing Library para `ScorecardPanel` (estados `loading`/`empty`/`error`/`success`, histórico de versões e acionamento de exportação PDF) em `stem-erp/src/components/portfolio/__tests__/scorecard-panel.test.tsx`

### Implementation for User Story 3

- [X] T040 [US3] Implementar método `generateStructuredScorecard` (usando `gemini-2.5-pro` + Structured Output validado por Zod + persistência em `PortfolioEvaluation`) em `stem-erp/src/lib/portfolio/services/agent-orchestrator.service.ts`
- [X] T041 [US3] Implementar `GET` e `POST` (com aplicação de `rate-limit.ts` retornando `429 RATE_LIMITED`) em `stem-erp/src/app/api/portfolio/threads/[threadId]/evaluations/route.ts`
- [X] T042 [P] [US3] Implementar layout e exportador PDF do Scorecard usando `jspdf` em `stem-erp/src/lib/portfolio/scorecard-pdf-layout.ts` e `stem-erp/src/lib/portfolio/scorecard-pdf-export.ts`
- [X] T043 [US3] Criar `ScorecardPanel` (exibição de nota total/máxima, critérios com páginas de evidência, plano de ação priorizado, comparativo entre versões e botão "Exportar PDF") em `stem-erp/src/components/portfolio/scorecard-panel.tsx` e integrar em `stem-erp/src/app/portfolio/[threadId]/page.tsx`

**Checkpoint**: Avaliações estruturadas e exportação PDF funcionando de forma independente.

---

## Phase 6: User Story 4 - Integração de Leitura com o Canva (Conta da Equipe e Seletor de Páginas) (Priority: P2)

**Goal**: Conectar conta Canva por equipe via OAuth 2.0 + PKCE com tokens criptografados e refresh serializado por advisory lock, buscar designs, manter snapshot atualizável ("Sincronizar Canva") e oferecer seletor visual de miniaturas de páginas.

**Independent Test**: Conectar conta Canva como `TEAM_COACH`, criar thread a partir de um design Canva, selecionar páginas específicas pelas miniaturas, enviar pergunta focada nessas páginas e acionar "Sincronizar Canva".

### Tests for User Story 4

- [X] T044 [P] [US4] Escrever testes unitários do `CanvaMcpService` (geração PKCE/state, refresh com mock de advisory lock e tratamento `CANVA_RECONNECT_REQUIRED`) em `stem-erp/src/lib/portfolio/__tests__/canva-mcp.service.test.ts`
- [X] T045 [P] [US4] Escrever testes de componente Testing Library para `CanvaConnectionBanner` e `CanvaPageSelector` em `stem-erp/src/components/portfolio/__tests__/canva-reader.test.tsx`

### Implementation for User Story 4

- [X] T046 [US4] Implementar `CanvaMcpService` (OAuth 2.0 + PKCE `S256`, `pg_advisory_xact_lock` por `teamId` no refresh, `@modelcontextprotocol/sdk` para `search-designs` e `read-design` com geração de `canvaSnapshotJson`) em `stem-erp/src/lib/portfolio/services/canva-mcp.service.ts`
- [X] T047 [P] [US4] Implementar rotas OAuth `GET /api/portfolio/canva/auth` (gravando `{ state, codeVerifier, teamId, userId }` em cookie `httpOnly` cifrado com AES-256-GCM e TTL de 10 min) e `GET /api/portfolio/canva/callback` (validando e limpando cookie, criptografando tokens com AES-256-GCM e fazendo `upsert` em `CanvaConnection`) em `stem-erp/src/app/api/portfolio/canva/auth/route.ts` e `stem-erp/src/app/api/portfolio/canva/callback/route.ts`
- [X] T048 [P] [US4] Implementar `GET`/`DELETE /api/portfolio/canva/status` e `GET /api/portfolio/canva/designs` em `stem-erp/src/app/api/portfolio/canva/status/route.ts` e `stem-erp/src/app/api/portfolio/canva/designs/route.ts`
- [X] T049 [US4] Implementar `POST /api/portfolio/threads/[threadId]/sync-canva` (re-lê design, atualiza `canvaSnapshotJson` e `lastCanvaSyncedAt`) e integrar leitura de snapshot/miniaturas das páginas referenciadas no `AgentOrchestratorService` em `stem-erp/src/app/api/portfolio/threads/[threadId]/sync-canva/route.ts` e `stem-erp/src/lib/portfolio/services/agent-orchestrator.service.ts`
- [X] T050 [P] [US4] Criar service HTTP `portfolio-canva.service.ts` e hook `usePortfolioCanva` em `stem-erp/src/services/portfolio/portfolio-canva.service.ts` e `stem-erp/src/hooks/portfolio/use-portfolio-canva.ts`
- [X] T051 [P] [US4] Criar `CanvaConnectionBanner` (alerta claro para reconexão quando `CANVA_RECONNECT_REQUIRED`) e `CanvaPageSelector` (miniaturas clicáveis para preencher `referencedPages`) em `stem-erp/src/components/portfolio/canva-connection-banner.tsx` e `stem-erp/src/components/portfolio/canva-page-selector.tsx`
- [X] T052 [US4] Integrar busca de designs Canva em `NewThreadDialog`, status em `PortfolioHubPage` e botão "Sincronizar Canva" + `CanvaPageSelector` em `PortfolioChatPage` nos arquivos `stem-erp/src/components/portfolio/new-thread-dialog.tsx`, `stem-erp/src/app/portfolio/page.tsx` e `stem-erp/src/app/portfolio/[threadId]/page.tsx`

**Checkpoint**: Leitura integrada do Canva, sincronização e seletor visual de páginas operacionais.

---

## Phase 7: User Story 5 - Edição Assistida no Canva com Aprovação Humana (Human-in-the-Loop) (Priority: P3)

**Goal**: Permitir que o agente proponha alterações em elementos do Canva via tool `propose_canva_edit`, exibir card *Antes vs. Depois* com edição manual antes do envio e aplicar alterações com trava otimista, validação anti-conflito de `originalText` e auditoria completa.

**Independent Test**: Gerar proposta pendente em thread Canva, ajustar manualmente o texto proposto no card, clicar em "Aplicar no Canva" verificando status `APPLIED` + autor/data; testar clique duplo e conflito de texto alterado no Canva confirmando `409 Conflict` e status `FAILED` sem sobrescrita.

### Tests for User Story 5

- [X] T053 [P] [US5] Escrever testes unitários do `CanvaEditService` (trava otimista em concorrência, detecção de conflito `CANVA_TEXT_CONFLICT`, aplicação de `editedProposedText` e auditoria `appliedByUserId`/`appliedAt`) em `stem-erp/src/lib/portfolio/__tests__/canva-edit.service.test.ts`
- [X] T054 [P] [US5] Escrever testes de componente Testing Library para `CanvaEditProposalCard` (diff *Antes vs. Depois*, ajuste manual do texto proposto, estados `PENDING`/`APPLIED`/`REJECTED`/`FAILED` e ocultação de ações para `AUDITOR`) em `stem-erp/src/components/portfolio/__tests__/canva-edit-proposal-card.test.tsx`

### Implementation for User Story 5

- [X] T055 [US5] Habilitar Function Calling `propose_canva_edit` validado com Zod no `AgentOrchestratorService`, persistindo `CanvaEditProposal` (`PENDING`) e emitindo evento SSE `proposal` em `stem-erp/src/lib/portfolio/services/agent-orchestrator.service.ts`
- [X] T056 [US5] Implementar `CanvaEditService` (trava otimista `updateMany` onde `status = 'PENDING'`, reabertura de transação Canva, validação de `originalText`, execução de `edit-design` para `REPLACE_TEXT`/`FORMAT_TEXT`/`DELETE_ELEMENT`/`REPLACE_IMAGE`, commit e atualização de auditoria/snapshot) em `stem-erp/src/lib/portfolio/services/canva-edit.service.ts`
- [X] T057 [P] [US5] Implementar `POST /api/portfolio/edit-proposals/[proposalId]/apply` (aceitando `editedProposedText` opcional, retornando `409 Conflict` em duplicidade ou conflito de texto) e `POST /api/portfolio/edit-proposals/[proposalId]/reject` em `stem-erp/src/app/api/portfolio/edit-proposals/[proposalId]/apply/route.ts` e `stem-erp/src/app/api/portfolio/edit-proposals/[proposalId]/reject/route.ts`
- [X] T058 [US5] Criar `CanvaEditProposalCard` (diff *Antes vs. Depois* com tokens semânticos em `tv()`, textarea editável para ajuste fino antes de aprovar, ações "Aplicar no Canva" e "Descartar", badge de status e aviso de conflito) em `stem-erp/src/components/portfolio/canva-edit-proposal-card.tsx` e integrar em `stem-erp/src/components/portfolio/chat-message-list.tsx`

**Checkpoint**: Fluxo completo de edição assistida HITL com segurança e auditoria concluído.

---

## Phase 8: Polish, E2E & Cross-Cutting Concerns

**Purpose**: Cobertura E2E desktop + mobile, auditoria de acessibilidade/Design System e Quality Gates finais.

- [X] T059 [P] Escrever suite E2E Playwright cobrindo gestão de contexto, chat SSE com fallback PDF v1/v2, Scorecard + PDF e fluxo HITL Canva (com mocks determinísticos de Gemini e Canva MCP) em viewports desktop (`1280x720`) e mobile (`375x667`) em `stem-erp/e2e/portfolio.spec.ts`
- [X] T060 Revisar conformidade visual e estrutural de todos os componentes do módulo (zero cores hardcoded, `tailwind-variants` fora do render, `<DashboardShell>` com `title`/`subtitle`, `pageSize: 10`, menu de engrenagem, labels `min-h-[2rem]` e acessibilidade `aria-label`) em `stem-erp/src/components/portfolio/` e `stem-erp/src/app/portfolio/`
- [X] T061 Executar todos os Quality Gates (`npx tsc --noEmit`, `npm run lint`, `npm test` e `npx playwright test e2e/portfolio.spec.ts`) a partir de `stem-erp/` e validar cenários de `specs/017-modulo-portfolio-ia-canva/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — iniciar imediatamente.
- **Phase 2 (Foundational)**: Depende da Phase 1 — **BLOQUEIA** todas as User Stories.
- **Phase 3 (US1 — Gestão de Contexto)** e **Phase 4 (US2 — Hub & Chat PDF)**: Dependem da Phase 2; formam o **MVP** (`US2` consome `ContextSyncService` de `US1` para rubricas ativas).
- **Phase 5 (US3 — Scorecard & PDF)**: Depende da Phase 4 (`PortfolioThread` + `AgentOrchestratorService`).
- **Phase 6 (US4 — Canva Leitura)**: Depende da Phase 4 (pode rodar em paralelo com a Phase 5!).
- **Phase 7 (US5 — Canva HITL)**: Depende da Phase 6 (`CanvaMcpService` + snapshot).
- **Phase 8 (Polish & E2E)**: Depende das fases concluídas.

### Parallel Opportunities

```bash
# Phase 2 (Foundational) após T005:
T006 (types) | T007 (crypto) | T008 (permissions) | T009 (schemas) | T010 (storage) | T011 (rate-limit) | T012-T013 (agents)

# Phase 3 (US1):
T018 (upload-url) | T019 (context route) | T020 (context/[docId]) | T021 (front service) | T023 (upload dialog) | T024 (table)

# Phase 5 (US3) e Phase 6 (US4) podem ser executadas em paralelo após o MVP (US1 + US2).
```

## Implementation Strategy

### MVP First (Phase 1 + Phase 2 + US1 + US2)
1. Concluir Setup + Foundational (`T001`–`T014`).
2. Entregar **US1** (Gestão de Contexto) + **US2** (Chat SSE com 4 agentes + Fallback PDF v1/v2) (`T015`–`T037`).
3. Validar ponta a ponta — a equipe já consegue avaliar portfólios com rubricas oficiais mesmo antes de configurar credenciais OAuth do Canva.

### Incremental Delivery
1. **Incremento 2**: Adicionar **US3** (Scorecard estruturado + PDF) e **US4** (Canva OAuth + Leitura + Seletor de Páginas) em paralelo.
2. **Incremento 3**: Adicionar **US5** (Edição assistida HITL no Canva) + **Phase 8** (E2E Playwright + Quality Gates + PR para `main`).
