# Data Model: Presença nos Treinos — Faltas Justificadas e Filtro Mensal

**Feature**: `010-presenca-faltas-justificadas`  
**Date**: 2026-11-30

## 1. Alterações no Schema Prisma (`stem-erp/prisma/schema.prisma`)

### Novo Enum: `TrainingAttendanceStatus`

```prisma
enum TrainingAttendanceStatus {
  PRESENT
  JUSTIFIED_ABSENCE
}
```

### Extensão do Modelo: `TrainingAttendance`

| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | Identificador único do registro (existente) |
| `teamId` | `String` | FK → `Team.id`, `onDelete: Cascade` | Equipe proprietária do registro (multitenancy) |
| `userId` | `String` | FK → `User.id`, `onDelete: Cascade` | Integrante/aluno associado |
| `date` | `DateTime` | `@db.Date` (`YYYY-MM-DD`) | Data do treino |
| `status` | `TrainingAttendanceStatus` | `@default(PRESENT)` | **NOVO**: `PRESENT` ou `JUSTIFIED_ABSENCE` |
| `checkedAt` | `DateTime` | `@default(now())` | Horário do registro (presença ou lançamento) |
| `notes` | `String?` | Opcional, máx. 300 chars | Observação do treino ou motivo da falta justificada |
| `justifiedById` | `String?` | FK → `User.id`, `onDelete: SetNull` | **NOVO**: Usuário (Gestor/Admin/SuperAdmin) que registrou a justificativa |
| `justifiedAt` | `DateTime?` | Opcional | **NOVO**: Data/hora exata em que a falta foi justificada |
| `createdAt` | `DateTime` | `@default(now())` | Data de criação (existente) |

**Índices e Unicidade**:
- `@@unique([teamId, userId, date])` — garante unicidade por aluno/data/equipe (FR-005).
- `@@index([teamId, date])` e `@@index([userId, date])` — mantidos para consultas rápidas por período/mês.

**Relação inversa em `User`**:
- `justifiedAttendances TrainingAttendance[] @relation("JustifiedAttendances")`

## 2. Regras de Transição de Estado

Um integrante em uma data de treino válida (dia em que a equipe teve treino) pode estar em exatamente um dos 3 estados lógicos:

1. **`ABSENT` (Falta Injustificada — estado derivado)**: não existe linha em `TrainingAttendance` para `(teamId, userId, date)` em uma data onde há ao menos um treino registrado na equipe.
2. **`JUSTIFIED_ABSENCE` (Falta Justificada — persistido)**: existe linha em `TrainingAttendance` com `status = JUSTIFIED_ABSENCE`, `justifiedById` preenchido e `justifiedAt` preenchido.
3. **`PRESENT` (Presença — persistido)**: existe linha em `TrainingAttendance` com `status = PRESENT`, `justifiedById = null`, `justifiedAt = null`.

**Transições permitidas**:
- `ABSENT` → `JUSTIFIED_ABSENCE`: permitido apenas para Gestor/Admin/SuperAdmin (cria registro).
- `JUSTIFIED_ABSENCE` → `JUSTIFIED_ABSENCE` (edição de motivo): permitido apenas para Gestor/Admin/SuperAdmin (atualiza `notes`, `justifiedById`, `justifiedAt`).
- `JUSTIFIED_ABSENCE` → `ABSENT` (remoção de justificativa): permitido apenas para Gestor/Admin/SuperAdmin (deleta registro com `status = JUSTIFIED_ABSENCE`).
- `PRESENT` → `JUSTIFIED_ABSENCE`: **bloqueado** com erro claro informando que o integrante já possui presença registrada naquela data.
- `JUSTIFIED_ABSENCE` → `PRESENT` (caso o aluno registre presença no próprio dia do treino via `/office`): atualiza o registro existente para `status = PRESENT` e limpa `justifiedById` e `justifiedAt`.

## 3. DTOs Analíticos (`stem-erp/src/types/attendance.ts` e `office.ts`)

- `AttendanceStatus`: `"PRESENT" | "JUSTIFIED_ABSENCE" | "ABSENT"`
- `OfficeAttendanceDTO`: inclui `status: "PRESENT" | "JUSTIFIED_ABSENCE"`, `justifiedByName: string | null`, `justifiedAt: string | null`
- `TrainingAttendanceRecordDTO`: inclui `justifiedByName: string | null`, `justifiedAt: string | null`
- `MemberAttendanceSummaryDTO`: inclui `justifiedAbsencesCount: number`
- `DailyAttendancePointDTO`: inclui `justifiedAbsences: number`
- `SectorAttendanceSummaryDTO`: inclui `justifiedAbsences: number`
- `AttendanceAnalyticsDTO`: inclui `totalJustifiedAbsences: number` e `latestTrainingJustifiedAbsences: number`
- `AttendanceMonthOptionDTO`: `{ value: string; label: string }` (ex.: `{ value: "2026-11", label: "Novembro / 2026" }`)
