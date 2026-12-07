# Feature Specification: Módulo de Engenharia e Comparador de Rodas

**Feature Branch**: `015-modulo-engenharia-rodas`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Módulo de Engenharia com sub-módulos Rodas, Corpo, Aerofólio e Carro Completo. Permitir selecionar duas ou mais rodas (e futuramente outros componentes) para gerar gráficos comparando uma contra a outra. Início pela fundação do módulo e pelo sub-módulo Rodas: cadastro direto por versão de roda (ex: Roda V1, Roda V2) com peso, diâmetro, foto armazenada em bucket público externo com upload validado pelo servidor, observações e série de leituras extraídas do vídeo do tacômetro (Tempo x RPM) para cálculo e comparação de RPM e decaimento."

## Clarifications

### Session 2026-12-07

- Q: A foto da roda deve ser obrigatória no cadastro ou opcional? → A: Obrigatória — toda versão de roda precisa ter uma foto válida para ser cadastrada.
- Q: Qual deve ser o limite máximo de rodas selecionadas simultaneamente para comparação nos gráficos? → A: Até 6 rodas simultâneas.
- Q: O nome/identificação de uma versão de roda deve ser único dentro da mesma equipe? → A: Sim — bloquear nomes duplicados dentro da mesma equipe (ignorando maiúsculas/minúsculas e espaços extras nas extremidades).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegação pelo Módulo de Engenharia (Priority: P1)

Como integrante da equipe, quero acessar um módulo dedicado de **Engenharia** na navegação principal contendo os sub-módulos **Rodas**, **Corpo**, **Aerofólio** e **Carro Completo**, para que a estrutura completa de engenharia do carro esteja organizada desde o início e possamos evoluir cada componente de forma incremental.

**Why this priority**: Estabelece a fundação estrutural do módulo na plataforma, garantindo navegação clara e consistente antes mesmo de detalhar as métricas dos componentes futuros.

**Independent Test**: Pode ser testada navegando pelo menu lateral até o grupo Engenharia e acessando cada um dos quatro sub-módulos, verificando título, descrição contextual e exibição do conteúdo de Rodas ou do estado estruturado de preparação para os demais sub-módulos.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado no sistema, **When** ele abre a navegação principal, **Then** visualiza o grupo **Engenharia** com os quatro sub-itens: **Rodas**, **Corpo**, **Aerofólio** e **Carro Completo**.
2. **Given** o usuário acessa qualquer sub-módulo de Engenharia, **When** a página é carregada, **Then** o cabeçalho exibe título e descrição específicos daquele sub-módulo, mantendo a barra lateral e o layout padrão do sistema tanto em desktop quanto em dispositivos móveis.
3. **Given** o usuário acessa **Corpo**, **Aerofólio** ou **Carro Completo**, **When** esses sub-módulos ainda não possuem métricas definidas, **Then** a tela exibe um estado vazio informativo explicando que o cadastro e o comparador daquele componente serão habilitados nas próximas etapas.

---

### User Story 2 - Cadastro e Gestão de Versões de Rodas com Foto e Leituras do Tacômetro (Priority: P1)

Como integrante de engenharia, quero cadastrar, visualizar, editar e excluir versões de rodas (ex: Roda V1, Roda V2) com peso, diâmetro, foto e leituras de tempo e RPM extraídas do vídeo do tacômetro, para manter um catálogo confiável dos protótipos testados pela equipe.

**Why this priority**: Sem o registro estruturado das características físicas e das medições do tacômetro de cada versão de roda, não é possível analisar desempenho nem realizar comparações.

**Independent Test**: Pode ser testada cadastrando uma nova versão de roda com peso, diâmetro, foto e ao menos dois pontos de tempo × RPM, confirmando a exibição na listagem com as métricas calculadas, editando os dados (incluindo troca de foto) e excluindo o registro.

**Acceptance Scenarios**:

1. **Given** o usuário está em **Engenharia → Rodas** com permissão de edição, **When** preenche nome/versão, peso em gramas, diâmetro em milímetros, envia uma foto válida e informa os pontos de tempo (em segundos) e RPM coletados do tacômetro, **Then** o sistema salva a versão da roda, calcula automaticamente o RPM máximo, a duração da captura e a taxa média de decaimento (RPM/s), e exibe a roda na listagem.
2. **Given** o usuário possui uma lista de pares tempo e RPM extraídos de um vídeo ou planilha, **When** utiliza a opção de colar leituras em lote no formulário de cadastro/edição, **Then** o sistema interpreta os pares válidos, ordena-os por tempo crescente e atualiza a prévia das métricas calculadas antes de salvar.
3. **Given** uma roda cadastrada aparece na listagem, **When** o usuário abre o menu de ações da linha e escolhe **Editar**, **Then** pode alterar quaisquer dados, adicionar/remover leituras ou substituir a foto; ao salvar uma nova foto, a imagem anterior é removida do armazenamento externo.
4. **Given** uma roda cadastrada aparece na listagem, **When** o usuário abre o menu de ações da linha e escolhe **Excluir** e confirma, **Then** o registro da roda, suas leituras e sua foto associada são removidos definitivamente.
5. **Given** a equipe ainda não cadastrou nenhuma roda, **When** o usuário acessa **Engenharia → Rodas**, **Then** visualiza um estado vazio claro com ação direta para cadastrar a primeira versão de roda.

---

### User Story 3 - Comparação Visual de Duas ou Mais Rodas (Priority: P1)

Como integrante de engenharia, quero selecionar duas ou mais versões de rodas da listagem e visualizar gráficos comparativos de curva de decaimento (`Tempo × RPM`), peso, diâmetro, RPM máximo e taxa de decaimento, para decidir com base em dados qual protótipo oferece melhor desempenho.

**Why this priority**: É o objetivo central de valor do módulo: transformar medições brutas do tacômetro e especificações físicas em decisão técnica visual entre versões.

**Independent Test**: Pode ser testada cadastrando pelo menos duas rodas com diferentes curvas de RPM, pesos e diâmetros, selecionando ambas na listagem e abrindo o comparador para validar os gráficos, legendas e resumo lado a lado.

**Acceptance Scenarios**:

1. **Given** existem duas ou mais rodas cadastradas na listagem, **When** o usuário seleciona duas ou mais rodas e aciona a ação de comparação, **Then** o sistema exibe o painel comparativo contendo:
   - gráfico de linhas sobrepondo a curva de decaimento (`Tempo (s) × RPM`) de cada roda selecionada;
   - gráficos de barras comparando peso (g), diâmetro (mm), RPM máximo e taxa de decaimento (RPM/s);
   - resumo lado a lado exibindo a foto de cada roda e destacando o melhor resultado em cada critério (maior RPM máximo, menor taxa de decaimento e menor peso).
2. **Given** o usuário seleciona apenas uma roda ou nenhuma roda na listagem, **When** observa a ação de comparação, **Then** a ação permanece desabilitada com indicação clara de que é necessário selecionar ao menos duas rodas.
3. **Given** o painel comparativo está aberto com três ou mais rodas, **When** o usuário desmarca uma roda ou retorna à listagem para alterar a seleção, **Then** os gráficos e o resumo são atualizados imediatamente para refletir exatamente as rodas selecionadas.

---

### User Story 4 - Isolamento por Equipe e Controle de Acesso (Priority: P2)

Como gestor ou auditor, quero que os dados de engenharia sejam isolados por equipe e respeitem os perfis de permissão existentes, para garantir confidencialidade dos protótipos e integridade auditável dos registros.

**Why this priority**: Protege a propriedade intelectual de cada equipe em ambiente multi-equipes e mantém conformidade com o controle de acesso somente leitura para auditores.

**Independent Test**: Pode ser testada acessando o módulo com usuários de equipes diferentes (confirmando isolamento total de registros) e com um usuário de perfil somente leitura (confirmando acesso à listagem e ao comparador sem opções de cadastro, edição ou exclusão).

**Acceptance Scenarios**:

1. **Given** duas equipes distintas possuem rodas cadastradas, **When** um integrante da Equipe A acessa **Engenharia → Rodas**, **Then** visualiza apenas as rodas pertencentes à Equipe A.
2. **Given** um usuário autenticado possui perfil somente leitura (Auditor), **When** acessa **Engenharia → Rodas**, **Then** pode visualizar a tabela, inspecionar detalhes e selecionar rodas para gerar gráficos comparativos, mas não visualiza nem consegue executar ações de cadastro, edição ou exclusão.

---

### Edge Cases

- **Leituras insuficientes ou inconsistentes do tacômetro**: Se o usuário informar menos de 2 pontos de leitura, tempos negativos, RPM negativo ou todos os pontos com o mesmo instante de tempo (duração zero), o sistema bloqueia o salvamento e exibe mensagens claras de validação.
- **Leituras fora de ordem cronológica**: Se o usuário inserir ou colar pontos fora de ordem de tempo, o sistema ordena automaticamente por tempo crescente antes de calcular métricas e plotar a curva.
- **Colagem em lote malformada**: Se o texto colado contiver linhas inválidas ou separadores mistos (vírgula, ponto e vírgula ou tabulação), o sistema aceita os separadores usuais de planilhas brasileiras/internacionais e informa exatamente quais linhas não puderam ser interpretadas.
- **Rodas comparadas com durações diferentes de vídeo**: Quando uma roda tem captura de 12 segundos e outra de 20 segundos, o gráfico de curva de decaimento ajusta o eixo horizontal até 20 segundos e encerra cada linha em seu respectivo último ponto sem inventar valores intermediários.
- **Upload de imagem inválido ou falha de armazenamento**: Arquivos que não sejam imagem válida (JPG, PNG ou WebP) ou que ultrapassem 5 MB são rejeitados antes do armazenamento com mensagem clara; se ocorrer falha temporária no armazenamento externo, o usuário recebe feedback amigável sem perder os demais dados preenchidos no formulário.
- **Cadastro sem foto ou falha temporária no carregamento da imagem**: O formulário bloqueia o salvamento de uma nova roda enquanto nenhuma foto válida for anexada; caso a imagem já salva fique temporariamente indisponível ao exibir a listagem ou o comparador, um placeholder visual é exibido sem quebrar o layout.
- **Nome duplicado na mesma equipe**: Se o usuário tentar cadastrar ou renomear uma roda com um nome já existente na mesma equipe (ignorando diferenças de maiúsculas/minúsculas ou espaços extras nas extremidades), o sistema bloqueia o salvamento com mensagem de validação informando a duplicidade.
- **Seleção persistente entre páginas e limite de comparação**: Quando a equipe tiver mais de 10 versões de rodas, o usuário deve conseguir selecionar até 6 rodas mesmo distribuídas em páginas diferentes da tabela (paginada de 10 em 10); ao atingir 6 itens marcados, novas seleções são bloqueadas com aviso claro até que uma roda seja desmarcada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST disponibilizar o módulo **Engenharia** na navegação principal com quatro sub-módulos dedicados: **Rodas**, **Corpo**, **Aerofólio** e **Carro Completo**.
- **FR-002**: Cada sub-módulo de Engenharia MUST apresentar título e descrição contextual próprios, mantendo o layout padrão do sistema e responsividade mobile-first.
- **FR-003**: Os sub-módulos **Corpo**, **Aerofólio** e **Carro Completo** MUST renderizar um estado vazio estruturado indicando que estão preparados para expansão nas próximas etapas, sem quebrar a navegação.
- **FR-004**: O sistema MUST permitir cadastrar versões de rodas contendo: nome/identificação da versão (obrigatório e único dentro da mesma equipe, ignorando maiúsculas/minúsculas e espaços extras nas extremidades), peso em gramas (obrigatório, maior que zero), diâmetro em milímetros (obrigatório, maior que zero), foto da roda (obrigatória no cadastro, validada em formato JPG/PNG/WebP até 5 MB), observações técnicas (opcional) e série de leituras do tacômetro (`Tempo em segundos` e `RPM`).
- **FR-005**: O sistema MUST exigir ao menos 2 leituras válidas com tempos distintos para calcular a curva de decaimento de uma roda, ordenando automaticamente os pontos por tempo crescente.
- **FR-006**: O sistema MUST permitir tanto a inserção manual linha a linha das leituras do tacômetro quanto a importação rápida via colagem de texto tabular/CSV (`tempo` e `RPM`).
- **FR-007**: O sistema MUST calcular automaticamente, a partir da série de leituras da roda, as métricas consolidadas: **RPM Máximo** (maior valor registrado), **Duração da Captura** (diferença entre o último e o primeiro instante registrado, em segundos) e **Taxa Média de Decaimento** (queda de RPM por segundo entre o ponto de pico e o último ponto registrado, em RPM/s).
- **FR-008**: O sistema MUST armazenar as fotos enviadas em um bucket público externo com upload validado pelo servidor (autenticação, pertencimento à equipe, tipo de arquivo e tamanho máximo), salvando a referência do arquivo para permitir remoção automática ao substituir a foto ou excluir a roda.
- **FR-009**: O sistema MUST listar as rodas cadastradas em tabela paginada com tamanho fixo de 10 itens por página, busca por nome/observação, prévia da foto, especificações físicas, métricas calculadas, caixa de seleção por linha e ações encapsuladas em menu suspenso de engrenagem (Editar e Excluir).
- **FR-010**: O sistema MUST permitir editar qualquer dado de uma roda existente (incluindo leituras e foto) e excluir rodas mediante confirmação explícita.
- **FR-011**: O sistema MUST permitir selecionar de 2 até 6 rodas simultaneamente — inclusive distribuídas em páginas diferentes da listagem — e abrir um painel comparativo exibindo:
  - gráfico de linhas sobrepondo a curva `Tempo (s) × RPM` das rodas selecionadas;
  - gráficos comparativos de barras para Peso (g), Diâmetro (mm), RPM Máximo e Taxa de Decaimento (RPM/s);
  - resumo lado a lado com foto de cada roda destacando o melhor desempenho por métrica (maior RPM máximo, menor taxa de decaimento e menor peso).
  Ao atingir 6 rodas selecionadas, as demais caixas de seleção devem ficar temporariamente indisponíveis com indicação clara do limite máximo até que algum item seja desmarcado.
- **FR-012**: O sistema MUST isolar todos os registros de engenharia por equipe (`teamId`) e impedir operações de criação, edição, exclusão e upload de arquivos para usuários com perfil somente leitura (Auditor).
- **FR-013**: O sistema MUST tratar explicitamente os estados de carregamento, erro (com opção de nova tentativa), estado vazio e sucesso tanto na listagem quanto no comparador e no envio de imagens.

### Key Entities *(include if feature involves data)*

- **Versão de Roda (`EngineeringWheel`)**: Representa um protótipo ou versão específica de roda testada pela equipe (ex: "Roda V1 - Delrin"). Possui vínculo com a equipe, nome único por equipe (normalizado sem diferenciar maiúsculas/minúsculas), peso (g), diâmetro (mm), observações opcionais, URL e identificador de armazenamento obrigatórios da foto, métricas consolidadas calculadas (RPM máximo, duração da captura e taxa média de decaimento) e datas de criação/atualização.
- **Leitura de Tacômetro (`EngineeringWheelReading`)**: Representa um ponto de medição extraído do vídeo do tacômetro associado a uma Versão de Roda. Contém o instante de tempo em segundos (`timeSeconds`) e a rotação medida em `RPM`, mantendo relação de exclusão em cascata com a roda pai.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Integrantes da equipe conseguem cadastrar uma nova versão de roda com peso, diâmetro, foto e ao menos 10 leituras de tacômetro (via colagem em lote) em menos de 2 minutos.
- **SC-002**: A partir da listagem de rodas, o usuário consegue selecionar duas ou mais versões e gerar os gráficos comparativos completos em no máximo 3 cliques.
- **SC-003**: 100% dos cálculos automáticos de RPM máximo, duração da captura e taxa média de decaimento produzem resultados consistentes e determinísticos para qualquer série válida de leituras, independentemente da ordem em que os pontos foram digitados.
- **SC-004**: 100% das tentativas de envio de arquivos inválidos (formato não suportado ou acima de 5 MB) ou mutações por usuários somente leitura são bloqueadas com mensagem compreensível ao usuário.
- **SC-005**: Ao substituir uma foto ou excluir uma roda, a imagem anterior deixa de ocupar espaço no armazenamento externo em 100% dos fluxos bem-sucedidos, mantendo o catálogo sincronizado.
- **SC-006**: A listagem, o modal de cadastro e o painel comparativo permanecem utilizáveis e legíveis tanto em telas desktop (1280px+) quanto em dispositivos móveis (375px) sem quebra de layout ou perda de dados.

## Assumptions

- **Provedor de armazenamento de imagens**: Conforme definição do solicitante, os arquivos estáticos de fotos dos componentes serão armazenados em um bucket público no Supabase Storage, com envio intermediado e validado pelo servidor da aplicação (credenciais mantidas exclusivamente no ambiente servidor).
- **Escopo incremental**: Nesta entrega, apenas o sub-módulo **Rodas** terá cadastro completo, armazenamento de foto e comparador funcional. Os sub-módulos **Corpo**, **Aerofólio** e **Carro Completo** terão sua navegação e telas-base estruturadas para receberem suas métricas específicas em especificações futuras.
- **Unidades de medida padrão**: Peso será registrado em gramas (`g`), diâmetro em milímetros (`mm`), tempo em segundos (`s`), rotação em `RPM` e taxa de decaimento em `RPM/s`.
- **Definição de taxa média de decaimento**: Calculada a partir do ponto de maior RPM (pico) até o último ponto registrado na série (`(rpmPico - rpmFinal) / (tempoFinal - tempoPico)`), representando a perda média de rotação por segundo após o pico; caso o pico seja o último ponto (sem fase de desaceleração registrada), o sistema registra decaimento `0` e sinaliza que não houve queda observada.
- **Reutilização do controle de acesso**: O módulo reutiliza a autenticação de sessão, o isolamento multi-equipes e a matriz de perfis já existentes no sistema.
