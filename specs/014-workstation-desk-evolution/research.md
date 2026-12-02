# Research & Architectural Decisions: Evolução Visual da Bancada em 7 Níveis

**Feature**: `014-workstation-desk-evolution`
**Date**: 2026-12-01

## 1. Catálogo Global de Marcos Recorrentes (SuperAdmin) e Integração com o Gantt

- **Decision**: Criar um modelo global `RecurringSectorMilestone` no Prisma gerenciado exclusivamente pelo `SUPER_ADMIN` na nova rota `/marcos-recorrentes` (subitem **"Marcos Recorrentes"** dentro de **Equipe & Acessos** na `AppSidebar` e `MobileNavDrawer`, visível apenas para `SUPER_ADMIN`).
  - Campos de `RecurringSectorMilestone`: `id`, `deliveryGroup` (setor), `title`, `description?`, `defaultCriteria` (JSON array de títulos de critérios de aceitação), `isActive`, `sortOrder`, `createdById?`, `createdAt`, `updatedAt`.
  - Adicionar em `GanttMilestone` dois campos opcionais não-destrutivos: `recurringMilestoneId String?` (FK opcional para `RecurringSectorMilestone`, `onDelete: SetNull`) e `deliveryGroup DeliveryGroup?`.
  - Sincronização idempotente (`syncRecurringMilestonesForTeamService(teamId)`): ao carregar o Gantt (`/tarefas`) ou o Escritório Virtual (`/office`), garante que todo `RecurringSectorMilestone` ativo possua seu respectivo `GanttMilestone` na equipe (criando-o com seus `defaultCriteria` caso ainda não exista, sem duplicar nem sobrescrever datas ou marcações já feitas pela equipe).
- **Rationale**:
  - Atende exatamente à arquitetura definida pelo usuário: somente o SuperAdmin cria e mantém os marcos recorrentes no módulo "Marcos Recorrentes" dentro de "Equipe & Acessos", e eles aparecem automaticamente no Gantt de todas as temporadas/equipes.
  - Zero perda de dados (Regra 12): todas as alterações no schema são puramente aditivas (`npm run db:backup` + `npm run db:safe-push`).
- **Alternatives Considered**:
  - *Flag booleana simples dentro do formulário comum de marcos do Gantt*: Rejeitada porque o usuário definiu explicitamente que apenas o SuperAdmin gerencia esses marcos recorrentes em "Equipe & Acessos → Marcos Recorrentes".

## 2. Regra Pura de Cálculo de Nível da Bancada (7 Níveis + Modo SuperAdmin)

- **Decision**: Criar um módulo puro `stem-erp/src/lib/workstation-desk.ts` contendo:
  - As 7 definições canônicas de nível (`WORKSTATION_DESK_TIERS`):
    1. `1` — **Calouro**
    2. `2` — **Colaborador**
    3. `3` — **Titular**
    4. `4` — **Especialista**
    5. `5` — **Referência**
    6. `6` — **Lenda da Temporada**
    7. `7` — **Mestre Gênesis**
  - Regra de conclusão de marco recorrente no Gantt (`isRecurringMilestoneCompleted`): um `GanttMilestone` vinculado a um `RecurringSectorMilestone` ativo conta como concluído quando possui ao menos 1 critério e 1 tarefa vinculada e **todos** os pares `(criterionId, taskId)` possuem status `DONE` (ou quando todos os critérios cadastrados no marco estão com `status === "DONE"`).
  - Contagem acumulativa por setor (`computeUnlockedDeskLevel`):
    - Se `userRole === "SUPER_ADMIN"`: retorna `unlockedLevel = 7` (todos os 7 níveis liberados para testes).
    - Caso contrário, se `deliveryGroup === null`: retorna `unlockedLevel = 1`.
    - Caso contrário: `unlockedLevel = Math.min(7, 1 + completedRecurringMilestonesForSector)`.
  - Resolução do nível efetivo exibido (`resolveEffectiveDeskLevel`):
    - Se o integrante salvou uma preferência `preferredDeskLevel` (1..7) e `preferredDeskLevel <= unlockedLevel`: usa `preferredDeskLevel`.
    - Caso contrário (ou quando `preferredDeskLevel` é `null`): usa `unlockedLevel` automaticamente (sempre exibe a bancada mais evoluída já conquistada).
- **Rationale**: 100% determinístico, testável unitariamente sem banco, desacoplado de pontos (zero compra com pontos) e resiliente quando setores ainda não possuem marcos configurados (retorna Nível 1 *Calouro* sem erro).
- **Alternatives Considered**:
  - *Exigir vínculo 1:1 rígido de cada marco a um nível fixo*: Rejeitada na clarificação em favor da contagem acumulativa.

## 3. Persistência da Preferência de Bancada do Integrante / SuperAdmin

- **Decision**: Adicionar coluna opcional `deskLevel Int?` ao modelo `UserAvatarConfig` existente (com validação Zod `z.number().int().min(1).max(7).nullable()`).
  - `null` significa "automático (usar maior nível desbloqueado)".
  - Qualquer valor `1..7` é validado no servidor contra `unlockedLevel` (para `SUPER_ADMIN`, `1..7` são sempre válidos; para integrantes comuns, apenas `<= unlockedLevel`; `AUDITOR` bloqueado).
- **Rationale**: Reaproveita o registro 1:1 de personalização já existente (`UserAvatarConfig`), evitando criar tabela extra para uma única coluna inteira opcional, e integra-se diretamente ao fluxo de salvamento do Vestiário.

## 4. Renderização Pixel-Art das 7 Bancadas e Cadeiras (Zero Hardcoding)

- **Decision**:
  - Estender `PixelWorkstationDesk` em `stem-erp/src/components/office/office-pixel-props.tsx` com props opcionais `level?: WorkstationDeskLevel` (default `1`) e `sectorAccent?: string` (token semântico do setor, ex.: `var(--primary)`, `var(--warning)`, `var(--purple)`, `var(--magenta)`, `var(--success)`, `var(--peach)`).
  - Criar `PixelWorkstationChair` (extraindo o encosto da cadeira de `office-member-node.tsx` para `office-pixel-props.tsx`) evoluindo junto com o nível:
    - Nv. 1–3: cadeira básica cinza (`var(--secondary)`).
    - Nv. 4: cadeira ergonômica com detalhe na cor do setor (`sectorAccent`).
    - Nv. 5: cadeira ergonômica alta escura com friso na cor do setor.
    - Nv. 6–7: cadeira racing/comandante com encosto alto, asas laterais e detalhe dourado (`var(--amber)`).
  - Manter o verso estático dos monitores (sem animação na carcaça, preservando o ajuste recente das mãos digitando + reflexo azul suave no rosto!) e usar **exclusivamente** variáveis CSS semânticas (`var(--primary)`, `var(--amber)`, `var(--warning)`, `var(--success)`, `var(--card)`, `var(--secondary)`, `var(--pixel-ink)`, `color-mix(...)`).
  - No Nível 7 (*Mestre Gênesis*), o brilho sutil no troféu dourado usa classe CSS `.office-anim-trophy-gleam` incluída em `@media (prefers-reduced-motion: reduce)`.

## 5. UX do Vestiário (Aba "Bancada") e Módulo "Marcos Recorrentes"

- **Decision**:
  - **Vestiário (`AvatarWardrobeDialog` + `AvatarWardrobeCatalog`)**: adicionar a 4ª aba **"Bancada"** exibindo a pré-visualização ao vivo da combinação `PixelAvatar + PixelWorkstationChair + PixelWorkstationDesk`, o título atual do integrante (ex.: *Titular*), o progresso de marcos do setor (`X / 6 marcos concluídos`) e os 7 cards de bancada (*Calouro* a *Mestre Gênesis*) — sem preço e sem botão de compra. Para `SUPER_ADMIN`, todos os 7 cards ficam desbloqueados e clicáveis para teste imediato!
  - **Módulo "Marcos Recorrentes" (`/marcos-recorrentes`)**:
    - Envolvido por `<DashboardShell title="Marcos Recorrentes" subtitle="...">` (Regra 6).
    - Tabela paginada padrão (`pageSize: 10` fixo + 4 controles `ChevronsLeft`/`ChevronLeft`/`ChevronRight`/`ChevronsRight`, Regra 9) com filtro por setor e ações encapsuladas no botão de engrenagem (`Settings` + `DropdownMenu`, Regra 8).
    - Formulário de criação/edição em `DialogContent` responsivo com labels nivelados (`min-h-[2rem] flex items-end`, Regra 13) e visual minimalista (Regra 14).
