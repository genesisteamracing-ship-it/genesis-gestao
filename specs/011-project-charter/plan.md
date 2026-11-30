# Implementation Plan: Submódulo Project Charter (Termo de Abertura do Projeto)

**Branch**: `011-project-charter` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-project-charter/spec.md`

## Summary

Implementar o submódulo **Project Charter (Termo de Abertura do Projeto)** dentro do módulo de **Documentos**, com navegação via subitem no menu lateral (`Documentos` → `WBS / EAP` em `/documentos` e `Project Charter` em `/documentos/project-charter`), persistência isolada por equipe e temporada ativa (`ProjectCharter` com `@@unique([teamId, seasonLabel])` no Prisma), edição das seções manuais (responsabilidades por membro na seção 1, textos multilinha nas seções 2–4, tabela editável de 5 colunas na seção 5 e listas dinâmicas para bullet points nas seções 6, 7 e 11), consolidação automática dos módulos já existentes (Integrantes sem `SUPER_ADMIN`, Riscos, Stakeholders, Plano de Comunicação, Orçamento e Assinaturas sem `SUPER_ADMIN`) e exportação unificada em PDF bilíngue (PT-BR / EN-US) reutilizando os builders de layout dos relatórios existentes.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+  
**Primary Dependencies**: Next.js 16.4.3 (App Router, RSC, Server Actions), React 19.3, Prisma 6.19.3, Tailwind CSS v4, `shadcn/ui` (Radix UI), `tailwind-variants`, `zod` 3.25, `lucide-react`, `sonner`, `jspdf` 4.2.1  
**Storage**: PostgreSQL (Neon Serverless) via Prisma ORM (`stem-erp/prisma/schema.prisma`)  
**Testing**: `node scripts/run-tests.mjs` (`tsx --test`), `@testing-library/react`, `jsdom`, `@playwright/test`  
**Target Platform**: Web responsivo (Desktop `1280x720+` e Mobile `375x667+`, mobile-first)  
**Project Type**: Aplicação Web Full-Stack (Next.js App Router em `stem-erp/`)  
**Performance Goals**: Salvamento de alterações < 500ms; geração e download do PDF completo com 13 seções em ≤ 5s para volumes típicos da equipe; bateria de testes unitários em < 3s  
**Constraints**: Zero cores hardcoded no frontend; componentes ≤ 150 linhas; zero uso de `any`; RBAC estrito (`AUDITOR` somente leitura, `SUPER_ADMIN` excluído de Membros e Assinaturas); migração 100% aditiva via `npm run db:backup` + `npm run db:safe-push`; suporte bilíngue PT-BR / EN-US  
**Scale/Scope**: 1 documento `ProjectCharter` por combinação `(teamId, seasonLabel)`, 13 seções estruturadas no PDF, ~10–15 novos arquivos coesos + testes unitários e de layout

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status (Pré-Design) | Status (Pós-Design) | Evidência / Plano de Conformidade |
|---|---|---|---|
| **I. Clean Architecture & SOLID** | PASS | PASS | Regras de negócio, normalização e layout PDF isolados em `src/lib/project-charter-*.ts` e `src/lib/validations/project-charter.ts`; lógica de UI no hook `useProjectCharter`; componentes visuais quebrados por seção (<150 linhas cada); acesso a dados apenas via Server Actions tipadas. |
| **II. Design System Semântico & Zero Hardcoding** | PASS | PASS | Uso exclusivo de tokens semânticos (`bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`, `bg-primary`), componentes `shadcn/ui` e variações com `tailwind-variants` (`tv`). (Paleta RGB do PDF reutiliza `STATEMENT_PDF_COLORS`, restrito ao canvas `jsPDF`, fora do CSS/DOM). |
| **III. Tipagem Estrita, Zod & Padrão Monetário em Centavos** | PASS | PASS | Zero `any`; validação de entrada/saída via esquemas Zod (`safeParse`); valores da Seção 12 (`Budget`) mantidos em `plannedAmountCents: number` e formatados apenas na camada de apresentação/PDF com `formatCurrencyBRL`. |
| **IV. Testes Automatizados Obrigatórios** | PASS | PASS | Testes unitários cobrindo 100% do schema Zod (`project-charter-validation.test.ts`), exclusão de `SUPER_ADMIN`, sanitização de listas/critérios e montagem das 13 seções PT/EN (`project-charter-pdf-layout.test.ts`). |
| **V. Layout Shell Padronizado, Mobile-First & Estados de UI** | PASS | PASS | Rota `/documentos/project-charter` envolvida por `<DashboardShell>` com `title` e `subtitle` próprios; navegação integrada em `AppSidebar` e `MobileNavDrawer` (`DOCUMENTS_SUB_ITEMS`); tratamento completo dos 4 estados (*Loading*, *Error* com retry, *Empty State*, *Success*); layout mobile-first. |
| **VI. Multitenancy, Segurança & Trilha de Auditoria** | PASS | PASS | Modelo `ProjectCharter` isolado por `teamId` + `seasonLabel` com `onDelete: Cascade`; `requireModuleAccess("documents")` em leitura e gravação; bloqueio explícito de mutações para `AUDITOR`; registro de `updatedById` e `updatedAt`; migração via `npm run db:backup` + `npm run db:safe-push`. |

## Project Structure

### Documentation (this feature)

```text
specs/011-project-charter/
├── plan.md                              # Este arquivo
├── research.md                          # Decisões técnicas e arquiteturais (Phase 0)
├── data-model.md                        # Modelo Prisma, DTOs e regras de validação (Phase 1)
├── quickstart.md                        # Guia de validação ponta a ponta (Phase 1)
├── contracts/
│   └── project-charter-actions.md       # Contratos de Server Actions, PDF e rotas (Phase 1)
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da especificação
└── tasks.md                             # Será gerado por /speckit-tasks
```

### Source Code (repository root)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                      # Adição do modelo ProjectCharter + relação em Team
└── src/
    ├── types/
    │   └── project-charter.ts                             # DTOs e tipos estritos do Project Charter
    ├── lib/
    │   ├── validations/
    │   │   ├── project-charter.ts                         # Schemas Zod + normalização de linhas/bullets vazios
    │   │   └── __tests__/
    │   │       └── project-charter-validation.test.ts     # Testes unitários dos schemas Zod
    │   ├── project-charter-pdf-layout.ts                  # Builders puros das 13 seções + filtro sem SUPER_ADMIN + PT/EN
    │   ├── project-charter-pdf-export.ts                  # Renderização jsPDF unificada (13 seções + tradução dinâmica)
    │   ├── i18n/
    │   │   └── translations.ts                            # Termos PT/EN da UI do submódulo Project Charter
    │   └── __tests__/
    │       └── project-charter-pdf-layout.test.ts         # Testes unitários do layout das 13 seções e i18n
    ├── actions/
    │   └── project-charter.actions.ts                     # getProjectCharterBundleAction & saveProjectCharterAction
    ├── app/
    │   └── documentos/
    │       └── project-charter/
    │           └── page.tsx                               # Server Component da rota /documentos/project-charter
    └── components/
        ├── layout/
        │   ├── app-sidebar.tsx                            # Inclusão de Project Charter em DOCUMENTS_SUB_ITEMS + active check exato
        │   └── mobile-nav-drawer.tsx                      # Espelhamento do subitem Project Charter no menu mobile
        └── project-charter/
            ├── project-charter-styles.ts                  # Slots e variantes com tailwind-variants (tv)
            ├── use-project-charter.ts                     # Custom Hook de estado, salvamento, erro/retry e exportação PDF
            ├── project-charter-view.tsx                   # Orquestrador principal dentro de <DashboardShell>
            ├── charter-members-section.tsx                # Seção 1: membros automáticos (sem SUPER_ADMIN) + responsabilidades
            ├── charter-evaluation-table.tsx               # Seção 5: tabela dinâmica editável de 5 colunas
            ├── charter-bullet-list-section.tsx            # Componente reutilizável para Seções 6, 7 e 11
            └── charter-integrated-preview.tsx             # Prévias consolidadas das Seções 8, 9, 10, 12 e 13
```

**Structure Decision**: A aplicação reside integralmente no monorepo/app Next.js em `stem-erp/`. O plano segue fielmente as convenções já estabelecidas pelos módulos de `wbs`, `risks`, `communication` e `financial`, separando camada de validação (`src/lib/validations/`), camada pura de layout PDF (`src/lib/*-pdf-layout.ts`), camada de exportação `jsPDF` (`src/lib/*-pdf-export.ts`), Server Actions (`src/actions/`), rota dedicada em App Router (`src/app/documentos/project-charter/page.tsx`) e componentes modulares de UI (`src/components/project-charter/`).

## Complexity Tracking

Nenhuma violação da Constituição foi identificada. Todos os gates passaram sem exceções.
