# Research & Technical Decisions: Fases no Gantt e Marcos Recorrentes

## Decision 1: Modelagem de "Todos os setores" em `RecurringSectorMilestone`

- **Decision**: Tornar `RecurringSectorMilestone.deliveryGroup` opcional (`DeliveryGroup?` no Prisma). Quando `deliveryGroup === null`, o marco recorrente aplica-se a **Todos os setores**.
- **Rationale**: Evita campos redundantes (`appliesToAllSectors` + `deliveryGroup` que poderiam ficar inconsistentes), é 100% retrocompatível com registros existentes no banco (que já têm um `DeliveryGroup` preenchido) e mantém o mesmo padrão já existente em `GanttMilestone.deliveryGroup` (que já é `DeliveryGroup?`).
- **Alternatives considered**:
  - Adicionar valor `ALL_SECTORS` ao enum `DeliveryGroup`: rejeitado porque `DeliveryGroup` é usado em `Task`, `User`, `BudgetResource`, `WbsItem` e centenas de mapeamentos exaustivos (`Record<DeliveryGroup, string>`), onde "Todos os setores" não é um setor válido para tarefas individuais ou membros.
  - Tabela pivô `RecurringMilestoneSector`: rejeitada por complexidade desnecessária frente ao requisito claro de escolher um setor específico ou "Todos os setores".

## Decision 2: Vínculo entre Marcos Recorrentes (globais) e Fases do Gantt (por equipe)

- **Decision**: Adicionar `phaseName String?` em `RecurringSectorMilestone` (modelo global) e `phaseId String?` em `GanttMilestone` (instância por equipe referenciando `GanttPhase` com `onDelete: SetNull`).
- **Rationale**:
  - `RecurringSectorMilestone` é compartilhado entre todas as equipes/temporadas, enquanto `GanttPhase` possui datas próprias (`startDate`, `endDate`) por equipe (`teamId`).
  - Na sincronização (`syncRecurringMilestonesForTeamService`) e na criação/edição de `GanttPhase`, o sistema faz matching case-insensitive e trim-normalized entre `RecurringSectorMilestone.phaseName` e `GanttPhase.name` da equipe.
  - Quando há match, `GanttMilestone.phaseId` é vinculado à `GanttPhase` e `GanttMilestone.targetDate` recebe automaticamente `phase.endDate`.
  - Sempre que `GanttPhase.endDate` muda, todos os `GanttMilestone` com `phaseId === phase.id` (ou `recurringMilestone.phaseName` correspondente) são atualizados na mesma transação para o novo `endDate`.
- **Alternatives considered**:
  - Fases globais com datas fixas: rejeitado porque cada temporada/equipe tem calendário distinto.
  - Vincular apenas manualmente por equipe: rejeitado porque não atenderia ao fluxo automático pedido pelo usuário ("os marcos recorrentes serão vinculados a fases e aparecerão no final da fase").

## Decision 3: Paleta Semântica das Fases no Gantt (Zero Hardcoding)

- **Decision**: Criar enum `GanttPhaseColor` com tokens semânticos existentes em `globals.css`: `PRIMARY` (Azul), `SUCCESS` (Verde), `PURPLE` (Roxo), `WARNING` (Laranja), `MAGENTA` (Magenta), `AMBER` (Amarelo), `PEACH` (Pêssego), `DESTRUCTIVE` (Vermelho). Estilizar tanto o bloco na linha `FASES` quanto a faixa translúcida no corpo do Gantt usando `tailwind-variants` (`bg-primary/10`, `border-primary/35`, `text-primary`, etc.).
- **Rationale**: Garante conformidade estrita com a Regra 1 (Zero Hardcoding), suporta automaticamente modo claro e escuro e mantém contraste legível para as barras de tarefas e caminhos críticos renderizados sobre a faixa translúcida.
- **Alternatives considered**:
  - Salvar código hexadecimal livre (`#4880ff`): rejeitado pois viola a Constituição e o `AGENTS.md`.

## Decision 4: Posicionamento Visual no Gantt (`task-gantt.tsx`)

- **Decision**: Inserir `<TaskGanttPhaseTrack />` como linha sticky/alinhada imediatamente abaixo do cabeçalho de datas (`h-10`) e acima do `<TaskGanttMilestoneTrack />`. A coluna fixa à esquerda exibe o rótulo `FASES` (com botão `+` rápido quando `canEdit=true`), e a área direita posiciona os blocos de fase exatamente em `left = (startDay - fromDay) * dayWidth` e `width = (endDay - startDay + 1) * dayWidth`. No container das linhas de tarefas (`rowsContainerRef`), renderizar um overlay `pointer-events-none` com as mesmas coordenadas horizontais e `inset-y-0` na cor semântica translúcida (`bg-<token>/10 border-x border-<token>/25`).
- **Rationale**: Reaproveita exatamente a mesma geometria de escala temporal (`view.from`, `view.dayWidth`, `LABEL_WIDTH`) usada pelas barras de tarefas e marcos, garantindo alinhamento pixel-perfect em todos os níveis de zoom (Semana, Mês, Temporada).
