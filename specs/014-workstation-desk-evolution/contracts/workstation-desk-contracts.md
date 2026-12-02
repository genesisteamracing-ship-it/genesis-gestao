# Interface Contracts: Evolução de Bancada & Marcos Recorrentes

**Feature**: `014-workstation-desk-evolution`
**Date**: 2026-12-01

## 1. Server Actions — Marcos Recorrentes (`stem-erp/src/actions/recurring-milestone-actions.ts`)

Todas as mutações exigem `requireAuthUser()` e `user.role === UserRole.SUPER_ADMIN`. Qualquer outro perfil recebe erro explícito de acesso negado.

### 1.1 `listRecurringMilestonesAction()`
- **Auth**: `SUPER_ADMIN`
- **Output**: `{ success: boolean; data?: RecurringSectorMilestoneDTO[]; error?: string }`

### 1.2 `createRecurringMilestoneAction(input)`
- **Auth**: `SUPER_ADMIN`
- **Input**: `{ deliveryGroup, title, description?, defaultCriteria, isActive? }`
- **Comportamento**: Valida com Zod, cria `RecurringSectorMilestone`, sincroniza imediatamente no Gantt das equipes ativas (se `isActive === true`) e chama `revalidatePath("/marcos-recorrentes")`, `revalidatePath("/tarefas")` e `revalidatePath("/office")`.
- **Output**: `{ success: boolean; data?: RecurringSectorMilestoneDTO; message?: string; error?: string }`

### 1.3 `updateRecurringMilestoneAction(input)`
- **Auth**: `SUPER_ADMIN`
- **Input**: `{ id, deliveryGroup, title, description?, defaultCriteria, isActive }`
- **Comportamento**: Valida com Zod, atualiza registro, sincroniza título/status quando aplicável e revalida `/marcos-recorrentes`, `/tarefas` e `/office`.

### 1.4 `toggleRecurringMilestoneStatusAction(id)`
- **Auth**: `SUPER_ADMIN`
- **Comportamento**: Alterna `isActive` (`true` ↔ `false`) e revalida rotas.

### 1.5 `deleteRecurringMilestoneAction(id)`
- **Auth**: `SUPER_ADMIN`
- **Comportamento**: Remove o modelo recorrente (`GanttMilestone.recurringMilestoneId` torna-se `null` via `onDelete: SetNull`, preservando histórico do Gantt) e revalida rotas.

---

## 2. Extensão de Server Actions do Vestiário (`stem-erp/src/actions/wardrobe-actions.ts`)

### `saveAvatarConfigAction(input)`
- Passa a aceitar `deskLevel?: WorkstationDeskLevel | null` no payload `AvatarCustomizationDTO`.
- Servidor valida `deskLevel`:
  - `SUPER_ADMIN`: qualquer nível `1..7` ou `null` é permitido.
  - Integrantes comuns: apenas `null` ou `1..unlockedLevel` (derivado dos marcos recorrentes concluídos do setor no Gantt).
  - `AUDITOR`: bloqueado com erro de somente leitura.

---

## 3. Contratos de Componentes UI

### 3.1 Módulo **"Marcos Recorrentes"** (`/marcos-recorrentes`)
- Rota registrada em `TEAM_SUB_ITEMS` (`AppSidebar` e `MobileNavDrawer`) com `superAdminOnly: true`, visível exclusivamente para `SUPER_ADMIN` dentro de **Equipe & Acessos**.
- Página protegida server-side em `stem-erp/src/app/marcos-recorrentes/page.tsx` envolvida em `<DashboardShell title="Marcos Recorrentes" subtitle="...">`.
- Tabela de dados com `pageSize: 10` fixo, 4 controles de paginação (Regra 9), filtro por setor e ações por linha encapsuladas no botão de engrenagem `Settings` + `<DropdownMenu>` (`Editar`, `Ativar/Desativar`, `Excluir` — Regra 8).
- Formulário em `DialogContent` responsivo (`w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto sm:max-w-lg`) com labels nivelados (`min-h-[2rem] flex items-end`, Regra 13).

### 3.2 `PixelWorkstationDesk` & `PixelWorkstationChair` (`office-pixel-props.tsx`)
- `PixelWorkstationDesk` aceita `level?: WorkstationDeskLevel` (default `1`) e `sectorAccent?: string`, renderizando 7 níveis distintos com atributo `data-desk-level={level}` e `data-desk-title={title}`.
- `PixelWorkstationChair` aceita `level?: WorkstationDeskLevel` (default `1`) e `sectorAccent?: string`, renderizando 4 estágios evolutivos de cadeira (Nv.1-3 básica, Nv.4 ergonômica setor, Nv.5 ergonômica alta, Nv.6-7 racing dourada) com `data-chair-level={level}`.

### 3.3 Aba **"Bancada"** no Vestiário (`AvatarWardrobeDialog` & `AvatarWardrobeCatalog`)
- 4ª aba no `TabsList` (`Aparência`, `Acessórios`, `Uniforme`, `Bancada`).
- Pré-visualização no card lateral exibe o personagem junto da bancada + cadeira selecionadas quando visualizando/testando bancadas (ou sempre mostra o título da patente atual).
- Lista os 7 níveis (*Calouro* a *Mestre Gênesis*) com status `Desbloqueado` / `Requer X marcos do setor no Gantt` — **sem nenhum botão de compra**.
- Quando `isSuperAdminOverride === true`, todos os 7 níveis aparecem desbloqueados para seleção e teste imediato.
