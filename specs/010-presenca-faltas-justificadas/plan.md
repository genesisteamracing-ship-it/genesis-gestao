# Implementation Plan: Presença nos Treinos — Faltas Justificadas e Filtro Mensal

**Branch**: `010-presenca-faltas-justificadas` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-presenca-faltas-justificadas/spec.md`

## Summary

Adicionar suporte completo a **Faltas Justificadas** no módulo **Presença nos Treinos** (`/presenca`), com persistência segura no modelo `TrainingAttendance` (`status: PRESENT | JUSTIFIED_ABSENCE`, `justifiedById`, `justifiedAt` e `notes`), controle de acesso restrito exclusivamente a Gestores, Admins e SuperAdmins (validado na UI e no servidor), cálculo neutro de taxa de frequência (`Presenças / (Total de Treinos - Faltas Justificadas)`), exibição na cor amarela semântica (`var(--warning)`) nos gráficos, KPIs, tabelas e relatórios PDF/CSV, além de **filtro mensal obrigatório** dedicado ao gráfico **"Presenças e Faltas por Treino"** para exibir sempre um único mês por vez.

## Technical Context

**Language/Version**: TypeScript 5+ (`strict: true`), Next.js 15+ (App Router, RSC + Server Actions), React 19  
**Primary Dependencies**: Prisma ORM, Zod, Recharts, shadcn/ui (Radix UI), `tailwind-variants` (`tv`), `lucide-react`, `@tanstack/react-table`  
**Storage**: PostgreSQL (Neon Serverless) via Prisma ORM — alteração aditiva e não-destrutiva em `TrainingAttendance` com backup obrigatório (`npm run db:backup` + `npm run db:safe-push`)  
**Testing**: Node Test Runner (`tsx --test` / `npm test`) com Testing Library + JSDOM para componentes/hooks/utilitários/validações  
**Target Platform**: Web responsivo (Desktop + Mobile-First `320px+`)  
**Project Type**: Full-stack web application (`stem-erp/`)  
**Performance Goals**: Atualização instantânea de filtros mensais e recálculo analítico client-side (<16ms para séries mensais de até 50 integrantes × 365 dias) e mutações server-side com revalidação de rota  
**Constraints**: Zero hardcoding de cores (exclusivamente tokens semânticos como `var(--warning)`), zero `any`, componentes ≤ 150 linhas com lógica em hooks/utilitários, paginação fixa em 10 itens, menu de engrenagem em tabelas, zero comandos destrutivos de banco  
**Scale/Scope**: Equipes STEM multitenant isoladas por `teamId` (5–50 integrantes ativos por equipe, histórico anual de treinos)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Clean Architecture & SOLID**: ✅ PASS — Lógica de cálculo de faltas justificadas e filtro mensal isolada em `src/lib/training-attendance.ts`, controle de acesso em `src/lib/attendance-permissions.ts`, regras de persistência em `src/services/attendance-service.ts`, estado de UI em `use-attendance-view.ts` e componentes focados (`justified-absence-dialog.tsx`, `attendance-charts.tsx`, `attendance-daily-table.tsx`).
- **II. Design System Semântico & Zero Hardcoding**: ✅ PASS — Cor amarela das faltas justificadas usará exclusivamente tokens semânticos (`var(--warning)`, `bg-warning/15`, `text-warning`, `border-warning/30`), estilização com `tailwind-variants` (`tv`) e primitivos `shadcn/ui` (`Dialog`, `Select`, `DropdownMenu`).
- **III. Tipagem Estrita & Zod**: ✅ PASS — Zero `any`; entradas de Server Actions validadas com `safeParse` via schemas Zod em `src/lib/validations/attendance.ts`.
- **IV. Testes Automatizados Obrigatórios**: ✅ PASS — Cobertura unitária para `training-attendance.ts`, `attendance-permissions.ts` e `validations/attendance.ts`, além de testes de componente/integração em `training-attendance-view.test.tsx`.
- **V. Layout Shell, Mobile-First & Padrões de Tabela**: ✅ PASS — Mantém `<DashboardShell>` com `title` e `subtitle`, paginação fixa em 10 itens, ações por linha encapsuladas no botão de engrenagem (`Settings` + `DropdownMenu`) e `DialogContent` responsivo com labels niveladas.
- **VI. Multitenancy, Segurança & Auditoria**: ✅ PASS — Todas as consultas e mutações filtram por `teamId`, bloqueiam `AUDITOR` e integrantes comuns no servidor, e registram `justifiedById` + `justifiedAt`.
- **Guardrails de Banco (Regra 12)**: ✅ PASS — Migração estritamente aditiva (`@default(PRESENT)` e campos nullable), precedida por `npm run db:backup` e aplicada via `npm run db:safe-push`.

## Project Structure

### Documentation (this feature)

```text
specs/010-presenca-faltas-justificadas/
├── plan.md                                      # Plano de implementação
├── research.md                                  # Decisões técnicas e alternativas avaliadas
├── data-model.md                                # Modelo de dados, enums e transições de estado
├── quickstart.md                                # Guia de validação ponta a ponta
├── contracts/
│   └── attendance-justified-absences.md         # Contratos de Server Actions, DTOs e permissões
├── checklists/
│   └── requirements.md                          # Checklist de qualidade da especificação
└── tasks.md                                     # Lista ordenada de tarefas (/speckit-tasks)
```

### Source Code (repository root)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                            # Enum TrainingAttendanceStatus + campos de justificativa em TrainingAttendance
└── src/
    ├── actions/
    │   └── attendance-actions.ts                                # NOVO: Server Actions para criar/editar/remover falta justificada
    ├── app/
    │   └── presenca/
    │       └── page.tsx                                         # Passa canManageJustifiedAbsences e teamId para TrainingAttendanceView
    ├── components/
    │   └── attendance/
    │       ├── attendance-charts.tsx                            # Série amarela (var(--warning)) + filtro mensal em "Presenças e Faltas por Treino"
    │       ├── attendance-daily-table.tsx                       # Badge amarelo de falta justificada + menu de engrenagem para justificar/editar/remover
    │       ├── attendance-kpis.tsx                              # Contabilização de faltas justificadas nos indicadores
    │       ├── attendance-members-table.tsx                     # Coluna/indicador de faltas justificadas por integrante
    │       ├── attendance-styles.ts                             # Variantes tv() com status JUSTIFIED_ABSENCE (warning)
    │       ├── individual-attendance-report-dialog.tsx          # Exibição de faltas justificadas no relatório individual
    │       ├── justified-absence-dialog.tsx                     # NOVO: Modal responsivo para registrar/editar/remover falta justificada
    │       ├── training-attendance-view.tsx                     # Botão "+ Justificar Falta" (condicional) + integração do modal e estado mensal
    │       ├── use-attendance-view.ts                           # Estado do mês selecionado, abertura do modal e ações de mutação
    │       └── __tests__/
    │           └── training-attendance-view.test.tsx            # Testes de UI: permissão, gráfico amarelo e filtro mensal
    ├── lib/
    │   ├── attendance-pdf-export.ts                             # Inclusão de faltas justificadas na exportação PDF/CSV
    │   ├── attendance-pdf-layout.ts                             # Layout do relatório com faltas justificadas
    │   ├── attendance-permissions.ts                            # Adiciona canManageJustifiedAbsences()
    │   ├── training-attendance.ts                               # Status JUSTIFIED_ABSENCE, fórmula neutra da taxa e helpers de série mensal
    │   ├── validations/
    │   │   └── attendance.ts                                    # Schemas Zod upsertJustifiedAbsenceSchema e removeJustifiedAbsenceSchema
    │   └── __tests__/
    │       ├── attendance-permissions.test.ts                   # Testes de autorização para gestão de faltas justificadas
    │       └── training-attendance.test.ts                      # Testes de cálculo neutro, contagens e filtro mensal
    ├── services/
    │   ├── attendance-service.ts                                # NOVO: Regras de negócio, multitenancy e persistência de faltas justificadas
    │   └── office-service.ts                                    # Inclui status, justifiedByName e justifiedAt no snapshot de attendances
    └── types/
        ├── attendance.ts                                        # Atualiza AttendanceStatus e DTOs analíticos com faltas justificadas
        └── office.ts                                            # Atualiza OfficeAttendanceDTO com status e metadados de justificativa
```

**Structure Decision**: A aplicação reside integralmente no pacote Next.js `stem-erp/`. A feature estende o módulo de presença já existente (`src/app/presenca`, `src/components/attendance`, `src/lib/training-attendance.ts`) e adiciona uma camada dedicada de serviço (`src/services/attendance-service.ts`) e Server Actions (`src/actions/attendance-actions.ts`) para manter a separação de responsabilidades (SRP/DIP).

## Complexity Tracking

Nenhuma violação à Constituição foi introduzida; todas as camadas seguem exatamente os padrões consolidados do repositório.
