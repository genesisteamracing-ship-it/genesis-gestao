# Data Model: Diagrama de Caminho de Risco para Portfólio

**Feature**: `013-portfolio-risk-path`  
**Date**: 2026-11-30

## 1. Persistência (Sem Alteração no Schema Prisma)

Esta feature **não adiciona nem altera tabelas no PostgreSQL/Prisma**. Ela consome diretamente as entidades já existentes em `TaskWorkspace`:
- `TaskRecord` (`id`, `title`, `deliveryGroup`, `startDate`, `endDate`, `optimisticDays`, `mostLikelyDays`, `pessimisticDays`, `status`)
- `TaskEdge` (`predecessorId`, `successorId`)
- `TaskRisk` (`id`, `name`, `reason`, `taskIds`, `missing`)

## 2. Entidades de Domínio em Memória (`stem-erp/src/lib/risk-path-diagram-layout.ts`)

### `RiskPathDiagramNode`

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `string` | `"__START__"` para o nó inicial ou `task.id` |
| `kind` | `"start" \| "task"` | Identifica se é o nó de partida ou uma atividade do cronograma |
| `title` | `string` | `"INÍCIO"` / `"START"` ou `task.title` |
| `durationLabel` | `string \| null` | `null` no nó inicial; ex.: `"10 dias"` (`pt-BR`) ou `"10 days"` (`en-US`) nas tarefas |
| `durationDays` | `number` | Duração numérica em dias (derivada do PERT ou diferença de datas) |
| `level` | `number` | Coluna horizontal (`0` = START, `1..N` = níveis topológicos das tarefas) |
| `row` | `number` | Índice vertical dentro da coluna |
| `isHighlighted` | `boolean` | `true` para o nó inicial e para nós presentes em `selectedRisk.taskIds` |
| `x` / `y` | `number` | Coordenadas em mm para PDF (e escaláveis para px no React Flow) |
| `width` / `height` | `number` | Dimensões em mm do cartão chanfrado |

### `RiskPathDiagramEdge`

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `string` | Identificador único da aresta (`start->id` ou `pred->succ`) |
| `sourceId` | `string` | ID do nó de origem |
| `targetId` | `string` | ID do nó de destino |
| `startX` / `startY` | `number` | Ponto de saída (meio da borda direita do nó de origem) |
| `endX` / `endY` | `number` | Ponto de entrada (meio da borda esquerda do nó de destino) |
| `isHighlighted` | `boolean` | `true` se a ligação faz parte consecutivamente do caminho de risco selecionado (ou `START → taskIds[0]`) |

### `RiskPathDiagramLayout`

| Campo | Tipo | Descrição |
|---|---|---|
| `title` | `string` | Título do documento (ex.: `"CAMINHO DE RISCO — <Nome>"`) |
| `subtitle` | `string` | Nome da equipe (`"Equipe: ..."` / `"Team: ..."`) |
| `pathName` | `string` | Nome do caminho de risco selecionado |
| `totalPathDaysLabel` | `string` | Soma das durações das etapas do caminho selecionado (ex.: `"54 dias"` / `"54 days"`) |
| `hasCycle` | `boolean` | Indica presença de ciclo nas dependências |
| `cycleMessage` | `string \| null` | Mensagem amigável em caso de ciclo |
| `page` | `{ widthMm: number; heightMm: number }` | Dimensões dinâmicas da página única PDF (`>= 297×210mm`) |
| `canvas` | `{ x: number; y: number; width: number; height: number }` | Área útil do diagrama dentro da página (com reserva de cabeçalho e rodapé) |
| `nodes` | `RiskPathDiagramNode[]` | Todos os nós posicionados |
| `edges` | `RiskPathDiagramEdge[]` | Todas as arestas ortogonais posicionadas |
