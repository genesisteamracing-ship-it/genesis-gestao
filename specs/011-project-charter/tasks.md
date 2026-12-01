---

description: "Task list for Submódulo Project Charter (Termo de Abertura do Projeto)"
---

# Tasks: Submódulo Project Charter (Termo de Abertura do Projeto)

**Input**: Design documents from `/specs/011-project-charter/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/project-charter-actions.md`, `quickstart.md`

**Tests**: Obrigatórios conforme Princípio IV da Constituição do Éden (100% de cobertura dos esquemas Zod e camada pura de layout PDF / regras de negócio).

**Organization**: Tarefas agrupadas por fase e User Story para entrega incremental, testável e independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executado em paralelo (arquivos distintos, sem dependência de tarefas incompletas)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`)
- Todos os caminhos de arquivo são relativos à raiz do repositório (`stem-erp/...`)

---

## Phase 1: Setup (Backup & Schema Database Guardrails)

**Purpose**: Preparar o banco de dados de forma 100% segura e aditiva conforme Guardrails de Banco de Dados.

- [X] T001 Executar snapshot e backup obrigatório pré-migração executando `npm run db:backup` em `stem-erp/`
- [X] T002 Adicionar o modelo `ProjectCharter` (campos `id`, `teamId`, `seasonLabel`, `memberResponsibilities Json @default("{}")`, `projectDescription String @default("")`, `projectJustification String @default("")`, `keyMilestones String @default("")`, `evaluationCriteria Json @default("[]")`, `assumptions Json @default("[]")`, `constraints Json @default("[]")`, `resources Json @default("[]")`, `updatedById String?`, `createdAt`, `updatedAt`, `@@unique([teamId, seasonLabel])`, `@@index([teamId])`) e relação `projectCharters ProjectCharter[]` em `Team` no arquivo `stem-erp/prisma/schema.prisma`
- [X] T003 Aplicar alteração aditiva de schema via `npm run db:safe-push` e gerar cliente Prisma via `npx prisma generate` em `stem-erp/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestrutura compartilhada (tipos, validação Zod, Server Actions, estilos `tv`, navegação lateral e i18n) que desbloqueia todas as User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve ser iniciada antes da conclusão desta fase.

- [X] T004 [P] Criar tipos e DTOs estritos (`EvaluationCriterionItem`, `ProjectCharterMemberDTO`, `ProjectCharterDataDTO`, `ProjectCharterBundleDTO`, `SaveProjectCharterInput`) sem uso de `any` em `stem-erp/src/types/project-charter.ts`
- [X] T005 [P] Criar esquemas Zod (`evaluationCriterionSchema`, `saveProjectCharterSchema`) e normalizadores puros (limites: `acceptanceCriteria` ≤ 500, `testingAndEvaluation` ≤ 1500, `deliveryDate` ≤ 300, `responsibleDepartment` ≤ 300, `reviewApprovalAndAcceptance` ≤ 300, itens de `assumptions`/`constraints`/`resources` ≤ 600, `memberResponsibilities` ≤ 1000, textos longos ≤ 10000; descarte de linhas e bullets 100% vazios após `trim()`) em `stem-erp/src/lib/validations/project-charter.ts`
- [X] T006 [P] Escrever testes unitários cobrindo 100% dos esquemas Zod, limites de tamanho e descarte de entradas vazias em `stem-erp/src/lib/validations/__tests__/project-charter-validation.test.ts`
- [X] T007 [P] Criar variações e slots de estilo com `tailwind-variants` (`tv`) usando exclusivamente tokens semânticos do Design System em `stem-erp/src/components/project-charter/project-charter-styles.ts`
- [X] T008 Implementar `getProjectCharterBundleAction` (isolado por `teamId` + `seasonLabel`, filtrando usuários ativos com `role: { not: "SUPER_ADMIN" }` e consolidando riscos, stakeholders, comunicação e orçamento) e `saveProjectCharterAction` (validação via `saveProjectCharterSchema.safeParse`, bloqueio explícito para `AUDITOR`, `upsert` por `teamId_seasonLabel` e `revalidatePath("/documentos/project-charter")`) em `stem-erp/src/actions/project-charter.actions.ts`
- [X] T009 [P] Adicionar o subitem `Project Charter` (`/documentos/project-charter`) em `DOCUMENTS_SUB_ITEMS` e ajustar destaque de rota ativa exata para `/documentos` em `stem-erp/src/components/layout/app-sidebar.tsx` e `stem-erp/src/components/layout/mobile-nav-drawer.tsx`
- [X] T010 [P] Adicionar traduções PT-BR / EN-US para menus, títulos, subtítulos, seções e colunas do Project Charter em `stem-erp/src/lib/i18n/translations.ts`

**Checkpoint**: Fundação pronta — User Stories 1, 2 e 3 podem avançar de forma organizada.

---

## Phase 3: User Story 1 - Navegação no Submódulo e Preenchimento das Seções Manuais (Priority: P1) 🎯 MVP

**Goal**: Permitir que usuários com acesso a Documentos naveguem para `/documentos/project-charter`, preencham todas as seções manuais (responsabilidades por membro na seção 1, textos multilinha nas seções 2–4, tabela de 5 colunas na seção 5 e listas dinâmicas de bullets nas seções 6, 7 e 11) e salvem os dados por equipe e temporada, respeitando modo somente leitura para `AUDITOR`.

**Independent Test**: Acessar **Documentos → Project Charter**, preencher seções 1, 2, 3, 4, 5, 6, 7 e 11, salvar, recarregar a página e confirmar persistência integral; repetir com perfil `AUDITOR` confirmando modo somente leitura.

### Implementation for User Story 1

- [X] T011 [P] [US1] Implementar custom hook `useProjectCharter` gerenciando estado editável das seções manuais, dirty state, salvamento via `saveProjectCharterAction`, feedback toast (`sonner`), tratamento de erro com retry e flag `isReadOnly` para `AUDITOR` em `stem-erp/src/components/project-charter/use-project-charter.ts`
- [X] T012 [P] [US1] Implementar componente `CharterMembersSection` (Seção `1. Members and Their Roles`: exibe membros ativos da equipe sem `SUPER_ADMIN` com nome, cargo/função e campo editável de responsabilidades, <150 linhas) em `stem-erp/src/components/project-charter/charter-members-section.tsx`
- [X] T013 [P] [US1] Implementar componente `CharterEvaluationTable` (Seção `5. Evaluation Criteria`: tabela dinâmica editável com exatamente as 5 colunas `Acceptance Criteria`, `Testing and Evaluation`, `Delivery Date`, `Responsible Department` e `Review, Approval, and Acceptance`, botões de adicionar/remover linha, layout mobile-first e alinhamento nivelado de labels/inputs) em `stem-erp/src/components/project-charter/charter-evaluation-table.tsx`
- [X] T014 [P] [US1] Implementar componente reutilizável `CharterBulletListSection` (para Seções `6. Assumptions`, `7. Constraints` e `11. Resources`: inputs dinâmicos individuais com adicionar/remover itens, acessibilidade `aria-label` e estado vazio limpo) em `stem-erp/src/components/project-charter/charter-bullet-list-section.tsx`
- [X] T015 [US1] Implementar `ProjectCharterView` envolvendo a tela em `<DashboardShell>` com `title` e `subtitle` próprios, integrando `CharterMembersSection`, campos multilinha das Seções `2. Project Description`, `3. Project Justification` e `4. Key Milestones`, `CharterEvaluationTable`, `CharterBulletListSection` (seções 6, 7 e 11), barra de ações (Salvar / Exportar PDF) e estados completos (*Loading*, *Error* com retry, *Empty*, *Success*) em `stem-erp/src/components/project-charter/project-charter-view.tsx`
- [X] T016 [US1] Criar Server Component da rota `/documentos/project-charter` com `requireModuleAccess("documents")`, carregamento paralelo de `getDashboardMetricsAction()` + `getProjectCharterBundleAction()` e `<Suspense>` com fallback em `stem-erp/src/app/documentos/project-charter/page.tsx`

**Checkpoint**: User Story 1 (MVP) funcional e testável de forma independente.

---

## Phase 4: User Story 2 - Consolidação Automática das Seções Integradas (Priority: P2)

**Goal**: Exibir na interface do Project Charter a prévia consolidada e sincronizada dos módulos integrados (`8. Risks`, `9. Stakeholders`, `10. Communication Plan`, `12. Budget` e `13. Signatures and Approval` sem `SUPER_ADMIN`), com estados vazios informativos.

**Independent Test**: Verificar na tela de `/documentos/project-charter` que os resumos das seções 8, 9, 10, 12 e 13 refletem em tempo real os registros da equipe/temporada ativa e que nenhum usuário `SUPER_ADMIN` é listado.

### Implementation for User Story 2

- [X] T017 [P] [US2] Implementar `CharterIntegratedPreview` exibindo prévias compactas e estados vazios das Seções `8. Risks`, `9. Stakeholders`, `10. Communication Plan`, `12. Budget` (valores em centavos formatados via `formatCurrencyBRL`) e `13. Signatures and Approval` (membros da equipe sem `SUPER_ADMIN`) em `stem-erp/src/components/project-charter/charter-integrated-preview.tsx`
- [X] T018 [US2] Integrar `CharterIntegratedPreview` em `stem-erp/src/components/project-charter/project-charter-view.tsx` na ordem sequencial correta das 13 seções do Termo de Abertura

**Checkpoint**: User Stories 1 e 2 funcionando juntas e mantendo sincronização automática com os módulos da plataforma.

---

## Phase 5: User Story 3 - Geração e Exportação do PDF Completo Bilíngue (13 Seções) (Priority: P1)

**Goal**: Gerar e baixar o PDF oficial unificado do Project Charter com todas as 13 seções numeradas em ordem exata (`1` a `13`), tabela de 5 colunas fiel à imagem de referência em `5. Evaluation Criteria`, bullet lists em `6`, `7` e `11`, tabelas dos relatórios de Riscos, Stakeholders, Comunicação e Orçamento em `8`, `9`, `10` e `12`, bloco formal de assinaturas sem `SUPER_ADMIN` em `13` e suporte bilíngue completo PT-BR / EN-US.

**Independent Test**: Acionar **Exportar PDF** em Português e em Inglês e validar a presença, ordem, formatação, quebras de página, tradução e ausência de `SUPER_ADMIN` em todas as 13 seções.

### Tests for User Story 3 ⚠️

> **NOTE**: Escrever estes testes unitários primeiro para validar as regras puras de montagem do documento.

- [X] T019 [P] [US3] Escrever testes unitários de layout PDF cobrindo ordem exata das 13 seções, exclusão rigorosa de `SUPER_ADMIN` em Seções 1 e 13, fallback de cargo de membro, sanitização de linhas/bullets vazios, preservação de valores monetários em `12. Budget` e títulos/colunas em PT-BR e EN-US em `stem-erp/src/lib/__tests__/project-charter-pdf-layout.test.ts`

### Implementation for User Story 3

- [X] T020 [US3] Implementar camada pura `filterCharterMembers`, `buildProjectCharterPdfData` e `buildProjectCharterPdfFilename` reutilizando `buildRisksPdfData`, `buildStakeholdersPdfData`, `buildCommunicationMatrixPdfData` e `buildBudgetPlanningData` em `stem-erp/src/lib/project-charter-pdf-layout.ts`
- [X] T021 [US3] Implementar renderizador `exportProjectCharterPdf` com `jsPDF` (A4 Paisagem, paleta `STATEMENT_PDF_COLORS`, cabeçalho institucional, paginação automática com repetição de cabeçalhos de tabela, todas as 13 seções na ordem exata, tabela de 5 colunas em `5. Evaluation Criteria`, bullet lists em `6`, `7` e `11`, tabelas integradas em `8`, `9`, `10` e `12`, bloco de assinaturas em `13` e tradução dinâmica em lote via `translatePdfTexts` / `resolveTranslatedPdfText` quando `locale === "en-US"`) em `stem-erp/src/lib/project-charter-pdf-export.ts`
- [X] T022 [US3] Conectar `exportProjectCharterPdf` ao hook `stem-erp/src/components/project-charter/use-project-charter.ts` e ao botão de exportação em `stem-erp/src/components/project-charter/project-charter-view.tsx` com estado de loading e feedback visual

**Checkpoint**: Todas as 3 User Stories completas, integradas e verificáveis ponta a ponta.

---

## Phase 6: Polish, Quality Gates & Entrega

**Purpose**: Garantir conformidade com todos os Quality Gates da Constituição e sincronização remota obrigatória.

- [X] T023 Executar em `stem-erp/` os gates obrigatórios: `npx tsc --noEmit`, `npm run lint` e `npm test`, resolvendo qualquer erro ou alerta
- [X] T024 Revisar conformidade visual e funcional contra `specs/011-project-charter/quickstart.md` (zero cores hardcoded, componentes ≤ 150 linhas, responsividade mobile/desktop, modo somente leitura `AUDITOR`, PT/EN)
- [X] T025 Executar `git pull`, realizar commit convencional (`feat(project-charter): ...`), executar `git push origin <branch>` e abrir/atualizar Pull Request para `main`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — iniciar primeiro (`T001` → `T002` → `T003`).
- **Phase 2 (Foundational)**: Depende de Phase 1 concluída. Bloqueia US1, US2 e US3.
- **Phase 3 (US1 - P1 MVP)**: Depende de Phase 2.
- **Phase 4 (US2 - P2)**: Depende de Phase 2 (e integra na view de US1 em `T018`).
- **Phase 5 (US3 - P1 PDF)**: Depende de Phase 2 (`T019`–`T021` podem ser feitos em paralelo com US1/US2; `T022` conecta ao hook/view de US1).
- **Phase 6 (Polish & Entrega)**: Depende da conclusão das fases anteriores.

### Parallel Opportunities

```bash
# Phase 2 (após T003):
T004 (types) | T005 (validations) | T007 (styles) | T009 (sidebar/mobile) | T010 (i18n)

# Phase 3 (após Phase 2):
T011 (use-project-charter) | T012 (charter-members-section) | T013 (charter-evaluation-table) | T014 (charter-bullet-list-section)

# Phase 4 & 5 em paralelo:
T017 (charter-integrated-preview) | T019 (pdf-layout tests)
```

---

## Implementation Strategy

### MVP First (US1 + US3)
1. Concluir **Phase 1** (Backup + Prisma `ProjectCharter` + `db:safe-push`).
2. Concluir **Phase 2** (Tipos, Zod + testes, Server Actions, Sidebar/Mobile, i18n).
3. Concluir **Phase 3 (US1)** + **Phase 4 (US2)** + **Phase 5 (US3)** em entregas incrementais limpas.
4. Executar **Phase 6** (`tsc --noEmit`, `npm run lint`, `npm test`, `git pull`, commit, push e PR).
