# Implementation Plan: Fases no Gantt e Marcos Recorrentes por Fase e Todos os Setores

**Branch**: `015-gantt-phases-recurring-milestones` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/015-gantt-phases-recurring-milestones/spec.md`

## Summary

Implementar fases cronológicas no Gantt (`GanttPhase`, ex: `Fase 1 - ONBOARDING`) exibidas em uma linha dedicada `FASES` logo abaixo da linha de datas, projetando faixas coloridas translúcidas (usando exclusivamente tokens semânticos do Design System) sobre as linhas de tarefas do período. Expandir `RecurringSectorMilestone` e `GanttMilestone` para suportar:
1. Vínculo de marcos recorrentes a **Todos os setores** (`deliveryGroup: null`), sincronizado como marco único no Gantt e contabilizado na evolução de bancadas de todos os setores;
2. Vínculo de marcos recorrentes (e manuais) a uma **Fase do projeto** (`phaseName` no template recorrente, `phaseId` na instância `GanttMilestone`), posicionando automaticamente o marco na data final (`endDate`) da fase e mantendo-o sincronizado sempre que o término da fase for alterado.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Next.js 15+ (App Router, RSC, Server Actions), React 19
**Primary Dependencies**: Prisma ORM (PostgreSQL / Neon Serverless), Zod, `tailwind-variants` (`tv`), `shadcn/ui` (Radix UI), `lucide-react`, `sonner`
**Storage**: PostgreSQL (Neon) via Prisma (`stem-erp/prisma/schema.prisma`) com sincronização segura (`npm run db:backup` + `npm run db:safe-push`)
**Testing**: `npm test` (`tsx --test` com `@testing-library/react` + `happy-dom`), `npm run lint`, `npx tsc --noEmit`
**Target Platform**: Web responsivo Mobile-First (Desktop + Mobile)
**Project Type**: Full-stack Next.js App Router (`stem-erp/`)
**Performance Goals**: Renderização fluida da linha `FASES` e faixas translúcidas no Gantt sem re-renders extras; testes unitários/de componente executando de forma determinística
**Constraints**: Zero hardcoding de cores (tokens semânticos obrigatórios), `tailwind-variants` para variações de fase, `pageSize: 10` fixo e menu de engrenagem em tabelas, zero comandos destrutivos de banco de dados
**Scale/Scope**: Equipes multi-tenant (`teamId`), até dezenas de fases por temporada e 6 setores (`DeliveryGroup`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Clean Architecture & SOLID**: Lógica pura de fases/cores/matching em `stem-erp/src/lib/gantt-phases.ts`; persistência em `stem-erp/src/services/task-service.ts` e `stem-erp/src/services/recurring-milestone-service.ts`; Server Actions finas em `tasks.actions.ts` e `recurring-milestone-actions.ts`; UI modular em `task-gantt-phase-track.tsx`, `task-gantt-phase-dialog.tsx` e `use-gantt-phases.ts`. **PASS**
- **II. Design System Semântico & Zero Hardcoding**: Paleta de cores de fase usa enum semântico `GanttPhaseColor` (`PRIMARY`, `SUCCESS`, `PURPLE`, `WARNING`, `MAGENTA`, `AMBER`, `PEACH`, `DESTRUCTIVE`) mapeado via `tailwind-variants` para classes semânticas (`bg-primary/10`, `border-primary/40`, `text-primary`, etc.). Zero hex/rgb. **PASS**
- **III. Tipagem Estrita & Zod**: Todos os inputs de criação/edição de fases e marcos recorrentes validados via `safeParse` do Zod, zero `any`. **PASS**
- **IV. Testes Automatizados Obrigatórios**: Testes unitários para utilitários/Zod de fases, lógica de `ALL_SECTORS` e posicionamento no final da fase, além de testes de componente para `TaskGanttPhaseTrack`, `TaskGanttPhaseDialog` e `RecurringMilestonesView`. **PASS**
- **V. Layout Shell, Mobile-First & Padrões de UI**: Mantém `DashboardShell`, modais responsivos (`w-[calc(100vw-2rem)] max-h-[90dvh]`), labels alinhados em grid (`min-h-[2rem] flex items-end`), menu de engrenagem e paginação fixa em 10 itens em `/marcos-recorrentes`. **PASS**
- **VI. Multitenancy & RBAC**: `GanttPhase` isolada por `teamId`; edição restrita a usuários com `canEdit`; `/marcos-recorrentes` restrito a `SUPER_ADMIN`. **PASS**
- **Guardrails de Banco de Dados**: `npm run db:backup` antes da migração e uso exclusivo de `npm run db:safe-push` (alterações estritamente aditivas e nullable, sem perda de dados). **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/015-gantt-phases-recurring-milestones/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
├── contracts/
│   └── gantt-phases-and-recurring-milestones.md
└── tasks.md
```

### Source Code (repository root: `stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                         # GanttPhaseColor enum, GanttPhase model, campos opcionais em RecurringSectorMilestone e GanttMilestone
└── src/
    ├── lib/
    │   ├── gantt-phases.ts                                   # Constantes semânticas, Zod schemas, matching normalizado de nome de fase e helpers geométricos
    │   ├── workstation-desk.ts                               # Schema Zod atualizado (deliveryGroup nullable + phaseName opcional)
    │   └── __tests__/
    │       ├── gantt-phases.test.ts                          # Testes unitários de fases, cores, schemas e sincronização
    │       └── workstation-desk.test.ts                      # Testes atualizados para ALL_SECTORS e phaseName
    ├── types/
    │   ├── tasks.ts                                          # TaskPhaseRecord, GanttPhaseColor, TaskMilestoneRecord.phaseId, TaskWorkspace.phases
    │   └── recurring-milestones.ts                           # deliveryGroup: DeliveryGroup | null, phaseName: string | null
    ├── services/
    │   ├── recurring-milestone-service.ts                    # Suporte a ALL_SECTORS (null), phaseName, match com GanttPhase.endDate e contabilização para todos os setores
    │   └── task-service.ts                                   # CRUD de GanttPhase, carregamento de phases no workspace e cascata de targetDate nos marcos da fase
    ├── actions/
    │   ├── tasks.actions.ts                                  # saveGanttPhaseAction, deleteGanttPhaseAction
    │   └── recurring-milestone-actions.ts                    # Repassa deliveryGroup nullable e phaseName + lista de nomes de fases sugeridas
    ├── app/
    │   └── marcos-recorrentes/page.tsx                       # Carrega sugestões de fases existentes para o modal
    └── components/
        ├── tasks/
        │   ├── task-gantt-phase-track.tsx                    # Linha "FASES" abaixo das datas + overlay translúcido na grade
        │   ├── task-gantt-phase-dialog.tsx                   # Modal criar/editar/excluir fase com seletor de cor semântica
        │   ├── use-gantt-phases.ts                           # Hook de estado e ações de fases no Gantt
        │   ├── task-gantt.tsx                                # Integra linha FASES, faixas translúcidas, expansão do horizonte de datas e botão Nova Fase
        │   ├── task-gantt-milestone-form-dialog.tsx          # Permite vincular marco manual a uma fase (opcional)
        │   ├── tasks-view.tsx                                # Repassa workspace.phases para TaskGantt
        │   └── __tests__/
        │       └── task-gantt-phases.test.tsx                # Testes de componente da trilha de fases, overlay e modal
        └── recurring-milestones/
            ├── recurring-milestone-dialog.tsx                # Opção "Todos os setores" + campo Fase vinculada
            ├── recurring-milestones-view.tsx                 # Coluna Fase, exibição "Todos os setores" e filtro atualizado
            ├── use-recurring-milestones.ts                   # Filtro compatível com "Todos os setores"
            └── __tests__/
                └── recurring-milestones-view.test.tsx        # Testes atualizados para Todos os setores e Fase vinculada
```

## Complexity Tracking

Nenhuma violação à Constituição identificada. Todas as alterações seguem estritamente os padrões já consolidados no repositório.
