# Feature Specification: Módulo Post Schedule (Calendário Editorial, Feriados e Aniversários)

**Feature Branch**: `012-post-schedule`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Preciso implementar o post scheadule no sistema. crie um modulo só para isso na barra lateral. Nele deve ter uma agenda para mostrar os feriados. Também cada membro cadastrado precisa ter sua data de aniversário, precisa adicionar isso nos users(com exceção do superadmin). Essa data deve mostrar quando vai ser aniversário de cada um com um bolinho. no calendario. Precisa mostrar os feriados que vão ter para planejarmos os posts. E precisa ter uma parte para criarmos nosso cronograma de posts. e vai aparecer no calendario quando devemos postar."

## Clarifications

### Session 2026-11-30

- Q: Ao cadastrar um novo usuário que não seja Superadmin, a data de aniversário deve ser obrigatória ou opcional? → A: Obrigatória para novos cadastros e também exigida ao editar qualquer usuário antigo não-Superadmin.
- Q: Além dos feriados nacionais brasileiros exibidos automaticamente, o sistema deve permitir que a equipe cadastre feriados locais ou datas comemorativas personalizadas no calendário? → A: Sim — exibir feriados nacionais automaticamente e permitir cadastrar, editar e excluir feriados locais ou datas comemorativas personalizadas da equipe.
- Q: Quem deve ter permissão para criar, editar e excluir posts e datas comemorativas personalizadas no módulo Post Schedule? → A: Todos os membros da equipe com acesso ao módulo Post Schedule, exceto Auditor (somente leitura).
- Q: Os posts agendados e datas comemorativas do Post Schedule devem ser contínuos por equipe ao longo dos anos ou filtrados pela Temporada ativa do sistema? → A: Vinculado à Temporada ativa — cada post pertence a uma Temporada específica e o cronograma acompanha a Temporada selecionada no cabeçalho.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Calendário Unificado do Módulo Post Schedule (Priority: P1)

Como membro da equipe responsável pela comunicação e redes sociais, quero acessar um módulo exclusivo **Post Schedule** na barra lateral para visualizar em um calendário mensal todos os feriados, os aniversários dos membros da equipe (destacados com um ícone de bolinho) e os posts programados, permitindo planejar o conteúdo com clareza visual.

**Why this priority**: É o ponto central da funcionalidade solicitada. Reúne a navegação dedicada na barra lateral e a visão principal da agenda onde feriados, aniversários e datas de postagem convergem para apoiar o planejamento editorial.

**Independent Test**: Pode ser testado de forma independente acessando o novo item na barra lateral, navegando entre os meses do calendário e verificando a exibição simultânea de feriados nacionais, aniversários com ícone de bolinho (para membros que possuam data cadastrada) e posts agendados no dia correspondente.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com permissão de acesso ao módulo, **When** ele visualiza a barra lateral de navegação, **Then** o módulo dedicado **Post Schedule** aparece listado e, ao clicar, abre a tela com título e subtítulo contextuais exibindo o calendário do mês atual.
2. **Given** o calendário aberto em qualquer mês e ano, **When** existem feriados nacionais naquele mês, **Then** cada feriado é exibido claramente no dia correspondente do calendário para apoiar o planejamento de publicações.
3. **Given** membros da equipe com data de aniversário cadastrada no mês exibido, **When** o calendário é renderizado, **Then** cada aniversariante aparece no respectivo dia acompanhado de um ícone de bolinho e do nome do membro.
4. **Given** o calendário exibindo múltiplos tipos de eventos (feriados, aniversários e posts), **When** o usuário navega para meses anteriores/seguintes, retorna para "Hoje" ou aplica filtros por tipo de evento, **Then** o calendário atualiza imediatamente a visualização refletindo o período e os filtros selecionados.
5. **Given** um dia do calendário com um ou mais eventos, **When** o usuário clica sobre o dia ou sobre um evento específico, **Then** o sistema exibe os detalhes completos daquele dia/evento e oferece atalho para agendar um novo post já preenchido com aquela data.

---

### User Story 2 - Gestão do Cronograma de Posts (Priority: P1)

Como membro da equipe, quero criar, editar, acompanhar o status e excluir itens no cronograma de posts para organizar o que, onde e quando devemos publicar, vendo cada post refletido automaticamente no calendário na data programada.

**Why this priority**: Sem o cadastro e gerenciamento do cronograma de posts, o módulo seria apenas um calendário informativo. Criar e gerenciar publicações é parte essencial do MVP solicitado ("ter uma parte para criarmos nosso cronograma de posts e vai aparecer no calendario quando devemos postar").

**Independent Test**: Pode ser testado criando um post com título, data, canal, formato e status, verificando seu aparecimento imediato no calendário na data informada e na lista do cronograma, editando sua data/status e confirmando a atualização, e por fim excluindo-o.

**Acceptance Scenarios**:

1. **Given** o usuário no módulo Post Schedule com permissão de escrita, **When** ele aciona a criação de um novo post preenchendo título, data de publicação, canal/rede social, formato, status e informações opcionais (horário, responsável, descrição/legenda), **Then** o post é salvo e aparece imediatamente tanto no dia correspondente do calendário quanto na listagem do cronograma.
2. **Given** um post já cadastrado no cronograma, **When** o usuário edita sua data de publicação ou altera seu status (por exemplo, de "Ideia" para "Agendado" ou "Publicado"), **Then** o calendário move o item para a nova data (se alterada) e atualiza seu indicador visual de status imediatamente.
3. **Given** a visão de listagem do cronograma de posts, **When** o usuário busca por título ou filtra por status, canal ou período, **Then** apenas os posts correspondentes são exibidos com paginação padronizada e menu de ações por linha para editar ou excluir.
4. **Given** um post existente, **When** o usuário solicita a exclusão e confirma a ação, **Then** o post é removido permanentemente do cronograma e desaparece do calendário.
5. **Given** um usuário com perfil somente leitura (como Auditor), **When** ele acessa o módulo Post Schedule, **Then** ele pode visualizar o calendário, feriados, aniversários e a lista de posts, mas os controles de criar, editar e excluir ficam indisponíveis ou bloqueados.

---

### User Story 3 - Data de Aniversário nos Cadastros de Usuários/Membros (Exceção Superadmin) (Priority: P2)

Como administrador ou gestor da equipe, quero registrar e atualizar a data de aniversário de cada membro cadastrado no sistema — com exceção explícita de usuários com perfil Superadmin — para que os aniversários da equipe apareçam automaticamente todos os anos no calendário do Post Schedule com um ícone de bolinho.

**Why this priority**: Alimenta os aniversários exibidos no calendário e atende diretamente à regra de negócio de adicionar a data de aniversário nos usuários mantendo o Superadmin excluído dessa exigência e exibição.

**Independent Test**: Pode ser testado cadastrando ou editando um usuário comum (membro/gestor/auditor) com data de aniversário e verificando sua exibição com bolinho no calendário no dia/mês correspondente de qualquer ano; em seguida, verificando que o formulário de usuário Superadmin não exibe nem exige o campo e que Superadmins nunca aparecem como aniversariantes no calendário.

**Acceptance Scenarios**:

1. **Given** a tela de criação ou edição de um usuário que não seja Superadmin, **When** o administrador tenta salvar sem preencher a data de aniversário, **Then** o sistema impede o salvamento e solicita o preenchimento obrigatório da data; ao preencher uma data válida e salvar, a data é persistida e passa a ser exibida no calendário do Post Schedule no dia e mês correspondentes em qualquer ano visualizado.
2. **Given** um usuário com perfil Superadmin, **When** seu perfil é criado, visualizado ou editado, **Then** o campo de data de aniversário não é exibido nem exigido, e esse usuário nunca aparece nos eventos de aniversário do calendário.
3. **Given** um membro da equipe cadastrado antes desta funcionalidade (ainda sem data de aniversário preenchida), **When** o calendário é carregado, **Then** o sistema opera normalmente sem erros e sem bloquear o acesso desse usuário, mas passa a exigir o preenchimento da data de aniversário na primeira vez que seu cadastro for editado.
4. **Given** múltiplos membros da equipe vinculados a equipes diferentes, **When** o usuário acessa o Post Schedule da sua equipe, **Then** o calendário exibe exclusivamente os aniversários dos membros ativos pertencentes à sua equipe.

---

### User Story 4 - Datas Comemorativas e Feriados Personalizados da Equipe (Priority: P3)

Como membro da equipe, além dos feriados nacionais exibidos automaticamente, quero poder cadastrar feriados locais (estaduais/municipais) ou datas comemorativas relevantes para a equipe, para que apareçam na agenda e ajudem no planejamento de campanhas e posts especiais.

**Why this priority**: Complementa o calendário de feriados nacionais com flexibilidade regional e contextual da equipe, agregando alto valor ao planejamento sem bloquear o fluxo principal (P1/P2).

**Independent Test**: Pode ser testado adicionando uma data comemorativa personalizada (ex: feriado municipal ou evento da equipe), verificando sua aparição no calendário junto aos feriados nacionais, e removendo-a posteriormente.

**Acceptance Scenarios**:

1. **Given** o usuário no módulo Post Schedule com permissão de escrita, **When** ele cadastra uma data comemorativa/feriado personalizado com nome, data e indicação se repete anualmente, **Then** a data passa a aparecer destacada no calendário da equipe.
2. **Given** uma data comemorativa personalizada cadastrada pela equipe, **When** o usuário a edita ou exclui, **Then** a alteração é refletida imediatamente no calendário, sem afetar os feriados nacionais padrão do sistema.

---

### Edge Cases

- **Aniversariante nascido em 29 de fevereiro (ano bissexto)**: Em anos não bissextos, o aniversário do membro deve ser exibido no dia 28 de fevereiro (ou 1º de março, de forma consistente — adotando 28 de fevereiro como padrão) para que a comemoração não desapareça do calendário.
- **Múltiplos eventos no mesmo dia**: Quando um mesmo dia possui feriado, um ou mais aniversários e vários posts agendados, a célula do calendário deve exibir um resumo organizado sem quebrar o layout, com indicador de "+N mais" clicável para abrir o detalhamento completo do dia.
- **Superadmin associado a uma equipe ou sem equipe**: Mesmo que um usuário Superadmin acesse o sistema ou possua registro de perfil, sua conta jamais deve exigir data de aniversário nem aparecer nos aniversários do calendário.
- **Feriados móveis em anos distintos**: Ao navegar para anos anteriores ou futuros (ex: 2025, 2026, 2027), feriados móveis como Carnaval, Sexta-feira Santa, Páscoa e Corpus Christi devem ser calculados corretamente para o ano exibido.
- **Membro desativado/removido da equipe**: Membros inativos ou removidos da equipe não devem aparecer como aniversariantes no calendário.
- **Data inválida no cadastro de aniversário ou post**: O sistema deve rejeitar datas inválidas ou datas de nascimento no futuro com mensagem clara de validação.
- **Estado vazio do cronograma**: Quando a equipe ainda não cadastrou nenhum post, o calendário continua exibindo normalmente os feriados e aniversários, enquanto a área de cronograma exibe um estado vazio limpo com ação direta para criar o primeiro post.
- **Mudança de equipe ou temporada / isolamento multitenant**: Ao alternar de equipe ou de temporada no cabeçalho, o calendário e o cronograma devem recarregar exibindo apenas os posts vinculados à equipe e temporada ativas, mantendo os feriados nacionais, datas comemorativas da equipe e aniversariantes ativos da equipe visíveis conforme o mês/ano exibido.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST disponibilizar um módulo dedicado chamado **Post Schedule** na barra lateral de navegação, integrado ao controle de acesso por módulos da equipe e utilizando o layout padrão do sistema com título e subtítulo contextuais.
- **FR-002**: O sistema MUST exibir uma agenda em formato de calendário mensal no módulo Post Schedule, permitindo navegação entre meses e anos e retorno rápido ao mês atual ("Hoje").
- **FR-003**: O sistema MUST exibir automaticamente no calendário os feriados nacionais brasileiros (fixos e móveis) correspondentes ao mês e ano visualizados, diferenciados visualmente dos posts e aniversários.
- **FR-004**: O sistema MUST adicionar o campo de data de aniversário ao cadastro e edição de usuários/membros como campo obrigatório tanto na criação de novos usuários quanto na edição de usuários existentes, **com exceção explícita de usuários com perfil Superadmin**, para os quais o campo não deve ser exibido, exigido ou utilizado.
- **FR-005**: O sistema MUST validar que a data de aniversário informada para usuários não-Superadmin seja uma data válida e não esteja no futuro.
- **FR-006**: O sistema MUST exibir automaticamente no calendário do Post Schedule o aniversário de todos os membros ativos da equipe que possuam data de aniversário cadastrada, no dia e mês correspondentes de cada ano, obrigatoriamente acompanhado de um ícone de bolinho e do nome do membro.
- **FR-007**: O sistema MUST garantir que usuários com perfil Superadmin nunca sejam exibidos como aniversariantes no calendário.
- **FR-008**: O sistema MUST fornecer uma seção/visão dedicada para gerenciamento do cronograma de posts, permitindo criar, visualizar, editar e excluir posts planejados.
- **FR-009**: Cada post do cronograma MUST suportar, no mínimo: título, data prevista de publicação, canal/plataforma de publicação (ex: Instagram, TikTok, LinkedIn, YouTube, X/Twitter, Outro), formato do conteúdo (ex: Carrossel/Feed, Reels/Vídeo curto, Stories, Vídeo longo, Post de texto/Artigo) e status editorial (ex: Ideia, Em Produção, Em Revisão, Agendado, Publicado), além de campos opcionais de horário previsto, responsável (membro da equipe), descrição/legenda e link de referência.
- **FR-010**: O sistema MUST exibir todos os posts do cronograma automaticamente no calendário na sua data prevista de publicação, com identificação visual clara de título, canal e status, refletindo imediatamente qualquer criação, alteração ou exclusão.
- **FR-011**: O sistema MUST permitir que o usuário filtre os itens exibidos no calendário (por categoria: Feriados, Aniversários e Posts) e filtre/busque posts na visão de cronograma (por texto, status e canal).
- **FR-012**: O sistema MUST permitir clicar em um dia ou item do calendário para visualizar todos os detalhes daquele dia (feriados, aniversariantes e posts) e oferecer atalho direto para criar um novo post já preenchido com aquela data.
- **FR-013**: O sistema MUST permitir o cadastro, edição e exclusão de feriados locais ou datas comemorativas personalizadas da equipe (com opção de recorrência anual), exibindo-os no calendário junto aos feriados nacionais.
- **FR-014**: O sistema MUST isolar estritamente os dados por equipe (multitenancy) e vincular cada post agendado à **Temporada ativa** selecionada no cabeçalho, garantindo que ao alternar de temporada o calendário e a listagem exibam apenas os posts da temporada ativa (enquanto feriados nacionais, datas comemorativas da equipe e aniversariantes ativos da equipe continuam visíveis conforme o mês/ano navegado).
- **FR-015**: O sistema MUST respeitar as regras de permissão por perfil (RBAC) e acesso por módulo, permitindo que todos os membros da equipe com acesso ao módulo Post Schedule criem, editem e excluam posts e datas comemorativas personalizadas, exceto usuários com perfil somente leitura (`AUDITOR`), que devem ter acesso estritamente de visualização.
- **FR-016**: A visualização do módulo Post Schedule e seus formulários/modais MUST ser responsivos (mobile-first), tratando adequadamente os estados de carregamento, erro, estado vazio e sucesso.

### Key Entities *(include if feature involves data)*

- **Post Agendado (Scheduled Post)**: Representa uma publicação planejada no cronograma da equipe para uma temporada específica. Atributos principais: identificador, equipe proprietária, temporada vinculada, título, descrição/legenda, data prevista de publicação, horário previsto (opcional), canal/plataforma, formato do conteúdo, status editorial, membro responsável (opcional), link de referência (opcional), autor da criação e datas de criação/atualização.
- **Data Comemorativa / Feriado Personalizado (Custom Holiday / Key Date)**: Representa uma data especial cadastrada pela equipe (feriado municipal, estadual ou marco comemorativo). Atributos principais: identificador, equipe proprietária, nome da data, data de referência, indicador de recorrência anual e observação opcional.
- **Feriado Nacional (National Holiday)**: Representação calculada/fornecida pelo sistema para o calendário brasileiro em qualquer ano (feriados fixos e móveis), contendo nome, data e tipo (nacional).
- **Usuário / Membro (User — extensão)**: Entidade de usuário já existente no sistema, estendida com o atributo `data de aniversário` (nulo apenas para contas legadas ainda não editadas e para Superadmin; obrigatório na criação e edição de qualquer usuário não-Superadmin), utilizada para projeção anual de aniversários no calendário da equipe.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Usuários conseguem acessar o módulo Post Schedule pela barra lateral e visualizar os feriados, aniversários e posts do mês atual em até 2 segundos após a abertura da página.
- **SC-002**: Usuários conseguem cadastrar um novo post no cronograma em menos de 45 segundos, com o post aparecendo imediatamente na data correspondente do calendário sem necessidade de recarregar a página manualmente.
- **SC-003**: 100% dos membros ativos da equipe com data de aniversário cadastrada aparecem com ícone de bolinho na data correta do calendário anual, e 0% dos usuários com perfil Superadmin exibem campo de aniversário ou aparecem no calendário.
- **SC-004**: 100% dos feriados nacionais brasileiros (fixos e móveis) do ano visualizado são exibidos corretamente nas datas oficiais ao navegar por qualquer ano do calendário.
- **SC-005**: Usuários conseguem utilizar tanto o calendário quanto a gestão do cronograma de posts sem perda de funcionalidade ou quebra visual em telas desktop e mobile.
- **SC-006**: 100% das ações de mutação (criar, editar, excluir posts ou datas personalizadas) são bloqueadas para perfis somente leitura e isoladas estritamente à equipe do usuário autenticado.

## Assumptions

- **Planejamento editorial (sem publicação automática externa)**: O Post Schedule é uma ferramenta interna de planejamento e organização do cronograma de posts ("quando devemos postar"). A integração com APIs de redes sociais para publicação automática externa está fora do escopo desta versão.
- **Calendário de feriados padrão**: Os feriados exibidos automaticamente seguem o calendário oficial de feriados nacionais do Brasil (incluindo feriados móveis como Carnaval, Sexta-feira Santa, Páscoa e Corpus Christi, e feriados nacionais fixos vigentes como o Dia da Consciência Negra). Feriados estaduais/municipais ou datas especiais podem ser adicionados pela própria equipe via datas personalizadas.
- **Compatibilidade retroativa da data de aniversário**: Usuários não-Superadmin já cadastrados anteriormente no sistema não terão sua conta ou login bloqueados por ausência de data de aniversário; porém, o preenchimento da data será obrigatório na criação de novos usuários não-Superadmin e ao editar qualquer usuário legado não-Superadmin.
- **Exibição da idade**: Por padrão de privacidade, o calendário exibirá o ícone de bolinho e o nome do membro aniversariante (sem necessidade de expor o ano de nascimento ou idade na célula do calendário).
- **Permissões de módulo**: O novo módulo será incorporado à matriz existente de permissões de módulos por usuário/equipe, seguindo o mesmo comportamento dos demais módulos da barra lateral.
- **Fuso horário de datas**: Datas de feriados, aniversários e dias de postagem são tratadas como datas de calendário local (dia/mês/ano), evitando deslocamentos de um dia causados por conversão de fuso horário UTC.
