# Feature Specification: Fases no Gantt e Marcos Recorrentes por Fase e Todos os Setores

**Feature Branch**: `015-gantt-phases-recurring-milestones`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "então vou precisar atualizar o gant. Preciso definir o projeto em fases. Fase 1 - ONBOARDING no gant vai parecer tipo abaixo da linha de datas vai ter outra linha com: FASES: FASE 1 - ONBOARDING eai essa fase vai ter uma cor: exemplo azul com transparencia para mostrar no gant quais tarefas estão dentro daquela fase. E os marcos recorrentes serão vinculados a fases e aparecerão no final da fase. Coloque a opção de um marco poder ser vinculado a TODOS setores ao inves de eu marcar um por um, no onboarding ele é vinculado a todos o setores."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Definir e visualizar fases do projeto no Gantt (Priority: P1)

Como gestor ou membro com permissão de edição no cronograma, quero dividir o projeto da temporada em fases cronológicas (como `Fase 1 - ONBOARDING`) com período de início, término e cor translúcida, para visualizar diretamente abaixo da linha de datas quais tarefas do Gantt pertencem a cada fase.

**Why this priority**: É a base visual e estrutural do pedido: sem as fases cadastradas e exibidas na linha do tempo com destaque translúcido sobre as atividades, não é possível organizar o projeto por fases nem posicionar marcos no fim delas.

**Independent Test**: Pode ser testado de forma independente acessando `/tarefas` na aba Gantt, criando a fase `Fase 1 - ONBOARDING` com cor azul e intervalo de datas, e verificando que a linha `FASES` aparece logo abaixo da linha de datas e projeta a faixa azul translúcida sobre as linhas de tarefas naquele intervalo.

**Acceptance Scenarios**:

1. **Given** o usuário está na visualização Gantt de `/tarefas` com permissão de edição, **When** cria uma nova fase informando nome (`Fase 1 - ONBOARDING`), data de início, data de término e cor semântica (ex: Azul), **Then** a fase é salva para a equipe/temporada atual e exibida imediatamente na linha `FASES`, logo abaixo da linha de datas.
2. **Given** existe ao menos uma fase cadastrada no Gantt, **When** o usuário visualiza o cronograma, **Then** a faixa da fase na linha `FASES` alinha-se exatamente ao intervalo `[início, término]` na escala temporal e projeta um fundo translúcido na cor escolhida sobre toda a altura das linhas de tarefas correspondentes àquele período.
3. **Given** uma fase já cadastrada no Gantt, **When** o usuário clica sobre o bloco da fase na linha `FASES` (com permissão de edição), **Then** pode editar nome, datas ou cor, ou excluir a fase, refletindo as alterações imediatamente no cronograma.
4. **Given** um usuário sem permissão de edição (ex: perfil somente leitura), **When** visualiza o Gantt, **Then** vê a linha `FASES` e as faixas translúcidas normalmente, sem controles de criação, edição ou exclusão.

---

### User Story 2 - Vincular marcos recorrentes a todos os setores (Priority: P1)

Como SuperAdmin gerenciando `/marcos-recorrentes`, quero poder vincular um marco recorrente a **Todos os setores** em uma única opção (como no caso do Onboarding), em vez de cadastrar o mesmo marco seis vezes separadamente, para simplificar o cadastro e garantir que a conclusão desse marco desbloqueie progresso para todos os setores.

**Why this priority**: Elimina duplicação manual imediata no cadastro de marcos transversais (como Onboarding) e simplifica a experiência do SuperAdmin e a visualização no Gantt.

**Independent Test**: Pode ser testado de forma independente em `/marcos-recorrentes` criando um marco com setor `Todos os setores`, verificando sua exibição na tabela, seu funcionamento nos filtros, sua sincronização como marco único no Gantt e sua contabilização no progresso de bancada de todos os setores quando concluído.

**Acceptance Scenarios**:

1. **Given** o SuperAdmin está em `/marcos-recorrentes` e abre o modal de criação ou edição de marco recorrente, **When** abre o seletor de setor, **Then** encontra a opção **"Todos os setores"** além dos setores individuais.
2. **Given** um marco recorrente foi salvo com **"Todos os setores"**, **When** a tabela de `/marcos-recorrentes` é renderizada, **Then** a coluna Setor exibe **"Todos os setores"** e o marco é sincronizado como um único marco no Gantt de cada equipe.
3. **Given** um marco recorrente vinculado a **"Todos os setores"** foi concluído no Gantt (ao menos 1 tarefa vinculada e 100% dos critérios aprovados), **When** o progresso de evolução de bancadas é calculado para qualquer setor da equipe, **Then** esse marco conta como concluído para todos os setores.

---

### User Story 3 - Vincular marcos recorrentes às fases e posicioná-los no final da fase (Priority: P2)

Como SuperAdmin e gestor de projeto, quero vincular marcos recorrentes a uma fase do projeto (ex: `Fase 1 - ONBOARDING`) para que esses marcos apareçam automaticamente posicionados no **final da fase** no Gantt e acompanhem automaticamente qualquer ajuste de data de término da fase.

**Why this priority**: Conecta o planejamento por fases aos marcos recorrentes de evolução, garantindo que o marco de validação de cada fase fique automaticamente na data de encerramento dela sem ajustes manuais repetitivos.

**Independent Test**: Pode ser testado criando a fase `Fase 1 - ONBOARDING` no Gantt (ex: 01/03 a 20/03), criando/editando um marco recorrente vinculado à fase `Fase 1 - ONBOARDING`, e verificando que o losango do marco aparece automaticamente na data `20/03` no Gantt; em seguida, alterando o término da fase para `25/03` e confirmando que o marco acompanha automaticamente para `25/03`.

**Acceptance Scenarios**:

1. **Given** o SuperAdmin está criando ou editando um marco recorrente em `/marcos-recorrentes`, **When** informa ou seleciona a fase vinculada (ex: `Fase 1 - ONBOARDING`), **Then** o vínculo de fase é persistido e exibido na listagem de marcos recorrentes.
2. **Given** uma equipe possui a fase `Fase 1 - ONBOARDING` cadastrada no Gantt com data de término `T` e existe um marco recorrente ativo vinculado à fase `Fase 1 - ONBOARDING`, **When** o Gantt da equipe é carregado ou sincronizado, **Then** o marco recorrente aparece automaticamente na data `T` (final da fase).
3. **Given** um marco recorrente está vinculado a uma fase existente no Gantt, **When** o usuário altera a data de término dessa fase para `T2`, **Then** a data alvo do marco no Gantt é atualizada automaticamente para `T2`.
4. **Given** existe um marco recorrente vinculado a uma fase cujo nome ainda não foi cadastrado no Gantt daquela equipe, **When** o Gantt é sincronizado, **Then** o marco continua sendo exibido normalmente na data padrão da temporada até que a fase correspondente seja criada, momento em que passa a ser reposicionado automaticamente para o final da fase.

### Edge Cases

- **Fases sem tarefas no intervalo**: A linha `FASES` ainda exibe o bloco da fase e estende a faixa translúcida pelo intervalo de datas no Gantt, mantendo a linha do tempo expandida para cobrir o início e o fim das fases cadastradas.
- **Data de término anterior à data de início**: O formulário de fase bloqueia o salvamento e exibe mensagem clara de validação (`Data de término deve ser igual ou posterior à data de início`).
- **Exclusão de uma fase com marcos vinculados**: A exclusão da fase não apaga os marcos do Gantt nem seus critérios/avaliações; apenas remove o vínculo com a fase, preservando a última data alvo do marco.
- **Múltiplas fases sobrepostas ou adjacentes**: A linha `FASES` renderiza os blocos de fase na ordem definida (`sortOrder`, depois `startDate`), garantindo legibilidade de título (com `truncate` e `title` tooltip) e contraste acessível em tema claro e escuro.
- **Marco recorrente editado de setor específico para "Todos os setores" (ou vice-versa)**: A alteração sincroniza o marco correspondente no Gantt e recalcula imediatamente o progresso de bancadas dos setores afetados.
- **Correspondência de nome de fase**: A associação entre o nome de fase no marco recorrente e a fase da equipe no Gantt ignora diferenças de maiúsculas/minúsculas e espaços extras nas pontas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir criar, editar, listar e excluir fases do projeto (`GanttPhase`) isoladas por equipe/temporada (`teamId`), contendo nome, data de início, data de término, cor semântica e ordem.
- **FR-002**: O sistema MUST validar que o nome da fase é obrigatório (mínimo 2 caracteres, máximo 80 caracteres) e que a data de término é igual ou posterior à data de início.
- **FR-003**: O Gantt em `/tarefas` MUST exibir uma linha dedicada de **`FASES`** imediatamente abaixo da linha de datas e acima da trilha de marcos e das linhas de tarefas.
- **FR-004**: O Gantt MUST renderizar cada fase na linha `FASES` alinhada ao intervalo `[startDate, endDate]` com seu nome (ex: `FASE 1 - ONBOARDING`) e projetar uma faixa de fundo translúcida na cor semântica da fase atravessando verticalmente a área de tarefas.
- **FR-005**: A paleta de cores das fases MUST utilizar exclusivamente tokens semânticos do Design System (ex: Azul/Primary, Verde/Success, Roxo/Purple, Laranja/Warning, Magenta, Amarelo/Amber, Pêssego/Peach, Vermelho/Destructive), funcionando adequadamente em modo claro e escuro.
- **FR-006**: O intervalo temporal visível do Gantt MUST considerar também as datas das fases cadastradas para que nenhuma fase fique oculta fora do horizonte da linha do tempo.
- **FR-007**: O cadastro e a edição de marcos recorrentes (`/marcos-recorrentes`) MUST oferecer a opção **"Todos os setores"** no campo de setor, além de cada setor individual.
- **FR-008**: Marcos recorrentes vinculados a **"Todos os setores"** MUST ser sincronizados como um único marco no Gantt de cada equipe e, quando concluídos, MUST contabilizar como concluídos no cálculo de progresso de bancada de todos os setores.
- **FR-009**: O cadastro e a edição de marcos recorrentes MUST permitir vincular opcionalmente uma fase (por nome de fase, com sugestão/seleção das fases já cadastradas ou digitação de nova fase).
- **FR-010**: Ao sincronizar marcos recorrentes no Gantt de uma equipe, qualquer marco recorrente vinculado a uma fase existente na equipe MUST ter sua data alvo automaticamente definida para a data de término (`endDate`) dessa fase.
- **FR-011**: Ao criar ou atualizar a data de término de uma fase no Gantt, todos os marcos vinculados a essa fase (ou marcos recorrentes cujo nome de fase coincida) MUST ter sua data alvo atualizada automaticamente para o novo final da fase.
- **FR-012**: Usuários sem permissão de edição no cronograma (ex: `AUDITOR`) MUST visualizar fases e marcos em modo somente leitura, sem poder criar, editar ou excluir fases.

### Key Entities *(include if feature involves data)*

- **Fase do Projeto (`GanttPhase`)**: Representa uma etapa cronológica do projeto de uma equipe/temporada. Atributos principais: identificador, equipe (`teamId`), nome (ex: `Fase 1 - ONBOARDING`), data de início, data de término, token de cor semântica, ordem de exibição. Relaciona-se com múltiplos marcos do Gantt.
- **Marco Recorrente (`RecurringSectorMilestone`)**: Modelo global gerenciado pelo SuperAdmin e replicado automaticamente no Gantt de todas as temporadas. Passa a suportar setor opcional (`null` representa **Todos os setores**) e nome de fase vinculada opcional (`phaseName`).
- **Marco do Gantt (`GanttMilestone`)**: Instância de marco no cronograma de uma equipe. Passa a aceitar vínculo opcional com uma `GanttPhase` (`phaseId`), herdando automaticamente a data de término da fase quando vinculado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um gestor consegue criar a fase `Fase 1 - ONBOARDING` no Gantt em menos de 30 segundos e visualizar imediatamente a linha `FASES` abaixo das datas e o destaque translúcido sobre as tarefas do período.
- **SC-002**: O SuperAdmin consegue cadastrar um marco recorrente de Onboarding para todos os setores em 1 única operação (redução de 83% no esforço em comparação a cadastrar 6 marcos separados).
- **SC-003**: 100% dos marcos recorrentes vinculados a uma fase cadastrada na equipe aparecem automaticamente na data final exata da fase e se reposicionam automaticamente quando a data final da fase é alterada.
- **SC-004**: 100% dos critérios de qualidade técnica (tipagem estrita, linting, testes unitários/de componente e responsividade mobile/desktop) passam sem regressões.

## Assumptions

- As fases são cadastradas por equipe/temporada (`teamId`) diretamente no Gantt (`/tarefas`), pois cada temporada possui calendário próprio de início e término.
- Como os marcos recorrentes são modelos globais válidos para todas as temporadas, o vínculo entre um marco recorrente e uma fase ocorre pelo nome normalizado da fase (`phaseName`), sendo resolvido para a `GanttPhase` correspondente de cada equipe no momento da sincronização ou atualização de fases.
- A cor padrão sugerida ao criar uma nova fase é Azul (`PRIMARY`), com transparência aplicada na grade do Gantt para preservar contraste e legibilidade das barras de tarefas e caminhos críticos.
- Os marcos manuais do Gantt também podem opcionalmente ser associados a uma fase ou manter data livre sem prejuízo ao fluxo existente.
