# Contracts: Módulo de Engenharia — Rodas & Upload

**Feature**: `015-modulo-engenharia-rodas` | **Date**: 2026-12-07

## 1. Upload de Imagem — Route Handler (`POST /api/engenharia/upload`)

### Request
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Auth**: Cookie de sessão JWT válido (`getSession()`). Perfis `AUDITOR` recebem `403 Forbidden`.
- **Form Fields**:
  - `file`: `File` (obrigatório; MIME permitido: `image/jpeg`, `image/png`, `image/webp`; tamanho máximo: `5 * 1024 * 1024` bytes)
  - `category`: `"wheels"` (extensível no futuro para `"bodies" | "wings" | "cars"`)

### Responses
- `201 Created`:
  ```json
  {
    "imageUrl": "https://<project>.supabase.co/storage/v1/object/public/engineering-assets/<teamId>/wheels/<uuid>.webp",
    "imagePath": "<teamId>/wheels/<uuid>.webp"
  }
  ```
- `400 Bad Request`: Arquivo ausente, formato inválido ou maior que 5 MB.
- `401 Unauthorized`: Sessão ausente/inválida.
- `403 Forbidden`: Usuário `AUDITOR` ou sem `teamId` associado.
- `502 Bad Gateway` / `500 Internal Server Error`: Falha ao gravar no bucket externo (mensagem amigável em português sem vazar credenciais).

---

## 2. Server Actions — `stem-erp/src/actions/engineering-wheels.ts`

Todas as actions retornam o envelope tipado padrão:
```ts
type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
```

### `getEngineeringWheelsAction()`
- **Auth**: Qualquer usuário autenticado com `teamId` (incluindo `AUDITOR`).
- **Behavior**: Retorna todas as `EngineeringWheel` do `teamId` do usuário (ordenadas por `createdAt desc`) incluindo suas `readings` ordenadas por `timeSeconds asc`.
- **Output**: `ActionResult<EngineeringWheelDTO[]>`.

### `createEngineeringWheelAction(input)`
- **Auth**: Bloqueia `AUDITOR` (`403` lógico via `success: false`).
- **Input**: Validado via `createEngineeringWheelSchema` (Zod) — `name`, `weightGrams`, `diameterMm`, `notes?`, `imageUrl`, `imagePath`, `readings[]`.
- **Behavior**:
  1. Valida que `imagePath` pertence ao prefixo `{teamId}/wheels/`.
  2. Verifica unicidade de `normalizedName` no `teamId`.
  3. Calcula `peakRpm`, `decayRateRpmPerSec` e `spinDurationSec` com `calculateWheelMetrics`.
  4. Persiste `EngineeringWheel` + `readings` em transação Prisma e executa `revalidatePath("/engenharia/rodas")`.
- **Output**: `ActionResult<EngineeringWheelDTO>`.

### `updateEngineeringWheelAction(wheelId, input)`
- **Auth**: Bloqueia `AUDITOR` e garante que `wheel.teamId === session.teamId`.
- **Behavior**:
  1. Valida input via Zod e unicidade de `normalizedName` (ignorando o próprio `wheelId`).
  2. Recalcula métricas a partir das `readings`.
  3. Atualiza `EngineeringWheel` e substitui `readings` em transação Prisma (`deleteMany` + `createMany` das leituras daquela roda).
  4. Se `imagePath` foi alterado, remove o arquivo anterior do bucket Supabase em best-effort (logando erro sem reverter o update já salvo).
  5. `revalidatePath("/engenharia/rodas")`.
- **Output**: `ActionResult<EngineeringWheelDTO>`.

### `deleteEngineeringWheelAction(wheelId)`
- **Auth**: Bloqueia `AUDITOR` e garante que `wheel.teamId === session.teamId`.
- **Behavior**:
  1. Busca `imagePath` da roda.
  2. Exclui a roda no Prisma (leituras removidas em cascata).
  3. Remove a foto no bucket Supabase em best-effort (não bloqueia a exclusão se o arquivo já não existir).
  4. `revalidatePath("/engenharia/rodas")`.
- **Output**: `ActionResult<{ id: string }>`.
