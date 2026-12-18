# API & Interface Contracts: Módulo Portfólio (`017-modulo-portfolio-ia-canva`)

**Base Path**: `/api/portfolio` | **Auth**: Cookie de sessão JWT (`jose`) obrigatório em todas as rotas.

---

## 1. Gestão de Documentos de Contexto (`/api/portfolio/context`)

### `POST /api/portfolio/context/upload-url`
Gera Signed Upload URL no bucket privado `portfolio-context` (Supabase Storage).
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`
- **Request Body (Zod)**:
  ```json
  {
    "fileName": "rubrica-enterprise-2026.pdf",
    "mimeType": "application/pdf",
    "fileSizeBytes": 4210500,
    "category": "ENTERPRISE",
    "isGlobal": false
  }
  ```
- **Validações**: `mimeType === "application/pdf"`, `1 <= fileSizeBytes <= 52428800` (50 MB), `isGlobal === true` permitido apenas para `SUPER_ADMIN`.
- **Response `200`**:
  ```json
  {
    "uploadUrl": "https://...supabase.co/storage/v1/upload/sign/...",
    "token": "...",
    "storagePath": "team_abc/ENTERPRISE/uuid.pdf"
  }
  ```

### `POST /api/portfolio/context`
Registra metadados do documento após upload concluído no Supabase Storage e invalida `PortfolioContextCache` da categoria.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`
- **Request Body (Zod)**:
  ```json
  {
    "title": "Rubrica Enterprise World Finals 2026",
    "category": "ENTERPRISE",
    "docType": "RUBRIC",
    "season": "2026/2027",
    "storagePath": "team_abc/ENTERPRISE/uuid.pdf",
    "mimeType": "application/pdf",
    "fileSizeBytes": 4210500,
    "sha256Hash": "64-hex-chars",
    "isGlobal": false
  }
  ```
- **Response `201`**: `{ "document": PortfolioContextDocumentDTO }`

### `GET /api/portfolio/context`
Lista documentos visíveis à equipe (globais + `teamId` da sessão).
- **RBAC**: Todos os perfis autenticados (incluindo `AUDITOR` em leitura).
- **Query Params**: `category?`, `docType?`, `season?`, `isActive?`, `search?`, `page` (default `1`, `pageSize` fixo em `10`).
- **Response `200`**: `{ "items": PortfolioContextDocumentDTO[], "total": 24, "page": 1, "pageSize": 10 }`

### `PATCH /api/portfolio/context/[docId]` & `DELETE /api/portfolio/context/[docId]`
Alterna `isActive` (ou edita título/temporada) ou exclui documento (e remove arquivo do Supabase Storage). Invalida `PortfolioContextCache`.
- **RBAC**: `SUPER_ADMIN` (qualquer doc) ou `TEAM_COACH` (apenas docs da sua `teamId`; nunca docs globais).

---

## 2. Integração Canva OAuth & Leitura (`/api/portfolio/canva`)

### `GET /api/portfolio/canva/auth`
Inicia fluxo OAuth 2.0 + PKCE (`S256`) gravando o payload `{ state, codeVerifier, teamId, userId }` em cookie `httpOnly` cifrado com AES-256-GCM (TTL de 10 minutos, `SameSite=Lax`) e redireciona para autorização Canva.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`

### `GET /api/portfolio/canva/callback`
Lê e limpa o cookie `httpOnly`, valida `state` e `teamId`/`userId` da sessão, troca `code` + `codeVerifier` por tokens, criptografa com AES-256-GCM e faz `upsert` em `CanvaConnection` da `teamId`. Redireciona para `/portfolio?canva=connected`.

### `GET /api/portfolio/canva/status` & `DELETE /api/portfolio/canva/status`
- `GET` (Todos os perfis da equipe): `{ "connected": true, "canvaAccountLabel": "Equipe Gênesis", "expiresAt": "...", "connectedBy": "..." }`
- `DELETE` (`SUPER_ADMIN`, `TEAM_COACH`): revoga/remove `CanvaConnection` da equipe.

### `GET /api/portfolio/canva/designs`
Busca designs disponíveis na conta Canva conectada da equipe via `CanvaMcpService.searchDesigns`.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD`
- **Query Params**: `query?`
- **Response `200`**: `{ "designs": [{ "id": "DAF...", "title": "Portfolio Enterprise 2026", "url": "...", "thumbnailUrl": "...", "pageCount": 12 }] }`
- **Error `401 / CANVA_RECONNECT_REQUIRED`**: quando token foi revogado e não pôde ser renovado.

---

## 3. Threads, Chat SSE & Scorecards (`/api/portfolio/threads`)

### `POST /api/portfolio/threads/upload-url`
Gera Signed Upload URL no bucket privado `portfolio-context` para upload direto de PDF de portfólio (criação de thread ou nova versão `v2`/`v3`).
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD` *(bloqueado para `AUDITOR`)*.
- **Request Body (Zod)**:
  ```json
  {
    "fileName": "portfolio-enterprise-v1.pdf",
    "mimeType": "application/pdf",
    "fileSizeBytes": 12450000,
    "category": "ENTERPRISE"
  }
  ```
- **Validações**: `mimeType === "application/pdf"`, `1 <= fileSizeBytes <= 52428800` (50 MB).
- **Response `200`**: `{ "uploadUrl": "...", "token": "...", "storagePath": "threads/team_abc/ENTERPRISE/uuid.pdf" }`

### `GET /api/portfolio/threads`
Lista threads da equipe (paginação fixa de 10 itens).
- **RBAC**: Todos os perfis da equipe (incluindo `AUDITOR`).
- **Query Params**: `category?`, `season?`, `status?` (`ACTIVE | ARCHIVED`), `search?`, `page`.

### `POST /api/portfolio/threads`
Cria nova conversa vinculada a um agente (`category`) e origem (`CANVA` ou `PDF_UPLOAD`).
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD` *(bloqueado para `AUDITOR`)*.
- **Request Body (Zod)**:
  ```json
  {
    "title": "Revisão Enterprise Nacional",
    "category": "ENTERPRISE",
    "season": "2026/2027",
    "sourceType": "CANVA",
    "canvaDesignId": "DAF123",
    "canvaDesignTitle": "Enterprise 2026",
    "canvaDesignUrl": "https://www.canva.com/design/DAF123/edit"
  }
  ```
  *(Para `PDF_UPLOAD`, enviar `fallbackPdfStoragePath` previamente subido via `POST /api/portfolio/threads/upload-url`.)*

### `GET /api/portfolio/threads/[threadId]` & `PATCH /api/portfolio/threads/[threadId]`
- `GET`: retorna thread, mensagens, propostas HITL, scorecards, `contextStatus: { hasActiveRubric: boolean, activeDocsCount: number, missingDocTypes: ContextDocType[] }` e lista de páginas/miniaturas do snapshot Canva.
- `PATCH`:
  - Arquivar/reativar (`status`): `SUPER_ADMIN`, `TEAM_COACH`.
  - Atualizar versão do PDF (`fallbackPdfStoragePath`): `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD` (incrementa `fallbackPdfVersion`, limpa `fallbackPdfGeminiUri` antigo e grava mensagem `SYSTEM`).

### `POST /api/portfolio/threads/[threadId]/sync-canva`
Re-lê design no Canva, atualiza `canvaSnapshotJson` e `lastCanvaSyncedAt`.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD`.

### `POST /api/portfolio/threads/[threadId]/messages` *(SSE Streaming)*
Envia mensagem do usuário e transmite resposta do agente especialista.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD` *(bloqueado para `AUDITOR`)*.
- **Request Body (Zod)**:
  ```json
  {
    "content": "Revise a página 3 com foco na rubrica de patrocínio",
    "referencedPages": [3],
    "mode": "CHAT"
  }
  ```
- **Response Headers**: `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`.
- **Eventos SSE**:
  - `event: status` → `{ "stage": "SYNCING_CONTEXT" | "READING_CANVA" | "GENERATING", "label": "Consultando rubrica oficial..." }`
  - `event: delta` → `{ "text": "Na página 3..." }`
  - `event: proposal` → `{ "proposal": CanvaEditProposalDTO }`
  - `event: done` → `{ "message": PortfolioMessageDTO }`
  - `event: error` → `{ "code": "RATE_LIMITED" | "CANVA_RECONNECT_REQUIRED" | "AI_ERROR", "message": "..." }`
  - Heartbeat a cada 15s: `: ping\n\n`

### `POST /api/portfolio/threads/[threadId]/evaluations`
Gera e persiste um **Scorecard estruturado** validado com Zod (`gemini-2.5-pro`), sujeito a rate limiting por equipe/usuário.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD`.
- **Response `201`**: `{ "evaluation": PortfolioEvaluationDTO }`
- **Error `429 RATE_LIMITED`**: limite diário de scorecards da equipe excedido.

---

## 4. Propostas de Edição HITL (`/api/portfolio/edit-proposals`)

### `POST /api/portfolio/edit-proposals/[proposalId]/apply`
Aplica proposta pendente no Canva após validação de conflito e trava otimista.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD`.
- **Request Body (Zod)**:
  ```json
  {
    "editedProposedText": "Texto opcionalmente refinado pelo usuário antes de aplicar"
  }
  ```
- **Respostas**:
  - `200`: `{ "proposal": CanvaEditProposalDTO, "updatedThumbnailUrl": "..." }`
  - `409 Conflict` (`PROPOSAL_ALREADY_PROCESSED` ou `CANVA_TEXT_CONFLICT`): bloqueia sobrescrita sem alterar o Canva.

### `POST /api/portfolio/edit-proposals/[proposalId]/reject`
Marca proposta `PENDING` como `REJECTED`.
- **RBAC**: `SUPER_ADMIN`, `TEAM_COACH`, `FINANCE_MANAGER`, `TEAM_LEAD`.
- **Response `200`**: `{ "proposal": CanvaEditProposalDTO }`
