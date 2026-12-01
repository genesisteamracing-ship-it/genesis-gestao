---
description: "Task list for Micro-animações e Expressões Reativas dos Personagens do Escritório Virtual"
---

# Tasks: Micro-animações e Expressões Reativas dos Personagens do Escritório Virtual

**Input**: Design documents from `/specs/010-office-avatar-animations/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/office-reactive-avatar.md

**Tests**: Obrigatórios pela Constituição do projeto (Princípio IV) — testes unitários para lógica pura e testes de componente com Testing Library para todos os estados visuais, celebração temporária, streak e acessibilidade.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Exact file paths relative to repository root (`stem-erp/...`)

---

## Phase 1: Setup (Shared CSS Keyframes & Motion Foundation)

**Purpose**: Definir os `@keyframes` pixel-art e regras de acessibilidade `prefers-reduced-motion` que alimentam todas as histórias.

- [X] T001 Adicionar `@keyframes` CSS puros (`officeTypeLeft`, `officeTypeRight`, `officeScreenGlow`, `officeScreenBar`, `officeBlink`, `officeSteamRise`, `officeSweatDrop`, `officeCelebrateJump`, `officeSparkleTwinkle`, `officeFlameFlicker`), classes utilitárias `.office-anim-*` e bloqueio global `@media (prefers-reduced-motion: reduce)` em `stem-erp/src/app/globals.css`

---

## Phase 2: Foundational (Types & Pure Domain Utilities)

**Purpose**: Estender os contratos de tipo e criar utilitários puros determinísticos usados pelas histórias de usuário.

**⚠️ CRITICAL**: Todas as histórias dependem dos tipos e funções puras desta fase.

- [X] T002 [P] Estender `OfficeMemberDTO` com os campos opcionais retrocompatíveis `streakDays?: number` e `recentlyCompletedAt?: string | null` em `stem-erp/src/types/office.ts`
- [X] T003 [P] Implementar constantes (`MIN_ACTIVE_STREAK_DAYS = 2`, `RECENT_COMPLETION_WINDOW_MS = 120_000`, `CELEBRATION_DURATION_MS = 6_000`) e funções puras `computeAttendanceStreakDays`, `getAvatarAnimationDelayMs` e `isWithinRecentCompletionWindow` em `stem-erp/src/lib/office-layout.ts`
- [X] T004 Atualizar `getOfficeSnapshotService` para consultar `task.updatedAt`, calcular `streakDays` a partir de `rawAttendances` e preencher `recentlyCompletedAt` (última tarefa `DONE` concluída na janela recente) em `stem-erp/src/services/office-service.ts`

**Checkpoint**: Fundação pronta — animações CSS, tipos e utilitários puros disponíveis para todas as histórias.

---

## Phase 3: User Story 1 - Expressões e movimentos contínuos por estado operacional (Priority: P1) 🎯 MVP

**Goal**: Animar os três estados operacionais (`WORKING`, `IDLE`, `OVERDUE`) nos personagens e monitores da bancada com defasagem natural por integrante.

**Independent Test**: Renderizar `PixelAvatar` e `PixelWorkstationDesk` nos estados `WORKING`, `IDLE` e `OVERDUE` e confirmar classes de micro-animação distintas, `data-avatar-state`, `--avatar-delay` determinístico e contraste semântico.

- [X] T005 [P] [US1] Atualizar `PixelAvatar` com defasagem `--avatar-delay`, atributo `data-avatar-state`, movimento alternado das mãos digitando (`WORKING`), piscar periódico dos olhos e vapor subindo da caneca (`IDLE`), e gota de suor animada (`OVERDUE`) em `stem-erp/src/components/office/pixel-avatar.tsx`
- [X] T006 [P] [US1] Atualizar `PixelWorkstationDesk` para animar brilho e pixels de atividade na tela do monitor quando `isActive && !unoccupied` com suporte a `animationDelayMs` em `stem-erp/src/components/office/office-pixel-props.tsx`

**Checkpoint**: Todos os personagens nos estados `WORKING`, `IDLE` e `OVERDUE` já exibem micro-animações vivas e independentes.

---

## Phase 4: User Story 2 - Comemoração temporária de tarefa recém-concluída (Priority: P2)

**Goal**: Detectar conclusões recentes de tarefas, acionar pose festiva com braços erguidos e exibir balão temporário `"Concluída! +20 pts"` por 6 segundos com retorno automático.

**Independent Test**: Simular incremento de `doneTasksCount` (via `refresh`) ou `recentlyCompletedAt` válido no snapshot inicial, validar a exibição de `"Concluída! +20 pts"` e `data-avatar-state="CELEBRATING"`, e confirmar retorno automático ao estado operacional após 6 segundos.

- [X] T007 [P] [US2] Adicionar variante `celebrating` (boolean) ao `officeDeskNodeStyles` usando `tailwind-variants` com tokens semânticos (`border-success bg-success text-success-foreground`) em `stem-erp/src/components/office/office-styles.ts`
- [X] T008 [US2] Adicionar prop `isCelebrating?: boolean` e renderização da pose festiva (braços erguidos, sorriso aberto e faíscas pixeladas) em `stem-erp/src/components/office/pixel-avatar.tsx`
- [X] T009 [US2] Implementar detecção de celebração por incremento de `doneTasksCount` e por `recentlyCompletedAt` com timer de `6000ms` (`celebrationDurationMs` configurável para testes) e cleanup seguro em `stem-erp/src/components/office/use-office.ts`
- [X] T010 [US2] Integrar `isCelebrating` no `OfficeMemberNode` (prioridade temporária para o balão `"Concluída! +20 pts"` e repasse para `PixelAvatar` / `PixelWorkstationDesk`) em `stem-erp/src/components/office/office-member-node.tsx`
- [X] T011 [US2] Repassar `celebratingMemberIds` de `OfficeView` para `OfficeCanvas` e para os nós `officeMember` (e avatar da lista) em `stem-erp/src/components/office/office-canvas.tsx` e `stem-erp/src/components/office/office-view.tsx`

**Checkpoint**: Conclusões de tarefas disparam comemoração imediata de 6 segundos e retornam automaticamente ao estado regular.

---

## Phase 5: User Story 3 - Indicador de sequência ativa (Streak) na estação do integrante (Priority: P2)

**Goal**: Exibir ícone pixelado e animado de chama/faísca junto à identificação do integrante quando `streakDays >= 2`, com texto acessível indicando o total de dias consecutivos.

**Independent Test**: Renderizar `OfficeMemberNode` com `streakDays: 3` vs `streakDays: 1` e `streakDays: 0`, confirmando que o ícone `PixelStreakFlame` aparece somente para `streakDays >= 2` com `aria-label="Sequência ativa: 3 dias"`.

- [X] T012 [P] [US3] Criar componente `PixelStreakFlame` (SVG pixel-art 16-bit com tokens `var(--warning)` / `var(--amber)` / `var(--destructive)`, classe `.office-anim-flame`, `role="img"` e `aria-label="Sequência ativa: N dias"`) em `stem-erp/src/components/office/office-pixel-props.tsx`
- [X] T013 [US3] Renderizar `PixelStreakFlame` na plaqueta `nameTag` de `OfficeMemberNode` quando `(member.streakDays ?? 0) >= MIN_ACTIVE_STREAK_DAYS` em `stem-erp/src/components/office/office-member-node.tsx`

**Checkpoint**: Integrantes em sequência ativa de presença exibem chama pixelada discreta e acessível na estação.

---

## Phase 6: User Story 4 - Conforto visual com preferência de movimento reduzido (Priority: P3)

**Goal**: Garantir que todas as classes de animação e elementos visuais respeitem `prefers-reduced-motion: reduce` sem perder semântica ou contraste nos temas claro e escuro.

**Independent Test**: Verificar em `globals.css` a cobertura completa de `@media (prefers-reduced-motion: reduce)` para todas as classes `.office-anim-*` e confirmar via testes que todos os estados estáticos e atributos acessíveis permanecem presentes.

- [X] T014 [US4] Auditar todas as classes `.office-anim-*` usadas em `pixel-avatar.tsx`, `office-pixel-props.tsx` e `office-member-node.tsx` garantindo que nenhuma animação fique fora da regra `@media (prefers-reduced-motion: reduce)` em `stem-erp/src/app/globals.css` e que não exista nenhuma cor hardcoded

---

## Phase 7: Tests, Polish & Validation

**Purpose**: Cobrir todas as regras puras e comportamentos de UI com testes automatizados e validar os quality gates (`tsc`, `lint`, `test`) antes do commit/push/PR.

- [X] T015 Criar suíte completa de testes unitários e de componentes cobrindo `computeAttendanceStreakDays`, `getAvatarAnimationDelayMs`, `isWithinRecentCompletionWindow`, estados `WORKING`/`IDLE`/`OVERDUE` em `PixelAvatar` e `PixelWorkstationDesk`, celebração `"Concluída! +20 pts"` com retorno automático após expiração, e `PixelStreakFlame` com acessibilidade em `stem-erp/src/components/office/__tests__/office-animations.test.tsx`
- [X] T016 Executar `npx tsc --noEmit`, `npm run lint` e `npm test` dentro de `stem-erp/` garantindo 100% de aprovação sem regressões

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)** → desbloqueia classes CSS para US1, US2, US3 e US4.
- **Phase 2 (Foundational)** → desbloqueia tipos e funções puras para US1, US2 e US3.
- **US1 (P1)** → MVP independente (estados operacionais animados).
- **US2 (P2)** → integra-se sobre `PixelAvatar` e `OfficeMemberNode` após US1.
- **US3 (P2)** → independente de US2 (usa `PixelStreakFlame` e `streakDays`).
- **US4 (P3)** → auditoria transversal após US1–US3.
- **Phase 7 (Tests & Polish)** → validação final e quality gates.
