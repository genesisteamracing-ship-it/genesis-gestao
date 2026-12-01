# Contracts: Layout, Exportação PDF e Interface do Diagrama de Caminho de Risco

**Feature**: `013-portfolio-risk-path`  
**Date**: 2026-11-30

## 1. Motor de Layout Puro (`stem-erp/src/lib/risk-path-diagram-layout.ts`)

### `computeRiskPathDiagramLayout(params)`

- **Entrada**:
  - `tasks: readonly TaskRecord[]`
  - `edges: readonly TaskEdge[]`
  - `selectedRisk: TaskRisk | null`
  - `teamName?: string`
  - `locale?: AppLocale` (default `"pt-BR"`)
- **Regras de negócio garantidas**:
  1. Inclui todas as tarefas vinculadas por arestas no cronograma (mais eventuais tarefas do caminho selecionado), garantindo visão de fluxo completo com ramos paralelos.
  2. Insere o nó inicial `START` / `INÍCIO` na coluna `0`, conectado a todas as tarefas raiz (`level === 0`) do fluxo.
  3. Destaca (`isHighlighted = true`) o nó inicial, todos os nós presentes em `selectedRisk.taskIds` e as arestas consecutivas `START → taskIds[0]` e `taskIds[i] → taskIds[i + 1]`.
  4. Formata a duração de cada cartão exclusivamente em dias (`"1 dia"` / `"10 dias"` em `pt-BR`; `"1 day"` / `"10 days"` em `en-US`).
  5. Dimensiona `page.widthMm` e `page.heightMm` dinamicamente (`>= 297×210mm`) para garantir que 100% dos nós fiquem dentro de `canvas` e respeitem reserva inferior de rodapé (`>= 15mm`), sem cortes.

### `buildRiskPathPdfFilename(teamName?, pathName?, date?, locale?)`

- Retorna nome padronizado sem acentos:
  - `pt-BR`: `caminho-de-risco-<team>-<path>-YYYY-MM-DD.pdf`
  - `en-US`: `risk-path-<team>-<path>-YYYY-MM-DD.pdf`

## 2. Exportador PDF Vetorial (`stem-erp/src/lib/risk-path-pdf-export.ts`)

### `exportRiskPathToPdf(params): Promise<{ filename: string }>`

- **Entrada**: `{ tasks, edges, selectedRisk, teamName?, locale? }`
- **Comportamento**:
  - Gera PDF de **página única** com formato dinâmico `[layout.page.widthMm, layout.page.heightMm]`.
  - Traduz nomes de atividades em lote via `translatePdfTexts` quando `locale === "en-US"`, com fallback seguro.
  - Desenha cabeçalho institucional (paleta da equipe: `brandNavy`, `brandBlue`, `brandYellow`), legenda (Caminho de Risco destacado vs. Demais atividades paralelas), arestas ortogonais de 90° com setas, cartões chanfrados (`doc.lines`) com nome + duração e rodapé padronizado.

## 3. Interface Web (`stem-erp/src/components/tasks/`)

- `TaskRiskView` recebe `teamName?: string` (de `tasks-view.tsx`) e renderiza:
  - Barra superior com seletor de caminho salvo, alternador em pílula (`Fluxo (Canvas)` / `Lista`), botão `Exportar PDF` (habilitado quando há fluxo válido, inclusive para `AUDITOR`), e ações existentes (`Novo caminho`, `Editar caminho`, `Destacar no Gantt`).
  - `RiskPathCanvas` (com `@xyflow/react`, `RiskPathNode` chanfrado via `tv`, controles `ZoomIn`/`ZoomOut`/`FitView`, `<Background variant={BackgroundVariant.Dots} />` e `<MiniMap />`) selecionado por padrão.
  - Visão `Lista` preservando a lista numerada existente + alerta de caminho incompleto.
