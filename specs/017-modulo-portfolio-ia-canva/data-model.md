# Data Model: Módulo Portfólio com Agentes Avaliadores e Integração Canva

**Feature**: `017-modulo-portfolio-ia-canva` | **Date**: 2026-12-18

> [!IMPORTANT]
> **Guardrail de Banco de Dados**: Antes de aplicar qualquer alteração em `stem-erp/prisma/schema.prisma`, executar obrigatoriamente `npm run db:backup` e aplicar via `npm run db:safe-push`.

## 1. Enums Prisma

```prisma
enum PortfolioCategory {
  PROJECT_MANAGEMENT // Gestão de Projetos (PMIEF / PMBOK)
  ENTERPRISE         // Empreendimento, Marketing, Patrocínio & Pit Display
  ENGINEERING        // Engenharia, CAD, CFD, Manufatura & Scrutineering
  SOCIAL_PROJECT     // Projeto Social, ODS & Impacto
}

enum ContextDocType {
  RUBRIC      // Rubrica / Scorecard oficial
  BENCHMARK   // Portfólio mundial de referência (ex.: LEAF1)
  REGULATION  // Regulamento técnico / esportivo
  TEMPLATE    // Modelo estrutural / guia
}

enum PortfolioSourceType {
  CANVA
  PDF_UPLOAD
}

enum PortfolioThreadStatus {
  ACTIVE
  ARCHIVED
}

enum PortfolioMessageRole {
  USER
  ASSISTANT
  SYSTEM
}

enum CanvaEditOperationType {
  REPLACE_TEXT
  FORMAT_TEXT
  DELETE_ELEMENT
  REPLACE_IMAGE
}

enum EditProposalStatus {
  PENDING
  APPLIED
  REJECTED
  FAILED
}
```

---

## 2. Entidades (Models Prisma)

### 2.1 `CanvaConnection`
Conexão OAuth 2.0 exclusiva por equipe (1:1 com `Team`).

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String` | `@unique`, FK `Team(id)` `onDelete: Cascade` |
| `accessTokenEncrypted` | `String` | Obrigatório, formato `iv:authTag:ciphertext` (AES-256-GCM) |
| `refreshTokenEncrypted` | `String` | Obrigatório, formato `iv:authTag:ciphertext` (AES-256-GCM) |
| `expiresAt` | `DateTime` | Obrigatório |
| `scopes` | `String` | Obrigatório, lista de escopos separados por espaço |
| `canvaAccountLabel` | `String?` | Opcional, nome/identificador amigável da conta conectada |
| `connectedByUserId` | `String` | FK `User(id)` `onDelete: Restrict` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |

### 2.2 `PortfolioContextDocument`
Documentos de referência (rubricas, regulamentos, benchmarks) por disciplina e temporada.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String?` | Nullable (`null` = documento global gerenciado por `SUPER_ADMIN`), FK `Team(id)` `onDelete: Cascade` |
| `category` | `PortfolioCategory` | Obrigatório |
| `docType` | `ContextDocType` | Obrigatório |
| `title` | `String` | Obrigatório, 3–140 caracteres |
| `season` | `String` | Obrigatório, formato `"YYYY/YYYY"` (ex.: `"2026/2027"`) |
| `storagePath` | `String` | `@unique`, caminho no bucket `portfolio-context` |
| `mimeType` | `String` | Obrigatório, `"application/pdf"` |
| `fileSizeBytes` | `Int` | Obrigatório, `1 <= fileSizeBytes <= 52428800` (50 MB) |
| `sha256Hash` | `String` | Obrigatório, 64 chars hex (para `contextHash`) |
| `isActive` | `Boolean` | `@default(true)` |
| `geminiFileUri` | `String?` | Nullable, URI na Gemini Files API |
| `geminiFileName` | `String?` | Nullable, resource name `files/...` |
| `geminiExpiresAt` | `DateTime?` | Nullable, expiração de 48h na Gemini Files API |
| `uploadedByUserId` | `String` | FK `User(id)` `onDelete: Restrict` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |

**Índices**: `@@index([teamId, category, season, isActive])`, `@@index([category, isActive])`.

### 2.3 `PortfolioContextCache`
Controle de Gemini Context Caching por equipe, disciplina e temporada.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String` | FK `Team(id)` `onDelete: Cascade` |
| `category` | `PortfolioCategory` | Obrigatório |
| `season` | `String` | Obrigatório |
| `contextHash` | `String` | SHA-256 ordenado dos `id:sha256Hash` dos docs ativos |
| `geminiCacheName` | `String` | Resource name `cachedContents/...` |
| `modelName` | `String` | Nome exato do modelo vinculado ao cache |
| `tokenCount` | `Int` | Total de tokens cacheados |
| `expiresAt` | `DateTime` | Expiração do cache no Gemini |
| `updatedAt` | `DateTime` | `@updatedAt` |

**Unique**: `@@unique([teamId, category, season])`.

### 2.4 `PortfolioThread`
Conversa compartilhada da equipe vinculada a um portfólio + agente especialista.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String` | FK `Team(id)` `onDelete: Cascade` |
| `season` | `String` | Obrigatório |
| `title` | `String` | Obrigatório, 3–140 caracteres |
| `category` | `PortfolioCategory` | Obrigatório (seleção manual obrigatória) |
| `sourceType` | `PortfolioSourceType` | Obrigatório (`CANVA` ou `PDF_UPLOAD`) |
| `status` | `PortfolioThreadStatus` | `@default(ACTIVE)` |
| `canvaDesignId` | `String?` | Obrigatório se `sourceType = CANVA` |
| `canvaDesignTitle` | `String?` | Nullable |
| `canvaDesignUrl` | `String?` | Nullable |
| `lastCanvaSyncedAt` | `DateTime?` | Nullable |
| `canvaSnapshotJson` | `Json?` | Snapshot estruturado de páginas/textos/miniaturas |
| `fallbackPdfStoragePath` | `String?` | Obrigatório se `sourceType = PDF_UPLOAD` |
| `fallbackPdfVersion` | `Int` | `@default(1)` |
| `fallbackPdfGeminiUri` | `String?` | Nullable |
| `fallbackPdfGeminiExpiresAt` | `DateTime?` | Nullable |
| `conversationSummary` | `String?` | Resumo incremental para sliding window (>14 mensagens) |
| `createdByUserId` | `String` | FK `User(id)` `onDelete: Restrict` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |

**Índices**: `@@index([teamId, season, status])`, `@@index([teamId, category])`.

### 2.5 `PortfolioMessage`
Histórico de mensagens dentro de uma `PortfolioThread`.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `threadId` | `String` | FK `PortfolioThread(id)` `onDelete: Cascade` |
| `role` | `PortfolioMessageRole` | Obrigatório (`USER`, `ASSISTANT`, `SYSTEM`) |
| `content` | `String` | Obrigatório, 1–30000 caracteres |
| `referencedPages` | `Int[]` | `@default([])`, páginas >= 1 |
| `authorUserId` | `String?` | Nullable (preenchido para `USER`), FK `User(id)` `onDelete: SetNull` |
| `modelUsed` | `String?` | Nullable (preenchido para `ASSISTANT`) |
| `tokenUsage` | `Json?` | `{ promptTokens, outputTokens, cachedTokens, totalTokens }` |
| `latencyMs` | `Int?` | Nullable |
| `createdAt` | `DateTime` | `@default(now())` |

**Índices**: `@@index([threadId, createdAt])`.

### 2.6 `PortfolioEvaluation`
Scorecard estruturado vinculado a uma thread para acompanhar evolução de pontuação.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String` | FK `Team(id)` `onDelete: Cascade` |
| `threadId` | `String` | FK `PortfolioThread(id)` `onDelete: Cascade` |
| `messageId` | `String?` | Nullable, FK `PortfolioMessage(id)` `onDelete: SetNull` |
| `category` | `PortfolioCategory` | Obrigatório |
| `portfolioVersionLabel` | `String` | Ex.: `"PDF v2"` ou `"Canva sync 18/12 14:30"` |
| `totalScore` | `Float` | `>= 0` |
| `maxScore` | `Float` | `> 0` |
| `criteriaBreakdown` | `Json` | Array Zod: `{ code, title, score, maxScore, evidencePages: number[], strengths: string[], gaps: string[] }[]` |
| `priorityActions` | `Json` | Array Zod: `{ priority: "HIGH" | "MEDIUM" | "LOW", page?: number, action: string, expectedGain: string }[]` |
| `createdByUserId` | `String` | FK `User(id)` `onDelete: Restrict` |
| `createdAt` | `DateTime` | `@default(now())` |

**Índices**: `@@index([teamId, threadId, createdAt])`.

### 2.7 `CanvaEditProposal`
Propostas de edição HITL no Canva com trilha de auditoria.

| Campo | Tipo Prisma | Constraints & Validação |
| :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` |
| `teamId` | `String` | FK `Team(id)` `onDelete: Cascade` |
| `threadId` | `String` | FK `PortfolioThread(id)` `onDelete: Cascade` |
| `messageId` | `String` | FK `PortfolioMessage(id)` `onDelete: Cascade` |
| `canvaDesignId` | `String` | Obrigatório |
| `pageIndex` | `Int` | `>= 1` |
| `elementId` | `String` | Obrigatório |
| `operationType` | `CanvaEditOperationType` | Obrigatório |
| `originalText` | `String` | Texto capturado no momento da sugestão |
| `proposedText` | `String` | Texto sugerido (pode ser ajustado no `apply`) |
| `payload` | `Json?` | Metadados adicionais por operação (ex.: formatação) |
| `reason` | `String` | Justificativa técnica baseada na rubrica |
| `status` | `EditProposalStatus` | `@default(PENDING)` |
| `appliedByUserId` | `String?` | Nullable, FK `User(id)` `onDelete: SetNull` |
| `appliedAt` | `DateTime?` | Nullable |
| `errorMessage` | `String?` | Nullable (ex.: conflito de texto alterado no Canva) |
| `createdAt` | `DateTime` | `@default(now())` |

**Índices**: `@@index([teamId, threadId, status])`.

---

## 3. Transições de Estado

### `CanvaEditProposal.status`
```text
PENDING ──(usuário aprova + texto confere + commit OK)──▶ APPLIED
PENDING ──(usuário descarta)────────────────────────────▶ REJECTED
PENDING ──(conflito de texto / erro MCP no commit)──────▶ FAILED
```
*Estados `APPLIED`, `REJECTED` e `FAILED` são terminais.*

### `PortfolioThread.status`
```text
ACTIVE ──(ADMIN / COACH arquiva)──▶ ARCHIVED
ARCHIVED ──(ADMIN / COACH reativa)──▶ ACTIVE
```
