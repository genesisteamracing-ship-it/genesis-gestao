# Phase 0 Research: Diagrama de Caminho de Risco para Portfólio

**Feature**: `013-portfolio-risk-path`  
**Date**: 2026-11-30

## 1. Motor de Layout Compartilhado (Canvas Web + PDF Vetorial)

- **Decision**: Criar uma camada pura em `stem-erp/src/lib/risk-path-diagram-layout.ts` que reutiliza `calculatePertNetwork(tasks, edges)` (de `src/lib/pert-engine.ts`) para detectar ciclos, calcular níveis topológicos (`level`), durações esperadas (`expectedDuration` com fallback automático de datas) e organizar o fluxo horizontal da esquerda para a direita:
  - Coluna `0`: Nó inicial sintético **`INÍCIO` / `START`** conectado a todas as tarefas raiz (`level === 0`) participantes do grafo vinculado.
  - Colunas `1..N`: Tarefas vinculadas (ou todas as tarefas do cronograma conectado ao caminho selecionado) distribuídas verticalmente por nível, com nós pertencentes ao caminho de risco selecionado posicionados com prioridade limpa para minimizar cruzamentos.
  - Arestas ortogonais (`step`) com destaque (`isHighlighted: true`) quando:
    - Conectam `START` ao primeiro nó do caminho selecionado (`risk.taskIds[0]`), OU
    - Conectam dois nós consecutivos do caminho de risco selecionado (`taskIds[i] → taskIds[i + 1]`).
- **Rationale**:
  - Reutilizar `calculatePertNetwork` garante detecção determinística de ciclos, ordenação topológica consistente e cálculo de duração em dias sem duplicar lógica de grafos.
  - Manter o layout 100% puro permite testar todas as invariantes matemáticas (sem sobreposição, sem cortes na página PDF, destaque exato do caminho, duração formatada em PT/EN) em milissegundos via `npm test`.
- **Alternatives considered**:
  - *Recalcular layout separadamente na UI e no PDF*: rejeitada por gerar divergências visuais entre o que o usuário vê na tela e o que sai no PDF de portfólio.

## 2. Visual Fiel à Referência (Cartões Chanfrados + Cores Oficiais da Equipe)

- **Decision**:
  - **Na Interface Web (`@xyflow/react`)**:
    - Seguir estritamente a Regra 11 (React Flow First): container `rounded-2xl border border-border bg-card shadow-xs`, `<Background variant={BackgroundVariant.Dots} gap={24} size={1.2} />`, toolbar superior com controles de Zoom (`ZoomIn`, `ZoomOut`, `FitView`), `<MiniMap />` e alternador de visualização em pílula (`Fluxo (Canvas)` / `Lista`).
    - Nó customizado `RiskPathNode` estilizado com `tailwind-variants` (`tv`) e formato chanfrado via polígono CSS (`clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))`) usando exclusivamente tokens semânticos (`bg-primary text-primary-foreground border-primary` para o caminho destacado; `bg-card text-foreground border-border` para os ramos paralelos).
    - Arestas do tipo `smoothstep` com raio reduzido (`borderRadius: 2`) para manter o visual ortogonal de 90° limpo e marcador de seta (`MarkerType.ArrowClosed`).
  - **No PDF Vetorial para Portfólio (`jsPDF`)**:
    - Desenhar cada nó como polígono chanfrado vetorial (`doc.lines(..., "FD", true)` com chanfro no canto superior direito e inferior esquerdo, igual à imagem de referência).
    - Destaque nas **cores oficiais da equipe** (reaproveitando `STATEMENT_PDF_COLORS` — azul institucional `brandNavy`/`brandBlue` com acento amarelo `brandYellow` e texto branco no caminho de risco selecionado; fundo branco com borda escura e texto escuro nos ramos paralelos).
    - Conectores ortogonais de 90° com barramento vertical alinhado entre colunas e ponta de seta triangular limpa.
    - Dimensões da página únicas e dinâmicas (`[pageWidthMm, pageHeightMm] >= [297, 210]`), garantindo **0% de corte** mesmo com 25 ramos paralelos ou 10+ níveis sequenciais.
- **Rationale**:
  - Atende simultaneamente à estética da imagem de referência (cartões chanfrados, nome + duração compacta `10 dias` / `10 days`, linhas ortogonais), às cores oficiais da equipe e às regras inegociáveis da Constituição (React Flow First, zero cores hardcoded na web, `tv`).

## 3. Bilíngue (PT-BR / EN-US) e Zero Migração de Banco

- **Decision**:
  - Nenhuma alteração em `prisma/schema.prisma`: reutiliza integralmente `Task`, `TaskDependency`, `RiskPath` e `RiskPathStep` já existentes no `TaskWorkspace`.
  - Suporte completo a `pt-BR` e `en-US` na UI (`translations.ts`) e no PDF (`translatePdfTexts` / `resolveTranslatedPdfText`), traduzindo `INÍCIO` ↔ `START`, `X dia(s)` ↔ `X day(s)`, cabeçalho, legenda, rodapé e nomes das atividades com fallback seguro.
- **Rationale**:
  - Zero risco de regressão no banco de dados e aderência imediata ao sistema bilíngue (`009-traducao-pt-en-pdfs`).
