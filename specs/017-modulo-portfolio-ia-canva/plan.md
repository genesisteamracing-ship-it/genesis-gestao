# Implementation Plan: Módulo Portfólio com Agentes Avaliadores e Integração Canva

**Branch**: `017-modulo-portfolio-ia-canva` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/017-modulo-portfolio-ia-canva/spec.md`

## Summary

Construir o **Módulo Portfólio** dentro do sistema **Éden (`stem-erp`)**, integrando 4 agentes avaliadores especialistas (`PROJECT_MANAGEMENT`, `ENTERPRISE`, `ENGINEERING`, `SOCIAL_PROJECT`) alimentados pela **Google Gemini API** (Files API + Context Caching + Structured Output), armazenamento seguro de PDFs no **Supabase Storage** (Signed Upload URLs), histórico de chat compartilhado com streaming **SSE**, **Scorecard estruturado exportável em PDF (`jspdf`)** e integração de leitura/edição com o **Canva MCP** sob governança **Human-in-the-Loop (HITL)** com isolamento multi-tenant (`teamId`) e RBAC estrito.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+
**Primary Dependencies**: Next.js 16.4.3 (App Router), React 19.3, Prisma 6.19, `@supabase/supabase-js`, `@google/genai` (nova), `@modelcontextprotocol/sdk` (nova), `zod`, `react-hook-form`, `@tanstack/react-query`, `@tanstack/react-table`, `tailwind-variants`, `shadcn/ui`, `lucide-react`, `jspdf`, `jose`
**Storage**: PostgreSQL (Neon Serverless via Prisma) + Supabase Storage (bucket privado `portfolio-context`)
**Testing**: Node Test Runner (`tsx --test` via `npm test`), React Testing Library (`jsdom`), Playwright E2E (`1280x720` e `375x667`)
**Target Platform**: Web responsivo Mobile-First (`375px`+) hospedado no Render (`stem-racing-erp`, plano Free — 512 MB RAM)
**Project Type**: Full-stack Web Application (Next.js App Router em `stem-erp/`)
**Performance Goals**: Primeiro chunk SSE < 5s (p95); upload de PDF até 50 MB direto ao Storage em < 60s sem consumo de RAM do servidor; Scorecard completo + PDF em < 30s
**Constraints**: Zero cores hardcoded (tokens semânticos + `tailwind-variants`), `<DashboardShell>` obrigatório com `title` e `subtitle`, paginação fixa de 10 itens + menu de engrenagem, `AUDITOR` estritamente leitura, zero flags destrutivas de banco (`db:backup` + `db:safe-push`), 512 MB RAM no Render Free
**Scale/Scope**: Múltiplas equipes STEM Racing isoladas por `teamId`, 4 agentes fixos, 3 rotas principais (`/portfolio`, `/portfolio/[threadId]`, `/portfolio/contexto`), 15 Route Handlers, 7 novos models Prisma

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição Éden | Status Pré-Design | Status Pós-Design | Evidência no Plano |
| :--- | :---: | :---: | :--- |
| **I. Clean Architecture & SOLID** | ✅ PASS | ✅ PASS | Services isolados em `src/lib/portfolio/services/`, hooks em `src/hooks/portfolio/`, componentes enxutos (<150 linhas) em `src/components/portfolio/` |
| **II. Design System Semântico & Zero Hardcoding** | ✅ PASS | ✅ PASS | Todos os cards de agente, diff HITL e scorecard estilizados com `tv()` e tokens semânticos (`bg-card`, `bg-destructive/10`, `text-foreground`, etc.) |
| **III. Tipagem Estrita & Zod** | ✅ PASS | ✅ PASS | Zero `any`; schemas Zod em `src/lib/portfolio/schemas.ts` validando todos os DTOs, formulários, Scorecards e tool calls |
| **IV. Testes Automatizados Obrigatórios** | ✅ PASS | ✅ PASS | Unitários (`crypto`, `schemas`, `permissions`, `context-sync`), integração (4 estados UI) e E2E Playwright (desktop + mobile) |
| **V. DashboardShell, Mobile-First, Paginação 10 & Engrenagem** | ✅ PASS | ✅ PASS | Todas as rotas usam `<DashboardShell title subtitle>`, tabelas com `pageSize: 10`, 4 controles de paginação e menu `Settings` + `DropdownMenu` |
| **VI. Multitenancy, Segurança & Auditoria** | ✅ PASS | ✅ PASS | `teamId` em todas as entidades, `AUDITOR` bloqueado em mutações, tokens OAuth AES-256-GCM, trilha de auditoria em `CanvaEditProposal` |

*Nenhuma violação identificada.*

## Project Structure

### Documentation (this feature)

```text
specs/017-modulo-portfolio-ia-canva/
├── plan.md              # Este arquivo
├── research.md          # Decisões técnicas e alternativas avaliadas
├── data-model.md        # Enums, 7 models Prisma, constraints e transições de estado
├── quickstart.md        # Guia executável de setup e validação E2E
├── contracts/
│   └── api-contracts.md # Contratos HTTP/SSE, Zod e RBAC
├── checklists/
│   └── requirements.md  # Checklist de qualidade da spec
└── tasks.md             # Lista de tarefas (/speckit-tasks)
```

### Source Code (`stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                              # +7 models e 7 enums do Módulo Portfólio
├── src/
│   ├── types/
│   │   └── portfolio.ts                           # DTOs tipados (Context, Thread, Message, Scorecard, Proposal)
│   ├── lib/
│   │   ├── permissions.ts                         # Registro do módulo 'portfolio' em SYSTEM_MODULES_META
│   │   └── portfolio/
│   │       ├── crypto.ts                          # AES-256-GCM para tokens OAuth Canva
│   │       ├── permissions.ts                     # Matriz RBAC específica (SUPER_ADMIN..AUDITOR)
│   │       ├── rate-limit.ts                      # Rate limiting por usuário/equipe
│   │       ├── schemas.ts                         # Schemas Zod (DTOs, Scorecard, Tool Calls)
│   │       ├── storage.ts                         # Supabase Storage Signed Upload URLs & download server-side
│   │       ├── scorecard-pdf-layout.ts            # Layout do relatório PDF do Scorecard
│   │       ├── scorecard-pdf-export.ts            # Exportação PDF via jspdf
│   │       ├── agents/
│   │       │   ├── agent.interface.ts             # Contrato AgentDefinition + QuickPrompts
│   │       │   ├── project-management.agent.ts
│   │       │   ├── enterprise.agent.ts
│   │       │   ├── engineering.agent.ts
│   │       │   ├── social-project.agent.ts
│   │       │   └── agent.registry.ts
│   │       ├── services/
│   │       │   ├── context-sync.service.ts        # Supabase <-> Gemini Files API (48h) + Context Cache
│   │       │   ├── canva-mcp.service.ts           # OAuth PKCE + advisory lock + @modelcontextprotocol/sdk
│   │       │   ├── agent-orchestrator.service.ts  # Sliding window + Prompt Injection guard + Gemini SSE
│   │       │   └── canva-edit.service.ts          # Trava otimista + validação originalText + edit-design
│   │       └── __tests__/                         # Testes unitários dos serviços/utilitários
│   ├── services/
│   │   └── portfolio/
│   │       ├── portfolio-context.service.ts       # Cliente HTTP front-end (Signed Upload + CRUD)
│   │       ├── portfolio-canva.service.ts         # Cliente HTTP front-end (OAuth status + designs)
│   │       └── portfolio-chat.service.ts          # Cliente HTTP + leitor SSE com AbortController
│   ├── hooks/
│   │   └── portfolio/
│   │       ├── use-portfolio-context.ts           # Estado, filtros, paginação 10 e upload de contexto
│   │       ├── use-portfolio-hub.ts               # Listagem de threads, conexão Canva e criação
│   │       └── use-portfolio-chat.ts              # Streaming SSE, sync Canva, HITL e Scorecards
│   ├── components/
│   │   └── portfolio/
│   │       ├── agent-selector-cards.tsx           # Cards dos 4 agentes com tv()
│   │       ├── canva-connection-banner.tsx        # Status/conexão OAuth da equipe
│   │       ├── context-upload-dialog.tsx          # Modal RHF+Zod (labels nivelados min-h-[2rem])
│   │       ├── context-documents-table.tsx        # Tabela paginada 10 itens + menu engrenagem
│   │       ├── new-thread-dialog.tsx              # Modal criar análise (Canva ou PDF)
│   │       ├── threads-table.tsx                  # Tabela paginada 10 itens + menu engrenagem
│   │       ├── canva-page-selector.tsx            # Seletor visual de miniaturas de páginas
│   │       ├── canva-edit-proposal-card.tsx       # Card HITL Antes vs. Depois editável
│   │       ├── scorecard-panel.tsx                # Scorecard por critério + histórico + Exportar PDF
│   │       ├── chat-message-list.tsx              # Mensagens Markdown + streaming + estados UI
│   │       └── __tests__/                         # Testes Testing Library (4 estados + interações)
│   └── app/
│       ├── api/portfolio/                         # 12 Route Handlers conforme contracts/api-contracts.md
│       └── portfolio/
│           ├── page.tsx                           # PortfolioHubPage (<DashboardShell>)
│           ├── contexto/page.tsx                  # ContextManagerPage (<DashboardShell>)
│           └── [threadId]/page.tsx                # PortfolioChatPage (<DashboardShell>)
└── e2e/
    └── portfolio.spec.ts                          # Fluxos E2E Playwright (desktop + mobile)
```

**Structure Decision**: Arquitetura monolítica modular dentro de `stem-erp/` (Next.js App Router), reaproveitando integralmente a autenticação, Prisma/Neon, `DashboardShell`, `SeasonProvider`, `jspdf` e `@supabase/supabase-js` existentes no repositório.

## Complexity Tracking

*Nenhuma violação à Constituição — tabela não aplicável.*
