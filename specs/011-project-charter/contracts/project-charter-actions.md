# Contracts: Server Actions & Interfaces do Project Charter

**Feature**: `011-project-charter`  
**Date**: 2026-11-30

## 1. Server Actions (`stem-erp/src/actions/project-charter.actions.ts`)

### `getProjectCharterBundleAction()`

- **Auth / RBAC**: Exige sessão autenticada + `requireModuleAccess("documents")`. Permitido para todos os papéis com acesso a Documentos (incluindo `AUDITOR` em modo leitura).
- **Escopo**: Resolve `activeTeam` e `seasonLabel` (`activeTeam.season?.trim() || "DEFAULT"`).
- **Consultas em paralelo**:
  1. `prisma.projectCharter.findUnique({ where: { teamId_seasonLabel: { teamId, seasonLabel } } })`
  2. `prisma.user.findMany({ where: { teamId, isActive: true, role: { not: "SUPER_ADMIN" } }, orderBy: { name: "asc" } })`
  3. Riscos da equipe (`RiskItem` mapeado para `RiskItemDTO`)
  4. Stakeholders & planos de comunicação da equipe (`Stakeholder` com relações mapeado para `StakeholderWithRelations`)
  5. Recursos orçamentários da equipe (`BudgetResource` com categoria e soma realizada mapeado para `BudgetResourceDTO`)
- **Retorno**:
  ```ts
  type ActionResult<T> =
    | { success: true; data: T }
    | { success: false; error: string };
  ```
  Retorna `ActionResult<ProjectCharterBundleDTO>`.

### `saveProjectCharterAction(input: SaveProjectCharterInput)`

- **Auth / RBAC**:
  - Exige sessão autenticada + `requireModuleAccess("documents")`.
  - Bloqueia explicitamente `currentUser.role === "AUDITOR"` retornando `{ success: false, error: "Usuários com perfil Auditor possuem acesso somente leitura." }`.
- **Validação (Zod `saveProjectCharterSchema.safeParse`)**:
  - `memberResponsibilities`: `Record<string, string>` (chaves string, valores `trim()`, máx. 1000 chars)
  - `projectDescription`: `string` (`trim()`, máx. 10000 chars)
  - `projectJustification`: `string` (`trim()`, máx. 10000 chars)
  - `keyMilestones`: `string` (`trim()`, máx. 10000 chars)
  - `evaluationCriteria`: array de `EvaluationCriterionItem` (linhas 100% vazias removidas na normalização)
  - `assumptions`: `string[]` (itens vazios removidos na normalização)
  - `constraints`: `string[]` (itens vazios removidos na normalização)
  - `resources`: `string[]` (itens vazios removidos na normalização)
- **Persistência**: `prisma.projectCharter.upsert` usando `where: { teamId_seasonLabel: { teamId, seasonLabel } }` e `updatedById: currentUser.id`.
- **Revalidação**: `revalidatePath("/documentos/project-charter")`.
- **Retorno**: `ActionResult<ProjectCharterDataDTO>`.

## 2. Contrato de Exportação PDF (`stem-erp/src/lib/project-charter-pdf-export.ts`)

### `exportProjectCharterPdf(params: ExportProjectCharterPdfParams): Promise<void>`

- **Parâmetros**:
  - `bundle: ProjectCharterBundleDTO` (com o estado atual do formulário já mesclado)
  - `locale?: AppLocale` (default: `getStoredLocale()`)
- **Ordem obrigatória das 13 seções no PDF**:
  1. `1. Members and Their Roles` (tabela: Integrante | Cargo/Função | Responsabilidades)
  2. `2. Project Description` (bloco de texto com quebra automática)
  3. `3. Project Justification` (bloco de texto com quebra automática)
  4. `4. Key Milestones` (bloco de texto com quebra automática)
  5. `5. Evaluation Criteria` (tabela de 5 colunas fiel à referência visual)
  6. `6. Assumptions` (bullet list)
  7. `7. Constraints` (bullet list)
  8. `8. Risks` (tabela padrão de `buildRisksPdfData`)
  9. `9. Stakeholders` (tabela/resumo padrão de `buildStakeholdersPdfData`)
  10. `10. Communication Plan` (tabela padrão de `buildCommunicationMatrixPdfData`)
  11. `11. Resources` (bullet list)
  12. `12. Budget` (resumo + tabela agrupada com subtotais e total de `buildBudgetPlanningData`)
  13. `13. Signatures and Approval` (grade de blocos de assinatura de todos os membros da equipe **exceto `SUPER_ADMIN`**, com linha de assinatura, nome, cargo e campo de data)
- **Bilíngue (PT-BR / EN-US)**:
  - Quando `locale === "en-US"`, coleta todos os textos dinâmicos elegíveis (descrições manuais, responsabilidades, critérios de avaliação, bullets de premissas/restrições/recursos, riscos, abordagens de comunicação, nomes de recursos orçamentários) em lote único via `translatePdfTexts`, preservando nomes próprios de membros, nome da equipe e valores monetários em `R$`, com fallback seguro em caso de falha de tradução.
- **Nome do arquivo baixado**:
  - PT-BR: `project-charter-<team-slug>-<season>.pdf` (ou `termo-de-abertura-<team-slug>-<season>.pdf`)
  - EN-US: `project-charter-<team-slug>-<season>-en.pdf`

## 3. Contrato de Rotas & Navegação

- `/documentos` → Mantém a tela existente `WBS / EAP` (`WbsView`).
- `/documentos/project-charter` → Nova rota Server Component autenticada com `requireModuleAccess("documents")`, carregando `getDashboardMetricsAction()` + `getProjectCharterBundleAction()` e renderizando `<ProjectCharterView>` dentro de `<DashboardShell>`.
- `AppSidebar` e `MobileNavDrawer` → Grupo `Documentos` exibe os subitens:
  1. `WBS / EAP` → `/documentos`
  2. `Project Charter` → `/documentos/project-charter`
