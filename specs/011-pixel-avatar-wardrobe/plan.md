# Implementation Plan: Vestiário e Customização Desbloqueável do Avatar

**Branch**: `011-pixel-avatar-wardrobe` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/011-pixel-avatar-wardrobe/spec.md`

## Summary

Substituir a antiga sala "Recepção" no mapa do Escritório Virtual (`/office`) pela sala interativa **"Vestiário"**, permitindo que cada integrante autenticado clique na sala para personalizar seu `PixelAvatar` com pré-visualização em tempo real e persistência no perfil. A personalização contempla aparência básica livre (6 tons de pele, estilos e cores de cabelo, cor do uniforme), modelo híbrido de desbloqueio (óculos, boné, headset, camisa de engenharia e moletom por nível/conquista; capacete de corrida e macacão de piloto compráveis com saldo de pontos da temporada sem reduzir o nível), slots independentes de óculos e cabeça, e adorno temporário automático (coroa ou estrela discreta) para o "Destaque da Semana".

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), React 19.3, Next.js 16.4 (App Router + Server Actions)
**Primary Dependencies**: `@xyflow/react` 12.12, `@prisma/client` 6.19, `zod` 3.25, `tailwind-variants` 0.3, `shadcn/ui` (Radix Dialog, Tabs, Button, Skeleton), `lucide-react`, `sonner`
**Storage**: PostgreSQL (Neon Serverless) via Prisma ORM — 2 novos modelos não-destrutivos (`UserAvatarConfig` e `AvatarWardrobePurchase`) aplicados via `npm run db:backup` + `npm run db:safe-push`
**Testing**: `npm test` (`node scripts/run-tests.mjs` / `tsx --test` + `@testing-library/react` + `jsdom`), `npx tsc --noEmit`, `npm run lint`
**Target Platform**: Web responsivo Mobile-First (Desktop `1280px+` e Mobile `320px–639px`), temas claro e escuro
**Project Type**: Aplicação Web Monolítica Next.js dentro de `stem-erp/`
**Performance Goals**: Atualização instantânea (`< 16ms`) na pré-visualização do avatar no Vestiário; renderização fluida com 20+ avatares personalizados no canvas do Escritório Virtual
**Constraints**: Zero cores hex/rgb/hsl em arquivos `.tsx`/`.ts` (tokens CSS semânticos em `globals.css`); zero comandos destrutivos de banco; restrição RBAC (somente o próprio integrante edita; `AUDITOR` somente leitura); compatibilidade total com animações da spec 010 (`WORKING`, `IDLE`, `OVERDUE`, `CELEBRATING`, `streakDays`)
**Scale/Scope**: Equipes STEM de 5 a 50 integrantes por equipe, 1 sala interativa no mapa, 1 modal de Vestiário, 3 Server Actions e 2 novas tabelas relacionais

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio da Constituição | Status (Pré-Design) | Status (Pós-Design) | Evidência / Conformidade |
|---|---|---|---|
| **I. Clean Architecture & SOLID** | PASS | PASS | Regras puras em `src/lib/avatar-wardrobe.ts`; acesso ao Prisma isolado em `src/services/wardrobe-service.ts` e `office-service.ts`; mutações via Server Actions (`src/actions/wardrobe-actions.ts`); estado da UI em hook `use-avatar-wardrobe.ts`; componentes visuais enxutos (`< 150` linhas por componente composto). |
| **II. Design System Semântico & Zero Hardcoding** | PASS | PASS | Tons de pele e cabelo registrados como CSS custom properties em `globals.css` (`--avatar-skin-1..6`, `--avatar-hair-*`); `shadcn/ui` (`Dialog`, `Tabs`, `Button`); variações com `tailwind-variants` (`tv`) em `wardrobe-styles.ts`. |
| **III. Tipagem Estrita & Zod** | PASS | PASS | Zero `any`; schemas Zod (`saveAvatarConfigSchema`, `purchaseWardrobeItemSchema`) validam toda entrada no servidor; `costPoints` e pontos operados em inteiros (`Int`). |
| **IV. Testes Automatizados Obrigatórios** | PASS | PASS | Testes unitários do motor de pontos/desbloqueios/Destaque da Semana/Zod, testes de layout da sala Vestiário e testes de componente/integração do `PixelAvatar` e `AvatarWardrobeDialog`. |
| **V. Layout Shell, Mobile-First & UI States** | PASS | PASS | Integrado ao `/office` (já envolvido pelo `DashboardShell`); `DialogContent` responsivo (`w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto`); estados de loading/saving, erro, bloqueio e sucesso tratados; minimalismo visual sem excesso de textos ou badges (Regra 14). |
| **VI. Multitenancy, Segurança & Auditoria** | PASS | PASS | `AvatarWardrobePurchase` isolado por `teamId` + `seasonYear`; `UserAvatarConfig` restrito ao `user.id` da sessão; bloqueio explícito de `UserRole.AUDITOR`; validação server-side de desbloqueio e saldo. |
| **Regra 11 (React Flow First)** | PASS | PASS | Sala `WARDROBE_ROOM` renderizada como `OfficeRoomNode` nativo no React Flow sem motores manuais. |
| **Regra 12 (Zero Reset de Banco)** | PASS | PASS | Apenas criação aditiva de 2 tabelas via `npm run db:backup` + `npm run db:safe-push`. |

Nenhuma violação da Constituição detectada.

## Project Structure

### Documentation (this feature)

```text
specs/011-pixel-avatar-wardrobe/
├── spec.md                         # Especificação funcional e clarificações
├── plan.md                         # Este plano técnico
├── research.md                     # Decisões arquiteturais (Phase 0)
├── data-model.md                   # Schema Prisma, DTOs e regras de validação (Phase 1)
├── quickstart.md                   # Guia de validação e testes (Phase 1)
├── checklists/
│   └── requirements.md             # Checklist de qualidade da especificação
└── contracts/
    └── wardrobe-actions.md         # Contratos de Server Actions e componentes UI (Phase 1)
```

### Source Code (repository root: `stem-erp/`)

```text
stem-erp/
├── prisma/
│   └── schema.prisma                                      # + UserAvatarConfig, AvatarWardrobePurchase
├── src/
│   ├── app/
│   │   └── globals.css                                    # + tokens semânticos --avatar-skin-1..6 e --avatar-hair-*
│   ├── types/
│   │   └── office.ts                                      # + AvatarCustomizationDTO, WardrobeProgressDTO, campos no Snapshot/Member
│   ├── lib/
│   │   ├── avatar-wardrobe.ts                             # [NEW] Catálogo, schemas Zod, cálculo de pontos, nível, desbloqueios e Destaque da Semana
│   │   ├── office-layout.ts                               # Substituir BRIEFING_ROOM ("Recepção") por WARDROBE_ROOM ("Vestiário") + suporte a traits customizados
│   │   └── __tests__/
│   │       ├── avatar-wardrobe.test.ts                    # [NEW] Testes unitários do motor de pontos, desbloqueio híbrido, compras e Destaque da Semana
│   │       └── office-layout.test.ts                      # Atualizar teste para sala WARDROBE_ROOM ("Vestiário")
│   ├── services/
│   │   ├── wardrobe-service.ts                            # [NEW] Persistência de UserAvatarConfig e AvatarWardrobePurchase + validação server-side
│   │   └── office-service.ts                              # Enriquecer OfficeSnapshotDTO com avatarConfig, isWeeklyHighlight e currentUserWardrobe
│   ├── actions/
│   │   └── wardrobe-actions.ts                            # [NEW] saveAvatarConfigAction, purchaseWardrobeItemAction, resetAvatarConfigAction
│   └── components/
│       └── office/
│           ├── pixel-avatar.tsx                           # Suporte a 6 tons de pele, cabelo careca, óculos + cabeça independentes, 3 uniformes especiais e coroa/estrela
│           ├── office-pixel-props.tsx                     # + PixelWardrobeDecor (cenografia pixel-art da sala Vestiário)
│           ├── office-room-node.tsx                       # Sala Vestiário clicável/acessível abrindo o modal
│           ├── office-canvas.tsx                          # Propagar onOpenWardrobe e canEditWardrobe para o nó da sala Vestiário
│           ├── office-member-node.tsx                     # Passar customConfig e isWeeklyHighlight ao PixelAvatar
│           ├── office-hud-panel.tsx                       # Passar customConfig/isWeeklyHighlight ao PixelAvatar + atalho opcional quando o próprio usuário está selecionado
│           ├── office-view.tsx                            # Integrar AvatarWardrobeDialog ao estado do escritório
│           ├── wardrobe-styles.ts                         # [NEW] Variantes tailwind-variants (tv) do Vestiário
│           ├── use-avatar-wardrobe.ts                     # [NEW] Hook de estado, pré-visualização, compra de item raro, salvamento e reset
│           ├── avatar-wardrobe-dialog.tsx                 # [NEW] Modal responsivo do Vestiário com pré-visualização e abas
│           ├── avatar-wardrobe-catalog.tsx                # [NEW] Subcomponente de grade de opções (pele, cabelo, acessórios, uniformes, destaque)
│           └── __tests__/
│               └── pixel-avatar-wardrobe.test.tsx         # [NEW] Testes de componente/integração do PixelAvatar e AvatarWardrobeDialog
```

**Structure Decision**: A aplicação reside integralmente em `stem-erp/` seguindo a arquitetura Next.js App Router + `services/` + `actions/` + `lib/` + `components/office/` já consolidada nas specs anteriores (incluindo `010-office-avatar-animations`).

## Complexity Tracking

Nenhuma violação de Constituição ou exceção arquitetural necessária.
