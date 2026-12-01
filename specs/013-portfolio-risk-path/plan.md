# Implementation Plan: Diagrama de Caminho de Risco para Portfólio

**Branch**: `013-portfolio-risk-path` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-portfolio-risk-path/spec.md`

## Summary

Evoluir a aba **Caminhos de Risco** (`/tarefas?tab=risks`) para exibir um **diagrama de fluxo horizontal em estilo de portfólio** (esquerda → direita, nó `INÍCIO`/`START`, cartões chanfrados com nome da atividade e duração em dias, conectores ortogonais com setas, ramos paralelos em fundo claro e caminho de risco selecionado destacado nas cores oficiais da equipe), utilizando **React Flow (`@xyflow/react`)** na interface web e exportação em **PDF vetorial de página única sem cortes (`jsPDF`)** com suporte bilíngue PT-BR / EN-US.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+  
**Primary Dependencies**: Next.js 16.4.3, React 19.3, `@xyflow/react` 12.12.1, `jspdf` 4.2.1, Tailwind CSS v4, `shadcn/ui`, `tailwind-variants`, `lucide-react`, `sonner`  
**Storage**: Reutiliza integralmente os dados já persistidos em PostgreSQL via Prisma (`Task`, `TaskDependency`, `RiskPath`, `RiskPathStep`) — sem alterações de schema  
**Testing**: `node scripts/run-tests.mjs` (`tsx --test`), `@testing-library/react`, `jsdom`  
**Target Platform**: Web responsivo (Desktop e Mobile) + Exportação PDF vetorial para portfólio  
**Performance Goals**: Cálculo do layout em < 20ms; exportação PDF em ≤ 3s; bateria de testes unitários rápida e determinística  
**Constraints**: React Flow First (Regra 11); zero cores hardcoded na UI web (tokens semânticos + `tv`); componentes ≤ 150 linhas; zero `any`; PDF de página única sem cortes; bilíngue PT-BR / EN-US; RBAC (`AUDITOR` somente leitura)  
**Scale/Scope**: Suporte fluido para cronogramas com até 25+ ramos paralelos e 10+ níveis sequenciais; ~6 arquivos novos + 3 arquivos atualizados

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status (Pré-Design) | Status (Pós-Design) | Evidência / Plano de Conformidade |
|---|---|---|---|
| **I. Clean Architecture & SOLID** | PASS | PASS | Motor de layout puro (`risk-path-diagram-layout.ts`) totalmente separado do renderizador React Flow (`risk-path-canvas.tsx`, `risk-path-node.tsx`) e do exportador PDF (`risk-path-pdf-export.ts`); componentes modulares < 150 linhas. |
| **II. Design System Semântico & Zero Hardcoding** | PASS | PASS | Interface web usa apenas tokens semânticos (`bg-primary`, `text-primary-foreground`, `bg-card`, `border-border`, `text-foreground`) e `tailwind-variants` (`tv`). Paleta oficial azul/amarelo da equipe (`STATEMENT_PDF_COLORS`) restrita ao canvas vetorial `jsPDF`. |
| **III. Tipagem Estrita, Zod & Integridade** | PASS | PASS | Zero `any`; tipos explícitos para nós, arestas e layout; reutilização de `calculatePertNetwork` com fallback seguro de duração. |
| **IV. Testes Automatizados Obrigatórios** | PASS | PASS | Testes unitários completos em `risk-path-diagram-layout.test.ts` cobrindo `START`, destaque do caminho, ramos paralelos, convergências, duração PT/EN, detecção de ciclo e dimensionamento dinâmico sem cortes para 25 ramos paralelos. |
| **V. Layout Shell, Canvas React Flow First & Estados de UI** | PASS | PASS | Aba já integrada ao `<DashboardShell>` de `/tarefas`; canvas implementado com `@xyflow/react` (`Background Dots`, toolbar com Zoom/FitView, `MiniMap`, alternador `Fluxo (Canvas)` / `Lista`); estados vazios, erro (ciclo/caminho incompleto) e responsivo. |
| **VI. Multitenancy & Segurança (RBAC)** | PASS | PASS | Consome dados já isolados por `teamId` no `TaskWorkspace`; preserva bloqueio de criação/edição para `AUDITOR` mantendo visualização e exportação PDF habilitadas. |

## Project Structure

### Documentation (this feature)

```text
specs/013-portfolio-risk-path/
├── plan.md                                      # Este arquivo
├── research.md                                  # Decisões técnicas (Phase 0)
├── data-model.md                                # Entidades de domínio em memória (Phase 1)
├── quickstart.md                                # Guia de validação (Phase 1)
├── contracts/
│   └── risk-path-portfolio-diagram.md           # Contratos de layout, PDF e UI (Phase 1)
├── checklists/
│   └── requirements.md                          # Checklist de qualidade da spec
└── tasks.md                                     # Será gerado por /speckit-tasks
```

### Source Code (repository root)

```text
stem-erp/
└── src/
    ├── lib/
    │   ├── risk-path-diagram-layout.ts                  # Motor puro de layout horizontal (START, níveis, destaque, dimensões PDF)
    │   ├── risk-path-pdf-export.ts                      # Exportador PDF vetorial de página única com nós chanfrados e cores da equipe
    │   ├── i18n/
    │   │   └── translations.ts                          # Rótulos PT/EN da UI do diagrama de caminho de risco
    │   └── __tests__/
    │       └── risk-path-diagram-layout.test.ts         # Testes unitários do layout, destaque, ciclos e não-corte
    └── components/
        └── tasks/
            ├── risk-path-node.tsx                       # Custom Node chanfrado do React Flow estilizado com tv()
            ├── risk-path-canvas.tsx                     # Canvas React Flow (Dots, Toolbar Zoom/FitView, MiniMap, arestas ortogonais)
            ├── task-risk-view.tsx                       # Evolução da aba com alternador Canvas/Lista e botão Exportar PDF
            └── tasks-view.tsx                           # Passagem de teamName para TaskRiskView
```

**Structure Decision**: Sem alterações de banco de dados. Toda a nova lógica fica encapsulada em `stem-erp/src/lib/risk-path-*.ts` e `stem-erp/src/components/tasks/risk-path-*.tsx`, acoplando-se de forma limpa ao `TaskRiskView` existente.

## Complexity Tracking

Nenhuma violação da Constituição foi identificada. Todos os gates passaram sem exceções.
