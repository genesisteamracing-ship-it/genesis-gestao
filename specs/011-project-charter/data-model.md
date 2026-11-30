# Data Model: Submódulo Project Charter (Termo de Abertura do Projeto)

**Feature**: `011-project-charter`  
**Date**: 2026-11-30

## 1. Nova Entidade Persistida (Prisma / PostgreSQL)

### `ProjectCharter`

Armazena os conteúdos manuais editáveis do Termo de Abertura do Projeto, isolados por equipe (`teamId`) e temporada (`seasonLabel`).

| Campo | Tipo | Obrigatório | Restrições / Descrição |
|-------|------|-------------|------------------------|
| `id` | `String` (cuid) | Sim | Chave primária (`@id @default(cuid())`) |
| `teamId` | `String` | Sim | FK para `Team.id` (`onDelete: Cascade`) |
| `seasonLabel` | `String` | Sim | Rótulo da temporada ativa (ex.: `"2025/2026"` ou `"DEFAULT"` quando não configurada) |
| `memberResponsibilities` | `Json` | Sim | Default `{}` — Mapa `Record<userId, string>` com a descrição de responsabilidades de cada membro (Seção 1) |
| `projectDescription` | `String` | Sim | Default `""` — Texto multilinha da Seção 2 |
| `projectJustification` | `String` | Sim | Default `""` — Texto multilinha da Seção 3 |
| `keyMilestones` | `String` | Sim | Default `""` — Texto multilinha da Seção 4 |
| `evaluationCriteria` | `Json` | Sim | Default `[]` — Array ordenado de `EvaluationCriterionItem` (Seção 5) |
| `assumptions` | `Json` | Sim | Default `[]` — Array ordenado de `string` (Seção 6 — bullet list) |
| `constraints` | `Json` | Sim | Default `[]` — Array ordenado de `string` (Seção 7 — bullet list) |
| `resources` | `Json` | Sim | Default `[]` — Array ordenado de `string` (Seção 11 — bullet list) |
| `updatedById` | `String?` | Não | ID do último usuário que salvou alterações (auditoria leve) |
| `createdAt` | `DateTime` | Sim | `@default(now())` |
| `updatedAt` | `DateTime` | Sim | `@updatedAt` |

**Índices e Unicidade**:
- `@@unique([teamId, seasonLabel])` — Garante exatamente 1 Project Charter por equipe e temporada ativa.
- `@@index([teamId])` — Otimiza consultas filtradas por equipe.

**Relação em `Team`**:
- Adicionar `projectCharters ProjectCharter[]` no modelo `Team`.

## 2. Estruturas de Domínio (TypeScript & Zod)

### `EvaluationCriterionItem` (Seção 5)

| Campo | Tipo | Validação Zod |
|-------|------|---------------|
| `id` | `string` | Identificador estável da linha no cliente/persistência |
| `acceptanceCriteria` | `string` | `trim()`, máx. 500 caracteres |
| `testingAndEvaluation` | `string` | `trim()`, máx. 1500 caracteres |
| `deliveryDate` | `string` | `trim()`, máx. 300 caracteres (texto livre, ex.: `"Up to three weeks before the competition."`) |
| `responsibleDepartment` | `string` | `trim()`, máx. 300 caracteres |
| `reviewApprovalAndAcceptance` | `string` | `trim()`, máx. 300 caracteres |

> **Regra de sanitização**: Linhas onde todas as 5 colunas estão vazias após `trim()` são descartadas ao persistir e ao gerar o PDF.

### Listas Dinâmicas (`assumptions`, `constraints`, `resources` — Seções 6, 7 e 11)

- Tipo: `string[]`
- Validação Zod: cada item passa por `trim()`, máx. 600 caracteres; strings vazias após `trim()` são removidas antes da persistência e antes da geração do PDF.

### `ProjectCharterMemberDTO` (Seções 1 e 13 — Somente Leitura da Equipe)

| Campo | Tipo | Origem |
|-------|------|--------|
| `id` | `string` | `User.id` |
| `name` | `string` | `User.name` |
| `roleLabel` | `string` | `User.jobTitle` → fallback `DELIVERY_GROUP_LABELS[User.deliveryGroup]` → fallback `"Membro da Equipe"` |
| `userRole` | `UserRole` | `User.role` (sempre `!== "SUPER_ADMIN"`) |

### `ProjectCharterBundleDTO` (Payload Consolidado da Página e do PDF)

Reúne em uma única resposta tipada do servidor:
- `team`: `{ id, name, schoolOrOrg, seasonLabel, monthLabels }`
- `charter`: dados persistidos (ou defaults vazios se ainda não salvo) + `updatedAt`
- `members`: `ProjectCharterMemberDTO[]` (ativos da equipe, **sem `SUPER_ADMIN`**)
- `risks`: `RiskItemDTO[]` (Seção 8 — mesma estrutura consumida por `buildRisksPdfData`)
- `stakeholders`: `StakeholderWithRelations[]` (Seções 9 e 10 — mesma estrutura consumida por `buildStakeholdersPdfData` e `buildCommunicationMatrixPdfData`)
- `budgetResources`: `BudgetResourceDTO[]` (Seção 12 — mesma estrutura consumida por `buildBudgetPlanningData`, valores em `plannedAmountCents: number`)

## 3. Segurança de Migração (Guardrails)

- Executar `npm run db:backup` em `stem-erp/` antes de modificar `prisma/schema.prisma`.
- Aplicar o novo modelo com `npm run db:safe-push` (adição puramente aditiva — zero alterações destrutivas em tabelas existentes).
