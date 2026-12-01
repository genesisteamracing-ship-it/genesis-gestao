# Data Model: Micro-animações e Expressões Reativas

## Alterações de Banco de Dados
Nenhuma alteração no `prisma/schema.prisma`. O recurso lê apenas o campo já existente `Task.updatedAt` e os registros já consultados de `TrainingAttendance.date`.

## Extensões de DTO (`stem-erp/src/types/office.ts`)

### `OfficeMemberDTO` (campos opcionais retrocompatíveis)
| Campo | Tipo | Padrão / Regra | Descrição |
| --- | --- | --- | --- |
| `streakDays` | `number` (opcional) | `0` quando omitido | Quantidade de dias consecutivos de presença ancorados em hoje ou ontem. Ativo quando `>= 2`. |
| `recentlyCompletedAt` | `string \| null` (opcional) | `null` quando omitido | Timestamp ISO da última tarefa `DONE` concluída dentro da janela recente (últimos 2 minutos). |

## Estados Derivados no Cliente (`use-office.ts`)

### `celebratingMemberIds: Set<string>`
- Conjunto de `memberId` atualmente em janela de celebração (`6000ms`).
- Controlado por mapa interno de timers (`Map<string, number>`) com cleanup automático no unmount e reinício limpo caso o mesmo membro conclua outra tarefa antes do término dos 6 segundos.
- Também mantém `Set<string>` de chaves `memberId:recentlyCompletedAt` já celebradas na sessão para evitar repetir a mesma celebração a cada ciclo de polling de 30s.

## Transições de Estado Visual do Personagem

1. **Prioridade 1 — Comemoração (`isCelebrating === true`)**:
   - Pose: braços erguidos (`WORKING/IDLE/OVERDUE` temporariamente substituídos pela pose festiva) + sorriso aberto + confetes/estrelinhas sutis.
   - Balão: `"Concluída! +20 pts"` com destaque semântico (`border-success bg-success text-success-foreground`).
   - Duração: `6000ms`, retornando automaticamente à Prioridade 2.
2. **Prioridade 2 — Estado Operacional (`status`)**:
   - `WORKING`: mãos alternando (digitação) + monitor com pixels/brilho pulsando.
   - `OVERDUE`: expressão preocupada bem-humorada + gota de suor descendo/ciclando + monitor em alerta.
   - `IDLE`: piscar periódico dos olhos + caneca de café com vapor subindo.
3. **Camada Ortogonal — Streak Ativo (`streakDays >= 2`)**:
   - Exibe `PixelStreakFlame` junto à plaqueta do nome (`nameTag`) independentemente do estado operacional, com `title` e `aria-label` no formato `Sequência ativa: {streakDays} dias`.
