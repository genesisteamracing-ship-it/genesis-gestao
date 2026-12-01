# Data Model: Vestiário e Customização Desbloqueável do Avatar

**Feature**: `011-pixel-avatar-wardrobe`
**Date**: 2026-12-01

## 1. Modelos de Banco de Dados (Prisma)

> **Guardrail (Regra 12)**: Antes de aplicar qualquer alteração em `stem-erp/prisma/schema.prisma`, executar `npm run db:backup` e aplicar exclusivamente com `npm run db:safe-push`. Nenhuma tabela ou dado existente será removido ou truncado.

### 1.1 `UserAvatarConfig`
Armazena a personalização manual salva pelo integrante no seu perfil. A ausência de registro significa uso do fallback determinístico (`getAvatarTraits`).

| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `userId` | `String` | `@unique`, FK → `User.id` (`onDelete: Cascade`) | Integrante dono do avatar |
| `skinTone` | `String` | Obrigatório (`skin_1`..`skin_6`) | Tom de pele escolhido |
| `hairStyle` | `String` | Obrigatório (`short`, `spiky`, `bob`, `ponytail`, `curly`, `bald`) | Estilo de cabelo |
| `hairTone` | `String` | Obrigatório | Cor do cabelo (token semântico) |
| `eyewear` | `String` | `@default("none")` (`none`, `safety_shades`) | Slot independente de óculos |
| `headgear` | `String` | `@default("none")` (`none`, `team_cap`, `pit_headset`, `racing_helmet`) | Slot independente de cabeça |
| `uniform` | `String` | `@default("standard")` (`standard`, `engineering_shirt`, `team_hoodie`, `pilot_suit`) | Modelo de uniforme |
| `outfitTone` | `String` | Obrigatório | Cor base do uniforme |
| `weeklyHighlight` | `String` | `@default("none")` (`none`, `crown`, `star`) | Preferência de adorno para quando for Destaque da Semana |
| `createdAt` | `DateTime` | `@default(now())` | Data de criação |
| `updatedAt` | `DateTime` | `@updatedAt` | Última atualização |

### 1.2 `AvatarWardrobePurchase`
Registra itens raros comprados com saldo disponível de pontos da temporada.

| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `teamId` | `String` | FK → `Team.id` (`onDelete: Cascade`) | Isolamento multitenancy por equipe |
| `userId` | `String` | FK → `User.id` (`onDelete: Cascade`) | Integrante comprador |
| `seasonYear` | `Int` | Obrigatório (ex.: `2026`) | Ano da temporada em que o item foi adquirido |
| `itemId` | `String` | Obrigatório (`racing_helmet`, `pilot_suit`) | Identificador canônico do item raro |
| `costPoints` | `Int` | Obrigatório (`> 0`) | Pontos debitados no momento da compra |
| `purchasedAt` | `DateTime` | `@default(now())` | Timestamp da compra |

**Índices & Unicidade**:
- `@@unique([userId, teamId, seasonYear, itemId])` — impede cobrança duplicada.
- `@@index([teamId, seasonYear])` — otimiza consulta do snapshot do escritório.

### Relações Adicionadas em Modelos Existentes
- `User`:
  - `avatarConfig UserAvatarConfig?`
  - `wardrobePurchases AvatarWardrobePurchase[]`
- `Team`:
  - `wardrobePurchases AvatarWardrobePurchase[]`

---

## 2. Tipos de Domínio e DTOs (TypeScript + Zod)

### 2.1 `AvatarCustomizationDTO`
```ts
export type PixelSkinTone =
  | "skin_1"
  | "skin_2"
  | "skin_3"
  | "skin_4"
  | "skin_5"
  | "skin_6";

export type PixelHairStyle =
  | "short"
  | "spiky"
  | "bob"
  | "ponytail"
  | "curly"
  | "bald";

export type PixelHairTone =
  | "black"
  | "brown"
  | "blonde"
  | "ginger"
  | "primary"
  | "purple"
  | "magenta"
  | "success";

export type PixelEyewearId = "none" | "safety_shades";

export type PixelHeadgearId =
  | "none"
  | "team_cap"
  | "pit_headset"
  | "racing_helmet";

export type PixelUniformId =
  | "standard"
  | "engineering_shirt"
  | "team_hoodie"
  | "pilot_suit";

export type PixelWeeklyHighlightId = "none" | "crown" | "star";

export interface AvatarCustomizationDTO {
  skinTone: PixelSkinTone;
  hairStyle: PixelHairStyle;
  hairTone: PixelHairTone;
  eyewear: PixelEyewearId;
  headgear: PixelHeadgearId;
  uniform: PixelUniformId;
  outfitTone: PixelSemanticTone;
  weeklyHighlight: PixelWeeklyHighlightId;
}
```

### 2.2 `WardrobeProgressDTO`
Retornado para o integrante autenticado no snapshot do escritório (e atualizado após compra/salvamento):
```ts
export interface WardrobeProgressDTO {
  seasonYear: number;
  totalEarnedPoints: number;
  spentPoints: number;
  availablePoints: number;
  level: number;
  nextLevelPoints: number | null;
  doneTasksCount: number;
  onTimeTasksCount: number;
  attendanceCount: number;
  weeklyPoints: number;
  isWeeklyHighlight: boolean;
  unlockedItemIds: string[];
  purchasedItemIds: string[];
}
```

### 2.3 Extensões em `OfficeMemberDTO` e `OfficeSnapshotDTO`
- `OfficeMemberDTO`:
  - `avatarConfig: AvatarCustomizationDTO | null` (personalização efetiva; `null` usa fallback por seed)
  - `isWeeklyHighlight: boolean` (true apenas para o vencedor semanal vigente)
- `OfficeSnapshotDTO`:
  - `currentUserWardrobe: WardrobeProgressDTO | null` (`null` para `AUDITOR` ou usuário sem perfil editável)
  - `canEditWardrobe: boolean` (`false` para `AUDITOR`)
  - `weeklyHighlightMemberId: string | null`

---

## 3. Regras de Validação e Transições de Estado

1. **Validação de Salvamento (`saveAvatarConfigSchema`)**:
   - Todos os campos validados via `z.enum(...)` contra valores canônicos.
   - Servidor verifica elegibilidade real de `eyewear`, `headgear`, `uniform` e `weeklyHighlight` com base no `WardrobeProgressDTO` calculado no servidor (nunca confia no cliente).
   - Se qualquer item selecionado estiver bloqueado ou não comprado, rejeita com mensagem específica (`"O item 'Capacete de Corrida' ainda não foi desbloqueado."`).
   - Usuários `AUDITOR` são bloqueados antes de qualquer escrita.
2. **Validação de Compra (`purchaseWardrobeItemSchema`)**:
   - Aceita apenas itens cujo `unlockMode === "PURCHASE"` (`racing_helmet`, `pilot_suit`).
   - Verifica se já não foi comprado (`alreadyOwned` → erro amigável sem debitar).
   - Verifica `availablePoints >= item.costPoints` (se insuficiente → erro informando exatamente quantos pontos faltam).
   - Cria registro em `AvatarWardrobePurchase` e retorna snapshot atualizado.
3. **Revogação Automática do Destaque da Semana**:
   - Na leitura/resolução visual do avatar, se `member.isWeeklyHighlight === false`, o campo efetivo `weeklyHighlight` é resolvido como `"none"` mesmo que o banco ainda contenha `"crown"` ou `"star"` de uma semana anterior.
4. **Sobreposição Visual do Capacete**:
   - Quando `headgear === "racing_helmet"`, o `PixelAvatar` renderiza o capacete fechado sobrepondo visualmente o cabelo frontal e os óculos, preservando o dado salvo de `hairStyle` e `eyewear` para quando o integrante remover o capacete.
5. **Restauração ao Padrão**:
   - Deleta o registro `UserAvatarConfig` do usuário autenticado (sem apagar compras de `AvatarWardrobePurchase`!). O personagem volta ao visual determinístico por seed.
