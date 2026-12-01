# Feature Specification: Micro-animações e Expressões Reativas dos Personagens do Escritório Virtual

**Feature Branch**: `010-office-avatar-animations`

**Created**: 2026-12-01

**Status**: Ready for Planning

**Input**: User description: "3. Micro-animações e Expressões Reativas (CSS puro): Hoje o avatar é estático (só sobe no hover). Com animações leves, o escritório ganha vida: Trabalhando (WORKING): mãozinhas alternando (digitando) e tela do monitor com brilho/pixels mudando sutilmente. Disponível (IDLE): piscar de olhos periódico + fumacinha subindo da xícara de café. Atrasado (OVERDUE): gotinha de suor pixelada estilo RPG/anime (tom bem-humorado, sem parecer bronca). Tarefa recém-concluída: pose rápida de comemoração (braços para cima) + balão temporário 'Concluída! +20 pts'. Em Streak ativo: um pequeno ícone de faísca/chama pixelada ao lado do nome ou na mesa. Respeitando preferência de movimento reduzido."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Expressões e movimentos contínuos por estado operacional (Priority: P1)

Como integrante da equipe visualizando o escritório virtual, quero que cada personagem reflita visualmente e de forma viva o seu estado operacional atual (trabalhando, disponível ou com tarefa em atraso), para que o mapa da equipe pareça um ambiente dinâmico e fácil de interpretar em um único olhar.

**Why this priority**: É a fundação da experiência de vida no escritório virtual, impactando imediatamente 100% dos personagens exibidos na planta sem depender de eventos pontuais.

**Independent Test**: Pode ser testada isoladamente abrindo o escritório virtual com integrantes nos três estados (trabalhando, disponível e atrasado) e verificando que cada estado exibe sua expressão e micro-animação distinta, sem comprometer a leitura do nome ou do balão de tarefa.

**Acceptance Scenarios**:

1. **Given** um integrante com estado operacional "Trabalhando" (`WORKING`), **When** o escritório virtual é exibido, **Then** o personagem apresenta movimento contínuo alternado das mãos sugerindo digitação e o monitor de sua bancada exibe atividade visual sutil e contínua.
2. **Given** um integrante com estado operacional "Disponível" (`IDLE`), **When** o escritório virtual é exibido, **Then** o personagem pisca os olhos periodicamente e a caneca de café exibe vapor sutil subindo de forma contínua.
3. **Given** um integrante com estado operacional "Atrasado" (`OVERDUE`), **When** o escritório virtual é exibido, **Then** o personagem exibe uma gotinha de suor animada em tom leve e bem-humorado e o monitor da bancada mantém indicação visual de alerta sem ofuscar o rosto ou o nome do integrante.

---

### User Story 2 - Comemoração temporária de tarefa recém-concluída (Priority: P2)

Como integrante da equipe, quero que meu personagem (ou o de um colega) faça uma breve comemoração visual com os braços erguidos e exiba um balão de recompensa `"Concluída! +20 pts"` quando uma tarefa for recém-concluída, para reforçar positivamente cada entrega feita pela equipe.

**Why this priority**: Conecta diretamente o ato de concluir tarefas a um reforço visual imediato e motivador, estimulando os jovens da equipe a manterem o progresso das entregas atualizado.

**Independent Test**: Pode ser testada simulando o aumento de tarefas concluídas de um integrante entre duas atualizações do escritório (ou exibindo um integrante com conclusão registrada na janela recente) e confirmando a pose de comemoração, o balão `"Concluída! +20 pts"` e o retorno automático ao estado normal ao fim da janela de celebração.

**Acceptance Scenarios**:

1. **Given** um integrante visível no escritório virtual, **When** uma nova conclusão de tarefa é detectada para esse integrante durante uma atualização do painel ou dentro da janela recente de conclusão, **Then** o personagem assume a pose de comemoração com os braços erguidos e expressão alegre, e exibe o balão temporário `"Concluída! +20 pts"`.
2. **Given** um personagem em estado temporário de comemoração, **When** o período breve de celebração termina, **Then** o personagem retorna automaticamente à pose e ao balão correspondentes ao seu estado operacional atual (`WORKING`, `OVERDUE` ou `IDLE`).
3. **Given** um integrante com tarefa atrasada que acabou de concluir outra tarefa, **When** a celebração temporária é acionada, **Then** a celebração tem prioridade visual temporária durante o período curto de comemoração e depois cede lugar novamente ao estado operacional vigente.

---

### User Story 3 - Indicador de sequência ativa (Streak) na estação do integrante (Priority: P2)

Como integrante que mantém regularidade nos treinos e atividades da equipe, quero que meu personagem exiba um pequeno ícone de faísca/chama animada junto à identificação ou bancada enquanto eu mantiver uma sequência ativa de presenças consecutivas, para sentir reconhecimento pela minha constância.

**Why this priority**: Premia consistência e engajamento recorrente aproveitando os registros de presença já existentes na plataforma, sem exigir novas ações manuais do usuário.

**Independent Test**: Pode ser testada exibindo integrantes com 2 ou mais presenças em dias consecutivos recentes versus integrantes com 0 ou 1 presença consecutiva, verificando que apenas os integrantes em sequência ativa exibem o indicador de chama/faísca e a contagem acessível da sequência.

**Acceptance Scenarios**:

1. **Given** um integrante com 2 ou mais dias consecutivos de presença registrados até o dia atual (ou dia útil/treino imediatamente anterior), **When** o escritório virtual é exibido, **Then** um ícone discreto de chama/faísca animada aparece junto à plaqueta do nome ou bancada do integrante.
2. **Given** um integrante sem sequência ativa (menos de 2 dias consecutivos ou sequência quebrada há mais de 1 dia), **When** o escritório virtual é exibido, **Then** nenhum ícone de chama/faísca é exibido para esse integrante.
3. **Given** um integrante com sequência ativa visível no escritório, **When** o usuário passa o cursor ou foca no indicador de sequência, **Then** uma descrição acessível informa a quantidade de dias consecutivos (por exemplo, `"Sequência ativa: 3 dias"`).

---

### User Story 4 - Conforto visual com preferência de movimento reduzido (Priority: P3)

Como usuário sensível a movimentos contínuos na tela, quero que todas as micro-animações dos personagens respeitem a preferência de movimento reduzido do meu sistema operacional, exibindo poses estáticas claras sem piscar ou oscilar, para usar o escritório virtual com conforto.

**Why this priority**: Garante acessibilidade e conforto visual sem perder a semântica dos estados (comemoração, streak, atraso, trabalhando e disponível).

**Independent Test**: Pode ser testada ativando a preferência de movimento reduzido no dispositivo/navegador e verificando que as animações contínuas ficam pausadas/desabilitadas enquanto todas as informações visuais (pose, gotinha de suor, caneca, chama de streak e balão de conclusão) continuam visíveis.

**Acceptance Scenarios**:

1. **Given** um usuário com a preferência de movimento reduzido ativada no dispositivo, **When** o escritório virtual é carregado, **Then** nenhuma animação contínua de digitação, piscar, vapor, suor ou chama fica em movimento.
2. **Given** a preferência de movimento reduzido ativada, **When** um integrante está em qualquer estado (incluindo comemoração ou streak), **Then** todos os elementos visuais e textos informativos permanecem legíveis e estáticos.

---

### Edge Cases

- **Múltiplos integrantes no mesmo escritório**: As micro-animações de diferentes personagens não devem ficar rigidamente sincronizadas de forma robótica (por exemplo, todos piscando no exato mesmo milissegundo); deve haver variação sutil de ritmo/atraso por personagem para parecer natural.
- **Integrante filtrado/esmaecido (dimmed)**: Quando filtros de busca/setor deixam personagens esmaecidos, os elementos visuais não devem competir por atenção visual com os personagens destacados.
- **Múltiplas conclusões em sequência**: Se um integrante concluir mais de uma tarefa em um intervalo curto, o temporizador de comemoração deve reiniciar de forma limpa sem acumular balões duplicados ou travar o personagem em pose festiva.
- **Cálculo de Streak sem presenças registradas**: Se a equipe ainda não possuir registros de presença, todos os integrantes devem ter sequência igual a `0` sem erros ou indicadores vazios.
- **Mudança de tema (Claro / Escuro)**: Todas as cores da gotinha de suor, vapor do café, brilho do monitor, balão de celebração e chama de streak devem manter alto contraste tanto no modo claro quanto no modo escuro.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST exibir micro-animação contínua de digitação (movimento alternado das mãos) e variação sutil de atividade na tela do monitor para personagens no estado `WORKING`.
- **FR-002**: O sistema MUST exibir micro-animação periódica de piscar de olhos e vapor subindo da caneca de café para personagens no estado `IDLE`.
- **FR-003**: O sistema MUST exibir micro-animação de gota de suor em tom leve e bem-humorado para personagens no estado `OVERDUE`, preservando a leitura do rosto e do balão de tarefa.
- **FR-004**: O sistema MUST detectar quando um integrante concluiu uma tarefa recentemente — tanto por incremento no contador de tarefas concluídas entre atualizações do escritório quanto por tarefa concluída na janela recente — e acionar o estado temporário de comemoração.
- **FR-005**: Durante o estado temporário de comemoração, o sistema MUST renderizar o personagem com pose de braços erguidos e expressão alegre e exibir o balão temporário com a mensagem `"Concluída! +20 pts"`.
- **FR-006**: O estado temporário de comemoração MUST encerrar automaticamente após um período breve (padrão de 6 segundos) e restaurar o estado operacional vigente do personagem.
- **FR-007**: O sistema MUST calcular a sequência ativa de dias consecutivos de presença (`streakDays`) para cada integrante a partir dos registros de presença existentes da equipe.
- **FR-008**: Um integrante MUST ser considerado em sequência ativa quando possuir 2 ou mais dias consecutivos de presença ancorados no dia atual ou no dia imediatamente anterior.
- **FR-009**: O sistema MUST exibir um ícone compacto e animado de chama/faísca junto à identificação do personagem exclusivamente para integrantes em sequência ativa, acompanhado de texto acessível indicando o total de dias consecutivos.
- **FR-010**: O sistema MUST aplicar leve defasagem determinística no início das animações de cada personagem para evitar sincronismo artificial quando múltiplos personagens são exibidos simultaneamente.
- **FR-011**: O sistema MUST respeitar a preferência de movimento reduzido do usuário, desabilitando animações contínuas sem ocultar informações ou poses estáticas.
- **FR-012**: O sistema MUST manter total compatibilidade com os temas claro e escuro, sem cores fixas desconectadas da identidade visual da plataforma e sem adicionar poluição visual excessiva.

### Key Entities *(include if feature involves data)*

- **Estado Reativo do Personagem**: Conjunto de atributos derivados que determinam a expressão e micro-animação exibida por um integrante no escritório: estado operacional (`WORKING`, `OVERDUE`, `IDLE`), sinalização de comemoração temporária (`isCelebrating`), duração da celebração e sequência ativa de presença (`streakDays`).
- **Sequência de Presença (Streak)**: Contagem de dias consecutivos com registro de presença de um integrante na equipe até a data de referência (hoje ou ontem).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos 3 estados operacionais (`WORKING`, `IDLE`, `OVERDUE`) exibem expressões e micro-animações visualmente distintas e identificáveis em menos de 2 segundos de observação do escritório virtual.
- **SC-002**: Ao detectar a conclusão de uma tarefa, o personagem inicia a pose de comemoração e exibe `"Concluída! +20 pts"` imediatamente (em menos de 100ms após atualização dos dados) e retorna ao estado regular automaticamente após 6 segundos, sem intervenção manual.
- **SC-003**: 100% dos integrantes com 2 ou mais dias consecutivos de presença recebem o indicador de chama/faísca com contagem exata de dias, e 0% dos integrantes sem sequência ativa exibem o indicador.
- **SC-004**: 100% das micro-animações são desabilitadas automaticamente quando o usuário ativa a preferência de movimento reduzido no dispositivo, mantendo 100% das informações de estado visíveis.
- **SC-005**: A adição das micro-animações não degrada a responsividade da interação no mapa (seleção de integrante, zoom e filtros continuam instantâneos com 20+ personagens simultâneos).

## Assumptions

- O sistema de pontos oficial da plataforma ainda não possui persistência própria de pontuação em banco de dados; portanto, o texto `"+20 pts"` no balão temporário atua como reforço visual simbólico de recompensa imediata na comemoração, alinhado à futura camada de gamificação.
- O cálculo de sequência ativa (`streakDays`) reutiliza exclusivamente os registros de presença (`TrainingAttendance`) já consultados pelo escritório virtual, evitando novas tabelas ou alterações destrutivas no banco de dados nesta etapa.
- A detecção de tarefa recém-concluída combina dois gatilhos: (a) incremento de `doneTasksCount` entre snapshots durante a sessão aberta no escritório e (b) tarefas marcadas como `DONE` cuja última atualização ocorreu nos últimos 2 minutos antes do carregamento do snapshot (para que o usuário também veja a celebração se acabou de concluir uma tarefa na tela de `/tarefas` e abriu `/office` em seguida).
- O escritório virtual (`/office`) é a superfície onde os personagens pixel-art são exibidos; nenhuma alteração destrutiva de layout ou remoção de funcionalidades existentes do escritório faz parte deste escopo.
