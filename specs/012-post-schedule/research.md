# Research: Módulo Post Schedule (Calendário Editorial, Feriados e Aniversários)

**Feature**: `012-post-schedule` | **Date**: 2026-11-30

## 1. Cálculo de Feriados Nacionais Brasileiros (Fixos e Móveis)

- **Decision**: Implementar um utilitário puro e determinístico em `stem-erp/src/lib/brazilian-holidays.ts` utilizando o algoritmo astronômico de Meeus/Jones/Butcher para cálculo do Domingo de Páscoa para qualquer ano `Y`, derivando dele os feriados móveis (Segunda/Terça de Carnaval `Páscoa - 48 / -47`, Sexta-feira Santa `Páscoa - 2`, Páscoa `Páscoa + 0`, Corpus Christi `Páscoa + 60`) somados aos feriados nacionais fixos oficiais vigentes no Brasil (incluindo o Dia da Consciência Negra em 20/11, instituído nacionalmente pela Lei nº 14.759/2023).
- **Rationale**: Elimina dependência de APIs externas (evitando falhas de rede, rate-limits ou latência), funciona offline/em testes determinísticos em `< 1ms`, suporta qualquer ano passado ou futuro sem necessidade de manutenção manual anual e garante 100% de precisão verificável por testes unitários.
- **Alternatives considered**:
  - *Consumir BrasilAPI / Nager.Date em tempo de execução*: Rejeitado por introduzir ponto único de falha externo, latência e flakiness em testes automatizados.
  - *Armazenar feriados nacionais estaticamente no banco de dados*: Rejeitado por exigir carga manual a cada novo ano e duplicar dados universais.

## 2. Armazenamento e Projeção de Datas Sem Deslocamento de Fuso Horário (UTC Drift)

- **Decision**: Armazenar `birthDate` (em `User`), `scheduledDate` (em `ScheduledPost`) e `date` (em `CustomHoliday`) no PostgreSQL como `DateTime @db.Date` (ou string ISO `YYYY-MM-DD` na borda de validação Zod convertida em data UTC meio-dia/data pura `@db.Date`), serializando sempre como string `YYYY-MM-DD` nos DTOs enviados ao cliente.
- **Rationale**: Em fusos negativos como `America/Sao_Paulo` (`UTC-3`), datas salvas como `2026-04-21T00:00:00.000Z` e convertidas com `new Date()` no browser sofrem recuo para o dia anterior (`20/04`). Usar `@db.Date` no PostgreSQL e trafegar strings `YYYY-MM-DD` (tratadas com utilitários puros de dia/mês/ano sem conversão de timezone) elimina 100% dos bugs de deslocamento de 1 dia em feriados, aniversários e agendamentos.
- **Alternatives considered**:
  - *Timestamp completo `DateTime` com timezone*: Rejeitado para datas de calendário puro (aniversário/feriado/dia do post), pois causa deslocamento entre servidores UTC e clientes `UTC-3`. O horário opcional do post (`scheduledTime`) será armazenado separadamente como string `HH:mm` validada por Zod.

## 3. Regra de Aniversário em 29 de Fevereiro (Ano Bissexto) e Exclusão de Superadmin

- **Decision**:
  - Criar função pura `projectBirthdayToYear(birthDateIso: string, targetYear: number): string` que projeta `(month, day)` para `targetYear`, mapeando `02-29` para `02-28` quando `targetYear` não for bissexto.
  - No backend (`auth-service.ts` e `post-schedule-service.ts`), filtrar sempre `role: { not: "SUPER_ADMIN" }`, `isActive: true` e `birthDate: { not: null }`.
  - Na validação Zod (`createMemberSchema` e `updateMemberAccessSchema`), utilizar `superRefine`: quando `role !== "SUPER_ADMIN"`, exigir `birthDate` válida no formato `YYYY-MM-DD` e `<= hoje`; quando `role === "SUPER_ADMIN"`, forçar `birthDate = null` (ignorando qualquer valor enviado).
- **Rationale**: Garante enforcement em duas camadas (UI + Server Action/Service), protege integridade para contas legadas sem bloquear login, e assegura 0% de vazamento de Superadmin no calendário.
- **Alternatives considered**:
  - *Validação apenas no frontend*: Rejeitado por violar a Constituição (regras críticas devem ser validadas via Zod no backend).

## 4. Vínculo com Temporada Ativa (`season`) e Multitenancy

- **Decision**: Na arquitetura atual do `stem-erp`, a Temporada ativa da equipe é representada pelo campo `Team.season` (ex.: `"2025/2026"`). Portanto, `ScheduledPost` armazenará `teamId` (FK obrigatória para `Team`) e `season` (`String`, preenchido com a temporada ativa da equipe, com fallback seguro para o ano corrente caso `team.season` seja nulo). As consultas de `ScheduledPost` filtram sempre por `{ teamId, season: activeSeason }`. Já `CustomHoliday` pertence a `teamId` (com `isRecurring: Boolean @default(true)`), mantendo feriados municipais/estaduais úteis em qualquer ano.
- **Rationale**: Alinha-se exatamente ao modelo existente de `Team.season` sem criar tabelas redundantes, respeitando a clarificação de que posts acompanham a temporada ativa da equipe.
- **Alternatives considered**:
  - *Criar uma nova tabela `Season` desconectada do restante do ERP*: Rejeitado por duplicar o conceito de temporada já consolidado em `Team.season` e `SeasonProvider`.

## 5. Controle de Acesso (RBAC) e Permissão Granular de Módulo

- **Decision**: Adicionar a coluna booleana `canAccessPostSchedule Boolean @default(true)` em `User`, expor `"postSchedule"` em `SystemModuleKey` e `UserModulePermissionsDTO`, registrar a rota `/post-schedule` no middleware de proteção de rotas e na matriz de `/permissoes`, e adicionar o item dedicado **Post Schedule** em `AppSidebar` e `MobileNavDrawer`. Nas Server Actions de mutação (`create`, `update`, `delete` de posts e datas comemorativas), exigir sessão autenticada + acesso ao módulo (`canAccessPostSchedule || isSuperAdmin`) + `role !== "AUDITOR"`.
- **Rationale**: Segue 100% o padrão existente da spec `003-module-access-permissions` e garante o comportamento definido na clarificação (todos os membros com acesso ao módulo escrevem, exceto `AUDITOR` somente leitura).
- **Alternatives considered**:
  - *Acoplar Post Schedule dentro da permissão `canAccessCommunication`*: Rejeitado porque o usuário solicitou explicitamente um módulo dedicado na barra lateral e o sistema gerencia permissões por módulo independente.

## 6. Arquitetura de UI do Calendário e Cronograma

- **Decision**:
  - Construir um grid de calendário mensal dedicado (7 colunas Dom–Sáb, responsivo mobile-first) usando tokens semânticos do Design System (`bg-card`, `border-border`, `bg-primary`, `bg-warning`, `bg-purple`, `bg-success`) e estilização com `tailwind-variants` (`tv()` com slots).
  - Utilizar o ícone `Cake` do `lucide-react` para aniversariantes (bolinho), `Flag` / `Sparkles` para feriados e datas comemorativas, e indicadores semânticos por status para posts.
  - Alternância limpa entre visão **Calendário** (padrão) e **Cronograma (Tabela)** utilizando `Tabs` do `shadcn/ui`, com a tabela seguindo estritamente `@tanstack/react-table` com `pageSize: 10` fixo, rodapé de 4 botões de navegação e coluna de ações com botão de engrenagem (`Settings` + `DropdownMenu`).
  - Clicar em um dia abre um `Dialog` de **Detalhes do Dia** listando feriados, aniversariantes (com bolinho) e posts daquele dia, com atalho `+ Agendar Post neste dia`.
- **Rationale**: O componente `calendar.tsx` (`react-day-picker`) é ideal para seleção de datas em formulários (date picker), enquanto um grid mensal editorial customizado com `tv()` permite renderizar múltiplos itens por célula (feriados, bolinhos de aniversário, cards de posts e "+N mais") com clareza visual e acessibilidade sem brigar com o layout interno do `react-day-picker`.
- **Alternatives considered**:
  - *Forçar múltiplos eventos dentro do `react-day-picker`*: Rejeitado por limitar severamente a exibição de múltiplos badges/itens por dia e a responsividade mobile.
