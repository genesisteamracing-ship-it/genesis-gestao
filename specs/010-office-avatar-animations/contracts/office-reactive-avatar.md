# Contract: Reactive Office Avatar & Animations

## 1. Funções Puras (`stem-erp/src/lib/office-layout.ts`)

- `MIN_ACTIVE_STREAK_DAYS = 2`
- `RECENT_COMPLETION_WINDOW_MS = 120_000` (2 minutos)
- `CELEBRATION_DURATION_MS = 6_000` (6 segundos)
- `computeAttendanceStreakDays(dates: string[], referenceIsoDate: string): number`
  - Retorna `0` se `dates` for vazio ou se a data mais recente for anterior a `referenceIsoDate - 1 dia`.
  - Retorna a contagem de dias consecutivos em ordem decrescente a partir da data âncora.
- `getAvatarAnimationDelayMs(seed: string): number`
  - Retorna número inteiro determinístico no intervalo `[-2800, 0]` (em ms) baseado no hash do `seed`.
- `isWithinRecentCompletionWindow(completedAtIso: string | null | undefined, referenceIso: string, windowMs?: number): boolean`
  - Retorna `true` se `completedAtIso` for uma data válida e `0 <= (reference - completedAt) <= windowMs`.

## 2. Props dos Componentes Visuais

### `PixelAvatar` (`stem-erp/src/components/office/pixel-avatar.tsx`)
```ts
interface PixelAvatarProps {
  seed: string;
  deliveryGroup: DeliveryGroup | null;
  status: OfficeMemberStatus;
  isCelebrating?: boolean;
  size?: number;
  className?: string;
}
```
- Expõe `data-avatar-state={isCelebrating ? "CELEBRATING" : status}` no `<svg>` para inspeção e testes semânticos/estruturais limpos.
- Aplica CSS variable `--avatar-delay: ${delayMs}ms` no `<svg>`.

### `PixelWorkstationDesk` (`stem-erp/src/components/office/office-pixel-props.tsx`)
```ts
interface PixelWorkstationDeskProps {
  isActive?: boolean;
  isOverdue?: boolean;
  isCelebrating?: boolean;
  unoccupied?: boolean;
  animationDelayMs?: number;
  className?: string;
}
```
- Quando `isActive && !unoccupied`, anima linhas de atividade e brilho sutil na tela do monitor (`office-anim-screen-glow` / `office-anim-screen-bar`).

### `PixelStreakFlame` (`stem-erp/src/components/office/office-pixel-props.tsx`)
```ts
interface PixelStreakFlameProps {
  streakDays: number;
  className?: string;
}
```
- Renderiza somente quando `streakDays >= 2`.
- Inclui `role="img"` e `aria-label={`Sequência ativa: ${streakDays} dias`}` + `title={`Sequência ativa: ${streakDays} dias`}`.

### `OfficeMemberNodeData` (`stem-erp/src/components/office/office-member-node.tsx`)
```ts
export type OfficeMemberNodeData = {
  member: OfficeMemberDTO;
  isSelected: boolean;
  isDimmed: boolean;
  isCelebrating?: boolean;
  onSelect: (memberId: string) => void;
};
```
- Quando `isCelebrating === true`, o balão de fala renderiza exatamente `"Concluída! +20 pts"`.

## 3. Classes de Animação CSS (`stem-erp/src/app/globals.css`)
- `.office-anim-type-left` / `.office-anim-type-right` — alternância vertical de 1px das mãos digitando (`WORKING`).
- `.office-anim-screen-glow` / `.office-anim-screen-bar` — pulsação suave e atividade de pixels no monitor (`WORKING` / `OVERDUE`).
- `.office-anim-blink` — piscar rápido periódico dos olhos (`IDLE`).
- `.office-anim-steam` — vapor subindo e dissipando acima da caneca (`IDLE`).
- `.office-anim-sweat` — gotinha de suor deslizando suavemente na lateral do rosto (`OVERDUE`).
- `.office-anim-celebrate` / `.office-anim-sparkle` — bounce festivo dos braços erguidos e brilho temporário (`CELEBRATING`).
- `.office-anim-flame` — cintilação leve da chama pixelada de streak (`streakDays >= 2`).
- `@media (prefers-reduced-motion: reduce)`: força `animation: none !important; transition: none !important;` em todas as classes `.office-anim-*`.
