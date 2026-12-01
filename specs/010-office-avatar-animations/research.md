# Research & Technical Decisions: Micro-animações e Expressões Reativas

## 1. Motor de Animações: CSS Keyframes Puros em SVG vs. JS/Framer Motion
- **Decision**: Utilizar `@keyframes` CSS puros definidos em `stem-erp/src/app/globals.css`, aplicados via classes utilitárias semânticas (`office-anim-*`) nos elementos `<g>` / `<rect>` dos SVGs (`PixelAvatar`, `PixelWorkstationDesk`, `PixelStreakFlame`), com desativação global sob `@media (prefers-reduced-motion: reduce)`.
- **Rationale**: Zero bundle adicional, execução nativa no compositor do navegador (`transform` e `opacity`), compatibilidade total com `shapeRendering="crispEdges"` (pixel art nítido) e respeito automático à preferência do sistema operacional.
- **Alternatives considered**: `framer-motion` (rejeitado por peso de bundle e sobrecarga em 20+ nós dentro do React Flow); `setInterval` no React (rejeitado por causar re-renders desnecessários a cada frame).

## 2. Defasagem Natural entre Personagens (Anti-Sincronismo Robótico)
- **Decision**: Criar utilitário puro determinístico `getAvatarAnimationDelayMs(seed: string): number` em `lib/office-layout.ts` que deriva um atraso negativo (entre `-0ms` e `-2800ms`) aplicado via CSS custom property `--avatar-delay`.
- **Rationale**: Atraso negativo faz a animação iniciar imediatamente já em fase diferente para cada integrante, sem "espera morta" no primeiro carregamento e 100% determinístico para SSR/hidratação sem mismatch.
- **Alternatives considered**: `Math.random()` (rejeitado por causar hydration mismatch no Next.js).

## 3. Detecção de Tarefa Recém-Concluída e Comemoração Temporária
- **Decision**: Combinar dois gatilhos em `useOffice`:
  1. **Delta entre snapshots**: Comparar `doneTasksCount` do snapshot anterior com o novo snapshot (durante polling de 30s ou `refresh()`). Se `next.doneTasksCount > prev.doneTasksCount`, acionar comemoração por `6000ms` (`CELEBRATION_DURATION_MS`).
  2. **Janela recente inicial**: `office-service.ts` passa `recentlyCompletedAt` (ISO da tarefa `DONE` mais recente cujo `updatedAt` esteja dentro dos últimos 2 minutos em relação a `generatedAt`). No primeiro carregamento (ou atualização), se houver `recentlyCompletedAt` ainda não celebrado na sessão, acionar comemoração por `6000ms`.
- **Rationale**: Funciona tanto quando alguém está com `/office` aberto acompanhando o time ao vivo quanto quando um integrante conclui uma tarefa em `/tarefas` e navega imediatamente para `/office`.
- **Alternatives considered**: Persistir tabela de eventos de celebração no banco (rejeitado por complexidade desnecessária para esta entrega).

## 4. Cálculo de Sequência Ativa de Presença (Streak)
- **Decision**: Função pura `computeAttendanceStreakDays(dates: string[], referenceIsoDate: string): number` em `lib/office-layout.ts`:
  - Deduplica e ordena datas (`YYYY-MM-DD`) do integrante em ordem decrescente.
  - Verifica se a data mais recente é `referenceIsoDate` (hoje) ou `referenceIsoDate - 1 dia` (ontem); caso contrário, retorna `0`.
  - Conta quantos dias consecutivos (diferença exata de 1 dia calendário) existem a partir dessa âncora.
  - Considera streak ativo quando `streakDays >= 2` (`MIN_ACTIVE_STREAK_DAYS = 2`).
- **Rationale**: Reutiliza 100% dos registros de `TrainingAttendance` já carregados na transação de `getOfficeSnapshotService`, sem queries extras ao banco.
- **Alternatives considered**: Exigir apenas 1 dia (rejeitado pois 1 presença isolada ainda não constitui sequência).
