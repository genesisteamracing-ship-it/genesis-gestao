# Implementation Plan: Módulo Post Schedule (Calendário Editorial, Feriados e Aniversários)

**Branch**: `012-post-schedule` | **Date**: 2026-11-30 | **Spec**: [spec.md](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/specs/012-post-schedule/spec.md)

**Input**: Feature specification from `specs/012-post-schedule/spec.md`

## Summary

Implementar o módulo dedicado **Post Schedule** (`/post-schedule`) na barra lateral do `stem-erp`, oferecendo:
1. Um calendário editorial mensal unificado exibindo **feriados nacionais brasileiros** (calculados deterministicamente para qualquer ano, fixos e móveis), **datas comemorativas/feriados locais personalizados** da equipe, **aniversários dos membros ativos** (destacados com ícone de bolinho `Cake`) e **posts agendados** da temporada ativa.
2. Uma visão integrada de **Cronograma de Posts** (tabela paginada em 10 itens com filtros e menu de engrenagem) e modais para criar, editar e excluir posts e datas comemorativas, sincronizados em tempo real com o calendário.
3. Extensão do cadastro e edição de usuários (`/integrantes`) com o campo obrigatório **Data de Aniversário** para todos os perfis não-Superadmin (mantendo `SUPER_ADMIN` explicitamente isento na UI, na validação Zod e no calendário) e permissão granular `canAccessPostSchedule` integrada ao módulo `/permissoes`.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+, React 19.3, Next.js 16.4 (App Router, RSC + Server Actions)
**Primary Dependencies**: Prisma 6.19 (`@prisma/client`), Zod 3.25, React Hook Form 7.91 + `@hookform/resolvers`, `@tanstack/react-table` 8.21, `tailwind-variants` 0.3, Tailwind CSS v4, `shadcn/ui` (Radix UI), `lucide-react`, `sonner`
**Storage**: PostgreSQL (Neon Serverless) via Prisma ORM (`stem-erp/prisma/schema.prisma`) com backup preventivo (`npm run db:backup`) e migração segura (`npm run db:safe-push`)
**Testing**: `tsx --test` (`npm test`) para testes unitários, hooks e componentes (`@testing-library/react` + `jsdom`), além de Playwright (`@playwright/test`) para fluxos E2E desktop (`1280x720`) e mobile (`375x667`)
**Target Platform**: Web responsivo (Desktop e Mobile-First `320px+`) hospedado em Render
**Project Type**: Full-stack Next.js Web Application (monorepo/subdiretório `stem-erp/`)
**Performance Goals**: Abertura do módulo e renderização do mês atual em `< 2s`; criação/edição de post refletida imediatamente via revalidação; bateria de testes unitários rodando em `< 3s`
**Constraints**: Zero cores hexadecimais/arbitrárias (tokens semânticos obrigatórios), zero `any`, componentes de UI <= 150 linhas, paginação fixa em 10 itens com 4 controles, menu de engrenagem em tabelas, alinhamento perfeito de labels/inputs em grids, zero comandos destrutivos de banco
**Scale/Scope**: Equipes STEM multitenant (dezenas de membros por equipe, centenas de posts por temporada)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status | Conformidade no Design |
|---------------------------|--------|------------------------|
| **I. Clean Architecture & SOLID** | PASS | Lógica pura em `lib/` (`brazilian-holidays.ts`, `post-schedule-utils.ts`), validações em `lib/validations/`, banco isolado em `services/post-schedule-service.ts`, mutações em `actions/post-schedule-actions.ts`, estado de UI em `hooks/use-post-schedule.ts` e componentes enxutos (`<= 150` linhas) em `components/post-schedule/`. |
| **II. Design System Semântico & Zero Hardcoding** | PASS | Todos os estilos com `tailwind-variants` (`tv()`) e tokens semânticos (`bg-card`, `border-border`, `bg-primary`, `bg-warning`, `bg-purple`, `bg-success`, `text-muted-foreground`). Uso exclusivo de `shadcn/ui` (`Dialog`, `DropdownMenu`, `Tabs`, `Table`, `Select`, `Input`, `Button`, `Skeleton`, `StateView`). |
| **III. Tipagem Estrita & Zod** | PASS | Zero `any`, DTOs tipados em `types/post-schedule.ts`, `safeParse` em todas as Server Actions e formulários com React Hook Form + Zod. |
| **IV. Testes Automatizados Obrigatórios** | PASS | Cobertura unitária para feriados nacionais (fixos/móveis), projeção de aniversários (incluindo 29/02 e exclusão de Superadmin) e schemas Zod; testes de hook/componentes cobrindo Loading/Error/Empty/Success e formulários; teste E2E Playwright desktop + mobile. |
| **V. Layout Shell, Mobile-First & Padrões de UI** | PASS | Envolvido por `<DashboardShell>` com `title` e `subtitle`, item dedicado em `AppSidebar` + `MobileNavDrawer`, tabela com `pageSize: 10` fixo e 4 botões de navegação, ações encapsuladas no botão de engrenagem (`Settings`), grids com `min-h-[2rem]` nos labels, minimalismo visual sem poluição de badges. |
| **VI. Multitenancy, Segurança & DB Guardrails** | PASS | Isolamento por `teamId` e `season` ativa, RBAC com `canAccessPostSchedule` e `AUDITOR` somente leitura, e alteração de schema exclusivamente via `npm run db:backup` + `npm run db:safe-push`. |

*Re-check pós-Phase 1*: Todos os 6 princípios aprovados sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/012-post-schedule/
├── plan.md                              # Este arquivo
├── research.md                          # Decisões técnicas e pesquisa (Phase 0)
├── data-model.md                        # Schema Prisma, enums e validações (Phase 1)
├── quickstart.md                        # Guia de execução e validação (Phase 1)
├── contracts/
│   └── post-schedule-actions.md         # Contratos de Server Actions e DTOs (Phase 1)
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da spec
└── tasks.md                             # Gerado posteriormente por /speckit-tasks
```

### Source Code (`stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                # Extensão User (birthDate, canAccessPostSchedule), Team e novos modelos ScheduledPost & CustomHoliday
├── src/
│   ├── types/
│   │   ├── auth.ts                                  # Extensão SystemModuleKey, UserModulePermissionsDTO, TeamMemberDTO (birthDate)
│   │   └── post-schedule.ts                         # DTOs, labels e tipos estritos do módulo Post Schedule
│   ├── lib/
│   │   ├── brazilian-holidays.ts                    # Cálculo puro de feriados nacionais brasileiros (fixos e móveis)
│   │   ├── post-schedule-utils.ts                   # Projeção de aniversários (29/02), calendário mensal e agregação por dia
│   │   ├── validations/
│   │   │   ├── auth.ts                              # Extensão birthDate (obrigatório não-Superadmin) e permissão postSchedule
│   │   │   └── post-schedule.ts                     # Schemas Zod para ScheduledPost e CustomHoliday
│   │   └── __tests__/
│   │       ├── brazilian-holidays.test.ts           # Testes unitários de feriados fixos e móveis
│   │       ├── post-schedule-utils.test.ts          # Testes unitários de aniversários (29/02, Superadmin) e grid mensal
│   │       └── post-schedule-validations.test.ts    # Testes unitários dos schemas Zod (posts, feriados, birthDate)
│   ├── services/
│   │   ├── auth-service.ts                          # Persistência de birthDate e canAccessPostSchedule
│   │   └── post-schedule-service.ts                 # Queries e mutações Prisma isoladas por teamId + season
│   ├── actions/
│   │   ├── auth-actions.ts                          # Repasse de birthDate e postSchedule nas actions de usuário/permissão
│   │   └── post-schedule-actions.ts                 # Server Actions autenticadas com RBAC e Zod
│   ├── hooks/
│   │   └── use-post-schedule.ts                     # Estado do mês/ano, filtros, modais, seleção de dia e mutações
│   ├── components/
│   │   ├── layout/
│   │   │   ├── app-sidebar.tsx                      # Novo item de navegação "Post Schedule"
│   │   │   └── mobile-nav-drawer.tsx                # Novo item de navegação mobile "Post Schedule"
│   │   ├── permissions/                             # Inclusão da coluna/toggle "Post Schedule" em /permissoes
│   │   ├── modals/                                  # Inclusão do campo birthDate nos modais de criar/editar integrante (oculto para SUPER_ADMIN)
│   │   └── post-schedule/
│   │       ├── post-schedule-styles.ts              # Estilos tv() com slots e compoundVariants
│   │       ├── post-schedule-view.tsx               # Container principal (Tabs Calendário / Cronograma + barra de filtros)
│   │       ├── post-schedule-calendar.tsx           # Grid mensal com feriados, bolinhos de aniversário e posts
│   │       ├── post-schedule-table.tsx              # Tabela paginada (10 itens fixos, 4 controles, menu de engrenagem)
│   │       ├── post-schedule-day-dialog.tsx         # Modal de detalhes do dia + atalho "+ Agendar Post"
│   │       ├── post-form-dialog.tsx                 # Modal de criação/edição de ScheduledPost (RHF + Zod)
│   │       ├── custom-holiday-dialog.tsx            # Modal de gestão de feriados locais / datas comemorativas
│   │       └── __tests__/
│   │           └── post-schedule-view.test.tsx      # Testes de componente/integração (Loading, Error, Empty, Success, interações)
│   ├── app/
│   │   └── post-schedule/
│   │       └── page.tsx                             # RSC page envolvida por <DashboardShell> com title e subtitle
│   └── middleware.ts                                # Proteção da rota /post-schedule
└── e2e/
    └── post-schedule.spec.ts                        # Testes E2E Playwright (desktop 1280x720 e mobile 375x667)
```

**Structure Decision**: A aplicação reside em `stem-erp/` seguindo a convenção consolidada do repositório (`app/` + `actions/` + `services/` + `lib/` + `hooks/` + `components/<modulo>/` + `types/` + `e2e/`). Nenhum projeto adicional é necessário.

## Complexity Tracking

Nenhuma violação da Constituição foi introduzida; a tabela de justificativas não se aplica.
