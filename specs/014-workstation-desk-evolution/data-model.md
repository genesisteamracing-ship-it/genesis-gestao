# Data Model: Evolução Visual da Bancada em 7 Níveis por Marcos do Setor

**Feature**: `014-workstation-desk-evolution`
**Date**: 2026-12-01

## 1. Modelos de Banco de Dados (Prisma)

> **Guardrail (Regra 12)**: Executar `npm run db:backup` antes de alterar `stem-erp/prisma/schema.prisma` e sincronizar exclusivamente via `npm run db:safe-push`. Todas as alterações são estritamente aditivas.

### 1.1 `RecurringSectorMilestone` (Novo Modelo Global do SuperAdmin)
Catálogo global de marcos recorrentes por setor que aparecem no Gantt de todas as temporadas.

| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `deliveryGroup` | `DeliveryGroup` | Obrigatório | Setor ao qual o marco pertence (`ENGINEERING_CAD`, `MANUFACTURING_CNC`, `PIT_DISPLAY`, `MARKETING_SPONSOR`, `PROJECT_MANAGEMENT`, `SOCIAL_PROJECT`) |
| `title` | `String` | Obrigatório (3..120 chars) | Título do marco recorrente |
| `description` | `String?` | Opcional (até 500 chars) | Descrição objetiva do marco |
| `defaultCriteria` | `Json` | `@default("[]")` | Lista de títulos de critérios de aceitação padrão (`string[]`) |
| `isActive` | `Boolean` | `@default(true)` | Se ativo, sincroniza automaticamente no Gantt das temporadas |
| `sortOrder` | `Int` | `@default(0)` | Ordem de exibição dentro do setor |
| `createdById` | `String?` | FK opcional → `User.id` (`onDelete: SetNull`) | SuperAdmin que cadastrou |
| `createdAt` | `DateTime` | `@default(now())` | Data de criação |
| `updatedAt` | `DateTime` | `@updatedAt` | Última atualização |
| `ganttMilestones` | `GanttMilestone[]` | Relação 1:N | Instâncias do marco sincronizadas nos Gantts das equipes |

**Índices**:
- `@@index([deliveryGroup, isActive, sortOrder])`

### 1.2 Extensão Aditiva em `GanttMilestone`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `recurringMilestoneId` | `String?` | FK opcional → `RecurringSectorMilestone.id` (`onDelete: SetNull`) | Vínculo ao marco recorrente de origem |
| `deliveryGroup` | `DeliveryGroup?` | Opcional | Setor associado ao marco (preenchido automaticamente quando originado de marco recorrente) |

**Índices**:
- `@@index([teamId, recurringMilestoneId])`

### 1.3 Extensão Aditiva em `UserAvatarConfig`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `deskLevel` | `Int?` | Opcional (`1..7` ou `null`) | Nível de bancada escolhido pelo integrante/SuperAdmin; `null` = automático (maior nível desbloqueado) |

---

## 2. Tipos de Domínio e DTOs (TypeScript + Zod)

### 2.1 Tipos de Bancada (`stem-erp/src/types/office.ts`)
```ts
export type WorkstationDeskLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface WorkstationDeskTierInfo {
  level: WorkstationDeskLevel;
  title: string;
  requiredMilestones: number; // 0 para Nv.1, 1 para Nv.2 ... 6 para Nv.7
  summary: string;
}

export interface SectorMilestoneProgressItemDTO {
  recurringMilestoneId: string;
  title: string;
  deliveryGroup: DeliveryGroup;
  isCompleted: boolean;
}

export interface DeskEvolutionProgressDTO {
  unlockedLevel: WorkstationDeskLevel;
  effectiveLevel: WorkstationDeskLevel;
  preferredLevel: WorkstationDeskLevel | null;
  currentTitle: string;
  completedMilestonesCount: number;
  totalConfiguredMilestones: number;
  isSuperAdminOverride: boolean;
  sectorMilestones: SectorMilestoneProgressItemDTO[];
}
```

### 2.2 Extensões em `AvatarCustomizationDTO`, `OfficeMemberDTO` e `OfficeSnapshotDTO`
- `AvatarCustomizationDTO`:
  - `deskLevel?: WorkstationDeskLevel | null`
- `OfficeMemberDTO`:
  - `deskLevel?: WorkstationDeskLevel` (nível efetivo renderizado no mapa, 1..7)
  - `deskTitle?: string` (título canônico: `"Calouro"` .. `"Mestre Gênesis"`)
- `OfficeSnapshotDTO`:
  - `currentUserDeskProgress?: DeskEvolutionProgressDTO | null`

### 2.3 DTO de Gestão de Marcos Recorrentes (`stem-erp/src/types/recurring-milestones.ts`)
```ts
export interface RecurringSectorMilestoneDTO {
  id: string;
  deliveryGroup: DeliveryGroup;
  title: string;
  description: string | null;
  defaultCriteria: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
```

---

## 3. Regras de Validação (Zod)

1. `createRecurringMilestoneSchema` / `updateRecurringMilestoneSchema`:
   - `deliveryGroup`: enum válido de `DeliveryGroup`.
   - `title`: string `trim().min(3).max(120)`.
   - `description`: string opcional `trim().max(500).nullable()`.
   - `defaultCriteria`: array de strings não vazias (até 10 critérios, cada um com 2..120 chars; se vazio, cria 1 critério padrão com o próprio título do marco ao sincronizar no Gantt).
   - `isActive`: boolean.
2. `saveAvatarConfigSchema`:
   - `deskLevel`: `z.number().int().min(1).max(7).nullable().optional()`.
   - Validação server-side: se `deskLevel != null` e `user.role !== "SUPER_ADMIN"`, exigir `deskLevel <= unlockedLevel`; caso contrário rejeitar com erro claro.
3. Zero compra de bancada: `purchaseWardrobeItemSchema` aceita exclusivamente itens raros de vestuário (`racing_helmet`, `pilot_suit`), jamais bancadas.
