# Implementation Plan: Micro-animações e Expressões Reativas dos Personagens do Escritório Virtual

**Branch**: `010-office-avatar-animations` | **Date**: 2026-12-01 | **Spec**: [spec.md](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/specs/010-office-avatar-animations/spec.md)
**Input**: Feature specification from `/specs/010-office-avatar-animations/spec.md`

## Summary

Adicionar vida e feedback motivacional imediato aos personagens pixel-art do escritório virtual (`/office`) usando **animações leves em CSS puro + SVG** (sem bibliotecas extras e respeitando `prefers-reduced-motion`):
1. **Estados operacionais animados**: digitação alternada + tela de monitor pulsante (`WORKING`), piscar de olhos periódico + vapor subindo da caneca (`IDLE`), e gotinha de suor animada em tom bem-humorado (`OVERDUE`).
2. **Comemoração temporária de tarefa recém-concluída**: pose de braços erguidos + expressão festiva + balão temporário `"Concluída! +20 pts"` por 6 segundos ao detectar incremento de `doneTasksCount` entre snapshots ou tarefa `DONE` concluída nos últimos 2 minutos.
3. **Indicador de Streak ativo**: cálculo puro de dias consecutivos de presença (`streakDays`) a partir dos registros de `TrainingAttendance` já consultados pelo `office-service.ts`, exibindo ícone pixelado animado de chama/faísca junto à plaqueta do integrante quando `streakDays >= 2`.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), React 19, Next.js 16 App Router  
**Primary Dependencies**: Tailwind CSS v4, `tailwind-variants`, `@xyflow/react`, `lucide-react`, Prisma ORM (leitura apenas — zero alterações de schema)  
**Storage**: PostgreSQL (Neon Serverless) — reutiliza tabelas existentes `Task` (`updatedAt`) e `TrainingAttendance` (`date`), sem migrações destrutivas ou novas tabelas  
**Testing**: `node --test` via `tsx --test` + `@testing-library/react` + `jsdom`  
**Target Platform**: Web (Desktop e Mobile, temas Claro e Escuro, suporte a `prefers-reduced-motion: reduce`)  
**Project Type**: Aplicação Web Next.js (`stem-erp/`)  
**Performance Goals**: Zero impacto no frame rate com 20+ personagens simultâneos (animações GPU-friendly via `transform` e `opacity`, sem timers JS por frame)  
**Constraints**: Zero cores hexadecimais/arbitrárias em componentes (100% tokens semânticos CSS), `tailwind-variants` (`tv`) obrigatório, separação de lógica em hooks/utilitários puros, respeito estrito a `prefers-reduced-motion`  
**Scale/Scope**: Módulo `office` (`stem-erp/src/app/globals.css`, `stem-erp/src/types/office.ts`, `stem-erp/src/lib/office-layout.ts`, `stem-erp/src/services/office-service.ts`, `stem-erp/src/components/office/*`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Clean Architecture & Princípios SOLID**: PASS — Cálculo de streak (`computeAttendanceStreakDays`), detecção de celebração recente (`detectRecentlyCompletedMembers`) e cálculo de defasagem de animação (`getAvatarAnimationDelayMs`) ficam isolados em funções puras em `lib/office-layout.ts` e gerenciados pelo hook `use-office.ts`. Componentes (`PixelAvatar`, `PixelWorkstationDesk`, `OfficeMemberNode`) permanecem puramente visuais.
- **II. Design System Semântico & Zero Hardcoding**: PASS — Todas as cores de suor, vapor, tela do monitor, balão de celebração e chama de streak usam exclusivamente tokens semânticos (`var(--primary)`, `var(--success)`, `var(--amber)`, `var(--warning)`, `var(--destructive)`, `var(--card)`). Variantes de estado em `office-styles.ts` usam `tailwind-variants` (`tv`).
- **III. Tipagem Estrita & Zod**: PASS — Zero `any`; campos opcionais retrocompatíveis em `OfficeMemberDTO` (`streakDays?: number`, `recentlyCompletedAt?: string | null`) para não quebrar mocks existentes.
- **IV. Testes Automatizados Obrigatórios**: PASS — Testes unitários para lógica pura (streak, detecção de celebração, defasagem determinística) e testes de componente com Testing Library cobrindo os 3 estados animados, pose + balão de comemoração, retorno após expiração, indicador de streak e atributos acessíveis.
- **V. Layout Shell, Mobile-First & a11y**: PASS — Mantém `<DashboardShell>` intacto em `/office`, respeita `@media (prefers-reduced-motion: reduce)`, e adiciona `aria-label` / `title` descritivo ao indicador de streak e ao balão de comemoração.
- **VI. Guardrails de Banco de Dados**: PASS — Nenhuma alteração em `prisma/schema.prisma`, nenhuma migração ou comando destrutivo.

## Project Structure

### Documentation (this feature)

```text
specs/010-office-avatar-animations/
├── plan.md              # Este arquivo
├── research.md          # Decisões técnicas de animação CSS/SVG, streak e celebração
├── data-model.md        # Extensões de DTO e estados derivados
├── quickstart.md        # Guia de validação manual e automatizada
├── checklists/
│   └── requirements.md  # Checklist de qualidade da especificação
└── contracts/
    └── office-reactive-avatar.md # Contrato de props, CSS classes e dados reativos
```

### Source Code (repository root)

```text
stem-erp/src/
├── app/
│   └── globals.css                              # Keyframes pixel-art e @media (prefers-reduced-motion: reduce)
├── types/
│   └── office.ts                                # Extensão retrocompatível de OfficeMemberDTO (streakDays, recentlyCompletedAt)
├── lib/
│   └── office-layout.ts                         # Funções puras: computeAttendanceStreakDays, getAvatarAnimationDelayMs, isRecentlyCompleted
├── services/
│   └── office-service.ts                        # Preenchimento de streakDays e recentlyCompletedAt no snapshot
└── components/office/
    ├── pixel-avatar.tsx                         # Pose celebrating, braços digitando, piscar de olhos, vapor de café, suor animado
    ├── office-pixel-props.tsx                   # PixelWorkstationDesk com brilho/pixels animados e PixelStreakFlame
    ├── office-styles.ts                         # Variante celebrating no officeDeskNodeStyles (tv)
    ├── office-member-node.tsx                   # Integração de isCelebrating, balão "Concluída! +20 pts" e PixelStreakFlame
    ├── office-canvas.tsx                        # Repasse de celebratingMemberIds para OfficeMemberNode
    ├── office-view.tsx                          # Repasse de celebratingMemberIds para OfficeCanvas e lista
    ├── use-office.ts                            # Detecção de incremento de doneTasksCount / recentlyCompletedAt + timer de 6s
    └── __tests__/
        ├── office-animations.test.tsx           # Testes unitários e de componentes das micro-animações, celebração e streak
        └── office-view.test.tsx                 # Garantia de regressão zero nos testes existentes
```

**Structure Decision**: Toda a implementação reside no módulo `office` já existente dentro de `stem-erp/src/`, seguindo rigorosamente a separação `lib/` (funções puras), `services/` (consulta de domínio), `components/office/use-office.ts` (estado reativo) e `components/office/*.tsx` (UI pura).

## Complexity Tracking

Nenhuma violação de constituição identificada. Escopo enxuto, sem novas dependências externas e sem alterações de schema de banco de dados.
