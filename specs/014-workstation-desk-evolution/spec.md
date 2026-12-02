# Feature Specification: Evolução Visual da Bancada em 7 Níveis por Marcos do Setor

**Feature Branch**: `014-workstation-desk-evolution`

**Created**: 2026-12-01

**Status**: Ready for Planning

**Input**: User description: "2. Evolução Visual da Bancada (PixelWorkstationDesk) - Hoje todas as mesas são iguais. Conforme o integrante acumula marcos/patente na temporada, a estação de trabalho dele evolui em pixel art em 7 níveis com títulos gerais para todos os setores: 1. Calouro, 2. Colaborador, 3. Titular, 4. Especialista, 5. Referência, 6. Lenda da Temporada, 7. Mestre Gênesis. As mesas não podem ser compradas; são desbloqueadas exclusivamente cumprindo marcos do setor que ficam sempre no Gantt (recorrentes em todas as temporadas, a serem detalhados posteriormente). Deixar o SuperAdmin com tudo desbloqueado para poder testar todas as 7 mesas."

## Clarifications

### Session 2026-12-01

- Q: Como o cumprimento dos marcos do setor no Gantt deve destravar os níveis 2 a 7 da bancada? → A: Contagem acumulativa de marcos recorrentes concluídos do setor (1 marco concluído = Nível 2, 2 marcos = Nível 3, ..., 6 ou mais marcos = Nível 7), independente da ordem cronológica de conclusão.
- Q: Quando um marco do setor é concluído no Gantt, quem recebe o desbloqueio do novo nível de bancada? → A: Todos os integrantes ativos daquele setor (a equipe opera normalmente com 1 responsável por setor, portanto o marco concluído do setor desbloqueia diretamente para os membros do setor).
- Q: Como os marcos recorrentes do setor no Gantt devem ser marcados para contar na evolução da bancada? → A: Apenas o SuperAdmin cria e gerencia esses marcos recorrentes em um módulo dedicado "Marcos Recorrentes" dentro da seção "Equipe & Acessos"; esses marcos recorrentes são refletidos no Gantt de todas as temporadas para que o setor os conclua e destrave os níveis 2 a 7 da bancada.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Evolução visual das 7 bancadas no Escritório Virtual (Priority: P1)

Como integrante da equipe visualizando o escritório virtual, quero que a bancada e a cadeira de cada integrante evoluam visualmente ao longo de 7 níveis distintos — *Calouro*, *Colaborador*, *Titular*, *Especialista*, *Referência*, *Lenda da Temporada* e *Mestre Gênesis* — para que o progresso real de cada pessoa fique visível diretamente no mapa compartilhado sem poluir a tela com textos ou selos excessivos.

**Why this priority**: É a entrega central de identidade e recompensa visual no mapa. Diferencia imediatamente cada estação de trabalho de forma elegante e intuitiva.

**Independent Test**: Pode ser testada isoladamente renderizando estações nos 7 níveis (1 a 7) no escritório virtual e verificando que cada nível apresenta elementos visuais próprios na bancada e na cadeira, mantendo compatibilidade com as mãos digitando, reflexo azul suave no rosto, temas claro/escuro e leitura da plaqueta do nome.

**Acceptance Scenarios**:

1. **Given** um integrante no **Nível 1 (Calouro)**, **When** o escritório virtual é exibido, **Then** sua estação apresenta mesa simples com notebook compacto e cadeira básica.
2. **Given** integrantes nos **Níveis 2 a 7**, **When** o escritório virtual é exibido, **Then** cada estação exibe sua evolução correspondente:
   - **Nível 2 (Colaborador)**: monitor widescreen + caderno/bloco + caneca da equipe;
   - **Nível 3 (Titular)**: dual-monitor + mini carrinho da equipe sobre a mesa;
   - **Nível 4 (Especialista)**: dual-monitor + cadeira ergonômica na cor do setor + plantinha e luminária de mesa;
   - **Nível 5 (Referência)**: mesa executiva escura com friso na cor do setor + dual-monitor + mini troféu prateado + cadeira ergonômica alta;
   - **Nível 6 (Lenda da Temporada)**: bancada Pit-Wall escura com detalhe dourado sutil, setup triplo de monitores, mini troféu dourado, cadeira racing com destaque dourado e filete luminoso discreto na cor do setor;
   - **Nível 7 (Mestre Gênesis)**: todos os elementos do Nível 6 acrescidos de emblema/flâmula da equipe na bancada e destaque sutil no troféu dourado.
3. **Given** uma bancada em qualquer um dos 7 níveis, **When** o integrante está em atividade, disponível, atrasado ou comemorando, **Then** a bancada mantém as mãos digitando visíveis, o nome legível e nenhum elemento obstrui o rosto ou o balão de tarefa.

---

### User Story 2 - Desbloqueio exclusivo por Marcos Recorrentes do Setor no Gantt (Priority: P2)

Como integrante ou gestor da equipe, quero que os níveis 2 a 7 da bancada sejam desbloqueados exclusivamente pelo cumprimento dos marcos recorrentes do respectivo setor cadastrados no cronograma (Gantt), sem possibilidade de compra com pontos, para que a evolução da mesa reflita entregas reais e estratégicas da temporada.

**Why this priority**: Estabelece a regra de mérito real da funcionalidade: mesas não são itens cosméticos compráveis, mas sim conquistas vinculadas aos marcos oficiais do setor que se repetem em todas as temporadas.

**Independent Test**: Pode ser testada vinculando marcos recorrentes de um setor no Gantt aos níveis 2 a 7, concluindo os critérios de aceitação desses marcos progressivamente e verificando que o nível de bancada desbloqueado para integrantes daquele setor avança automaticamente conforme cada marco é cumprido, sem qualquer opção de compra por pontos.

**Acceptance Scenarios**:

1. **Given** um integrante cujo setor ainda não concluiu nenhum marco vinculado no Gantt, **When** o escritório virtual é carregado, **Then** sua estação é exibida no **Nível 1 (Calouro)**.
2. **Given** um marco recorrente do setor marcado como concluído/atingido no Gantt e vinculado a um nível de bancada (entre 2 e 7), **When** o escritório virtual é atualizado, **Then** os integrantes daquele setor passam a ter aquele nível de bancada desbloqueado automaticamente.
3. **Given** um integrante visualizando as bancadas no Vestiário ou no painel de progresso, **When** ele observa os níveis de mesa ainda bloqueados, **Then** o sistema informa claramente qual marco do setor no Gantt é necessário para desbloqueá-lo e não exibe nenhum botão de compra ou preço em pontos.
4. **Given** uma nova temporada iniciada para a equipe, **When** os marcos recorrentes do setor são recriados ou reiniciados no Gantt da nova temporada, **Then** a progressão das bancadas acompanha os marcos concluídos na temporada vigente.

---

### User Story 3 - Acesso total de SuperAdmin para testar todas as 7 bancadas (Priority: P2)

Como SuperAdmin da plataforma, quero ter todos os 7 níveis de bancada desbloqueados automaticamente e poder alternar livremente entre qualquer uma das 7 mesas no meu perfil, para validar o visual, o alinhamento com o avatar e o contraste nos temas claro e escuro antes de liberar os marcos para a equipe.

**Why this priority**: Permite validação visual e operacional imediata das 7 bancadas sem depender de simular manualmente a conclusão de todos os marcos do Gantt.

**Independent Test**: Pode ser testada acessando o escritório virtual autenticado como SuperAdmin, abrindo a seleção de bancada, confirmando que todos os 7 níveis (*Calouro* a *Mestre Gênesis*) aparecem desbloqueados, escolhendo qualquer nível (por exemplo Nível 6 ou Nível 7), salvando e verificando a bancada escolhida renderizada no mapa.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com perfil **SuperAdmin**, **When** ele abre o seletor de bancadas no Vestiário, **Then** todos os 7 níveis (*Calouro* a *Mestre Gênesis*) são exibidos como desbloqueados e selecionáveis.
2. **Given** um **SuperAdmin** escolhendo qualquer nível de bancada (1 a 7) e confirmando, **When** ele retorna ao escritório virtual, **Then** sua estação no mapa exibe imediatamente a bancada escolhida para inspeção visual.
3. **Given** um integrante comum (não SuperAdmin) que ainda não desbloqueou o Nível 6 ou Nível 7 pelos marcos do setor, **When** ele abre o seletor de bancadas, **Then** os níveis não alcançados aparecem bloqueados e não podem ser equipados nem salvos.

---

### User Story 4 - Visibilidade do título atual e acompanhamento dos marcos da bancada (Priority: P3)

Como integrante da equipe, quero ver o meu título atual (de *Calouro* a *Mestre Gênesis*) e acompanhar quais marcos do meu setor já foram concluídos ou ainda faltam para alcançar o próximo nível de bancada, para saber exatamente o que falta entregar no cronograma.

**Why this priority**: Dá transparência à progressão sem adicionar ruído visual ao mapa principal, concentrando os detalhes no inspetor do integrante e no Vestiário.

**Independent Test**: Pode ser testada selecionando um integrante no painel lateral do escritório virtual e abrindo o Vestiário, verificando a exibição do título de patente correspondente ao nível da bancada e a lista objetiva de níveis (1 a 7) com status de desbloqueio e nome do marco do setor associado.

**Acceptance Scenarios**:

1. **Given** um integrante selecionado no painel lateral do escritório virtual, **When** o painel exibe seus detalhes, **Then** o título correspondente ao seu nível atual de bancada (ex.: *Titular*, *Especialista*) é exibido de forma discreta.
2. **Given** o Vestiário aberto pelo integrante na seção de Bancadas, **When** ele consulta os 7 níveis, **Then** cada nível exibe seu título, pré-visualização da bancada, status (Desbloqueado/Bloqueado) e o marco do setor no Gantt associado (ou indicação de "Marco do setor a definir" caso o setor ainda não tenha configurado o marco daquele nível).

---

### Edge Cases

- **Setor sem marcos configurados ainda**: Como os marcos exatos de cada setor serão elaborados e cadastrados posteriormente no Gantt, o sistema deve operar sem erros quando um setor ainda não possuir marcos vinculados para alguns ou todos os níveis 2–7, exibindo *Calouro* (Nível 1) para integrantes comuns e indicando claramente *"Marco do setor a definir"* nos níveis sem vínculo.
- **Integrante sem setor definido**: Integrantes que não pertencem a um setor específico (exibidos na Copa & Lounge) permanecem no Nível 1 (*Calouro*), salvo se possuírem perfil SuperAdmin (que mantém os 7 níveis liberados).
- **Marcos concluídos fora de ordem**: Como o desbloqueio segue contagem acumulativa de marcos concluídos do setor (`nível = min(7, 1 + marcosConcluídosDoSetor)`), concluir qualquer marco do setor avança a progressão imediatamente sem depender da ordem cronológica.
- **Mesa desocupada no mapa**: Bancadas vazias (sem integrante alocado) continuam renderizando a bancada básica (Nível 1) de forma limpa.
- **Tentativa de equipar bancada bloqueada ou comprar bancada**: Qualquer tentativa de salvar um nível de bancada ainda não desbloqueado pelo integrante (fora do perfil SuperAdmin) deve ser rejeitada com mensagem clara, e em nenhuma hipótese deve existir compra de bancada com pontos.
- **Perfil somente leitura (Auditor)**: Usuários com perfil Auditor visualizam as bancadas evoluídas de todos os integrantes no mapa, mas não podem alterar ou salvar seleções de bancada.
- **Tema claro/escuro e movimento reduzido**: Todas as 7 bancadas devem manter contraste legível nos temas claro e escuro, e qualquer brilho sutil do Nível 7 deve respeitar a preferência de movimento reduzido do dispositivo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST suportar exatamente **7 níveis progressivos de bancada** com os seguintes títulos canônicos e gerais para todos os setores:
  1. Nível 1 — **Calouro**
  2. Nível 2 — **Colaborador**
  3. Nível 3 — **Titular**
  4. Nível 4 — **Especialista**
  5. Nível 5 — **Referência**
  6. Nível 6 — **Lenda da Temporada**
  7. Nível 7 — **Mestre Gênesis**
- **FR-002**: O sistema MUST renderizar 7 variações visuais progressivas e claramente distinguíveis de bancada e cadeira no escritório virtual, mantendo total legibilidade do personagem, das mãos digitando, do reflexo azul suave no rosto e da plaqueta de nome.
- **FR-003**: O sistema MUST proibir a compra de bancadas com pontos da temporada; nenhuma bancada pode possuir preço em pontos ou opção de aquisição monetizada/pontuada.
- **FR-004**: O sistema MUST desbloquear os níveis 2 a 7 da bancada para todos os integrantes ativos de um setor exclusivamente por contagem acumulativa de **marcos recorrentes do setor** concluídos no Gantt na temporada vigente (`0 marcos = Nível 1`, `1 marco = Nível 2`, `2 marcos = Nível 3`, `3 marcos = Nível 4`, `4 marcos = Nível 5`, `5 marcos = Nível 6`, `6 ou mais marcos = Nível 7`), independente da ordem de conclusão.
- **FR-005**: O sistema MUST disponibilizar, exclusivamente para o perfil **SuperAdmin**, um módulo **"Marcos Recorrentes"** dentro da seção **"Equipe & Acessos"**, permitindo criar, editar, ativar/desativar e remover marcos recorrentes por setor (que passam a constar automaticamente no Gantt de todas as temporadas para acompanhamento e conclusão pelas equipes).
- **FR-006**: O sistema MUST conceder automaticamente todos os 7 níveis de bancada desbloqueados para usuários com perfil **SuperAdmin**, permitindo selecionar e testar qualquer uma das 7 bancadas no escritório virtual.
- **FR-007**: O sistema MUST permitir que o integrante autenticado visualize todos os 7 níveis de bancada e escolha qual bancada exibir entre os níveis já desbloqueados para si (com a bancada mais alta desbloqueada como padrão automático caso não escolha outra).
- **FR-008**: O sistema MUST impedir que integrantes comuns (não SuperAdmin) equipem ou salvem níveis de bancada ainda não desbloqueados pelos marcos de seu setor, rejeitando tentativas inválidas de forma clara.
- **FR-009**: O sistema MUST exibir o título atual do integrante (de *Calouro* a *Mestre Gênesis*) de forma discreta no painel de detalhes do integrante e na seção de Bancadas do Vestiário, sem poluir a planta principal do escritório.
- **FR-010**: O sistema MUST manter total compatibilidade com os temas claro e escuro, com dispositivos móveis e com a preferência de movimento reduzido do usuário.
- **FR-011**: O sistema MUST restringir a gestão do módulo "Marcos Recorrentes" exclusivamente ao perfil **SuperAdmin**, e restringir alterações de preferência de bancada a perfis com permissão de edição, mantendo usuários com perfil Auditor estritamente em modo de leitura.

### Key Entities *(include if feature involves data)*

- **Nível de Bancada (Workstation Tier)**: Definição canônica de cada um dos 7 níveis (número de 1 a 7, título oficial de *Calouro* a *Mestre Gênesis* e descrição visual da estação).
- **Marco Recorrente de Setor (Catálogo Global do SuperAdmin)**: Modelo recorrente gerenciado pelo SuperAdmin em "Equipe & Acessos → Marcos Recorrentes" (setor, título, descrição/critérios padrão e status ativo), refletido no Gantt de todas as temporadas para contar no desbloqueio acumulativo das bancadas (níveis 2 a 7).
- **Preferência de Bancada do Integrante**: Escolha opcional salva no perfil do integrante indicando qual nível de bancada (dentre os já desbloqueados para ele — ou qualquer nível de 1 a 7 no caso de SuperAdmin) deseja exibir em sua estação.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos 7 níveis de bancada (*Calouro* a *Mestre Gênesis*) são visualmente distintos entre si e identificáveis no escritório virtual em menos de 3 segundos, sem obstruir o personagem, as mãos digitando ou o nome.
- **SC-002**: Um usuário **SuperAdmin** consegue alternar e testar todas as 7 bancadas no escritório virtual em menos de 30 segundos, vendo cada mudança refletida imediatamente no mapa.
- **SC-003**: 0% das bancadas podem ser compradas com pontos e 0% das tentativas de integrantes comuns salvarem um nível ainda bloqueado são aceitas pelo sistema.
- **SC-004**: 100% dos setores sem marcos ainda definidos funcionam sem erros no escritório virtual, exibindo o Nível 1 (*Calouro*) para integrantes comuns e indicando de forma clara que os marcos do setor serão configurados no Gantt.
- **SC-005**: Quando um marco recorrente de setor no Gantt é marcado como atingido, 100% dos integrantes daquele setor têm o nível correspondente de bancada liberado automaticamente na mesma atualização do escritório virtual.

## Assumptions

- **Desbloqueio desacoplado de pontos**: Os pontos da temporada continuam alimentando exclusivamente os acessórios e uniformes do Vestiário; a evolução da bancada é governada 100% pelos **marcos recorrentes do setor no Gantt** (exceto para o perfil SuperAdmin, que possui todos os 7 níveis liberados para testes).
- **Marcos recorrentes do Gantt serão detalhados posteriormente**: Como os marcos específicos de cada setor serão elaborados em uma etapa seguinte, esta especificação estabelece a estrutura completa dos 7 níveis, a renderização visual das 7 bancadas, o acesso total do SuperAdmin e o vínculo flexível com os marcos de setor do Gantt (permitindo cadastrar/vincular os marcos de cada setor a qualquer momento sem retrabalho).
- **Reaproveitamento do Vestiário**: A visualização dos 7 níveis, pré-visualização das bancadas e troca de bancada entre níveis desbloqueados (incluindo o modo de teste do SuperAdmin) ficam integrados à interface já existente do Vestiário do Escritório Virtual (como uma aba "Bancada"), mantendo a navegação limpa e sem novas páginas na barra lateral.
- **Definição de "marco atingido" no Gantt**: Um marco do Gantt é considerado atingido/concluído conforme o critério já existente no módulo de cronograma da plataforma (todos os critérios de aceitação do marco concluídos ou marco marcado como entregue/concluído).
