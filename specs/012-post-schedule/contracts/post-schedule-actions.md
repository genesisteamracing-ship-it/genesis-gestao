# Interface Contracts: Post Schedule Server Actions & DTOs

**Feature**: `012-post-schedule` | **Date**: 2026-11-30

Todas as mutações seguem o contrato padrão do projeto (`ActionResponse<T>`):

```ts
export interface ActionResponse<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
  fieldErrors?: Record<string, string[] | undefined>;
}
```

---

## 1. Server Actions do Módulo (`stem-erp/src/actions/post-schedule-actions.ts`)

### `getPostScheduleDataAction(input: { year: number; month?: number })`
- **Acesso**: Usuário autenticado com `canAccessPostSchedule === true` (ou `SUPER_ADMIN`).
- **Comportamento**:
  - Resolve `teamId` ativo e `activeSeason` (`team.season ?? String(year)`).
  - Retorna:
    - `season: string`
    - `posts: ScheduledPostDTO[]` (todos os posts da equipe na temporada ativa)
    - `customHolidays: CustomHolidayDTO[]` (datas personalizadas da equipe)
    - `birthdays: MemberBirthdayDTO[]` (membros ativos da equipe com `role !== "SUPER_ADMIN"` e `birthDate !== null`, projetados para `year`)
    - `nationalHolidays: NationalHolidayDTO[]` (feriados nacionais brasileiros de `year`)
    - `members: PostScheduleMemberOptionDTO[]` (membros ativos da equipe para o seletor de responsável)
    - `canWrite: boolean` (`role !== "AUDITOR"`)

### `createScheduledPostAction(rawData: CreateScheduledPostInput)`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Validação (Zod)**:
  - `title`: string, 2..140 chars
  - `scheduledDate`: string `YYYY-MM-DD` válida
  - `scheduledTime`: string opcional `^([01]\d|2[0-3]):[0-5]\d$` ou vazio
  - `channel`: `PostChannel`
  - `format`: `PostFormat`
  - `status`: `PostStatus`
  - `assigneeId`: string opcional (se informado, valida pertencimento ao mesmo `teamId`)
  - `description`: string opcional (até 4000 chars)
  - `referenceUrl`: URL válida opcional (http/https) ou vazio
- **Efeito**: Persiste `ScheduledPost` com `teamId` e `season` ativa, chama `revalidatePath("/post-schedule")` e retorna `ActionResponse<ScheduledPostDTO>`.

### `updateScheduledPostAction(rawData: UpdateScheduledPostInput)`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Validação**: `id` obrigatório + mesmos campos de `createScheduledPostAction`; verifica pertencimento ao `teamId` ativo.
- **Efeito**: Atualiza registro, chama `revalidatePath("/post-schedule")` e retorna `ActionResponse<ScheduledPostDTO>`.

### `deleteScheduledPostAction(rawData: { id: string })`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Efeito**: Remove registro garantindo filtro por `{ id, teamId }`, chama `revalidatePath("/post-schedule")`.

### `createCustomHolidayAction(rawData: CreateCustomHolidayInput)`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Validação**:
  - `name`: string, 2..100 chars
  - `date`: string `YYYY-MM-DD` válida
  - `isRecurring`: boolean (default `true`)
  - `notes`: string opcional (até 500 chars)
- **Efeito**: Persiste `CustomHoliday` vinculado ao `teamId` ativo e chama `revalidatePath("/post-schedule")`.

### `updateCustomHolidayAction(rawData: UpdateCustomHolidayInput)`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Efeito**: Atualiza `CustomHoliday` garantindo `{ id, teamId }` e chama `revalidatePath("/post-schedule")`.

### `deleteCustomHolidayAction(rawData: { id: string })`
- **Acesso**: Autenticado + acesso ao módulo + `role !== "AUDITOR"`.
- **Efeito**: Remove `CustomHoliday` garantindo `{ id, teamId }` e chama `revalidatePath("/post-schedule")`.

---

## 2. Extensão de Contratos de Usuários e Permissões (`auth-actions.ts`)

### `createMemberAction` / `createMemberSchema`
- Novo campo `birthDate?: string | null` (`YYYY-MM-DD`).
- Regra Zod (`superRefine`):
  - Se `role !== "SUPER_ADMIN"` e `!birthDate`: erro no campo `birthDate` ("Informe a data de aniversário do membro.").
  - Se `birthDate` informada: deve ser data válida e `<= hoje`.
  - Se `role === "SUPER_ADMIN"`: campo descartado e salvo como `null`.

### `updateMemberAccessAction` / `updateMemberAccessSchema`
- Novo campo `birthDate?: string | null` (`YYYY-MM-DD`).
- Regra Zod (`superRefine`): mesma regra obrigatória para `role !== "SUPER_ADMIN"` (exigindo preenchimento inclusive ao editar contas legadas) e `null` para `role === "SUPER_ADMIN"`.

### `toggleUserModulePermissionAction` & `updateAllUserPermissionsAction`
- Aceita `"postSchedule"` como módulo válido, mapeado para `User.canAccessPostSchedule`.
- `TeamMemberDTO` passa a incluir `birthDate: string | null`.
