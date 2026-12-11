# Feature Specification: Evoluções Interativas do Escritório Virtual (Alocação Natan em Design, Movimentação por Teclado e Sistema de Cutucadas)

**Feature Branch**: `main` (integração consolidada das branches `swarm-natan-design-e6c56d02`, `swarm-keyboard-movement-1356e1f2` e `swarm-poke-system-fba0c205`)

**Spec ID**: `016-office-interactive-enhancements`

**Created**: 2026-12-11

**Status**: Implemented & Validated

**Integrated Commits**:
- `f5d3fef` — `feat(office): adicionar script idempotente para alocar Natan na sala Design`
- `e46ec1c` — `feat(office): add keyboard arrow movement for current user in virtual office`
- `be3cd0a` — `fix(office): avoid re-triggering setCenter on every keyboard movement frame`
- `aec98d4` — `Merge branch 'swarm-keyboard-movement-1356e1f2'`
- `a574876` — `feat(office): add colleague poke system with notifications`
- `4166559` — `Merge branch 'swarm-poke-system-fba0c205'` (conciliação final integrada)

**Input**: Consolidação das três entregas implementadas e integradas no Escritório Virtual (`/office`):
1. **Alocação do integrante Natan na sala de Design (`PIT_DISPLAY`)**: diagnóstico de alocação por `User.deliveryGroup`, script idempotente seguro para atualização no banco de dados e testes automatizados.
2. **Movimentação por setas do teclado (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`)**: navegação fluida do avatar do usuário autenticado pela planta do escritório com limites caminháveis, detecção de sala atual, modo roaming, persistência em `sessionStorage` e retorno à mesa.
3. **Sistema de "cutucar" (poke) colegas com notificação**: persistência aditiva em banco (`OfficePoke`), regras de permissão e cooldown server-side, botões acessíveis no mapa/lista/HUD, polling de pendentes e exibição exata da notificação `"<Fulano> cutucou você"` via banner acessível e toast Sonner.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alocação do integrante Natan na sala de Design (Priority: P1)

Como gestor da equipe no Escritório Virtual, quero que o integrante **Natan** esteja alocado na sala **Design** (`DeliveryGroup.PIT_DISPLAY`) de forma segura, idempotente e sem alterar outros usuários, para que sua estação de trabalho, filtros de setor e agrupamentos reflitam corretamente sua área atual.

**Why this priority**: Corrige a alocação operacional real no mapa compartilhado sem risco de regressão ou perda de dados no banco de produção.

**Independent Test**: Executar o script `npx tsx scripts/assign-natan-design.ts` em `stem-erp/` (com backup prévio) e os testes unitários `assign-natan-design.test.ts` e `office-layout.test.ts`, verificando que apenas Natan tem `deliveryGroup` atualizado para `PIT_DISPLAY` e aparece na sala `"Design"` no floorplan.

**Acceptance Scenarios**:

1. **Given** o integrante Natan cadastrado com outro setor (ex.: `MANUFACTURING_CNC`), **When** o script `assign-natan-design.ts` é executado, **Then** apenas o registro de Natan é atualizado para `DeliveryGroup.PIT_DISPLAY` (`"Design"`) e o log informa o setor anterior e o novo setor.
2. **Given** Natan já alocado em `DeliveryGroup.PIT_DISPLAY`, **When** o script é executado novamente, **Then** nenhuma escrita é executada (`status: "already_assigned"`), garantindo 100% de idempotência.
3. **Given** nomes semelhantes no banco (ex.: `"Jonathan"` ou `"Natanael"`), **When** o matching é avaliado por `isNatanUserName`, **Then** esses nomes não são selecionados, evitando falsos positivos.
4. **Given** múltiplos registros válidos para Natan com ambiguidade irreconciliável (ou nenhum registro encontrado), **When** o script é executado, **Then** a operação é abortada com código de saída `1` e zero registros são alterados.
5. **Given** Natan alocado em `PIT_DISPLAY`, **When** `buildOfficeFloorplan` constrói a planta do Escritório Virtual, **Then** Natan é posicionado dentro da zona `PIT_DISPLAY` com rótulo `"Design"` e responde aos filtros de setor e busca.

---

### User Story 2 - Movimentação do avatar do usuário logado com as setas do teclado (Priority: P1)

Como integrante autenticado no Escritório Virtual (modo Canvas), quero movimentar meu próprio personagem pela planta usando as teclas de seta (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`), para caminhar livremente entre salas, corredor e áreas comuns e poder retornar à minha mesa com um clique.

**Why this priority**: Transforma o mapa do escritório em um espaço interativo vivo, permitindo exploração intuitiva pelo teclado sem interferir nos formulários ou no zoom/pan do React Flow.

**Independent Test**: Abrir `/office` no modo Canvas (sem modais abertos), pressionar as 4 setas (individualmente e em diagonal), verificar o deslocamento contínuo dentro das bordas do mapa, atualização do indicador de sala atual, pausa automática ao focar campos de texto e retorno à mesa original ao clicar em `"Voltar para minha mesa"`.

**Acceptance Scenarios**:

1. **Given** o usuário autenticado no modo Canvas do Escritório Virtual sem modal aberto, **When** pressiona `ArrowUp`, `ArrowDown`, `ArrowLeft` ou `ArrowRight` (ou combinações diagonais), **Then** o navegador previne o scroll da página, o avatar se desloca suavemente na direção correspondente respeitando os limites do mapa (`[0, maxX]` e `[0, maxY]`), exibe animação `.office-anim-walk` e orienta o personagem (`facing`).
2. **Given** o usuário caminhando fora de sua mesa original (`isRoaming = true`), **When** cruza a fronteira de uma sala, corredor ou área externa, **Then** a cadeira/mesa do nó do usuário em movimento fica oculta, o indicador `aria-live="polite"` na toolbar atualiza o nome da localização atual (sala, `"Corredor Central"` ou `"Jardim Externo"`) e o botão `"Voltar para minha mesa"` fica disponível.
3. **Given** o usuário clicando em `"Voltar para minha mesa"`, **When** `resetPosition()` é acionado, **Then** o avatar retorna imediatamente à coordenada da sua estação de trabalho e limpa o estado salvo em `sessionStorage`.
4. **Given** o foco do teclado dentro de um `input`, `textarea`, `select`, `[contenteditable="true"]` ou `[role="textbox"]` (como a busca de integrantes), **When** o usuário pressiona as setas, **Then** o movimento do avatar é completamente ignorado para preservar a edição normal de texto.
5. **Given** o usuário no modo Lista ou com um modal aberto (ex.: Vestiário ou Presença), **When** pressiona as setas, **Then** a movimentação do avatar permanece desabilitada.

---

### User Story 3 - Sistema de "cutucar" (poke) colegas com notificação (Priority: P1)

Como integrante da equipe no Escritório Virtual, quero poder "cutucar" um colega (pelo mapa, pela lista ou pelo painel inspetor do HUD) para chamar sua atenção de forma leve e direta, exibindo para ele a notificação exata `"<Fulano> cutucou você"` sem repetições indevidas e com proteção contra spam.

**Why this priority**: Introduz interação social rápida entre membros da equipe diretamente no escritório compartilhado, com persistência segura e feedback visual claro para remetente e destinatário.

**Independent Test**: Clicar no botão `"Cutucar"` de um colega (no nó do mapa, modo Lista ou HUD), confirmar envio com feedback de carregamento/sucesso e cooldown de 15s; na sessão do destinatário, validar exibição exata de `"<Nome> cutucou você"` no `OfficePokeBanner` e no toast Sonner, destaque visual no remetente por 6s, ação `"Ver colega"` e confirmação automática de leitura (`readAt`) impedindo reexibição.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado (com perfil diferente de `AUDITOR`) visualizando um colega ativo da mesma equipe, **When** aciona o botão de cutucar (no nó do Canvas, na visão Lista ou no HUD), **Then** `sendOfficePokeAction` persiste o registro em `OfficePoke`, exibe toast de confirmação `"Você cutucou <Nome>!"` e ativa cooldown de `15s` para aquele colega.
2. **Given** o próprio card/nó do usuário autenticado ou um usuário com perfil `AUDITOR`, **When** a interface é renderizada ou uma chamada direta é feita ao serviço/action, **Then** o botão de cutucar não é exibido e qualquer tentativa server-side de auto-cutucada ou envio por `AUDITOR` é rejeitada com erro claro.
3. **Given** um colega que recebeu uma ou mais cutucadas não lidas (`readAt = null`), **When** abre `/office` ou ocorre o polling periódico (`8s`), **Then** o sistema exibe a mensagem exata `"<Nome> cutucou você"` no banner acessível (`OfficePokeBanner`, `role="status"`, `aria-live="polite"`) e via toast Sonner, destaca o nó do remetente no mapa por `6s` e chama `acknowledgeOfficePokesAction` para marcar `readAt`.
4. **Given** uma notificação exibida no `OfficePokeBanner`, **When** o destinatário clica em `"Ver colega"`, **Then** o sistema seleciona e centraliza o colega remetente no escritório; **When** clica em dispensar (`X`), **Then** o item é removido do banner sem reaparecer nos próximos ciclos de polling.
5. **Given** uma tentativa de cutucar o mesmo colega novamente antes de completar `15s`, **When** o envio é disparado, **Then** tanto a UI (botão desabilitado com contagem regressiva) quanto o servidor (`sendOfficePokeService`) bloqueiam a ação informando os segundos restantes.

---

### Edge Cases

- **Nomes compostos e acentuação no script do Natan**: `normalizeNameToken` remove diacríticos (`NFD`) e compara por token completo (`split(/\s+/)`), garantindo match para `"Natan Cavalcante"` ou `"Natán"` e rejeitando `"Jonathan"` e `"Natanael"`.
- **Desempate por usuário ativo**: se houver dois registros com token `"natan"`, sendo apenas um com `isActive: true`, `selectTargetNatanUser` seleciona deterministicamente o ativo; se houver dois ativos ou dois inativos, aborta como `"ambiguous"`.
- **Câmera do React Flow durante movimento contínuo (`be3cd0a`)**: mover o avatar frame a frame não deve disparar `setCenter` continuamente no `OfficeCanvas`, evitando travamento ou jitter de viewport enquanto o usuário navega com as setas.
- **Falha de `sessionStorage` (modo privado / quota)**: leitura e gravação da posição de roaming são encapsuladas em `try/catch` silencioso em `useOfficeKeyboardMovement`.
- **Tabela `OfficePoke` ausente antes de migração (`P2021`)**: `getUnreadOfficePokesService` e `acknowledgeOfficePokesService` tratam o código Prisma `P2021` retornando lista vazia / `0` sem quebrar o carregamento do escritório.
- **Deduplicação de cutucadas no cliente**: `useOfficePoke` mantém `seenPokeIdsRef` para evitar toasts ou banners duplicados entre snapshot inicial e ciclos subsequentes de polling.
- **Preferência de movimento reduzido (`prefers-reduced-motion`)**: a animação `.office-anim-walk` em `globals.css` respeita `prefers-reduced-motion: reduce`.
- **Conciliação simultânea de roaming + poke no mesmo nó**: o `OfficeMemberNode` suporta simultaneamente as variantes `roaming` (ocultando mesa/cadeira durante caminhada) e `poked` (destaque visual quando remetente acabou de cutucar), mantendo `data-member-*`, botão de cutucar acessível apenas para colegas e foco de teclado intactos.

---

## Requirements *(mandatory)*

### Functional Requirements

#### Alocação Natan em Design (`natan-design`)
- **FR-001**: O script `stem-erp/scripts/assign-natan-design.ts` MUST localizar o integrante Natan por token de nome case-insensitive e accent-insensitive (`isNatanUserName`), prevenindo falsos positivos.
- **FR-002**: O script MUST atualizar exclusivamente `User.deliveryGroup` para `DeliveryGroup.PIT_DISPLAY` (`"Design"`), sem alterar nenhum outro usuário e sem executar operações destrutivas.
- **FR-003**: O script MUST ser 100% idempotente, retornando `status: "already_assigned"` sem escrita no banco caso Natan já esteja em `PIT_DISPLAY`, e MUST abortar com `exitCode = 1` em caso de ausência (`not_found`) ou ambiguidade (`ambiguous`).

#### Movimentação por Setas do Teclado (`keyboard-movement`)
- **FR-004**: O sistema MUST capturar `ArrowUp`, `ArrowDown`, `ArrowLeft` e `ArrowRight` quando o modo Canvas estiver ativo e nenhum modal estiver aberto, prevenindo scroll da página (`preventDefault()`).
- **FR-005**: O sistema MUST suportar movimento contínuo via `requestAnimationFrame` (incluindo diagonais), restrito aos limites caminháveis calculados por `getOfficeWalkableBounds` / `clampOfficePosition`.
- **FR-006**: O sistema MUST ignorar teclas de seta quando o alvo do evento for editável (`input`, `textarea`, `select`, `[contenteditable="true"]`, `[role="textbox"]`) conforme `isEditableKeyboardTarget`.
- **FR-007**: O sistema MUST resolver em tempo real a localização atual do avatar (`resolveOfficeLocation` — sala do setor, Vestiário, Copa & Lounge, `"Corredor Central"` ou `"Jardim Externo"`), exibindo-a em indicador acessível (`aria-live="polite"`) na toolbar do Canvas.
- **FR-008**: O sistema MUST persistir a posição em `sessionStorage` com debounce de `250ms` e disponibilizar a ação `"Voltar para minha mesa"` (`resetPosition`) sempre que `isRoaming` for verdadeiro.
- **FR-009**: O avatar em movimento MUST exibir animação `.office-anim-walk` (respeitando `prefers-reduced-motion`), direção (`facing`) e ocultar a mesa/cadeira acoplada enquanto estiver em modo `roaming`.

#### Sistema de Cutucadas (`poke-system`)
- **FR-010**: O sistema MUST persistir cutucadas no modelo aditivo `OfficePoke` (vinculado a `Team`, `sender` e `recipient`, com `createdAt` e `readAt`).
- **FR-011**: O sistema MUST impedir auto-cutucada (`senderId === recipientId`), bloquear usuários com perfil `UserRole.AUDITOR` e validar que o destinatário é um integrante ativo da mesma equipe.
- **FR-012**: O sistema MUST aplicar cooldown de `15.000 ms` (15 segundos) por par `(remetente, destinatário)` tanto no servidor (`sendOfficePokeService`) quanto na interface (`useOfficePoke`).
- **FR-013**: O sistema MUST formatar a notificação recebida exatamente como `"<Nome> cutucou você"` via `formatOfficePokeMessage` (fallback `"Alguém cutucou você"` se nome vazio) e a confirmação de envio como `"Você cutucou <Nome>!"`.
- **FR-014**: O sistema MUST entregar cutucadas não lidas no snapshot inicial do escritório (`pendingPokes`) e via polling periódico (`8.000 ms`), exibindo toast Sonner + `OfficePokeBanner` acessível (`role="status"`, `aria-live="polite"`), destacando o avatar remetente por `6.000 ms` e confirmando leitura (`readAt`) via `acknowledgeOfficePokesAction` para impedir repetições.
- **FR-015**: O botão de cutucar MUST estar disponível em três pontos de interação — nó do colega no Canvas (`OfficeMemberNode`), visualização em Lista (`OfficeView`) e inspetor lateral (`OfficeHudPanel`) — e nunca ser exibido para o próprio usuário ou para perfil `AUDITOR`.

### Non-Functional Requirements & Guardrails (`AGENTS.md`)
- **NFR-001 (Design System & Zero Hardcoding)**: 100% dos estilos utilizam tokens semânticos do tema (`bg-card`, `border-border`, `text-foreground`, `bg-primary`, etc.) e `tailwind-variants` (`tv()`) com `slots` e `VariantProps`, sem cores hexadecimais diretas.
- **NFR-002 (SOLID & Tipagem Estrita)**: Regras puras isoladas em `src/lib/`, serviços com injeção de repositório (`OfficePokeRepository`, `AssignNatanRepository`), hooks dedicados (`useOfficeKeyboardMovement`, `useOfficePoke`) e zero uso de `any`.
- **NFR-003 (Segurança de Banco de Dados — Regra 12)**: Alteração estritamente aditiva em `prisma/schema.prisma`, aplicada exclusivamente via `npm run db:safe-push` com backup Neon + snapshot JSON local, zero comandos destrutivos.
- **NFR-004 (Acessibilidade & Responsividade)**: Controles com `aria-label`, regiões `aria-live="polite"`, suporte a navegação por teclado e respeito a `prefers-reduced-motion`.

---

## Arquitetura, Fluxos e Regras de Negócio

### Fluxo Integrado do Escritório Virtual (`/office`)

```mermaid
flowchart LR
  subgraph Client["Camada Client (stem-erp/src/components/office)"]
    OV["OfficeView"]
    UKM["useOfficeKeyboardMovement"]
    UP["useOfficePoke"]
    OC["OfficeCanvas (React Flow)"]
    OMN["OfficeMemberNode"]
    OPB["OfficePokeBanner"]
    HUD["OfficeHudPanel"]
  end

  subgraph Pure["Utilitários Puros (src/lib)"]
    OM["office-movement.ts"]
    OP["office-poke.ts"]
    OL["office-layout.ts"]
  end

  subgraph Server["Server Actions & Services"]
    OA["office-actions.ts"]
    OPS["office-poke-service.ts"]
    OS["office-service.ts"]
  end

  subgraph DB["PostgreSQL (Prisma)"]
    U["User.deliveryGroup = PIT_DISPLAY"]
    PK["OfficePoke"]
  end

  OV --> UKM --> OM
  OV --> UP --> OP
  OV --> OC --> OMN
  OV --> OPB
  OV --> HUD
  OC --> OL
  UP --> OA --> OPS --> PK
  OS --> U
  OS --> PK
```

### Conciliação dos 4 Arquivos Compartilhados (Merge `4166559`)

Durante a integração das branches `keyboard-movement` e `poke-system` na `main`, os 4 arquivos compartilhados foram conciliados preservando 100% de ambas as funcionalidades:
1. [`office-styles.ts`](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/stem-erp/src/components/office/office-styles.ts): consolidou as variantes `roaming` e `poked` em `officeDeskNodeStyles`, mantendo `officePokeBannerStyles` e todos os slots com tokens semânticos.
2. [`office-member-node.tsx`](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/stem-erp/src/components/office/office-member-node.tsx): preservou atributos `data-member-*`, renderização condicional de cadeira/mesa quando `!isRoaming`, orientação `facing`, animação de caminhada, wrapper `group/node`, destaque visual `isPoked` e botão acessível de cutucar (oculto para o próprio usuário e `AUDITOR`).
3. [`office-canvas.tsx`](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/stem-erp/src/components/office/office-canvas.tsx): integrou posicionamento dinâmico de roaming, correção de viewport (`be3cd0a` para não re-disparar `setCenter` a cada frame), indicador `aria-live="polite"` de sala atual, botão `"Voltar para minha mesa"` e passagem de callbacks/estados de poke (`canPokeMembers`, `pokingMemberIds`, `highlightedSenderIds`, `onPokeMember`).
4. [`office-view.tsx`](file:///c:/Users/N01/OneDrive/Documentos/agenesis-gesta/stem-erp/src/components/office/office-view.tsx): orquestrou ambos os hooks (`useOfficeKeyboardMovement` e `useOfficePoke`), renderizou o `OfficePokeBanner`, habilitou cutucada no modo Lista e no `OfficeHudPanel`, e pausou o movimento por teclado quando em modo Lista ou com modal aberto.

---

## Contratos de Dados, Banco de Dados e Server Actions

### 1. Modelo Prisma Aditivo (`stem-erp/prisma/schema.prisma`)

```prisma
model OfficePoke {
  id          String    @id @default(cuid())
  teamId      String
  team        Team      @relation(fields: [teamId], references: [id], onDelete: Cascade)
  senderId    String
  sender      User      @relation("OfficePokeSender", fields: [senderId], references: [id], onDelete: Cascade)
  recipientId String
  recipient   User      @relation("OfficePokeRecipient", fields: [recipientId], references: [id], onDelete: Cascade)
  createdAt   DateTime  @default(now())
  readAt      DateTime?

  @@index([teamId, recipientId, readAt, createdAt])
  @@index([teamId, senderId, recipientId, createdAt])
}
```

Relações adicionadas em `Team` (`officePokes OfficePoke[]`) e `User` (`sentOfficePokes`, `receivedOfficePokes`).

### 2. DTOs (`stem-erp/src/types/office.ts`)

- `OfficePokeDTO`: `{ id: string; senderId: string; senderName: string; recipientId: string; createdAt: string }`
- Extensões em `OfficeSnapshotDTO`:
  - `canPokeMembers?: boolean`
  - `pendingPokes?: OfficePokeDTO[]`

### 3. Schemas Zod e Constantes

- **`stem-erp/src/lib/office-poke.ts`**:
  - `OFFICE_POKE_COOLDOWN_MS = 15_000`
  - `OFFICE_POKE_HIGHLIGHT_DURATION_MS = 6_000`
  - `OFFICE_POKE_POLL_INTERVAL_MS = 8_000`
  - `OFFICE_POKE_MAX_BATCH = 20`
  - `sendOfficePokeSchema`: `{ recipientId: z.string().trim().min(1) }`
  - `acknowledgeOfficePokesSchema`: `{ pokeIds: z.array(z.string().trim().min(1)).min(1).max(50) }`
- **`stem-erp/src/lib/office-movement.ts`**:
  - `OFFICE_MEMBER_NODE_WIDTH = 136`, `OFFICE_MEMBER_NODE_HEIGHT = 116`
  - `DEFAULT_KEYBOARD_STEP_PX = 20`, `KEYBOARD_WALK_SPEED_PX_PER_SEC = 240`
  - Debounce padrão de persistência em `sessionStorage`: `250 ms`

### 4. Server Actions (`stem-erp/src/actions/office-actions.ts`)

| Action | Entrada | Retorno | Regras |
| --- | --- | --- | --- |
| `sendOfficePokeAction` | `recipientId: string` | `OfficePokeActionResult` (`{ success: true, data: OfficePokeDTO, message }` \| `{ success: false, error }`) | Requer usuário autenticado, bloqueia `AUDITOR` e auto-cutucada, valida equipe/usuário ativo e aplica cooldown de 15s. |
| `getUnreadOfficePokesAction` | — | `OfficePendingPokesActionResult` (`{ success: true, data: OfficePokeDTO[] }` \| `{ success: false, error }`) | Retorna até `20` cutucadas com `readAt = null` ordenadas por `createdAt ASC` (fallback seguro para `P2021`). |
| `acknowledgeOfficePokesAction` | `pokeIds: string[]` | `OfficeAcknowledgePokesActionResult` (`{ success: true, acknowledgedCount: number }` \| `{ success: false, error }`) | Atualiza `readAt` apenas para registros do usuário autenticado na equipe ativa com `readAt = null`. |

### 5. Contrato Operacional do Script (`stem-erp/scripts/assign-natan-design.ts`)

- Constantes: `DESIGN_DELIVERY_GROUP = DeliveryGroup.PIT_DISPLAY`, `TARGET_MEMBER_NAME = "natan"`.
- Funções puras exportadas: `isNatanUserName(name)`, `selectTargetNatanUser(candidates)`, `assignNatanToDesign(repository, targetGroup)`.
- Execução real registrada na integração (`#23`):
  - Backup prévio via `npm run db:safe-push` (branch Neon `backup-daily-recovery` / `br-super-night-b5078yjm` + snapshot `snapshot-2026-12-11T16-51-27-143Z.json`).
  - Saída do script: `✅ Integrante "Natan Cavalcante" (natancavalcante406@gmail.com) alocado na sala Design (PIT_DISPLAY). Setor anterior: MANUFACTURING_CNC.`

---

## Inventário de Arquivos Criados e Alterados

Total consolidado no diff `b7b5eb5..4166559`: **23 arquivos** (`+3566` / `-140` linhas).

### Entrega 1 — Alocação Natan em Design (`natan-design`)
- **Criados**:
  - `stem-erp/scripts/assign-natan-design.ts`
  - `stem-erp/src/lib/__tests__/assign-natan-design.test.ts`
- **Alterados**:
  - `stem-erp/src/lib/__tests__/office-layout.test.ts`

### Entrega 2 — Movimentação por Setas do Teclado (`keyboard-movement`)
- **Criados**:
  - `stem-erp/src/lib/office-movement.ts`
  - `stem-erp/src/components/office/use-office-keyboard-movement.ts`
  - `stem-erp/src/components/office/__tests__/office-keyboard-movement.test.tsx`
- **Alterados**:
  - `stem-erp/src/app/globals.css`
  - `stem-erp/src/components/office/pixel-avatar.tsx`

### Entrega 3 — Sistema de Cutucadas (`poke-system`)
- **Criados**:
  - `stem-erp/src/lib/office-poke.ts`
  - `stem-erp/src/services/office-poke-service.ts`
  - `stem-erp/src/components/office/use-office-poke.ts`
  - `stem-erp/src/components/office/office-poke-banner.tsx`
  - `stem-erp/src/services/__tests__/office-poke-service.test.ts`
  - `stem-erp/src/components/office/__tests__/office-poke.test.tsx`
- **Alterados**:
  - `stem-erp/prisma/schema.prisma`
  - `stem-erp/src/types/office.ts`
  - `stem-erp/src/services/office-service.ts`
  - `stem-erp/src/actions/office-actions.ts`
  - `stem-erp/src/components/office/office-hud-panel.tsx`

### Arquivos Compartilhados Conciliados (`keyboard-movement` + `poke-system`)
- `stem-erp/src/components/office/office-styles.ts`
- `stem-erp/src/components/office/office-member-node.tsx`
- `stem-erp/src/components/office/office-canvas.tsx`
- `stem-erp/src/components/office/office-view.tsx`

---

## Cobertura de Testes e Validação Integrada

### Suítes Criadas/Atualizadas (29 casos de teste nas 5 suítes do Escritório Virtual)

1. **`stem-erp/src/lib/__tests__/assign-natan-design.test.ts`** (5 testes):
   - Matching por token sem falsos positivos (`Jonathan`, `Natanael`);
   - Seleção única e desempate por registro ativo;
   - Atualização exclusiva do `deliveryGroup` de Natan para `PIT_DISPLAY`;
   - Idempotência quando já alocado em `PIT_DISPLAY`;
   - Bloqueio seguro sem escrita para `not_found` e `ambiguous`.
2. **`stem-erp/src/lib/__tests__/office-layout.test.ts`** (7 testes, incluindo novo cenário dedicado):
   - Alocação de integrante na sala `Design` (`PIT_DISPLAY`) com rótulo, coordenadas e filtros consistentes, além da estrutura completa da planta e derivação de status/RACI.
3. **`stem-erp/src/components/office/__tests__/office-keyboard-movement.test.tsx`** (6 testes):
   - `clampOfficePosition` e `resolveOfficeLocation` (salas, corredor e área externa);
   - Movimento nas 4 direções com `preventDefault()`, atualização de direção e estado `isRoaming`;
   - Respeito aos limites mínimos e máximos do mapa;
   - Bloqueio em `input`, `textarea`, `select` e `contenteditable`;
   - Atualização de sala ao cruzar fronteira e debounce de persistência;
   - Integração completa em `OfficeView` (botão `"Voltar para minha mesa"` e foco na busca).
4. **`stem-erp/src/services/__tests__/office-poke-service.test.ts`** (7 testes):
   - Formatação exata `"<Nome> cutucou você"`;
   - `canPokeOfficeMember` (auto-cutucada e permissão);
   - Registro de cutucada para colega ativo da mesma equipe;
   - Bloqueio de auto-cutucada e perfil `AUDITOR`;
   - Rejeição de colega inexistente/outra equipe e aplicação de cooldown server-side;
   - Consumo de pendentes e confirmação (`acknowledgeOfficePokesService`) sem repetição;
   - Fallback seguro quando tabela ainda não existe (`P2021`).
5. **`stem-erp/src/components/office/__tests__/office-poke.test.tsx`** (4 testes):
   - Exibição do botão de cutucar apenas para colegas (nunca para o próprio usuário);
   - Fluxo completo de envio em `OfficeView` com loading e cooldown;
   - Exibição da notificação exata `"<Fulano> cutucou você"`, confirmação de leitura e dispensa;
   - Tratamento de erro e bloqueio direto de auto-cutucada em `useOfficePoke`.

### Resultado da Validação Final Integrada (`main` @ `4166559`)
- **`npx tsc --noEmit`** (`stem-erp/`): **0 erros**.
- **`npm run lint`** (`stem-erp/`): **0 erros** (0 warnings nos arquivos do Escritório Virtual).
- **`npm test`** (`stem-erp/`): **451 pass / 0 fail / 1 skipped** (452 total em 86 suítes).
- **Banco de dados (`stem-erp/`)**: `npx prisma generate` (v6.19.3), `npm run db:safe-push` com backup Neon + snapshot local e `npx tsx scripts/assign-natan-design.ts` executados com sucesso.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O integrante **Natan Cavalcante** encontra-se persistido em `DeliveryGroup.PIT_DISPLAY` e renderizado na sala `"Design"` do Escritório Virtual, com script re-executável sem efeitos colaterais (100% idempotente).
- **SC-002**: O usuário autenticado movimenta seu avatar pelas 4 direções (e diagonais) no modo Canvas sem provocar scroll da página, sem sair dos limites da planta e com atualização imediata do indicador acessível de localização.
- **SC-003**: 100% dos eventos de seta originados em campos editáveis ou com modais abertos são ignorados pelo movimento do avatar.
- **SC-004**: 100% das cutucadas entregues exibem o texto exato `"<Nome> cutucou você"` via banner acessível e toast Sonner, confirmam leitura (`readAt`) para evitar duplicidade e respeitam o cooldown de `15s`.
- **SC-005**: 0% das tentativas de auto-cutucada ou envio por perfil `AUDITOR` são aceitas no cliente ou no servidor.
- **SC-006**: 100% das validações automatizadas (`tsc --noEmit`, `eslint` e 451 testes passando) aprovadas após o merge consolidado.

---

## Assumptions

- **Persistência local do roaming**: A movimentação por teclado mantém a posição temporária do usuário em `sessionStorage` (escopo de sessão local), sem sincronização multiplayer em tempo real de coordenadas entre usuários nesta etapa.
- **Entrega de cutucadas por polling**: O recebimento de cutucadas utiliza snapshot inicial + polling a cada `8s` sobre `OfficePoke` no PostgreSQL, dispensando infraestrutura adicional de WebSocket/SSE nesta fase.
- **Política de não-push do swarm**: Os commits das entregas e desta especificação consolidada permanecem na branch `main` local até decisão explícita do usuário para push/PR.
