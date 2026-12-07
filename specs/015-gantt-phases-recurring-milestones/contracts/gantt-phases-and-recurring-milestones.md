# Contracts: Fases no Gantt & Marcos Recorrentes

## 1. Server Actions — Fases do Gantt (`stem-erp/src/actions/tasks.actions.ts`)

### `saveGanttPhaseAction(input)`
- **Input (Zod `ganttPhaseInputSchema`)**:
  ```ts
  {
    id?: string;
    teamId: string;
    name: string;        // trim, min 2, max 80
    startDate: string;   // YYYY-MM-DD
    endDate: string;     // YYYY-MM-DD (>= startDate)
    color: GanttPhaseColor;
    sortOrder?: number;
  }
  ```
- **Authorization**: Requer usuário autenticado com permissão de edição no módulo de tarefas da equipe (`canEdit`).
- **Behavior**: Cria ou atualiza `GanttPhase`, sincroniza `targetDate` de marcos vinculados à fase (por `phaseId` ou `recurringMilestone.phaseName`), revalida `/tarefas` e `/escritorio`.
- **Output**: `TaskActionResult` (`{ ok: true } | { ok: false; message: string }`).

### `deleteGanttPhaseAction(input)`
- **Input**: `{ id: string; teamId: string }`
- **Authorization**: Requer `canEdit`.
- **Behavior**: Remove `GanttPhase` (marcos vinculados recebem `phaseId = null` mantendo sua data atual), revalida `/tarefas`.
- **Output**: `TaskActionResult`.

## 2. Server Actions — Marcos Recorrentes (`stem-erp/src/actions/recurring-milestone-actions.ts`)

### `createRecurringMilestoneAction(input)` & `updateRecurringMilestoneAction(input)`
- **Input (Zod `createRecurringMilestoneSchema` / `updateRecurringMilestoneSchema`)**:
  ```ts
  {
    id?: string; // obrigatório no update
    deliveryGroup: DeliveryGroup | null; // null = Todos os setores
    phaseName?: string | null;           // trim, min 2, max 80 quando preenchido
    title: string;                       // trim, min 3, max 120
    description?: string | null;         // trim, max 500
    defaultCriteria: string[];           // max 10 itens, cada um 2..120 chars
    isActive: boolean;
  }
  ```
- **Authorization**: Apenas `SUPER_ADMIN`.
- **Behavior**: Salva o template, sincroniza `GanttMilestone` existentes (incluindo reposicionamento para `endDate` da fase correspondente em cada equipe), revalida `/marcos-recorrentes`, `/tarefas` e `/escritorio`.

## 3. UI Contracts

### Linha `FASES` no Gantt (`TaskGanttPhaseTrack`)
- Renderizada imediatamente abaixo do cabeçalho de datas e acima de `TaskGanttMilestoneTrack`.
- Coluna fixa à esquerda exibe rótulo `FASES` e, quando `canEdit=true`, botão `+` (`aria-label="Adicionar fase"`).
- Cada fase renderiza um bloco posicionado no intervalo `[startDate, endDate]` com seu nome (ex: `FASE 1 - ONBOARDING`) e cor semântica.
- Clicar na fase quando `canEdit=true` abre o `TaskGanttPhaseDialog` em modo de edição.
- No corpo das linhas de tarefas, cada fase renderiza uma faixa vertical translúcida (`pointer-events-none`) com a mesma cor semântica e coordenadas horizontais.

### Modal de Marco Recorrente (`RecurringMilestoneDialog`)
- Campo **Setor**: inclui opção `"Todos os setores"` (`value="__ALL_SECTORS__"`, mapeado para `deliveryGroup: null`) além dos 6 setores individuais.
- Campo **Fase vinculada (opcional)**: permite escolher uma fase já cadastrada (ou digitar o nome da fase, ex: `Fase 1 - ONBOARDING`) para posicionar automaticamente o marco no final da fase no Gantt.
