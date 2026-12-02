# Implementation Plan: Evolução Visual da Bancada em 7 Níveis por Marcos do Setor

**Branch**: `014-workstation-desk-evolution` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-workstation-desk-evolution/spec.md`

## Summary

Implementar a evolução visual em **7 níveis progressivos** da estação de trabalho (`PixelWorkstationDesk` + `PixelWorkstationChair`) no Escritório Virtual (`/office`), com títulos gerais válidos para todos os setores (*Calouro*, *Colaborador*, *Titular*, *Especialista*, *Referência*, *Lenda da Temporada* e *Mestre Gênesis*). As bancadas não podem ser compradas com pontos: são desbloqueadas exclusivamente por contagem acumulativa de **marcos recorrentes do setor concluídos no Gantt** (`0..6`). Para cadastrar e manter esses marcos recorrentes presentes em todas as temporadas, será criado o módulo **"Marcos Recorrentes"** (`/marcos-recorrentes`) dentro de **Equipe & Acessos**, restrito exclusivamente ao perfil **SuperAdmin**, que também terá todos os 7 níveis de bancada desbloqueados automaticamente para testar todas as mesas no Vestiário.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), React 19.3, Next.js 16.4 (App Router + Server Actions)
**Primary Dependencies**: `@prisma/client` 6.19, `zod` 3.25, `tailwind-variants` 0.3, `shadcn/ui` (Dialog, Tabs, Table, DropdownMenu, Button, Select, Input, Skeleton), `@tanstack/react-table` 8.21, `lucide-react`, `sonner`
**Storage**: PostgreSQL (Neon Serverless) via Prisma ORM — 1 novo modelo aditivo (`RecurringSectorMilestone`) + colunas opcionais aditivas em `GanttMilestone` e `UserAvatarConfig`, aplicados via `npm run db:backup` + `npm run db:safe-push`
**Testing**: `npm test` (`node scripts/run-tests.mjs` / `tsx --test` + `@testing-library/react` + `jsdom`), `npx tsc --noEmit`, `npm run lint`
**Target Platform**: Web responsivo Mobile-First (Desktop `1280px+` e Mobile `320px–639px`), temas claro e escuro
**Project Type**: Aplicação Web Monolítica Next.js dentro de `stem-erp/`
**Performance Goals**: Renderização instantânea das 7 variações pixel-art no canvas React Flow com 20+ integrantes; sincronização idempotente de marcos recorrentes sem duplicações
**Constraints**: Zero cores hex/rgb/hsl em `.tsx`/`.ts`; zero comandos destrutivos de banco; `DashboardShell` obrigatório em `/marcos-recorrentes` com `title` + `subtitle`; tabela paginada fixa em `pageSize: 10` com 4 controles e menu de engrenagem (`Settings`); acesso estrito `SUPER_ADMIN` em `/marcos-recorrentes` e liberação total das 7 mesas para `SUPER_ADMIN`
**Scale/Scope**: 6 setores, 7 níveis de bancada, 1 novo módulo administrativo (`/marcos-recorrentes`), extensão do Vestiário (aba **Bancada**) e sincronização com `GanttMilestone`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status (Pré-Design) | Status (Pós-Design) | Evidência / Conformidade |
|---|---|---|---|
| **I. Clean Architecture & SOLID** | PASS | PASS | Motor puro em `src/lib/workstation-desk.ts`; serviços Prisma isolados em `src/services/recurring-milestone-service.ts` e `wardrobe-service.ts`; Server Actions em `recurring-milestone-actions.ts`; hooks dedicados (`use-recurring-milestones.ts`) e componentes visuais enxutos. |
| **II. Design System Semântico & Zero Hardcoding** | PASS | PASS | Todas as 7 artes de `PixelWorkstationDesk` e `PixelWorkstationChair` usam exclusivamente variáveis CSS semânticas (`var(--primary)`, `var(--amber)`, `var(--secondary)`, `var(--pixel-ink)`, `color-mix(...)`); UI construída com `shadcn/ui` e `tailwind-variants` (`tv`). |
| **III. Tipagem Estrita & Zod** | PASS | PASS | Zero `any`; schemas Zod para CRUD de `RecurringSectorMilestone` e `deskLevel` (1..7). |
| **IV. Testes Automatizados Obrigatórios** | PASS | PASS | Testes unitários do motor de 7 níveis/marcos, testes de componente das 7 bancadas + aba Bancada + modo SuperAdmin e testes da tela `/marcos-recorrentes`. |
| **V. Layout Shell, Mobile-First, Paginação & Engrenagem** | PASS | PASS | `/marcos-recorrentes` envolvido em `<DashboardShell>` com `title` e `subtitle`; tabela com `pageSize: 10` fixo + 4 controles de paginação; ações por linha no botão `Settings` + `DropdownMenu`; `DialogContent` responsivo com labels nivelados (`min-h-[2rem]`); 4 estados de UI tratados. |
| **VI. Multitenancy, Segurança & Auditoria** | PASS | PASS | Gestão de `RecurringSectorMilestone` restrita server-side e na UI a `SUPER_ADMIN`; instâncias `GanttMilestone` isoladas por `teamId`; `AUDITOR` somente leitura. |
| **Regra 12 (Zero Reset de Banco)** | PASS | PASS | Somente criação aditiva de tabela/colunas opcionais via `npm run db:backup` + `npm run db:safe-push`. |

Nenhuma violação da Constituição detectada.

## Project Structure

### Documentation (this feature)

```text
specs/014-workstation-desk-evolution/
├── spec.md                                   # Especificação funcional e clarificações
├── plan.md                                   # Este plano técnico
├── research.md                               # Decisões arquiteturais (Phase 0)
├── data-model.md                             # Schema Prisma, DTOs e regras Zod (Phase 1)
├── quickstart.md                             # Guia de validação (Phase 1)
├── checklists/
│   └── requirements.md                       # Checklist de qualidade
└── contracts/
    └── workstation-desk-contracts.md         # Contratos de Server Actions e UI (Phase 1)
```

### Source Code (repository root: `stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                                   # + RecurringSectorMilestone, campos opcionais em GanttMilestone e UserAvatarConfig.deskLevel
├── src/
│   ├── app/
│   │   ├── globals.css                                                 # + .office-anim-trophy-gleam (com prefers-reduced-motion)
│   │   └── marcos-recorrentes/
│   │       └── page.tsx                                                # [NEW] Página SuperAdmin "Marcos Recorrentes" com DashboardShell
│   ├── types/
│   │   ├── office.ts                                                   # + WorkstationDeskLevel, DeskEvolutionProgressDTO, campos em OfficeMemberDTO/Snapshot
│   │   └── recurring-milestones.ts                                     # [NEW] RecurringSectorMilestoneDTO
│   ├── lib/
│   │   ├── workstation-desk.ts                                         # [NEW] 7 níveis canônicos, contagem acumulativa de marcos por setor, modo SuperAdmin e schemas Zod
│   │   ├── avatar-wardrobe.ts                                          # Estender saveAvatarConfigSchema com deskLevel opcional (1..7 | null)
│   │   └── __tests__/
│   │       └── workstation-desk.test.ts                                # [NEW] Testes unitários dos 7 níveis, contagem acumulativa e SuperAdmin
│   ├── services/
│   │   ├── recurring-milestone-service.ts                              # [NEW] CRUD SuperAdmin de RecurringSectorMilestone + sync idempotente no Gantt das equipes
│   │   ├── wardrobe-service.ts                                         # Calcular DeskEvolutionProgressDTO por membro/setor + validar deskLevel no salvamento
│   │   ├── office-service.ts                                           # Sincronizar marcos recorrentes e popular deskLevel/deskTitle/currentUserDeskProgress
│   │   └── task-service.ts (ou milestone-service.ts)                   # Garantir sync idempotente de marcos recorrentes ao carregar o Gantt
│   ├── actions/
│   │   └── recurring-milestone-actions.ts                              # [NEW] Server Actions CRUD (restritas a SUPER_ADMIN)
│   └── components/
│       ├── layout/
│       │   └── app-sidebar.tsx                                         # + Subitem "Marcos Recorrentes" em Equipe & Acessos (apenas SUPER_ADMIN)
│       ├── recurring-milestones/
│       │   ├── recurring-milestone-styles.ts                           # [NEW] Variantes tailwind-variants (tv)
│       │   ├── use-recurring-milestones.ts                             # [NEW] Hook de estado, filtro por setor, paginação fixa em 10 e CRUD
│       │   ├── recurring-milestone-dialog.tsx                          # [NEW] Modal responsivo de criação/edição com labels nivelados
│       │   ├── recurring-milestones-view.tsx                           # [NEW] Tabela padrão (pageSize 10, 4 controles, menu engrenagem Settings)
│       │   └── __tests__/
│       │       └── recurring-milestones-view.test.tsx                  # [NEW] Testes de componente/integração do módulo Marcos Recorrentes
│       └── office/
│           ├── office-pixel-props.tsx                                  # Evoluir PixelWorkstationDesk (7 níveis) + criar PixelWorkstationChair (7 níveis)
│           ├── office-member-node.tsx                                  # Passar deskLevel e sectorAccent para PixelWorkstationChair e PixelWorkstationDesk
│           ├── office-hud-panel.tsx                                    # Exibir título atual da bancada (Calouro..Mestre Gênesis) no inspetor do integrante
│           ├── avatar-wardrobe-catalog.tsx                             # + 4ª aba "Bancada" (7 níveis, sem compra, modo SuperAdmin com tudo liberado)
│           ├── avatar-wardrobe-dialog.tsx                              # Passar deskProgress e pré-visualização da bancada + título da patente
│           ├── office-view.tsx                                         # Passar currentUserDeskProgress ao AvatarWardrobeDialog
│           └── __tests__/
│               └── workstation-desk-evolution.test.tsx                 # [NEW] Testes dos 7 níveis de bancada/cadeira e aba Bancada (comum vs SuperAdmin)
```

**Structure Decision**: Mantém integralmente a estrutura modular dentro de `stem-erp/`, reaproveitando `DashboardShell`, `AppSidebar` (subseção **Equipe & Acessos**), `GanttMilestone`, `UserAvatarConfig` e `AvatarWardrobeDialog`.

## Complexity Tracking

Nenhuma violação de Constituição ou exceção arquitetural necessária.
