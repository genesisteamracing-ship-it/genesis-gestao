---

description: "Task list for Diagrama de Caminho de Risco para Portfólio"
---

# Tasks: Diagrama de Caminho de Risco para Portfólio

**Input**: Design documents from `/specs/013-portfolio-risk-path/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/risk-path-portfolio-diagram.md`, `quickstart.md`

**Tests**: Obrigatórios conforme Princípio IV da Constituição do Éden (cobertura completa do motor puro de layout, destaque do caminho, detecção de ciclo, duração PT/EN e dimensionamento dinâmico sem cortes).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executado em paralelo (arquivos distintos)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`)
- Todos os caminhos são relativos à raiz do repositório (`stem-erp/...`)

---

## Phase 1: Foundational (Motor Puro de Layout, Testes & Traduções)

**Purpose**: Construir a fundação pura compartilhada entre o canvas React Flow e o exportador PDF vetorial, validada por testes unitários.

- [X] T001 [P] Escrever testes unitários cobrindo nó `INÍCIO`/`START`, destaque exato do caminho de risco selecionado e de suas arestas, exibição de ramos paralelos em estilo neutro, convergência de múltiplos ramos, formatação de duração (`1 dia`/`10 dias` e `1 day`/`10 days`), detecção de ciclo e dimensionamento dinâmico da página PDF sem cortes para 25 ramos paralelos em `stem-erp/src/lib/__tests__/risk-path-diagram-layout.test.ts`
- [X] T002 Implementar motor puro `computeRiskPathDiagramLayout` e `buildRiskPathPdfFilename` (reutilizando `calculatePertNetwork`, calculando coordenadas horizontais esquerda→direita, nó `START`/`INÍCIO`, destaque do caminho selecionado, duração compacta em dias e dimensões dinâmicas da página única PDF) em `stem-erp/src/lib/risk-path-diagram-layout.ts`
- [X] T003 [P] Adicionar chaves PT-BR / EN-US do diagrama de Caminho de Risco (como `"Fluxo (Canvas)"`, `"Lista"`, `"Caminho de risco destacado"`, `"Demais atividades"`, `"Duração total do caminho"`) em `stem-erp/src/lib/i18n/translations.ts`

**Checkpoint**: Motor de layout puro e testes unitários passando — US1, US2 e US3 podem avançar.

---

## Phase 2: User Story 1 - Diagrama Horizontal React Flow com Identidade da Equipe (Priority: P1) 🎯 MVP

**Goal**: Renderizar o diagrama horizontal de Caminho de Risco na aba **Caminhos de Risco** com cartões chanfrados (nome + duração em dias), nó inicial `INÍCIO`/`START`, arestas ortogonais com setas, destaque nas cores semânticas da equipe e controles de navegação (ZoomIn, ZoomOut, FitView, MiniMap e alternador Canvas/Lista).

**Independent Test**: Abrir `/tarefas?tab=risks` com um caminho salvo e validar o fluxo horizontal em cartões chanfrados, destaque do caminho nas cores da equipe, troca de caminho no seletor, controles de zoom/enquadramento e alternância entre `Fluxo (Canvas)` e `Lista`.

### Implementation for User Story 1

- [X] T004 [P] [US1] Implementar custom node chanfrado `RiskPathNode` estilizado com `tailwind-variants` (`tv`) usando exclusivamente tokens semânticos (`bg-primary text-primary-foreground` para destaque e `bg-card text-foreground border-border` para ramos paralelos), exibindo nome e duração em dias com `<Handle>` esquerdo/direito em `stem-erp/src/components/tasks/risk-path-node.tsx`
- [X] T005 [US1] Implementar `RiskPathCanvas` usando `@xyflow/react` (container `rounded-2xl border border-border bg-card shadow-xs`, `<Background variant={BackgroundVariant.Dots} gap={24} size={1.2} />`, toolbar superior com legenda, duração total e controles `ZoomIn`/`ZoomOut`/`FitView`, `<MiniMap />` estilizado e arestas `smoothstep` com `MarkerType.ArrowClosed`) em `stem-erp/src/components/tasks/risk-path-canvas.tsx`
- [X] T006 [US1] Evoluir `TaskRiskView` para exibir por padrão `RiskPathCanvas` com alternador em pílula `Fluxo (Canvas)` / `Lista`, alerta de ciclo ou caminho incompleto, estado vazio limpo e preservação de todas as ações de criação/edição/Gantt (respeitando `canEdit`) em `stem-erp/src/components/tasks/task-risk-view.tsx`
- [X] T007 [US1] Passar `teamName={shell.activeTeam?.name}` para `TaskRiskView` em `stem-erp/src/components/tasks/tasks-view.tsx`

**Checkpoint**: User Story 1 (MVP) funcional e testável de forma independente.

---

## Phase 3: User Story 2 - Exportação PDF Vetorial de Página Única para Portfólio (Priority: P1)

**Goal**: Permitir exportar o diagrama completo do Caminho de Risco em **PDF vetorial de página única sem cortes**, com cartões chanfrados, cores oficiais da equipe (azul institucional + acento amarelo), setas ortogonais, nome da atividade + duração em dias, cabeçalho, legenda, rodapé e suporte bilíngue PT-BR / EN-US.

**Independent Test**: Acionar **Exportar PDF** na aba **Caminhos de Risco** em Português e em Inglês e validar que o arquivo gerado exibe todo o diagrama em uma única página sem cortes, nas cores da equipe, com nomes e durações traduzidos.

### Implementation for User Story 2

- [X] T008 [US2] Implementar `exportRiskPathToPdf` em `stem-erp/src/lib/risk-path-pdf-export.ts` usando `jsPDF` com página única de dimensões dinâmicas (`[layout.page.widthMm, layout.page.heightMm]`), cabeçalho institucional da equipe, legenda, arestas ortogonais de 90° com setas, nós chanfrados vetoriais (`doc.lines`) com cores da equipe (`STATEMENT_PDF_COLORS`), rodapé alinhado à largura/altura real da página e tradução dinâmica em lote via `translatePdfTexts` / `resolveTranslatedPdfText` quando `locale === "en-US"`
- [X] T009 [US2] Conectar `exportRiskPathToPdf` ao botão **Exportar PDF** em `stem-erp/src/components/tasks/task-risk-view.tsx` (habilitado inclusive para `AUDITOR` quando houver fluxo válido, com estado de carregamento e toast `sonner`)

**Checkpoint**: User Stories 1 e 2 completas e integradas.

---

## Phase 4: User Story 3 & Polish, Quality Gates e Entrega

**Purpose**: Garantir aderência à convergência/marcos, modo somente leitura, Quality Gates obrigatórios e sincronização remota com Pull Request.

- [X] T010 [US3] Revisar visualização de convergência de múltiplos ramos paralelos, alerta de caminho incompleto e modo somente leitura (`AUDITOR`) em `stem-erp/src/components/tasks/task-risk-view.tsx` e `stem-erp/src/components/tasks/risk-path-canvas.tsx`
- [X] T011 Executar em `stem-erp/` os gates obrigatórios: `npx tsc --noEmit`, `npm run lint` e `npm test`, resolvendo qualquer erro
- [X] T012 Executar `git pull`, commit convencional (`feat(risk-path): ...`), `git push origin <branch>` e abrir/atualizar Pull Request para `main`

---

## Dependencies & Execution Order

- **Phase 1 (Foundational)**: `T001` + `T003` em paralelo → `T002`.
- **Phase 2 (US1 — MVP)**: `T004` → `T005` → `T006` → `T007`.
- **Phase 3 (US2 — PDF)**: `T008` (pode rodar em paralelo com Phase 2 após `T002`) → `T009`.
- **Phase 4 (US3 & Polish)**: `T010` → `T011` → `T012`.
