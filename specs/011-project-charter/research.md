# Phase 0 Research: Submódulo Project Charter (Termo de Abertura do Projeto)

**Feature**: `011-project-charter`  
**Date**: 2026-11-30

## 1. Persistência por Equipe e Temporada (`Team` + `seasonLabel`)

- **Decision**: Criar o modelo `ProjectCharter` no Prisma com chave composta única `@@unique([teamId, seasonLabel])`, onde `seasonLabel` recebe `team.season?.trim() || "DEFAULT"` (ex.: `"2025/2026"`). Armazenar as coleções estruturadas do documento (`memberResponsibilities`, `evaluationCriteria`, `assumptions`, `constraints`, `resources`) como campos `Json` validados rigorosamente por Zod na borda da Server Action e na hidratação de leitura.
- **Rationale**:
  - No schema atual (`stem-erp/prisma/schema.prisma`), a temporada da equipe é representada pelo campo `Team.season: String?` (ex.: `"2025/2026"`), sem tabela separada de temporadas. Usar `seasonLabel` garante isolamento natural por equipe e temporada ativa e preserva o histórico automaticamente quando a equipe muda de temporada.
  - O armazenamento de listas ordenadas (`assumptions`, `constraints`, `resources`), do mapa de responsabilidades por membro (`memberResponsibilities: Record<string, string>`) e da tabela `evaluationCriteria` como `Json` tipado e validado via Zod permite salvar o documento inteiro em um único `prisma.projectCharter.upsert(...)` atômico, eliminando transações complexas de `deleteMany` + `createMany` e prevenindo estados parciais em falhas de rede.
- **Alternatives considered**:
  - *Tabelas relacionais separadas (`ProjectCharterEvaluationCriterion`, `ProjectCharterBulletItem`, `ProjectCharterMemberRole`)*: rejeitada por adicionar 3 tabelas auxiliares sem necessidade de consulta relacional independente (nenhum outro módulo faz join nesses itens), aumentando complexidade de migração e de ordenação/exclusão em massa.

## 2. Navegação no Módulo de Documentos (Menu Lateral + Rotas Dedicadas)

- **Decision**: Expandir `DOCUMENTS_SUB_ITEMS` em `stem-erp/src/components/layout/app-sidebar.tsx` (e verificar o espelhamento em `mobile-nav-drawer.tsx`) para conter `WBS / EAP` (`/documentos`) e `Project Charter` (`/documentos/project-charter`). Ajustar a detecção de item ativo para que `/documentos` seja marcado apenas quando `pathname === "/documentos"` (evitando duplo destaque quando estiver em `/documentos/project-charter`).
- **Rationale**:
  - O `AppSidebar` já possui a constante `DOCUMENTS_SUB_ITEMS` e o grupo expansível `Documentos` pronto para múltiplos subitens, mantendo 100% de compatibilidade com URLs existentes da WBS (`/documentos`) e atendendo à decisão de clarificação de rotas dedicadas no menu lateral.
  - Ambas as rotas usam `requireModuleAccess("documents")` e `<DashboardShell>` com `title` e `subtitle` distintos.
- **Alternatives considered**:
  - *Mover WBS para `/documentos/wbs` com redirect*: desnecessário alterar links existentes de `/documentos`; manter `/documentos` para WBS e `/documentos/project-charter` para Project Charter evita quebras em bookmarks e testes existentes.

## 3. Reaproveitamento dos Dados e Estruturas dos Relatórios PDF Existentes

- **Decision**: Criar um par modular dedicado seguindo exatamente o padrão do repositório:
  - `stem-erp/src/lib/project-charter-pdf-layout.ts` (funções puras para normalizar e estruturar todas as 13 seções, reutilizando `buildRisksPdfData`, `buildStakeholdersPdfData`, `buildCommunicationMatrixPdfData` e `buildBudgetPlanningData` já existentes, sem dependência de DOM/browser, 100% testável em `tsx --test`).
  - `stem-erp/src/lib/project-charter-pdf-export.ts` (orquestração client-side com `jspdf` em orientação A4 Paisagem — `297×210mm` — para acomodar confortavelmente as tabelas densas de `Evaluation Criteria`, `Risks`, `Stakeholders`, `Communication Plan` e `Budget` sem compressão ilegível, reutilizando `STATEMENT_PDF_COLORS` e `translatePdfTexts` / `resolveTranslatedPdfText` para suporte bilíngue PT/EN).
- **Rationale**:
  - Todos os 4 relatórios integrados (`risks-pdf-export.ts`, `stakeholders-pdf-export.ts`, `communication-matrix-pdf-export.ts`, `budget-planning-pdf-export.ts`) já utilizam `jspdf` em A4 Paisagem (`297×210mm`) e a paleta oficial Azul e Amarelo (`STATEMENT_PDF_COLORS`). Adotar A4 Paisagem no Project Charter garante legibilidade superior na tabela de 5 colunas de `Evaluation Criteria` (fiel à imagem de referência) e compatibilidade visual direta com as tabelas dos 4 relatórios integrados.
  - A separação `*-pdf-layout.ts` + `*-pdf-export.ts` permite testar 100% da montagem das 13 seções, sanitização de itens vazios, exclusão de `SUPER_ADMIN` e tradução estrutural em menos de 100ms via `npm test`.
- **Alternatives considered**:
  - *A4 Retrato (`210×297mm`)*: rejeitada porque tabelas de 5 a 6 colunas (como `Evaluation Criteria`, `Risks` e `Communication Plan`) ficariam com colunas estreitas demais (~30mm), causando quebras excessivas de linha e perda de fidelidade visual frente à imagem de referência.

## 4. Exclusão Rigorosa de `SUPER_ADMIN` e Integração de Membros

- **Decision**: Filtrar usuários na consulta do servidor (`where: { teamId, isActive: true, role: { not: "SUPER_ADMIN" } }`) **e** reforçar a filtragem na camada pura de layout (`filterCharterMembers`) como defesa em profundidade, garantindo que `SUPER_ADMIN` jamais apareça em `1. Members and Their Roles` nem em `13. Signatures and Approval`.
- **Rationale**:
  - Atende estritamente ao requisito `SC-003` (0% de ocorrência de Superadmin) e protege mesmo que um DTO seja montado em testes ou cenários de auditoria.
  - O rótulo de cargo de cada membro resolve `user.jobTitle?.trim()` → fallback para rótulo do `deliveryGroup` → fallback amigável `"Membro da Equipe"` / `"Team Member"`.

## 5. Arquitetura Frontend (SOLID, `tailwind-variants`, shadcn/ui, RBAC)

- **Decision**:
  - Hook dedicado `useProjectCharter` (`stem-erp/src/components/project-charter/use-project-charter.ts`) gerenciando estado do formulário, dirty state, salvamento via Server Action (`saveProjectCharterAction`), estado de erro/retry e disparo da exportação PDF (`exportProjectCharterPdf`).
  - Componentes pequenos e coesos (<150 linhas cada), usando `shadcn/ui` (`Button`, `Input`, `Textarea`, `Card`, `Skeleton`, `Badge`), `tailwind-variants` (`tv`) com slots semânticos e zero cores hardcoded:
    - `project-charter-view.tsx` (orquestração dentro de `<DashboardShell>`)
    - `charter-members-section.tsx` (Seção 1: membros automáticos + input de responsabilidades)
    - `charter-evaluation-table.tsx` (Seção 5: tabela editável de 5 colunas)
    - `charter-bullet-list-section.tsx` (componente reutilizável para Seções 6 `Assumptions`, 7 `Constraints` e 11 `Resources`)
    - `charter-integrated-preview.tsx` (cards/resumo das seções automáticas 8, 9, 10, 12 e 13 com estados vazios claros)
  - Usuários com `role === "AUDITOR"` recebem `isReadOnly = true`: campos desabilitados/somente leitura, botão de salvar oculto/desabilitado e exportação PDF mantida habilitada.
- **Rationale**:
  - Cumpre integralmente os princípios I, II, III, IV, V e VI da Constituição do Éden e as regras de alinhamento de labels/inputs e minimalismo visual.
- **Alternatives considered**:
  - *Formulário monolítico único*: rejeitado por violar o limite de 150 linhas por componente e o princípio de responsabilidade única (SRP).
