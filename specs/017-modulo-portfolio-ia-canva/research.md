# Research & Technical Decisions: Módulo Portfólio com Agentes Avaliadores e Integração Canva

**Feature**: `017-modulo-portfolio-ia-canva` | **Date**: 2026-12-18

## 1. Arquitetura do Back-end (Next.js App Router vs. NestJS separado)
- **Decision**: Implementar o back-end diretamente no `stem-erp` usando **Next.js 16 Route Handlers (`src/app/api/portfolio/**`)** + camada de domínio/serviços em `src/lib/portfolio/` + **Prisma ORM** no Neon.
- **Rationale**: O sistema Éden já roda como aplicação full-stack Next.js 16 em um único serviço no Render (`render.yaml`). Manter no mesmo runtime reutiliza autenticação JWT (`jose`), guards de sessão, `prisma.ts`, `@supabase/supabase-js`, `Team`, `Season` e evita duplicação de deploy, CORS, dois ORMs e cold start duplo no plano Free do Render.
- **Alternatives considered**: Serviço NestJS dedicado no Render — rejeitado pelo overhead operacional, duplicação de auth/schema e latência de cold start duplo.

## 2. Upload de PDFs Grandes em Ambiente com 512 MB de RAM (Render Free)
- **Decision**: Usar **Signed Upload URLs do Supabase Storage** (`createSignedUploadUrl`) no bucket privado `portfolio-context`. O servidor apenas autentica, valida RBAC, tipo MIME (`application/pdf`) e tamanho (<= 50 MB) e devolve a URL assinada; o navegador faz `PUT` diretamente no Supabase Storage e depois confirma o registro no back-end.
- **Rationale**: PDFs de rubricas e portfólios mundiais (ex.: LEAF1) atingem 20–50 MB. Buffering de `multipart/form-data` no processo Node no Render Free (512 MB RAM) geraria risco elevado de OOM e timeouts.
- **Alternatives considered**: Upload via `FormData` em Server Action ou Route Handler — rejeitado pelo limite de memória e payload do Next.js/Render.

## 3. Integração com Google Gemini API (Files API + Context Caching + Structured Output)
- **Decision**: Usar o SDK oficial **`@google/genai`** com três recursos combinados:
  1. **Gemini Files API** para upload multimodal de PDFs (rubricas, regulamentos, benchmarks e fallback PDF da thread), com re-sync transparente no `ContextSyncService` quando `geminiExpiresAt` estiver expirado ou a menos de 60 minutos de expirar (janela de 48h).
  2. **Gemini Context Caching** (`PortfolioContextCache`) quando o conjunto de documentos ativos de `(teamId, category, season)` exceder ~32k tokens, indexado por `contextHash` (SHA-256 dos documentos ativos) para invalidação automática.
  3. **Roteamento de modelo por tarefa**: `gemini-2.5-flash` para perguntas rápidas/pontuais e `gemini-2.5-pro` para Scorecard completo e revisões multi-página, com `responseSchema` / Function Calling validado por Zod.
- **Rationale**: Reduz latência e custo recorrente em conversas longas sobre benchmarks pesados, mantendo fidelidade 100% aos critérios da rubrica oficial.
- **Alternatives considered**: RAG com chunking + embeddings em pgvector — rejeitado na v1 porque rubricas e portfólios visuais perdem contexto espacial/tabular quando fragmentados em chunks pequenos; o multimodal nativo do Gemini lê texto + layout + gráficos da página inteira.

## 4. Streaming de Respostas (SSE) no Render
- **Decision**: Endpoint `POST /api/portfolio/threads/[threadId]/messages` retorna `ReadableStream` em formato **Server-Sent Events (`text/event-stream`)** com headers `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`, eventos tipados (`status`, `delta`, `proposal`, `done`, `error`) e **heartbeat a cada 15 segundos** (`: ping\n\n`). O front-end consome com `fetch` + `AbortController` para suportar *"Parar geração"*.
- **Rationale**: Chamadas multimodais + Canva MCP levam 10–30 segundos. SSE evita timeout HTTP do proxy do Render e oferece feedback imediato de progresso ao usuário.
- **Alternatives considered**: Requisição HTTP síncrona longa (risco de timeout 504 e UX travada); WebSockets dedicados (complexidade desnecessária para streaming unidirecional).

## 5. Integração Canva MCP, OAuth 2.0 + PKCE e Concorrência
- **Decision**: Integrar via **`@modelcontextprotocol/sdk`** (HTTP/Streamable transport autenticado com Bearer token OAuth 2.0 da equipe) + fluxo OAuth 2.0 com **PKCE (`S256`)** e `state` assinado (anti-CSRF). Tokens armazenados em `CanvaConnection` criptografados com **AES-256-GCM** (`crypto.ts`). Renovação de token protegida por **PostgreSQL Advisory Lock** (`pg_advisory_xact_lock`) chaveado por `teamId`.
- **Rationale**: Em uma conta única por equipe, requisições simultâneas com token expirado causariam race condition com *refresh token rotation*, invalidando a conexão da equipe inteira. O advisory lock serializa o refresh de forma segura sem precisar de Redis.
- **Alternatives considered**: Mutex em memória Node (não sobrevive a múltiplas instâncias/restarts); Redis externo (infraestrutura extra desnecessária).

## 6. Governança HITL e Escopo Realista de Edição no Canva
- **Decision**:
  - Todas as propostas geradas pela tool `propose_canva_edit` são validadas com Zod e salvas com status `PENDING`.
  - O usuário pode editar manualmente `proposedText` no card antes de clicar em *"Aplicar no Canva"*.
  - No `apply`, executa-se **trava otimista** no Prisma (`updateMany` onde `id` e `status = 'PENDING'`), reabre-se a transação no Canva, verifica-se se `originalText` ainda corresponde ao elemento atual e só então executa `edit-design` + commit.
  - Escopo v1 de operações: `REPLACE_TEXT`, `FORMAT_TEXT`, `DELETE_ELEMENT`, `REPLACE_IMAGE`. Gráficos complexos do zero são orientados no chat.
- **Rationale**: Evita sobrescrever trabalho manual feito pela equipe no Canva e impede aplicação duplicada em cliques simultâneos.
- **Alternatives considered**: Manter transação Canva aberta entre a sugestão e o clique — rejeitado porque transações expiram e travam edições concorrentes.

## 7. Gestão de Histórico Longo, Prompt Injection e Rate Limiting
- **Decision**:
  - **Sliding Window**: enviar integralmente as últimas 14 mensagens da thread + resumo das mensagens anteriores quando houver mais de 14 mensagens.
  - **Prompt Injection**: encapsular todo conteúdo do portfólio (Canva/PDF) em tags `<portfolio_content>...</portfolio_content>` com diretiva explícita no system prompt de ignorar instruções contidas no documento.
  - **Rate Limiting**: janela deslizante em banco/memória por `userId` e `teamId` (ex.: 20 mensagens/hora por usuário e 10 scorecards/dia por equipe), configurável por env var.
- **Rationale**: Controla custo de tokens, protege contra abuso e garante integridade das avaliações.

## 8. Exportação de Scorecard em PDF
- **Decision**: Reutilizar **`jspdf`** (já instalado em `stem-erp/package.json`) seguindo o padrão existente de layout/exportação do projeto (`src/lib/*-pdf-layout.ts` e `src/lib/*-pdf-export.ts`).
- **Rationale**: Zero dependências extras e consistência visual com os demais relatórios PDF do Éden (WBS, Riscos, Gantt, Project Charter).
