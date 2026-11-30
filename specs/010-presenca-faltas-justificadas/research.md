# Research & Technical Decisions: Presença nos Treinos — Faltas Justificadas e Filtro Mensal

**Feature**: `010-presenca-faltas-justificadas`  
**Date**: 2026-11-30

## 1. Modelagem de Faltas Justificadas no Banco de Dados

- **Decision**: Adicionar o enum `TrainingAttendanceStatus` (`PRESENT`, `JUSTIFIED_ABSENCE`) e os campos `status` (`@default(PRESENT)`), `justifiedById` (`String?`) e `justifiedAt` (`DateTime?`) diretamente na tabela existente `TrainingAttendance`, mantendo a constraint única `@@unique([teamId, userId, date])`.
- **Rationale**:
  - Garante unicidade em nível de banco (FR-005): um aluno nunca pode possuir simultaneamente `PRESENT` e `JUSTIFIED_ABSENCE` na mesma data e equipe.
  - Migração 100% aditiva e não-destrutiva: todos os registros existentes recebem automaticamente `status = PRESENT`, preservando integralmente o histórico de produção.
  - Reaproveita o campo `notes` já existente para o motivo opcional da justificativa.
- **Alternatives considered**:
  - *Criar tabela separada `JustifiedAbsence`*: rejeitada pois permitiria inconsistência/duplicidade entre presença e falta justificada na mesma data, exigindo joins extras e reconciliação manual em todas as consultas.

## 2. Regra de Autorização (Gestor, Admin e SuperAdmin)

- **Decision**: Criar a função pura `canManageJustifiedAbsences(user)` em `stem-erp/src/lib/attendance-permissions.ts` reutilizada tanto no servidor (`attendance-service.ts`) quanto no cliente (`page.tsx` → `TrainingAttendanceView`), autorizando exclusivamente:
  - `SUPER_ADMIN`
  - Usuários com permissão administrativa de equipe (`permissions.team === true`) ou papel `FINANCE_MANAGER`
  - Gestores da equipe (`deliveryGroup === "PROJECT_MANAGEMENT"` ou `jobTitle` correspondente a gestor/diretor/coordenador)
  - Bloqueando explicitamente `AUDITOR` e integrantes comuns (`TEAM_LEAD` sem papel de gestão).
- **Rationale**: Alinha-se exatamente à política de governança já consolidada em `canAccessTrainingAttendance` no mesmo arquivo, garantindo zero divergência entre quem gerencia a equipe e quem pode justificar faltas, com validação dupla (UI + Server Action).
- **Alternatives considered**:
  - *Validar apenas na UI*: rejeitada por violar o princípio de segurança (FR-004 e Constituição VI).

## 3. Cálculo da Taxa de Frequência com Faltas Justificadas

- **Decision**: Tratar faltas justificadas como **neutras** (aprovado na Clarificação — FR-012):
  - `effectiveTrainings = totalTrainings - justifiedAbsencesCount`
  - Se `totalTrainings === 0` → `0%`
  - Se `effectiveTrainings <= 0` (todos os treinos do período justificados) → `100%`
  - Caso contrário → `roundOneDecimal((presencesCount / effectiveTrainings) * 100)`
- **Rationale**: Não penaliza o aluno por ausência aprovada pela gestão e não infla artificialmente o número de presenças reais. Aplica-se de forma uniforme aos KPIs gerais, à tabela de integrantes, ao gráfico "Taxa de Presença por Setor" e aos relatórios individuais.
- **Alternatives considered**:
  - *Contar como presença* ou *reduzir taxa como falta comum*: descartadas após decisão explícita do usuário na etapa `/speckit-clarify`.

## 4. Filtro Mensal Dedicado em "Presenças e Faltas por Treino"

- **Decision**: Manter um estado `selectedChartMonth` (`YYYY-MM`) independente no hook `use-attendance-view.ts`, inicializado por padrão no mês atual (`todayIso.slice(0, 7)`), alimentando uma série mensal dedicada (`monthlyDailySeries`) calculada sobre **todos os registros da equipe** filtrados exclusivamente pelo mês selecionado (`date.slice(0, 7) === selectedChartMonth`).
- **Rationale**:
  - Cumpre estritamente FR-008, FR-009 e FR-010: o gráfico "Presenças e Faltas por Treino" exibe sempre um único mês por vez, mesmo quando o filtro global da página estiver em "Todo o histórico" ou "Últimos 30 dias".
  - Lista de opções do seletor de mês inclui sempre o mês atual + todos os meses que possuem ao menos um treino registrado (ordenados do mais recente para o mais antigo), com rótulo amigável em PT-BR (ex.: `Novembro / 2026`).
- **Alternatives considered**:
  - *Substituir o filtro global da página por um filtro mensal*: rejeitada pois o usuário especificou o filtro mensal sob o gráfico "Presenças e Faltas por Treino" e o filtro global continua útil para a visão de temporada/30 dias nos demais painéis e relatórios.

## 5. Cores Semânticas e Consistência Visual

- **Decision**: Utilizar exclusivamente `var(--warning)` nos gráficos Recharts (`<Bar fill="var(--warning)" />` e `<Cell fill="var(--warning)" />`) e classes semânticas (`bg-warning/15 text-warning border-warning/30`) em badges, tabelas e KPIs.
- **Rationale**: Atende integralmente ao Design System do projeto (Constituição II — zero cores literais/hex) e garante legibilidade e contraste nos temas claro e escuro.
