# Tasks: Vestiário e Customização Desbloqueável do Avatar

**Input**: Design documents from `specs/011-pixel-avatar-wardrobe/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/wardrobe-actions.md`, `quickstart.md`

**Tests**: Obrigatórios conforme Princípio IV da Constituição do Éden e Regra 7 (`npm test`, `npm run lint`, `npx tsc --noEmit`).

**Organization**: Tarefas agrupadas por User Story (P1 → P4) para entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode executar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`stem-erp/...`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Backup obrigatório do banco, tokens semânticos de pele/cabelo e contratos de tipos TypeScript.

- [X] T001 Executar backup obrigatório do banco de dados antes de qualquer alteração de schema (`npm run db:backup` em `stem-erp/`)
- [X] T002 [P] Registrar tokens CSS semânticos `--avatar-skin-1` a `--avatar-skin-6` e `--avatar-hair-black`, `--avatar-hair-brown`, `--avatar-hair-blonde`, `--avatar-hair-ginger` em `:root` e `.dark` no arquivo `stem-erp/src/app/globals.css`
- [X] T003 [P] Adicionar tipos de domínio `PixelSkinTone` (`skin_1`..`skin_6`), `PixelHairStyle` (`short`, `spiky`, `bob`, `ponytail`, `curly`, `bald`), `PixelHairTone`, `PixelEyewearId` (`none`, `safety_shades`), `PixelHeadgearId` (`none`, `team_cap`, `pit_headset`, `racing_helmet`), `PixelUniformId` (`standard`, `engineering_shirt`, `team_hoodie`, `pilot_suit`), `PixelWeeklyHighlightId` (`none`, `crown`, `star`), `AvatarCustomizationDTO`, `WardrobeProgressDTO` e campos opcionais em `OfficeMemberDTO` e `OfficeSnapshotDTO` no arquivo `stem-erp/src/types/office.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Modelos Prisma, motor puro de regras/pontos/desbloqueios, camada de serviço e enriquecimento do snapshot do Escritório Virtual.

**⚠️ CRITICAL**: Nenhuma User Story pode iniciar antes da conclusão desta fase.

- [X] T004 Adicionar modelos `UserAvatarConfig` (`userId @unique`, `skinTone`, `hairStyle`, `hairTone`, `eyewear @default("none")`, `headgear @default("none")`, `uniform @default("standard")`, `outfitTone`, `weeklyHighlight @default("none")`) e `AvatarWardrobePurchase` (`teamId`, `userId`, `seasonYear Int`, `itemId`, `costPoints Int`, `@@unique([userId, teamId, seasonYear, itemId])`, `@@index([teamId, seasonYear])`) com relações em `User` e `Team` no arquivo `stem-erp/prisma/schema.prisma`, e sincronizar com segurança usando `npm run db:safe-push` e `npx prisma generate` em `stem-erp/`
- [X] T005 Criar motor puro de domínio em `stem-erp/src/lib/avatar-wardrobe.ts` contendo `WARDROBE_CATALOG`, schemas Zod `saveAvatarConfigSchema` e `purchaseWardrobeItemSchema`, cálculo de pontos da temporada (`+20` tarefa concluída, `+10` bônus entrega no prazo, `+10` presença), níveis (1 a 5), saldo disponível (`earned - spent`), avaliação híbrida de desbloqueios (livres, nível/conquista, compra de itens raros `racing_helmet` 120 pts e `pilot_suit` 150 pts, título semanal) e `resolveWeeklyHighlightWinner` com desempate determinístico
- [X] T006 Criar serviço de persistência e validação server-side em `stem-erp/src/services/wardrobe-service.ts` implementando `computeTeamWardrobeState`, `saveUserAvatarConfigService`, `purchaseWardrobeItemService` e `resetUserAvatarConfigService` com isolamento por `teamId`/`seasonYear`, bloqueio de itens não desbloqueados, validação de saldo suficiente e proteção contra compra duplicada
- [X] T007 Enriquecer `getOfficeSnapshotService` em `stem-erp/src/services/office-service.ts` para carregar `UserAvatarConfig` e `AvatarWardrobePurchase` da equipe/temporada ativa, calcular `weeklyHighlightMemberId`, popular `avatarConfig` e `isWeeklyHighlight` em cada `OfficeMemberDTO`, e incluir `currentUserWardrobe` e `canEditWardrobe` em `OfficeSnapshotDTO`

**Checkpoint**: Fundação de dados, regras de negócio e snapshot do escritório prontos para todas as User Stories.

---

## Phase 3: User Story 1 - Personalização básica de identidade visual no Vestiário (Priority: P1) 🎯 MVP

**Goal**: Substituir a antiga sala "Recepção" pela sala interativa "Vestiário" no Escritório Virtual e permitir que cada integrante personalize tom de pele, estilo de cabelo, cor do cabelo e cor base do uniforme com pré-visualização em tempo real e salvamento no perfil.

**Independent Test**: Abrir `/office` autenticado, clicar na sala `"Vestiário"` (no lugar da antiga `"Recepção"`), alterar tom de pele, estilo de cabelo, cor do cabelo e cor do uniforme, confirmar pré-visualização imediata, salvar, recarregar a página e verificar persistência no mapa e no painel lateral.

### Implementation for User Story 1

- [X] T008 [P] [US1] Substituir a zona `BRIEFING_ROOM` (`kind: "briefing"`, label `"Recepção"`) pela zona `WARDROBE_ROOM` (`kind: "wardrobe"`, label `"Vestiário"`) em `stem-erp/src/lib/office-layout.ts` e atualizar variante correspondente em `stem-erp/src/components/office/office-styles.ts`
- [X] T009 [P] [US1] Criar cenografia pixel-art `PixelWardrobeDecor` (armários de vestiário, espelho e banco usando exclusivamente tokens CSS semânticos) em `stem-erp/src/components/office/office-pixel-props.tsx`
- [X] T010 [P] [US1] Atualizar `PixelAvatar` em `stem-erp/src/components/office/pixel-avatar.tsx` para aceitar prop opcional `customConfig?: AvatarCustomizationDTO | null` e renderizar os 6 tons de pele (`var(--avatar-skin-1..6)`), 6 estilos de cabelo (incluindo `bald`), 8 cores de cabelo e cor base de uniforme preservando todas as animações existentes (`WORKING`, `IDLE`, `OVERDUE`, `isCelebrating`)
- [X] T011 [US1] Tornar a sala `WARDROBE_ROOM` interativa e acessível (`role="button"`, `tabIndex={0}`, clique + Enter/Space, `aria-label="Abrir Vestiário para personalizar seu avatar"`) em `stem-erp/src/components/office/office-room-node.tsx` e propagar `onOpenWardrobe` e `canEditWardrobe` em `stem-erp/src/components/office/office-canvas.tsx`
- [X] T012 [P] [US1] Criar Server Action `saveAvatarConfigAction` em `stem-erp/src/actions/wardrobe-actions.ts` com `requireAuthUser()`, bloqueio explícito para `UserRole.AUDITOR`, validação Zod (`safeParse`), persistência via `saveUserAvatarConfigService` e `revalidatePath("/office")`
- [X] T013 [P] [US1] Criar estilos com `tailwind-variants` (`tv`) para o modal do Vestiário, card de pré-visualização, seletores de cor/pele e cards de opções em `stem-erp/src/components/office/wardrobe-styles.ts`
- [X] T014 [US1] Criar hook de estado `useAvatarWardrobe` em `stem-erp/src/components/office/use-avatar-wardrobe.ts` gerenciando abertura/fechamento, estado rascunho (`draft`), comparação de alterações (`isDirty`), descarte ao cancelar e submissão de `saveAvatarConfigAction` com feedback via `sonner`
- [X] T015 [US1] Criar `AvatarWardrobeCatalog` em `stem-erp/src/components/office/avatar-wardrobe-catalog.tsx` e `AvatarWardrobeDialog` em `stem-erp/src/components/office/avatar-wardrobe-dialog.tsx` (usando `Dialog` e `Tabs` do `shadcn/ui`, mobile-first `w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-3xl`) com pré-visualização ampliada do `PixelAvatar` (`size={128}`) e aba **Aparência** (Tom de Pele, Estilo de Cabelo, Cor do Cabelo e Cor do Uniforme)
- [X] T016 [US1] Integrar `AvatarWardrobeDialog`, `onOpenWardrobe` e prop `customConfig` em `stem-erp/src/components/office/office-view.tsx`, `stem-erp/src/components/office/office-member-node.tsx` e `stem-erp/src/components/office/office-hud-panel.tsx` (incluindo atalho discreto para o Vestiário quando o próprio integrante está selecionado no painel)

### Tests for User Story 1

- [X] T017 [P] [US1] Atualizar `stem-erp/src/lib/__tests__/office-layout.test.ts` validando a substituição de `"Recepção"` por `WARDROBE_ROOM` (`"Vestiário"`) e criar testes de renderização de pele/cabelo/pré-visualização e salvamento do `AvatarWardrobeDialog` em `stem-erp/src/components/office/__tests__/pixel-avatar-wardrobe.test.tsx`

**Checkpoint**: MVP completo e testável — a sala "Vestiário" substitui a "Recepção", abre o modal de personalização básica e persiste no perfil.

---

## Phase 4: User Story 2 - Progressão híbrida por conquistas e compra de itens raros com pontos da temporada (Priority: P2)

**Goal**: Exibir nível, pontuação total e saldo disponível da temporada no Vestiário; liberar acessórios e uniformes intermediários automaticamente por nível/conquista; permitir compra de itens raros (capacete de corrida e macacão de piloto) com saldo de pontos sem reduzir o nível; e suportar slots independentes de óculos e cabeça.

**Independent Test**: Comparar perfil iniciante vs. perfil com entregas no prazo e presenças acumuladas; verificar exibição de requisitos em itens bloqueados, impedimento de salvamento com item bloqueado, compra de item raro debitando apenas o saldo disponível (preservando o nível), combinação de óculos + boné/headset e sobreposição limpa do capacete.

### Implementation for User Story 2

- [X] T018 [P] [US2] Expandir `PixelAvatar` em `stem-erp/src/components/office/pixel-avatar.tsx` para renderizar slot independente de óculos (`safety_shades`), slot independente de cabeça (`team_cap`, `pit_headset`, `racing_helmet` com sobreposição visual limpa sobre cabelo e óculos) e os 3 uniformes especiais (`engineering_shirt`, `team_hoodie`, `pilot_suit`) usando exclusivamente tokens semânticos
- [X] T019 [P] [US2] Adicionar Server Action `purchaseWardrobeItemAction` em `stem-erp/src/actions/wardrobe-actions.ts` validando `purchaseWardrobeItemSchema`, bloqueando `UserRole.AUDITOR`, impedindo compra duplicada ou com saldo insuficiente e retornando `OfficeSnapshotDTO` atualizado
- [X] T020 [US2] Expandir `useAvatarWardrobe` em `stem-erp/src/components/office/use-avatar-wardrobe.ts` com ação `purchaseItem(itemId)`, estado `purchasingItemId`, cálculo de `hasLockedSelection` e atualização imediata do snapshot/progresso após compra
- [X] T021 [US2] Expandir `AvatarWardrobeCatalog` em `stem-erp/src/components/office/avatar-wardrobe-catalog.tsx` e `AvatarWardrobeDialog` em `stem-erp/src/components/office/avatar-wardrobe-dialog.tsx` para exibir Nível, Pontos Totais e Saldo Disponível, abas **Acessórios** (Óculos + Cabeça independentes) e **Uniforme**, critérios claros nos itens bloqueados, botão inline `"Desbloquear (X pts)"` nos itens raros e desabilitação do botão Salvar enquanto houver item bloqueado em pré-visualização

### Tests for User Story 2

- [X] T022 [P] [US2] Criar suíte unitária em `stem-erp/src/lib/__tests__/avatar-wardrobe.test.ts` testando cálculo de pontos da temporada, níveis, saldo disponível após compras, desbloqueio híbrido (livres, conquistas/nível e compras raras), rejeição de compra sem saldo/duplicada e validação Zod
- [X] T023 [P] [US2] Expandir `stem-erp/src/components/office/__tests__/pixel-avatar-wardrobe.test.tsx` cobrindo combinação óculos + boné/headset, sobreposição do capacete de corrida, renderização dos 3 uniformes especiais, bloqueio de salvamento para item não desbloqueado e fluxo de compra de item raro

**Checkpoint**: Progressão híbrida, loja de itens raros e slots independentes de acessórios/uniformes funcionando e testados.

---

## Phase 5: User Story 3 - Destaque especial temporário para o Destaque da Semana (Priority: P3)

**Goal**: Calcular automaticamente o "Destaque da Semana" pela maior pontuação semanal (tarefas + bônus no prazo + presenças) e liberar temporariamente a coroa ou estrela discreta exclusivamente para o detentor vigente, com revogação automática no ciclo seguinte.

**Independent Test**: Verificar que o integrante com maior pontuação na semana recebe `isWeeklyHighlight: true`, consegue equipar e exibir coroa ou estrela discreta no `PixelAvatar`, e que ao perder o título o adorno deixa de aparecer automaticamente sem alterar pele, cabelo, acessórios ou uniforme salvos.

### Implementation for User Story 3

- [X] T024 [P] [US3] Adicionar renderização discreta dos adornos `crown` (coroa) e `star` (estrela) no topo do `PixelAvatar` em `stem-erp/src/components/office/pixel-avatar.tsx`, exibidos exclusivamente quando `isWeeklyHighlight === true` e `customConfig?.weeklyHighlight !== "none"` sem obstruir o nome ou balão de tarefa
- [X] T025 [US3] Adicionar seletor **Destaque da Semana** (`Nenhum`, `Coroa`, `Estrela`) em `stem-erp/src/components/office/avatar-wardrobe-catalog.tsx` (habilitado apenas quando `progress.isWeeklyHighlight === true`) e propagar `isWeeklyHighlight` em `stem-erp/src/components/office/office-member-node.tsx` e `stem-erp/src/components/office/office-hud-panel.tsx`

### Tests for User Story 3

- [X] T026 [P] [US3] Adicionar testes unitários em `stem-erp/src/lib/__tests__/avatar-wardrobe.test.ts` para `resolveWeeklyHighlightWinner` (semana sem atividade → `null`, vencedor claro, desempate determinístico por entregas no prazo → presenças → streak → `userId` e revogação automática ao perder o título)
- [X] T027 [P] [US3] Adicionar testes de componente em `stem-erp/src/components/office/__tests__/pixel-avatar-wardrobe.test.tsx` garantindo exibição da coroa/estrela somente quando `isWeeklyHighlight === true` e ocultação automática quando `false`

**Checkpoint**: Destaque da Semana automático e adorno temporário integrados e verificados.

---

## Phase 6: User Story 4 - Restauração ao visual padrão e convivência com perfis não personalizados (Priority: P4)

**Goal**: Garantir convivência transparente entre perfis personalizados e não personalizados (fallback por seed) e oferecer ação segura de restaurar o avatar ao visual padrão sem apagar compras raras.

**Independent Test**: Renderizar simultaneamente integrantes com e sem `UserAvatarConfig`, acionar `"Restaurar padrão"` em um perfil personalizado e confirmar retorno ao visual por seed preservando itens raros comprados na temporada.

### Implementation for User Story 4

- [X] T028 [P] [US4] Adicionar Server Action `resetAvatarConfigAction` em `stem-erp/src/actions/wardrobe-actions.ts` removendo apenas `UserAvatarConfig` do integrante autenticado (preservando `AvatarWardrobePurchase`), bloqueando `AUDITOR` e revalidando `/office`
- [X] T029 [US4] Adicionar ação `resetToDefault()` em `stem-erp/src/components/office/use-avatar-wardrobe.ts` e botão discreto `"Restaurar padrão"` em `stem-erp/src/components/office/avatar-wardrobe-dialog.tsx`

### Tests for User Story 4

- [X] T030 [P] [US4] Adicionar testes em `stem-erp/src/components/office/__tests__/pixel-avatar-wardrobe.test.tsx` validando fallback automático por seed quando `customConfig` é `null` e restauração ao padrão preservando itens comprados

**Checkpoint**: Todas as 4 User Stories concluídas e testáveis independentemente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Auditoria de Design System/SOLID/a11y, execução dos quality gates obrigatórios e sincronização Git (commit, push e PR).

- [X] T031 [P] Auditar todos os arquivos criados/alterados em `stem-erp/src/` garantindo zero cores hex/rgb/hsl, zero `any`, componentes enxutos, minimalismo visual (Regra 14), contraste em temas claro/escuro e responsividade mobile-first (`375px`)
- [X] T032 Executar bateria completa de validação em `stem-erp/`: `npx tsc --noEmit`, `npm run lint` e `npm test`, corrigindo qualquer falha até 100% de aprovação
- [X] T033 Validar cenários manuais e de segurança descritos em `specs/011-pixel-avatar-wardrobe/quickstart.md` (incluindo bloqueio de edição para `AUDITOR` e persistência pós-reload)
- [X] T034 Realizar `git pull`, commit com mensagem convencional (`feat(011-pixel-avatar-wardrobe): ...`), `git push origin 011-pixel-avatar-wardrobe` e abrir/verificar Pull Request para `main` conforme Regra 10

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências — iniciar imediatamente (`T001` antes de `T004`; `T002` e `T003` em paralelo).
- **Foundational (Phase 2)**: Depende de Phase 1 — **BLOQUEIA** todas as User Stories (`T004` → `T005` → `T006` → `T007`).
- **User Story 1 (Phase 3 - P1 🎯 MVP)**: Depende de Phase 2.
- **User Story 2 (Phase 4 - P2)**: Depende de Phase 2 e estende componentes criados na US1 (`T010`, `T012`, `T014`, `T015`).
- **User Story 3 (Phase 5 - P3)**: Depende de Phase 2 e estende `PixelAvatar` (`T010`) e `AvatarWardrobeCatalog` (`T015`).
- **User Story 4 (Phase 6 - P4)**: Depende de Phase 2 e estende `wardrobe-actions.ts` (`T012`), `useAvatarWardrobe` (`T014`) e `AvatarWardrobeDialog` (`T015`).
- **Polish (Phase 7)**: Depende da conclusão de todas as User Stories.

### Parallel Opportunities

- **Phase 1**: `T002` (`globals.css`) e `T003` (`types/office.ts`) podem rodar em paralelo com `T001` (`db:backup`).
- **Phase 3 (US1)**: `T008` (`office-layout.ts`), `T009` (`office-pixel-props.tsx`), `T010` (`pixel-avatar.tsx`), `T012` (`wardrobe-actions.ts`) e `T013` (`wardrobe-styles.ts`) são 100% paralelizáveis por atuarem em arquivos distintos.
- **Phase 4 (US2)**: `T018` (`pixel-avatar.tsx`), `T019` (`wardrobe-actions.ts`) e `T022` (`avatar-wardrobe.test.ts`) podem rodar em paralelo.
- **Phase 5 (US3)**: `T024` (`pixel-avatar.tsx`) e `T026` (`avatar-wardrobe.test.ts`) podem rodar em paralelo.

---

## Parallel Example: User Story 1

```text
# Tarefas paralelizáveis após Phase 2:
- T008: Substituir Recepção por Vestiário em stem-erp/src/lib/office-layout.ts
- T009: Criar PixelWardrobeDecor em stem-erp/src/components/office/office-pixel-props.tsx
- T010: Suporte a pele/cabelo/cor em stem-erp/src/components/office/pixel-avatar.tsx
- T012: Criar saveAvatarConfigAction em stem-erp/src/actions/wardrobe-actions.ts
- T013: Criar wardrobe-styles.ts em stem-erp/src/components/office/wardrobe-styles.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Concluir Phase 1 (Setup + Backup) e Phase 2 (Schema Prisma seguro + Motor de regras + Snapshot).
2. Concluir Phase 3 (US1): Sala `"Vestiário"` substituindo `"Recepção"`, modal funcional com pré-visualização em tempo real e salvamento de pele, cabelo e cor do uniforme.
3. Validar US1 independentemente com `npm test`.

### Incremental Delivery
1. **Incremento 1 (US1)**: Identidade básica + Sala Vestiário no mapa.
2. **Incremento 2 (US2)**: Pontos da temporada, conquistas, loja de itens raros, óculos + cabeça independentes e uniformes especiais.
3. **Incremento 3 (US3)**: Destaque da Semana automático com coroa/estrela discreta.
4. **Incremento 4 (US4)**: Restauração ao padrão + validação de coexistência com perfis por seed.
5. **Finalização (Phase 7)**: Auditoria, quality gates (`tsc`, `lint`, `test`), commit, push e PR.
