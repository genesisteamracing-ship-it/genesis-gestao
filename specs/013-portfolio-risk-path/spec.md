# Feature Specification: Diagrama de Caminho de Risco para Portfólio

**Feature Branch**: `013-portfolio-risk-path`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Preciso criar um caminho de risco parecido com esse. Porém as cores devem ser da equipe e deve mostrar o nome e a linha do tempo mais ou menos dessa forma como está nessa imagem para podermos anexar no portfolio."

## Clarifications

### Session 2026-11-30

- Q: Como a linha do tempo deve ser exibida dentro de cada cartão chanfrado do diagrama de Caminho de Risco? → A: Apenas duração (ex.: `10 dias` em português / `10 days` em inglês), mantendo o cartão ultracompacto igual à referência visual.
- Q: Em qual formato o diagrama de Caminho de Risco deve ser exportado para anexar no portfólio? → A: Apenas PDF vetorial de página única sem cortes, no padrão dos demais relatórios da plataforma.
- Q: Quais atividades devem aparecer no diagrama quando um Caminho de Risco está selecionado? → A: Fluxo completo com todas as atividades vinculadas (ramos paralelos em fundo claro/neutro) e o caminho de risco selecionado destacado com as cores oficiais da equipe.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualização em Fluxo Horizontal do Caminho de Risco com Identidade Visual da Equipe (Priority: P1)

Como gestor ou integrante da equipe, quero visualizar a aba **Caminhos de Risco** como um diagrama de fluxo horizontal (da esquerda para a direita), no estilo gráfico de portfólio da referência visual, exibindo um ponto de partida (`INÍCIO` / `START`), os ramos paralelos de atividades com seus nomes e linha do tempo (duração e/ou datas), conexões ortogonais com setas direcionais e destaque com as **cores oficiais da equipe** sobre o caminho de risco selecionado.

**Why this priority**: A visualização gráfica clara do caminho de risco sobre o fluxo real das atividades da equipe é o núcleo da solicitação e transforma a lista linear atual em um diagrama profissional compreensível à primeira vista.

**Independent Test**: Pode ser testado isoladamente abrindo a aba **Caminhos de Risco** com um caminho salvo pela equipe, confirmando que o diagrama exibe todos os nós em formato chanfrado da esquerda para a direita com nome e linha do tempo, conexões ortogonais com setas, e que os nós e ligações pertencentes ao caminho de risco selecionado aparecem destacados com as cores da equipe enquanto os ramos paralelos aparecem em contraste neutro.

**Acceptance Scenarios**:

1. **Given** a equipe possui tarefas vinculadas por dependências e ao menos um caminho de risco salvo, **When** o usuário abre a aba **Caminhos de Risco**, **Then** o sistema renderiza o diagrama de fluxo horizontal iniciando no nó `INÍCIO` (`START`) e organizando as atividades em níveis da esquerda para a direita.
2. **Given** o diagrama está exibido na tela, **When** o usuário inspeciona cada cartão de atividade, **Then** cada nó apresenta formato chanfrado (cantos opostos cortados) exibindo claramente o **nome da atividade** e sua **linha do tempo** (duração e intervalo/prazo), sem corte ou sobreposição de texto.
3. **Given** existe um caminho de risco selecionado, **When** o diagrama é renderizado, **Then** o nó inicial, todas as atividades integrantes do caminho de risco selecionado e suas respectivas conexões são destacados nas cores oficiais da equipe, enquanto as demais atividades paralelas permanecem em estilo claro/neutro com borda nítida.
4. **Given** a equipe possui múltiplos caminhos de risco salvos, **When** o usuário alterna o caminho selecionado no seletor, **Then** o destaque visual no diagrama é atualizado imediatamente para refletir a sequência do novo caminho selecionado.
5. **Given** o usuário deseja consultar detalhes tabulares ou navegar no diagrama, **When** utiliza o alternador de visualização ou os controles de zoom e enquadramento, **Then** consegue enquadrar o fluxo completo na tela ou alternar entre a visualização em diagrama e a visão de lista/sequência existente sem perder o caminho selecionado.

---

### User Story 2 - Exportação Limpa do Diagrama de Caminho de Risco para Anexar no Portfólio (Priority: P1)

Como responsável pelo portfólio da equipe, quero exportar o diagrama do Caminho de Risco em formato pronto para anexação no portfólio (PDF vetorial sem cortes e/ou imagem limpa de alta resolução), preservando o formato chanfrado dos nós, as cores oficiais da equipe, os nomes das atividades, a linha do tempo, as setas ortogonais e o idioma ativo na plataforma (Português ou Inglês).

**Why this priority**: O objetivo explícito do usuário é anexar o diagrama diretamente no portfólio da equipe; sem uma exportação nítida, sem cortes e fiel à identidade visual, o diagrama precisaria ser redesenhado manualmente em ferramentas externas.

**Independent Test**: Pode ser testado selecionando um caminho de risco e acionando a exportação para portfólio em Português e em Inglês, verificando que o arquivo gerado contém o diagrama completo em uma única página/quadro sem cortar nenhum nó ou aresta, com destaque nas cores da equipe, nome da atividade, linha do tempo legível e rótulos traduzidos conforme o idioma ativo.

**Acceptance Scenarios**:

1. **Given** existe um caminho de risco selecionado com atividades válidas, **When** o usuário aciona a exportação do diagrama para portfólio, **Then** o sistema gera e baixa o arquivo contendo o diagrama completo com o nome da equipe, título do caminho de risco, legenda das cores, nós chanfrados com nome e linha do tempo e conexões ortogonais com setas.
2. **Given** a equipe possui um cronograma extenso com vários ramos paralelos ou múltiplos níveis sequenciais, **When** o usuário exporta o diagrama para portfólio, **Then** as dimensões do quadro/página se ajustam automaticamente para acomodar todos os nós e conexões sem cortar nenhum elemento nem sobrepor cabeçalho ou rodapé.
3. **Given** o idioma Inglês está ativo na plataforma, **When** o usuário exporta o diagrama do caminho de risco, **Then** os rótulos estruturais (como `START`, cabeçalho, legenda, unidades de tempo e nome do arquivo) são gerados em inglês e os nomes das atividades seguem o mecanismo bilíngue existente na plataforma.

---

### User Story 3 - Marcos de Convergência e Integração com Criação/Edição de Caminhos Existentes (Priority: P2)

Como gestor do cronograma, quero continuar criando, editando e selecionando caminhos de risco a partir das tarefas e dependências já cadastradas, visualizando automaticamente os pontos de convergência/marcos no fluxo (quando múltiplos ramos paralelos convergem para uma entrega ou marco comum) e eventuais alertas de caminho incompleto.

**Why this priority**: Mantém 100% de compatibilidade com o fluxo já existente de gestão de caminhos de risco e torna o diagrama ainda mais fiel à referência visual de portfólio, onde ramos paralelos convergem em marcos importantes (como entregas de portfólio ou submissão eletrônica).

**Independent Test**: Pode ser testado criando ou editando um caminho de risco na aba **Caminhos de Risco**, vinculando atividades que convergem para um marco/tarefa comum, e verificando que o diagrama atualiza as conexões de convergência e destaca claramente caso alguma ligação intermediária do caminho salvo esteja ausente.

**Acceptance Scenarios**:

1. **Given** múltiplas atividades paralelas apontam para uma mesma tarefa sucessora ou marco de entrega, **When** o diagrama é gerado, **Then** as conexões ortogonais convergem de forma alinhada e limpa para a entrada desse nó sem cruzamentos desordenados ou sobreposição de setas.
2. **Given** um caminho de risco salvo possui alguma ligação ausente (caminho incompleto), **When** o usuário visualiza esse caminho, **Then** o sistema mantém o alerta informativo de caminho incompleto e indica visualmente quais etapas estão desconectadas.
3. **Given** um usuário possui permissão somente leitura (como Auditor), **When** acessa a aba **Caminhos de Risco**, **Then** consegue visualizar o diagrama completo, navegar com zoom/enquadramento e exportar o arquivo para o portfólio, sem acesso aos botões de criação ou edição.

---

### Edge Cases

- **Nenhuma tarefa vinculada ou nenhum caminho salvo**: Quando a equipe ainda não vinculou tarefas ou não salvou nenhum caminho de risco, a tela deve exibir estado vazio claro orientando a vincular tarefas ou criar o primeiro caminho, mantendo a ação de exportação desabilitada até existir fluxo válido.
- **Nomes de atividades muito longos**: Títulos extensos dentro dos nós chanfrados devem quebrar em múltiplas linhas de forma controlada ou truncar com reticências preservando a legibilidade da linha do tempo logo abaixo, sem vazar das bordas do cartão.
- **Grande volume de ramos paralelos ou níveis profundos**: Em cronogramas com muitos ramos simultâneos (ex.: 15 a 25 atividades paralelas), o diagrama na tela deve permitir zoom e pan fluidos com botão de enquadramento total, e o arquivo exportado deve dimensionar o quadro automaticamente sem cortar nenhum cartão nem invadir rodapé.
- **Tarefas sem estimativa PERT cadastrada**: Quando uma atividade não possuir estimativas PERT completas, sua linha do tempo no cartão deve utilizar automaticamente a duração derivada das datas de início e fim cadastradas (ex.: dias corridos/úteis e datas), nunca exibindo valores vazios ou `NaN`.
- **Dependência circular no cronograma**: Caso exista ciclo nas dependências entre tarefas, o sistema deve exibir alerta legível informando a inconsistência sem travar a renderização da tela nem falhar silenciosamente na exportação.
- **Indisponibilidade da tradução automática em inglês**: Na exportação em inglês, se o serviço externo de tradução estiver indisponível, o documento ainda deve ser baixado normalmente com a estrutura em inglês e os títulos originais preservados.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST evoluir a aba **Caminhos de Risco** para exibir um diagrama de fluxo horizontal (esquerda → direita) contendo todas as atividades vinculadas do cronograma da equipe (incluindo ramos paralelos em estilo claro/neutro) e destacando o caminho de risco selecionado nas cores oficiais da equipe.
- **FR-002**: O sistema MUST renderizar os nós do diagrama em formato chanfrado (cantos opostos cortados) contendo, de forma legível e centralizada, o **nome da atividade** e sua **duração** (ex.: `10 dias` em português / `10 days` em inglês), mantendo visual compacto fiel à referência.
- **FR-003**: O sistema MUST incluir um nó inicial de partida (`INÍCIO` em português / `START` em inglês) conectado às atividades iniciais do fluxo e conectar todas as dependências subsequentes com linhas ortogonais (ângulos retos) e setas direcionais.
- **FR-004**: O sistema MUST destacar visualmente o nó inicial, todos os nós pertencentes ao caminho de risco selecionado e suas respectivas arestas utilizando exclusivamente as **cores oficiais da equipe** (identidade institucional azul/amarelo no documento exportado e tokens semânticos oficiais da equipe na interface web), mantendo os demais ramos paralelos em estilo claro/neutro de alto contraste.
- **FR-005**: O sistema MUST suportar a visualização de ramos paralelos e pontos de convergência (quando múltiplas atividades convergem para uma tarefa ou marco comum) com alinhamento horizontal por níveis e distribuição vertical sem sobreposição de nós.
- **FR-006**: O sistema MUST oferecer controles de navegação no diagrama (ampliar, reduzir, enquadrar tudo) e alternador para consultar também a visão em lista/sequência do caminho selecionado.
- **FR-007**: O sistema MUST disponibilizar ação de exportação do diagrama do Caminho de Risco em **PDF vetorial de página única**, dimensionado dinamicamente para que nenhum nó, seta ou texto seja cortado.
- **FR-008**: A exportação para portfólio MUST incluir cabeçalho institucional com nome da equipe e nome do caminho de risco, legenda clara diferenciando o caminho destacado dos demais ramos e rodapé padronizado sem sobrepor o diagrama.
- **FR-009**: O sistema MUST respeitar o idioma ativo na plataforma (`pt-BR` ou `en-US`) tanto na visualização em tela quanto no arquivo exportado, aplicando o mecanismo bilíngue existente para textos estruturais e nomes de atividades quando o inglês estiver selecionado.
- **FR-010**: O sistema MUST preservar todas as ações existentes de gestão de caminhos de risco (selecionar caminho salvo, criar novo caminho, editar caminho, destacar no Gantt e alertar sobre caminhos incompletos) respeitando as permissões de escrita e o modo somente leitura para perfil `AUDITOR`.
- **FR-011**: O sistema MUST tratar adequadamente os estados de carregamento, erro, estado vazio e sucesso, mantendo experiência responsiva em viewports desktop e mobile.

### Key Entities *(include if feature involves data)*

- **Caminho de Risco (Risk Path)**: Sequência nomeada e ordenada de tarefas da equipe com justificativa de risco, usada para determinar quais nós e conexões recebem destaque nas cores oficiais da equipe.
- **Nó do Diagrama de Portfólio**: Representação visual posicionada de uma atividade ou marco de início/convergência, contendo título, indicador de linha do tempo (duração e/ou intervalo de datas), nível horizontal, posição vertical e estado de destaque (pertence ao caminho de risco vs. ramo paralelo).
- **Conexão de Fluxo (Edge)**: Ligação direcional ortogonal entre um nó predecessor e um nó sucessor, herdando o estado de destaque quando ambos os extremos integram consecutivamente o caminho de risco selecionado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um integrante da equipe consegue selecionar um caminho de risco e exportar o diagrama pronto para anexar no portfólio em até 2 cliques e menos de 5 segundos.
- **SC-002**: 100% dos diagramas exportados apresentam todos os nós e conexões dentro da área útil do documento sem nenhum corte horizontal, vertical ou invasão de cabeçalho/rodapé, mesmo em cronogramas com até 25 ramos paralelos.
- **SC-003**: 100% dos nós do caminho de risco selecionado (incluindo o nó inicial) recebem destaque visual nas cores oficiais da equipe e 100% dos nós de atividade exibem simultaneamente o nome da atividade e sua linha do tempo.
- **SC-004**: 100% das exportações em idioma Inglês apresentam rótulos estruturais (`START`, legenda, cabeçalho, rodapé e nome do arquivo) em inglês e aplicam tradução segura aos nomes das atividades sem falhar em caso de indisponibilidade externa.
- **SC-005**: Usuários conseguem navegar pelo diagrama em tela (zoom, pan e enquadramento) e alternar para a visão em lista sem perda do caminho selecionado em desktop e mobile.

## Assumptions

- **Cores oficiais da equipe**: Na interface web serão utilizados os tokens semânticos oficiais do tema (`primary` / `accent` / `card` / `border`, sem cores hardcoded); na exportação para portfólio (PDF/imagem) será utilizada a paleta oficial da equipe já adotada nos demais documentos de portfólio (azul institucional + acento amarelo/dourado).
- **Fonte dos dados do diagrama**: O diagrama utiliza diretamente as tarefas, datas/durações, dependências e caminhos de risco já cadastrados no módulo de Tarefas da equipe ativa, sem exigir recadastro manual duplicado.
- **Exibição da duração nos cartões**: Cada cartão exibe o nome da atividade e exclusivamente sua duração em dias (ex.: `10 dias` / `10 days`), derivada da estimativa esperada (PERT) ou da diferença entre datas de início e fim quando não houver estimativa PERT, mantendo o visual compacto e direto da referência.
- **Formato de exportação**: A exportação para portfólio gera exclusivamente **PDF vetorial de página única** sem cortes, seguindo o padrão dos demais relatórios PDF da plataforma.
