# Data Model: Fases no Gantt e Marcos Recorrentes

## Prisma Schema Changes (`stem-erp/prisma/schema.prisma`)

### 1. Novo Enum: `GanttPhaseColor`

```prisma
enum GanttPhaseColor {
  PRIMARY
  SUCCESS
  PURPLE
  WARNING
  MAGENTA
  AMBER
  PEACH
  DESTRUCTIVE
}
```

### 2. Novo Modelo: `GanttPhase`

Representa uma fase cronológica do projeto no Gantt, isolada por equipe/temporada (`teamId`).

| Campo | Tipo | Restrições | Descrição |
| --- | --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `teamId` | `String` | FK -> `Team.id` (`onDelete: Cascade`) | Isolamento multi-tenant |
| `name` | `String` | 2..80 chars | Nome da fase (ex: `Fase 1 - ONBOARDING`) |
| `startDate` | `DateTime` | `@db.Date` | Data de início da fase |
| `endDate` | `DateTime` | `@db.Date`, `>= startDate` | Data de término da fase (onde ficam os marcos vinculados) |
| `color` | `GanttPhaseColor` | `@default(PRIMARY)` | Token semântico de cor |
| `sortOrder` | `Int` | `@default(0)` | Ordem de exibição |
| `createdAt` | `DateTime` | `@default(now())` | Timestamp de criação |
| `updatedAt` | `DateTime` | `@updatedAt` | Timestamp de atualização |

Relações e Índices:
- `team Team @relation(fields: [teamId], references: [id], onDelete: Cascade)`
- `milestones GanttMilestone[]`
- `@@unique([teamId, id])`
- `@@index([teamId, sortOrder, startDate])`

### 3. Alterações em `RecurringSectorMilestone` (aditivas / não-destrutivas)

| Campo | Alteração | Descrição |
| --- | --- | --- |
| `deliveryGroup` | `DeliveryGroup` -> `DeliveryGroup?` | `null` representa **Todos os setores** |
| `phaseName` | Novo: `String?` (2..80 chars) | Nome da fase à qual o marco recorrente está vinculado (ex: `Fase 1 - ONBOARDING`) |

### 4. Alterações em `GanttMilestone` (aditivas / não-destrutivas)

| Campo | Alteração | Descrição |
| --- | --- | --- |
| `phaseId` | Novo: `String?` | Referência opcional à `GanttPhase` da mesma equipe |
| `phase` | Nova relação -> `GanttPhase?` (`onDelete: SetNull`) | Quando vinculado, `targetDate` acompanha `phase.endDate` |

Índice adicional: `@@index([teamId, phaseId])`.

## Regras de Sincronização e Consistência

1. **Matching de Fase**: `normalizePhaseName(name) = name.trim().toLocaleLowerCase("pt-BR")`.
2. **Sincronização de Marcos Recorrentes (`syncRecurringMilestonesForTeamService`)**:
   - Carrega fases da equipe (`GanttPhase`) e indexa por `normalizePhaseName(phase.name)`.
   - Para novos marcos recorrentes a criar na equipe: se `template.phaseName` encontrar uma fase correspondente, define `phaseId = matchedPhase.id` e `targetDate = matchedPhase.endDate`.
   - Para marcos recorrentes já existentes na equipe: se `template.phaseName` encontrar uma fase correspondente e o marco ainda não estiver com `phaseId === matchedPhase.id` ou `targetDate !== matchedPhase.endDate`, atualiza automaticamente para ficar no final da fase.
   - Mantém `deliveryGroup = template.deliveryGroup` sincronizado.
3. **Criação / Atualização de `GanttPhase` (`saveGanttPhase`)**:
   - Após criar/atualizar a fase, busca:
     a) `GanttMilestone` da equipe com `phaseId === phase.id`;
     b) `GanttMilestone` da equipe cujo `recurringMilestone.phaseName` normalizado coincida com `normalizePhaseName(phase.name)`.
   - Atualiza todos eles com `phaseId = phase.id` e `targetDate = phase.endDate`.
4. **Progresso de Bancada (`getTeamSectorMilestoneProgressService`)**:
   - Para cada template ativo:
     - Se `template.deliveryGroup !== null`, adiciona o item apenas ao setor `template.deliveryGroup`.
     - Se `template.deliveryGroup === null` (**Todos os setores**), adiciona o item a **todos os 6 setores** (`DELIVERY_GROUP_VALUES`).
