# Implementation Plan: Módulo de Engenharia e Comparador de Rodas

**Branch**: `015-modulo-engenharia-rodas` | **Date**: 2026-12-07 | **Spec**: [spec.md](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/specs/015-modulo-engenharia-rodas/spec.md)

**Input**: Feature specification from `/specs/015-modulo-engenharia-rodas/spec.md`

## Summary

Implementar a fundação do **Módulo de Engenharia** no `stem-erp` com grupo dedicado na barra lateral (`Rodas`, `Corpo`, `Aerofólio` e `Carro Completo`) e entregar o sub-módulo completo de **Rodas**: cadastro e gestão por versão (nome único por equipe, peso em gramas, diâmetro em milímetros, foto obrigatória em bucket público do Supabase com upload autenticado via Route Handler, e leituras de tacômetro `Tempo × RPM` com entrada manual e colagem em lote), cálculo determinístico de RPM máximo/duração/decaimento e painel comparativo interativo com Recharts para 2 até 6 rodas simultâneas.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), React 19.3, Next.js 16.4 (App Router + Turbopack)  
**Primary Dependencies**: `@prisma/client` 6.19, `@supabase/supabase-js` (a instalar), `recharts` 3.10, `@tanstack/react-table` 8.21, `react-hook-form` 7.91, `zod` 3.25, `tailwind-variants` 0.3, `lucide-react`, `sonner`, primitivos `shadcn/ui` (`@radix-ui/*`)  
**Storage**: PostgreSQL (Neon Serverless via Prisma ORM) para entidades relacionais + Supabase Storage (bucket público `engineering-assets`) para fotos dos componentes  
**Testing**: `tsx --test` (`npm test`) para testes unitários/lógica/validação e `@testing-library/react` + `jsdom` para componentes; `tsc --noEmit` e `eslint` como quality gates  
**Target Platform**: Web responsivo (Desktop 1280px+ e Mobile 375px+) hospedado em Render  
**Project Type**: Aplicação Web Full-Stack Next.js (`stem-erp/`)  
**Performance Goals**: Cadastro completo com colagem em lote em < 2 min; renderização fluida dos gráficos comparativos (até 6 séries × até 500 pontos cada) sem travamento de UI  
**Constraints**: Zero hardcoding de cores (tokens semânticos CSS), paginação fixa em 10 itens, menu de engrenagem em tabelas, foto obrigatória <= 5 MB, isolamento por `teamId`, `AUDITOR` somente leitura, migração estritamente não-destrutiva (`db:backup` + `db:safe-push`)  
**Scale/Scope**: 4 novas rotas em `/engenharia/*`, 2 novos modelos Prisma, 1 Route Handler de upload, 4 Server Actions, ~8 componentes modulares de UI (<150 linhas cada), 2 módulos puros utilitários/validação e suíte completa de testes automatizados

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status (Pré-Design) | Status (Pós-Design) | Conformidade no Plano |
| :--- | :---: | :---: | :--- |
| **I. Clean Architecture & SOLID** | PASS | PASS | Lógica de cálculo (`engineering-wheel-metrics.ts`), validação (`validations/engineering-wheel.ts`), storage (`supabase-storage.ts`), hooks (`use-engineering-wheels.ts`) e views pequenas (<150 linhas) estritamente separados. |
| **II. Design System Semântico & Zero Hardcoding** | PASS | PASS | Uso exclusivo de tokens semânticos (`bg-card`, `border-border`, `var(--chart-1..5)`), `shadcn/ui` e `tailwind-variants` (`tv`) fora dos componentes. |
| **III. Tipagem Estrita & Zod** | PASS | PASS | Zero `any`, validação Zod (`safeParse`) em formulário, Route Handler e Server Actions; métricas físicas em `Float` com arredondamento controlado na borda de cálculo. |
| **IV. Testes Automatizados Obrigatórios** | PASS | PASS | Testes unitários cobrindo 100% de `engineering-wheel-metrics.ts` (cálculo + parser de colagem) e `validations/engineering-wheel.ts`, além de testes de componentes/hook para os 4 estados de UI e fluxo comparador. |
| **V. DashboardShell, Mobile-First, Tabela & Paginação** | PASS | PASS | Todas as 4 rotas usam `<DashboardShell>` com `title` e `subtitle` próprios; tabela com `pageSize: 10` fixo, 4 botões de paginação e menu de engrenagem `Settings`; formulários com alinhamento perfeito de labels/inputs. |
| **VI. Multitenancy & Segurança RBAC** | PASS | PASS | `EngineeringWheel` vinculado a `teamId` com `@@unique([teamId, normalizedName])`; `AUDITOR` bloqueado em todas as mutações e no Route Handler de upload; credenciais Supabase apenas no servidor. |
| **Guardrail de Banco (Zero Reset)** | PASS | PASS | Uso obrigatório de `npm run db:backup` e `npm run db:safe-push`. |

Nenhuma violação identificada — `Complexity Tracking` não aplicável.

## Project Structure

### Documentation (this feature)

```text
specs/015-modulo-engenharia-rodas/
├── spec.md                              # Especificação funcional e clarificações
├── plan.md                              # Este plano técnico
├── research.md                          # Decisões técnicas e alternativas avaliadas
├── data-model.md                        # Schema Prisma, validações e DTOs
├── quickstart.md                        # Guia de configuração e validação ponta a ponta
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da especificação
└── contracts/
    └── engineering-wheels-api.md        # Contratos do Route Handler e Server Actions
```

### Source Code (`stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                      # + EngineeringWheel, EngineeringWheelReading, relação em Team
├── src/
│   ├── types/
│   │   └── engineering.ts                                 # DTOs de rodas, leituras e comparador
│   ├── lib/
│   │   ├── supabase-storage.ts                            # Cliente servidor Supabase Storage (upload + delete)
│   │   ├── engineering-wheel-metrics.ts                   # Cálculo de pico/duração/decaimento + parser de colagem
│   │   ├── validations/
│   │   │   └── engineering-wheel.ts                       # Schemas Zod (cadastro, edição, leitura, upload)
│   │   └── __tests__/
│   │       ├── engineering-wheel-metrics.test.ts          # Testes unitários de cálculo e parser
│   │       └── engineering-wheel-validation.test.ts       # Testes unitários dos schemas Zod
│   ├── actions/
│   │   └── engineering-wheels.ts                          # CRUD Server Actions + isolamento por teamId + RBAC
│   ├── hooks/
│   │   └── use-engineering-wheels.ts                      # Estado de busca, paginação (10), seleção (2-6), modais e mutações
│   ├── app/
│   │   ├── api/
│   │   │   └── engenharia/
│   │   │       └── upload/
│   │   │           └── route.ts                           # POST /api/engenharia/upload (multipart <= 5MB)
│   │   └── engenharia/
│   │       ├── rodas/
│   │       │   └── page.tsx                               # Página principal Rodas (RSC + DashboardShell)
│   │       ├── corpo/
│   │       │   └── page.tsx                               # Página base Corpo (DashboardShell + estado vazio estruturado)
│   │       ├── aerofolio/
│   │       │   └── page.tsx                               # Página base Aerofólio (DashboardShell + estado vazio estruturado)
│   │       └── carro-completo/
│   │           └── page.tsx                               # Página base Carro Completo (DashboardShell + estado vazio estruturado)
│   └── components/
│       ├── layout/
│       │   └── app-sidebar.tsx                            # + ENGINEERING_SUB_ITEMS (grupo colapsável Engenharia)
│       └── engineering/
│           ├── engineering-placeholder-view.tsx           # Estado vazio reutilizável para Corpo/Aerofólio/Carro Completo
│           ├── wheel-styles.ts                            # Definições `tv()` fora dos componentes
│           ├── wheels-page-client.tsx                     # Orquestrador da tela de Rodas (tabela + comparador + modal)
│           ├── wheels-table.tsx                           # TanStack Table (pageSize 10, seleção 2-6, menu engrenagem)
│           ├── wheel-row-actions.tsx                      # Menu de engrenagem (Settings -> Editar / Excluir)
│           ├── wheel-form-dialog.tsx                      # Modal responsivo de cadastro/edição + upload de foto
│           ├── wheel-readings-editor.tsx                  # Editor manual + colagem em lote (CSV/tabela) + prévia de métricas
│           ├── wheel-comparator-panel.tsx                 # Painel comparativo (LineChart curva + BarCharts + cards lado a lado)
│           └── __tests__/
│               └── wheels-ui.test.tsx                     # Testes de integração/UI (estados, seleção 2-6, comparador, RBAC)
```

**Structure Decision**: Manter a estrutura consolidada do projeto único Next.js em `stem-erp/`, organizando a nova vertical em `src/app/engenharia/*` e `src/components/engineering/*`, seguindo o mesmo padrão modular de `src/components/risks/*`, `src/components/tasks/*` e `src/components/documents/*`.

## Complexity Tracking

Nenhuma violação da Constituição foi necessária.
