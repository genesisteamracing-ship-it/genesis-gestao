# Interface Contracts: Faltas Justificadas & Filtro Mensal de Presença

**Feature**: `010-presenca-faltas-justificadas`  
**Date**: 2026-11-30

## 1. Server Actions (`stem-erp/src/actions/attendance-actions.ts`)

### `upsertJustifiedAbsenceAction(input)`

Registra uma nova falta justificada ou atualiza o motivo de uma falta justificada existente para um aluno em uma data de treino.

**Input (Zod: `upsertJustifiedAbsenceSchema`)**:
```ts
{
  userId: string;   // obrigatório, non-empty
  date: string;     // obrigatório, YYYY-MM-DD válida
  notes?: string;   // opcional, trim, máx. 300 caracteres
}
```

**Autorização**:
- Exige usuário autenticado (`requireAuthUser`).
- Exige `canManageJustifiedAbsences(user) === true` (Gestor, Admin ou SuperAdmin). Caso contrário, retorna `{ success: false, error: "Apenas gestores e administradores podem registrar faltas justificadas." }`.
- Valida que `userId` pertence ao `activeTeam.id` e está ativo.
- Valida que a `date` corresponde a um dia de treino existente na equipe (ao menos 1 registro na data para a equipe) ou impede conflito quando o aluno já possui `status === "PRESENT"` nessa data (`{ success: false, error: "Este integrante já possui presença registrada nesta data." }`).

**Output**:
```ts
| { success: true; recordId: string }
| { success: false; error: string }
```

**Side Effects**:
- `revalidatePath("/presenca")`
- `revalidatePath("/office")`

---

### `removeJustifiedAbsenceAction(input)`

Remove uma falta justificada existente, retornando o aluno ao status derivado de falta injustificada (`ABSENT`) naquela data de treino.

**Input (Zod: `removeJustifiedAbsenceSchema`)**:
```ts
{
  userId: string;   // obrigatório, non-empty
  date: string;     // obrigatório, YYYY-MM-DD válida
}
```

**Autorização**:
- Exige usuário autenticado (`requireAuthUser`).
- Exige `canManageJustifiedAbsences(user) === true`.
- Só remove se existir registro para `(activeTeam.id, userId, date)` com `status === "JUSTIFIED_ABSENCE"`. Nunca apaga registros com `status === "PRESENT"`.

**Output**:
```ts
| { success: true }
| { success: false; error: string }
```

**Side Effects**:
- `revalidatePath("/presenca")`
- `revalidatePath("/office")`

## 2. Contrato de Componentes & Props Principais

### `TrainingAttendanceViewProps`
- Adiciona `canManageJustifiedAbsences?: boolean` (default `false`, injetado pelo Server Component `src/app/presenca/page.tsx`).
- Adiciona callbacks opcionais de override para testes determinísticos (`onUpsertJustifiedAbsenceOverride`, `onRemoveJustifiedAbsenceOverride`).

### `AttendanceChartsProps`
- `analytics: AttendanceAnalyticsDTO`
- `monthlyDailySeries: DailyAttendancePointDTO[]`
- `selectedMonth: string` (`YYYY-MM`)
- `availableMonths: AttendanceMonthOptionDTO[]`
- `onSelectedMonthChange: (month: string) => void`
- Garantias visuais:
  - Série `Presenças` → `var(--success)`
  - Série `Faltas Justificadas` → `var(--warning)`
  - Série `Faltas` → `var(--destructive)`
  - Seletor mensal sempre visível no cabeçalho do card **"Presenças e Faltas por Treino"**.

### `JustifiedAbsenceDialogProps`
- `open: boolean`
- `onOpenChange: (open: boolean) => void`
- `members: AttendanceTrackedMemberDTO[]`
- `trainingDates: string[]`
- `initialMemberId?: string`
- `initialDate?: string`
- `initialNotes?: string`
- `isEditing?: boolean`
- `isPending?: boolean`
- `onSubmit: (values: { userId: string; date: string; notes?: string }) => Promise<void>`
- `onRemove?: (values: { userId: string; date: string }) => Promise<void>`
