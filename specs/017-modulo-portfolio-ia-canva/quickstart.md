# Quickstart & Validation Guide: Módulo Portfólio (`017-modulo-portfolio-ia-canva`)

Este guia descreve como configurar, executar e validar de ponta a ponta o **Módulo Portfólio** no `stem-erp`.

## 1. Pré-requisitos & Variáveis de Ambiente

Adicionar ao `stem-erp/.env.local` (e espelhar em `render.yaml` na produção):

```bash
# Google Gemini API
GEMINI_API_KEY="sua-chave-gemini"

# Supabase Storage (bucket privado 'portfolio-context')
SUPABASE_URL="https://seu-projeto.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="sua-service-role-key"
SUPABASE_PORTFOLIO_BUCKET="portfolio-context"

# Canva OAuth 2.0 + MCP
CANVA_CLIENT_ID="seu-client-id"
CANVA_CLIENT_SECRET="seu-client-secret"
CANVA_REDIRECT_URI="http://localhost:3000/api/portfolio/canva/callback"
CANVA_TOKEN_ENCRYPTION_KEY="64-caracteres-hex-aleatorios-32-bytes"
```

Criar o bucket privado `portfolio-context` no Supabase Storage (acesso público desabilitado; uploads exclusivamente via Signed Upload URLs geradas no servidor).

## 2. Sincronização Segura do Banco (Neon + Prisma)

Executar a partir de `stem-erp/`:

```bash
npm run db:backup
npm run db:safe-push
npx prisma generate
```

> Nunca utilizar `--force-reset` ou `--accept-data-loss`.

## 3. Instalação de Dependências

Executar em `stem-erp/`:

```bash
npm install @google/genai @modelcontextprotocol/sdk
```

## 4. Cenários de Validação Ponta a Ponta

### Cenário A — Gestão de Contexto (US1)
1. Autenticar como `TEAM_COACH` ou `SUPER_ADMIN` e acessar `/portfolio/contexto`.
2. Cadastrar uma rubrica PDF em `ENTERPRISE` para a temporada ativa (verificar upload direto via Signed URL).
3. Validar que a tabela exibe 10 itens por página com os 4 controles de navegação e menu de engrenagem (`Settings`).
4. Alternar o switch de ativação e verificar que o cache da categoria é invalidado.
5. Autenticar como `AUDITOR` e confirmar bloqueio de cadastro/edição/exclusão.

### Cenário B — Chat Assistido com Fallback PDF & Versionamento (US2)
1. Autenticar como `TEAM_LEAD`, acessar `/portfolio`, clicar em *"Nova Análise"*, selecionar `ENTERPRISE` e enviar um PDF.
2. Enviar uma pergunta usando um Quick Prompt e validar streaming SSE progressivo + botão *"Parar geração"*.
3. Subir uma versão `v2` do PDF na mesma thread e confirmar que o histórico é preservado e o badge muda para `v2`.
4. Autenticar com outro usuário da mesma equipe e confirmar visibilidade da thread; autenticar com usuário de outra equipe e confirmar erro `403`/`404`.

### Cenário C — Scorecard Estruturado & Exportação PDF (US3)
1. Dentro da thread, acionar *"Gerar Scorecard"*.
2. Confirmar exibição da nota total, critérios com páginas de evidência e plano de ação priorizado.
3. Clicar em *"Exportar PDF"* e validar download do arquivo formatado.

### Cenário D — Canva OAuth, Leitura e HITL (US4 & US5)
1. Como `TEAM_COACH`, conectar a conta Canva da equipe em `/portfolio` (verificar token salvo criptografado em `CanvaConnection`).
2. Criar thread selecionando um design do Canva, escolher páginas no seletor visual de miniaturas e pedir melhoria de texto.
3. No card `CanvaEditProposalCard`, ajustar uma palavra no texto proposto e clicar em *"Aplicar no Canva"*.
4. Confirmar status `APPLIED` com autor/data. Em seguida, simular texto alterado manualmente no Canva em uma segunda proposta e confirmar resposta `409 Conflict` com status `FAILED` (sem sobrescrita).

## 5. Quality Gates Obrigatórios

Executar em `stem-erp/`:

```bash
npx tsc --noEmit
npm run lint
npm test
npx playwright test e2e/portfolio.spec.ts
```
