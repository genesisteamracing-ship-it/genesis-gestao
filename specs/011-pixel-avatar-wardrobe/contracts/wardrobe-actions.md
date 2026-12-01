# Interface Contracts: Vestiário do Avatar (Server Actions & UI Contracts)

**Feature**: `011-pixel-avatar-wardrobe`
**Date**: 2026-12-01

## 1. Server Actions (`stem-erp/src/actions/wardrobe-actions.ts`)

Todas as mutações seguem o padrão do projeto: autenticação via `requireAuthUser()`, bloqueio explícito para `UserRole.AUDITOR`, validação estrita com Zod (`safeParse`), isolamento por `activeTeam.id` e revalidação de `/office`.

### 1.1 `saveAvatarConfigAction(input)`
Salva a personalização do avatar do próprio integrante autenticado.

- **Input**:
  ```ts
  {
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
- **Output (`WardrobeActionResult`)**:
  ```ts
  {
    success: boolean;
    data?: OfficeSnapshotDTO;
    message?: string;
    error?: string;
  }
  ```
- **Error Cases**:
  - Usuário não autenticado → erro de sessão.
  - `user.role === "AUDITOR"` → `"Acesso negado: o perfil Auditor possui permissão somente de leitura."`
  - Payload inválido no Zod → `"Configuração de avatar inválida."`
  - Item selecionado bloqueado ou não comprado → `"Você ainda não desbloqueou o item selecionado."`
  - `weeklyHighlight !== "none"` quando `isWeeklyHighlight === false` → `"O adorno de Destaque Especial está disponível apenas para o Destaque da Semana."`

### 1.2 `purchaseWardrobeItemAction(input)`
Compra um item raro usando o saldo disponível de pontos da temporada ativa.

- **Input**:
  ```ts
  {
    itemId: "racing_helmet" | "pilot_suit";
  }
  ```
- **Output (`WardrobeActionResult`)**:
  ```ts
  {
    success: boolean;
    data?: OfficeSnapshotDTO;
    purchasedItemId?: string;
    message?: string;
    error?: string;
  }
  ```
- **Error Cases**:
  - `user.role === "AUDITOR"` → erro de acesso negado.
  - Item não é comprável → `"Este item não está disponível para compra com pontos."`
  - Item já comprado na temporada → `"Você já possui este item desbloqueado nesta temporada."`
  - Saldo insuficiente → `"Saldo insuficiente: faltam X pontos para desbloquear este item."`

### 1.3 `resetAvatarConfigAction()`
Remove a personalização manual (`UserAvatarConfig`) do integrante autenticado, restaurando o visual padrão por seed (mantendo intactas todas as compras de `AvatarWardrobePurchase`).

- **Input**: nenhum (usa `user.id` da sessão).
- **Output (`WardrobeActionResult`)**: `{ success, data?: OfficeSnapshotDTO, message?, error? }`.

---

## 2. Contrato de Componentes UI

### 2.1 Sala Interativa `Vestiário` no Mapa (`OfficeRoomNode` + `OfficeCanvas`)
- Substitui a antiga sala `BRIEFING_ROOM` (`"Recepção"`) pela sala `WARDROBE_ROOM` (`"Vestiário"`).
- `OfficeCanvasProps` recebe `onOpenWardrobe: () => void` e `canEditWardrobe: boolean`.
- `OfficeRoomNodeData` recebe `onOpenWardrobe?: () => void` e `canEditWardrobe?: boolean`.
- Quando `zone.id === "WARDROBE_ROOM"`:
  - Renderiza `PixelWardrobeDecor` (armários, espelho e banco temático).
  - É interativa (`role="button"`, `tabIndex={0}`, `aria-label="Abrir Vestiário para personalizar avatar"`), respondendo a clique e `Enter`/`Space`.
  - Se `canEditWardrobe === false` (ex.: Auditor), exibe feedback discreto de visualização sem permitir edição.

### 2.2 Modal do Vestiário (`AvatarWardrobeDialog`)
- Construído sobre `Dialog` / `DialogContent` do `shadcn/ui` respeitando responsividade mobile-first (`w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-3xl`).
- Estilizado com `tailwind-variants` (`tv`) em `wardrobe-styles.ts` e lógica isolada em `use-avatar-wardrobe.ts` (princípio SRP / SOLID).
- Layout limpo e minimalista (Regra 14 — sem textos didáticos longos nem excesso de badges):
  - **Coluna/Topo de Pré-visualização**: `PixelAvatar` ampliado (`size={128}`) refletindo em tempo real todas as escolhas + resumo compacto de Nível, Pontos Totais e Saldo Disponível + botão discreto "Restaurar padrão".
  - **Abas/Categorias (`Tabs` do shadcn)**: `Aparência` (Pele, Cabelo, Cor do Cabelo, Cor do Uniforme), `Acessórios` (Óculos e Cabeça) e `Uniforme & Destaque` (Uniformes + Destaque da Semana).
  - **Ação de Compra Inline**: Itens raros não comprados exibem o custo (`120 pts` / `150 pts`) e botão `"Desbloquear (X pts)"` (habilitado quando `availablePoints >= costPoints`).
  - **Rodapé (`DialogFooter`)**: `Cancelar` e `Salvar Avatar` (desabilitado enquanto algum item bloqueado estiver em pré-visualização ou sem alterações válidas).

### 2.3 `PixelAvatar`
- Aceita props opcionais retrocompatíveis:
  - `customConfig?: AvatarCustomizationDTO | null`
  - `isWeeklyHighlight?: boolean`
- Quando `customConfig` é `null` ou `undefined`, mantém 100% do comportamento determinístico atual via `getAvatarTraits(seed, deliveryGroup)`.
- Quando `customConfig` está presente, renderiza o tom de pele, cabelo, óculos, acessório de cabeça (com sobreposição limpa do capacete), uniforme especial e adorno de Destaque da Semana (somente se `isWeeklyHighlight === true`), mantendo intactas todas as animações (`WORKING`, `IDLE`, `OVERDUE`, `isCelebrating`).
