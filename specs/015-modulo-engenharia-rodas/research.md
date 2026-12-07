# Research: Módulo de Engenharia e Comparador de Rodas

**Feature**: `015-modulo-engenharia-rodas` | **Date**: 2026-12-07

## 1. Upload de Fotos para Supabase Storage (Bucket Público)

- **Decision**: Implementar upload autenticado via Next.js Route Handler dedicado (`POST /api/engenharia/upload`) usando `@supabase/supabase-js` exclusivamente no servidor (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ENGINEERING_BUCKET`).
- **Rationale**:
  - Server Actions do Next.js possuem limite padrão de corpo de 1 MB, enquanto o requisito permite fotos de até 5 MB (JPG, PNG, WebP). Um Route Handler recebendo `FormData` lida nativamente com binários de até 5 MB sem aumentar o limite global de Server Actions.
  - Manter a `SUPABASE_SERVICE_ROLE_KEY` estritamente no servidor garante validação de sessão (`getSession`), `teamId`, bloqueio de `AUDITOR`, checagem de MIME type/magic bytes e tamanho antes de gravar no bucket `{teamId}/wheels/{uuid}.{ext}`.
  - Retornar `{ imageUrl, imagePath }` permite persistir ambos no Prisma e executar limpeza automática (`storage.from(bucket).remove([oldImagePath])`) ao substituir a foto ou excluir a roda.
- **Alternatives considered**:
  - *Upload direto do browser com anon key*: rejeitado por expor política de escrita pública ou exigir sincronização de JWT customizado com RLS do Supabase.
  - *Upload via Server Action em Base64*: rejeitado por overhead de ~33% no payload e conflito com limite padrão de body de Server Actions.

## 2. Cálculo de Métricas de Tacômetro e Série Temporal (`Tempo × RPM`)

- **Decision**: Isolar a matemática em um módulo puro `stem-erp/src/lib/engineering-wheel-metrics.ts` contendo `parseTachometerPaste(rawText)` e `calculateWheelMetrics(readings)`.
- **Rationale**:
  - Garante 100% de cobertura por testes unitários determinísticos (Constituição IV).
  - `calculateWheelMetrics` ordena os pontos por `timeSeconds` crescente, identifica o pico (`peakRpm` e `peakTime`), calcula `spinDurationSec = last.timeSeconds - first.timeSeconds` e calcula `decayRateRpmPerSec = (peakRpm - last.rpm) / (last.timeSeconds - peakTime)` (retornando `0` quando `last.timeSeconds === peakTime`).
  - `parseTachometerPaste` aceita separadores `,`, `;`, `\t` e espaços, além de vírgula decimal brasileira (`1,5;12000` ou `1.5, 12000`), reportando exatamente os números de linha inválidos quando houver erro.
- **Alternatives considered**:
  - *Regressão linear por mínimos quadrados sobre toda a curva*: rejeitado porque o vídeo do tacômetro pode incluir fase inicial de aceleração antes do pico; medir a taxa de queda a partir do ponto de pico até o final reflete com mais fidelidade o decaimento por atrito/inércia.

## 3. Unicidade de Nome por Equipe (Case-Insensitive)

- **Decision**: Persistir coluna auxiliar `normalizedName` (`name.trim().toLowerCase()`) na tabela `EngineeringWheel` com índice único composto `@@unique([teamId, normalizedName])`.
- **Rationale**:
  - Garante integridade no próprio banco PostgreSQL (mesmo sob requisições concorrentes) sem exigir extensão `citext` ou migrações SQL manuais fora do fluxo padrão do Prisma.
  - Permite validação amigável prévia na Server Action com mensagem clara em português.
- **Alternatives considered**:
  - *Apenas `findFirst` com `mode: "insensitive"`*: rejeitado como única garantia por ser suscetível a race condition em cadastros simultâneos.

## 4. Visualização Comparativa de Até 6 Rodas com Recharts & Tokens Semânticos

- **Decision**: Usar `Recharts` (já instalado na versão `3.10.1`) com `LineChart` (curvas `Tempo × RPM` sobrepostas com eixo X numérico contínuo `type="number"`) e `BarChart` comparativos para Peso, Diâmetro, RPM Máximo e Taxa de Decaimento, utilizando paleta de 6 tokens CSS semânticos (`var(--chart-1)` a `var(--chart-5)` + `var(--primary)` / `var(--purple)`).
- **Rationale**:
  - Eixo X numérico contínuo (`type="number"`, `dataKey="timeSeconds"`) permite sobrepor curvas de rodas com instantes de amostragem e durações diferentes sem interpolar artificialmente após o último ponto de cada roda (`connectNulls={false}`).
  - Respeita integralmente a Constituição II (Zero Hardcoding de cores hexadecimais) e funciona em modo claro e escuro.
- **Alternatives considered**:
  - *Eixo X categórico por índice*: rejeitado porque distorce o tempo real quando duas rodas têm intervalos de leitura ou durações diferentes.

## 5. Controle de Acesso e Integração na Sidebar

- **Decision**: Adicionar o grupo colapsável `Engenharia` (`ENGINEERING_SUB_ITEMS`) em `stem-erp/src/components/layout/app-sidebar.tsx` com as 4 rotas (`/engenharia/rodas`, `/engenharia/corpo`, `/engenharia/aerofolio`, `/engenharia/carro-completo`). Reutilizar a autenticação existente (`getSession` / `requireAuth`), isolando por `teamId` e bloqueando mutações/uploads para `UserRole.AUDITOR`.
- **Rationale**:
  - Mantém total consistência com os grupos `FINANCE_SUB_ITEMS`, `ROI_SUB_ITEMS` e `DOCUMENTS_SUB_ITEMS` e não exige alterar permissões de usuários existentes no banco para começar a usar o módulo.
- **Alternatives considered**:
  - *Criar flag booleana obrigatória em `User` desabilitada por padrão*: rejeitado neste primeiro momento para evitar bloquear toda a equipe até que um `SUPER_ADMIN` ative manualmente cada conta; caso futuramente queiram granularidade por usuário, pode ser estendido em `permissions.ts`.
