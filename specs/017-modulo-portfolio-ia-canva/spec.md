# Feature Specification: Módulo Portfólio com Agentes Avaliadores e Integração Canva

**Feature Branch**: `017-modulo-portfolio-ia-canva`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Módulo Portfólio integrado ao sistema Éden conectando 4 agentes avaliadores especialistas (Gestão de Projetos, Empreendimento, Engenharia e Projeto Social) a documentos de contexto (rubricas, regulamentos e benchmarks mundiais), histórico de conversas compartilhadas por equipe, Scorecard estruturado exportável e integração de leitura e edição assistida com o Canva sob governança Human-in-the-Loop, com fallback de upload manual de PDF e controle de permissões por papel."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gestão de Documentos de Contexto por Agente (Priority: P1)

Como Administrador Global ou Técnico da Equipe, quero cadastrar, categorizar, ativar e desativar documentos de referência (rubricas oficiais, regulamentos, modelos e portfólios mundiais de benchmark) vinculados a cada uma das 4 disciplinas avaliadoras e à temporada vigente, para que todas as análises dos agentes sigam rigorosamente os critérios oficiais da competição.

**Why this priority**: Sem a base de rubricas, regulamentos e benchmarks ativos por categoria, os agentes avaliadores não possuem critério oficial nem referência de excelência para avaliar os portfólios da equipe.

**Independent Test**: Pode ser testada isoladamente acessando a área de Gestão de Contexto com perfil autorizado, enviando um arquivo PDF categorizado por disciplina/tipo/temporada, alternando seu estado ativo/inativo, verificando a listagem paginada e confirmando que perfis sem permissão (como Integrante ou Auditor) não conseguem criar, editar ou remover documentos.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com perfil de Administrador Global ou Técnico da Equipe na tela de Gestão de Contexto, **When** ele preenche título, disciplina (Gestão de Projetos, Empreendimento, Engenharia ou Projeto Social), tipo de documento (Rubrica, Benchmark, Regulamento ou Modelo), temporada e anexa um PDF válido, **Then** o documento é armazenado, aparece na listagem paginada como ativo e passa a compor o contexto daquela disciplina.
2. **Given** um documento de contexto já cadastrado, **When** o Técnico da Equipe alterna o status do documento para inativo (ou o exclui via menu de ações), **Then** o documento deixa de ser considerado nas próximas avaliações daquela disciplina sem afetar análises históricas já concluídas.
3. **Given** um Administrador Global, **When** ele cadastra um documento marcado como global, **Then** todas as equipes passam a enxergar e utilizar esse documento nas avaliações, enquanto documentos cadastrados por um Técnico da Equipe ficam visíveis e restritos exclusivamente à sua própria equipe.
4. **Given** um usuário com perfil de Líder de Setor, Diretor Financeiro ou Auditor, **When** ele tenta acessar ações de cadastro, alteração ou exclusão de documentos de contexto, **Then** o sistema bloqueia a operação e mantém acesso restrito conforme seu perfil.

---

### User Story 2 - Hub de Portfólios e Análise Assistida por Chat com Fallback PDF (Priority: P1)

Como integrante de uma equipe, quero abrir uma nova análise escolhendo explicitamente um dos 4 agentes especialistas (Gestão de Projetos, Empreendimento, Engenharia ou Projeto Social) e vinculando um portfólio em PDF (com suporte a envio de novas versões), para conversar em um histórico compartilhado com minha equipe, tirar dúvidas sobre critérios e receber feedback contínuo página a página.

**Why this priority**: Entrega o valor central de negócio (avaliação assistida por especialista com base nas rubricas oficiais) de forma imediata e independente de credenciais externas do Canva, funcionando como MVP completo.

**Independent Test**: Pode ser testada criando uma nova conversa de portfólio com upload de PDF e escolha de agente, enviando uma pergunta ou usando um atalho rápido, visualizando a resposta progressiva em tempo real, fazendo upload de uma versão revisada (v2) do PDF na mesma conversa e confirmando que outro integrante da mesma equipe visualiza o histórico completo (e que um Auditor vê apenas em modo leitura).

**Acceptance Scenarios**:

1. **Given** um integrante da equipe na tela principal do Módulo Portfólio, **When** ele clica em "Nova Análise", seleciona obrigatoriamente uma das 4 disciplinas, informa um título e envia um arquivo PDF do portfólio, **Then** o sistema cria uma conversa compartilhada vinculada à equipe e temporada ativa e abre a tela de chat pronta para interação.
2. **Given** uma conversa aberta com um agente especialista, **When** o usuário envia uma pergunta (ou seleciona um atalho rápido sugerido para a disciplina), **Then** o sistema exibe indicadores claros de progresso, transmite a resposta gradualmente e permite interromper a geração a qualquer momento.
3. **Given** uma conversa já iniciada a partir de um PDF, **When** a equipe revisa o documento e envia uma nova versão do PDF na mesma conversa, **Then** o sistema registra o incremento de versão, preserva todo o histórico anterior de mensagens e passa a usar a nova versão nas respostas seguintes.
4. **Given** dois usuários da mesma equipe acessando o Módulo Portfólio, **When** o primeiro envia uma mensagem, **Then** o segundo visualiza a conversa atualizada na lista de conversas da equipe; usuários de outra equipe não visualizam essa conversa.
5. **Given** um usuário com perfil de Auditor acessando uma conversa da equipe, **When** a tela carrega, **Then** ele visualiza todo o histórico e avaliações em modo somente leitura, sem controles de envio de mensagem, upload ou arquivamento.

---

### User Story 3 - Scorecard Estruturado por Critério da Rubrica e Exportação em PDF (Priority: P2)

Como integrante ou Técnico da Equipe, quero solicitar uma avaliação estruturada do portfólio segundo os critérios oficiais da rubrica da disciplina, visualizar a pontuação detalhada por critério com evidências por página e plano de ação priorizado, acompanhar a evolução da nota entre versões e exportar o relatório em PDF.

**Why this priority**: Transforma recomendações textuais soltas em um diagnóstico mensurável alinhado à pontuação oficial de bancas avaliadoras, permitindo acompanhar o progresso objetivo da equipe ao longo da temporada.

**Independent Test**: Pode ser testada dentro de uma conversa ativa acionando a geração de Scorecard, validando a exibição da nota total, detalhamento por critério, lista de ações priorizadas, histórico comparativo de avaliações anteriores e download do relatório em PDF.

**Acceptance Scenarios**:

1. **Given** uma conversa ativa com rubrica cadastrada para a disciplina, **When** o usuário aciona a geração de Scorecard estruturado, **Then** o sistema apresenta a nota total frente à pontuação máxima, o detalhamento critério a critério com páginas de evidência e um plano de ação priorizado.
2. **Given** uma conversa que já possui um Scorecard da versão anterior, **When** o usuário gera um novo Scorecard após atualizar o portfólio, **Then** ambas as avaliações ficam registradas no histórico da conversa com identificação da versão e data, permitindo comparar a evolução.
3. **Given** um Scorecard gerado, **When** o usuário clica em "Exportar PDF", **Then** o sistema gera e baixa um documento PDF legível contendo cabeçalho da equipe/temporada, pontuação consolidada, critérios e plano de ação.

---

### User Story 4 - Integração de Leitura com o Canva (Conta da Equipe e Seletor de Páginas) (Priority: P2)

Como Técnico da Equipe ou integrante, quero conectar a conta oficial do Canva da equipe uma única vez, selecionar diretamente um design de portfólio ao criar uma análise, visualizar miniaturas clicáveis das páginas para direcionar a revisão do agente e ressincronizar o design quando a equipe fizer alterações manuais no Canva.

**Why this priority**: Elimina o retrabalho de exportar PDFs manualmente a cada revisão, mantendo o portfólio vivo sincronizado com o ambiente onde a equipe realmente cria o material.

**Independent Test**: Pode ser testada conectando a conta Canva da equipe (com perfil autorizado), buscando e vinculando um design em uma nova conversa, selecionando páginas específicas pelo seletor visual de miniaturas para pedir análise focada e acionando "Sincronizar Canva" após alteração no design.

**Acceptance Scenarios**:

1. **Given** um Administrador Global ou Técnico da Equipe, **When** ele conclui o fluxo de conexão da conta Canva da equipe, **Then** o status de conexão passa a ser exibido como ativo para toda a equipe e cada equipe mantém sua própria conexão isolada.
2. **Given** uma conta Canva conectada, **When** um integrante cria uma nova análise selecionando a origem "Canva", **Then** ele pode buscar os designs disponíveis, vincular o portfólio escolhido e abrir o chat com acesso direto ao link do design no Canva.
3. **Given** uma conversa vinculada a um design do Canva, **When** o usuário seleciona uma ou mais páginas no seletor visual de miniaturas e faz uma pergunta, **Then** o agente concentra a análise visual e textual nas páginas escolhidas e registra quais páginas foram referenciadas na mensagem.
4. **Given** alterações feitas manualmente no Canva após o início da conversa, **When** o usuário clica em "Sincronizar Canva", **Then** o sistema atualiza a leitura do design e registra a data/hora da última sincronização.
5. **Given** uma conexão Canva expirada ou revogada, **When** um integrante tenta sincronizar ou abrir um design, **Then** o sistema exibe mensagem clara orientando a reconexão pelo Técnico da Equipe sem perder o histórico da conversa.

---

### User Story 5 - Edição Assistida no Canva com Aprovação Humana (Human-in-the-Loop) (Priority: P3)

Como integrante da equipe, quero que o agente sugira correções específicas diretamente nos elementos de texto do meu design no Canva por meio de um cartão de comparação *Antes vs. Depois* — permitindo que eu ajuste manualmente o texto sugerido antes de aprovar — para aplicar melhorias no portfólio com total segurança e trilha de auditoria.

**Why this priority**: Fecha o ciclo entre diagnóstico e execução direta no portfólio, preservando segurança contra alterações indesejadas ou sobrescrita de trabalho manual da equipe.

**Independent Test**: Pode ser testada solicitando ao agente uma melhoria de texto em uma página específica de um design do Canva, verificando a exibição do cartão *Antes vs. Depois* em estado pendente, editando opcionalmente uma palavra da sugestão, clicando em "Aplicar no Canva" (ou "Descartar") e verificando a atualização de status, registro do autor/data e tratamento de conflito caso o texto original tenha mudado no Canva.

**Acceptance Scenarios**:

1. **Given** uma conversa vinculada a um design do Canva, **When** o usuário solicita uma revisão ou melhoria de texto em uma página e o agente propõe uma alteração, **Then** o sistema exibe um cartão de proposta pendente contendo página alvo, justificativa, texto original (*Antes*) e texto sugerido (*Depois*) editável pelo usuário.
2. **Given** uma proposta pendente exibida no chat, **When** um integrante autorizado revisa (opcionalmente ajusta o texto sugerido) e clica em "Aplicar no Canva", **Then** o sistema valida se o texto original no design ainda corresponde ao esperado, aplica a alteração no Canva, marca a proposta como aplicada registrando quem aprovou e quando, e atualiza a prévia do design.
3. **Given** uma proposta pendente cujo texto original foi alterado manualmente por alguém no Canva entre a sugestão e o clique em "Aplicar", **When** o usuário tenta aplicar a proposta, **Then** o sistema bloqueia a sobrescrita, marca a proposta com status de falha explicando o conflito e orienta o usuário a sincronizar o design.
4. **Given** uma proposta pendente, **When** o usuário clica em "Descartar", **Then** nenhuma alteração é enviada ao Canva e o cartão passa a exibir o status descartado.
5. **Given** dois integrantes visualizando a mesma proposta pendente simultaneamente, **When** ambos clicam em "Aplicar no Canva" ao mesmo tempo, **Then** apenas uma execução é processada e a segunda recebe confirmação de que a proposta já foi aplicada.

---

### Edge Cases

- **Upload de arquivos grandes ou inválidos**: O que acontece quando um usuário tenta subir um arquivo que não é PDF ou excede o limite de tamanho permitido (50 MB)? O sistema rejeita antes do envio com mensagem clara e sem comprometer a disponibilidade da aplicação.
- **Nenhum documento de contexto ativo para a disciplina**: O que acontece quando uma equipe inicia uma conversa para uma disciplina que ainda não tem rubrica cadastrada? O sistema informa com clareza quais documentos de contexto estão ausentes, mas permite continuar a conversa avisando que a avaliação não terá referência de rubrica oficial.
- **Expiração de documentos no provedor de análise**: O que acontece se um documento de contexto ou PDF do portfólio tiver sido enviado há mais de 48 horas? O sistema reenvia automaticamente o arquivo a partir do armazenamento permanente de forma transparente antes de responder ao usuário.
- **Histórico de conversa muito extenso**: O que acontece quando uma conversa compartilhada ultrapassa dezenas de mensagens? O sistema preserva todo o histórico para leitura na interface, mas consolida mensagens antigas ao compor o contexto das novas respostas para evitar degradação de tempo ou falhas por limite de tamanho.
- **Perda de conexão ou cancelamento durante resposta progressiva**: O que acontece se o usuário clicar em "Parar geração" ou perder conexão durante a resposta? A geração é interrompida de forma limpa, permitindo reenviar ou continuar a conversa sem corromper o histórico.
- **Solicitação de edição fora do escopo suportado no Canva**: O que acontece se o usuário pedir para o agente criar do zero um gráfico vetorial complexo (como um diagrama de Gantt completo) no Canva? O agente fornece orientação estruturada e conteúdo pronto para inserção manual, sem gerar proposta de edição quebrada.
- **Conteúdo malicioso ou instruções embutidas dentro do portfólio**: O que acontece se o texto de um portfólio contiver frases tentando alterar o comportamento do agente avaliador? O sistema trata o conteúdo do portfólio estritamente como dado analisável e valida todas as propostas estruturadas antes de exibi-las.
- **Acesso entre equipes distintas**: O que acontece se um usuário tentar acessar diretamente o endereço de uma conversa, proposta ou documento privado de outra equipe? O sistema nega o acesso imediatamente sem expor existência ou metadados do recurso.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST disponibilizar o Módulo Portfólio integrado à navegação principal autenticada, respeitando o isolamento por equipe e a temporada ativa.
- **FR-002**: O sistema MUST suportar exatamente 4 disciplinas/agentes avaliadores fixos: Gestão de Projetos (`PROJECT_MANAGEMENT`), Empreendimento (`ENTERPRISE`), Engenharia (`ENGINEERING`) e Projeto Social (`SOCIAL_PROJECT`), exigindo seleção manual obrigatória ao criar uma nova análise.
- **FR-003**: O sistema MUST permitir que usuários com perfil de Administrador Global ou Técnico da Equipe cadastrem, listem, filtrem, ativem/desativem e excluam documentos de contexto (Rubrica, Benchmark, Regulamento e Modelo) em formato PDF (até 50 MB) associados a uma disciplina e temporada.
- **FR-004**: O sistema MUST permitir que documentos cadastrados por Administrador Global possam ser marcados como globais (visíveis a todas as equipes), enquanto documentos cadastrados por Técnico da Equipe sejam restritos à sua própria equipe.
- **FR-005**: O sistema MUST realizar o envio de arquivos PDF grandes diretamente ao armazenamento seguro de arquivos sem sobrecarregar a memória do servidor da aplicação, validando tipo de arquivo, tamanho e permissão antes de autorizar o envio.
- **FR-006**: O sistema MUST manter sincronização automática e transparente dos documentos de contexto ativos e dos PDFs de portfólio com o serviço de análise de IA sempre que a validade temporária de arquivos expirar, além de invalidar caches de contexto automaticamente quando documentos de uma disciplina forem adicionados, ativados, desativados ou removidos.
- **FR-007**: O sistema MUST permitir que integrantes autorizados criem conversas compartilhadas da equipe vinculadas a um design do Canva ou a um arquivo PDF enviado manualmente, com suporte a upload de novas versões de PDF na mesma conversa preservando o histórico.
- **FR-008**: O sistema MUST apresentar respostas do chat de forma progressiva (streaming) com indicadores claros de etapa (leitura do documento/design, consulta à rubrica, geração de resposta) e botão para interromper a geração.
- **FR-009**: O sistema MUST disponibilizar atalhos rápidos de solicitação (Quick Prompts) específicos para cada uma das 4 disciplinas.
- **FR-010**: O sistema MUST permitir a geração de um Scorecard estruturado por critério da rubrica contendo nota total, pontuação máxima, detalhamento por critério com páginas de evidência e plano de ação priorizado, armazenando o histórico de avaliações para comparação entre versões e permitindo exportação em PDF.
- **FR-011**: O sistema MUST permitir que Administrador Global ou Técnico da Equipe conecte e desconecte uma conta Canva exclusiva por equipe via fluxo autorizado seguro, armazenando credenciais de forma criptografada e renovando acessos expirados sem conflito entre requisições simultâneas.
- **FR-012**: O sistema MUST permitir buscar designs da conta Canva conectada, manter um snapshot da última leitura do design (atualizável via botão "Sincronizar Canva") e oferecer seletor visual com miniaturas das páginas para foco da análise.
- **FR-013**: O sistema MUST suportar propostas de edição assistida no Canva sob governança Human-in-the-Loop (HITL), exibindo cartão de comparação *Antes vs. Depois* com página alvo, justificativa, campo editável para ajuste fino do texto proposto e ações "Aplicar no Canva" e "Descartar".
- **FR-014**: Antes de aplicar qualquer edição aprovada no Canva, o sistema MUST validar que a proposta ainda está pendente (proteção contra execução duplicada) e confirmar que o texto original no design não sofreu alteração manual conflitante, registrando autor, data/hora e resultado da operação em trilha de auditoria.
- **FR-015**: O sistema MUST aplicar estritamente a matriz de permissões por papel, assegurando que o perfil Auditor tenha acesso exclusivamente somente leitura em todas as telas e operações do módulo.
- **FR-016**: O sistema MUST apresentar tabelas de dados (documentos de contexto e conversas) com paginação fixa de 10 itens por página, ações por linha encapsuladas em menu de engrenagem e tratamento explícito dos quatro estados de interface (carregamento, erro com tentativa novamente, estado vazio e sucesso), tanto em dispositivos móveis quanto em desktop.
- **FR-017**: O sistema MUST aplicar proteção contra abuso de consumo (limites de taxa por usuário/equipe) e registrar uso de recursos por resposta para fins de acompanhamento administrativo.

### Key Entities *(include if feature involves data)*

- **Conexão Canva (`CanvaConnection`)**: Representa a autorização ativa da conta Canva de uma equipe específica, armazenando credenciais protegidas, validade de acesso, escopos e responsável pela conexão.
- **Documento de Contexto (`PortfolioContextDocument`)**: Representa um arquivo PDF de referência (Rubrica, Benchmark, Regulamento ou Modelo) vinculado a uma disciplina, temporada e opcionalmente a uma equipe (ou global), com controle de ativação, integridade e validade de sincronização para análise.
- **Cache de Contexto (`PortfolioContextCache`)**: Representa o agrupamento reutilizável do conjunto de documentos ativos por equipe, disciplina e temporada, com assinatura de integridade para invalidação automática quando o conjunto muda.
- **Conversa de Portfólio (`PortfolioThread`)**: Representa uma linha de análise compartilhada pela equipe, associada a uma disciplina, temporada, origem (Canva ou PDF), estado (ativa/arquivada), snapshot da última leitura do design ou versão atual do PDF.
- **Mensagem (`PortfolioMessage`)**: Representa cada interação (usuário, agente ou sistema) dentro de uma conversa, contendo conteúdo, autor, páginas referenciadas e métricas de consumo/latência.
- **Avaliação / Scorecard (`PortfolioEvaluation`)**: Representa uma avaliação estruturada vinculada a uma conversa e versão do portfólio, contendo nota total, pontuação máxima, notas e evidências por critério e plano de ação priorizado.
- **Proposta de Edição no Canva (`CanvaEditProposal`)**: Representa uma sugestão de modificação em um elemento específico de uma página do Canva, contendo tipo de operação, texto original, texto proposto, justificativa, status (pendente, aplicada, descartada ou falha) e trilha de auditoria de quem aplicou e quando.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administradores ou Técnicos conseguem cadastrar e ativar um novo documento de contexto PDF (até 50 MB) em menos de 1 minuto, sem falhas por esgotamento de memória do servidor.
- **SC-002**: Integrantes conseguem criar uma nova análise (PDF ou Canva) e receber o primeiro trecho de resposta do agente especialista em menos de 5 segundos em 95% das interações.
- **SC-003**: 100% das tentativas de acesso cruzado entre equipes ou de mutação por perfil Auditor são bloqueadas sem exposição de dados.
- **SC-004**: 100% das edições executadas no Canva passam por aprovação explícita humana (zero edições automáticas não aprovadas), e 100% dos conflitos de texto alterado manualmente no Canva são detectados antes de sobrescrever o design.
- **SC-005**: Integrantes conseguem gerar um Scorecard estruturado completo e exportar o relatório em PDF em até 30 segundos, com 100% dos critérios vinculados à rubrica ativa da disciplina.
- **SC-006**: 90% dos integrantes conseguem concluir o fluxo completo (criar análise, consultar páginas específicas e revisar uma proposta ou scorecard) na primeira tentativa sem necessidade de treinamento prévio, tanto em desktop quanto em dispositivos móveis (largura a partir de 375 px).

## Assumptions

- O sistema reutilizará a autenticação de sessão existente, o modelo de equipes (`Team`), os 5 papéis de usuário (`UserRole`) e o seletor global de temporada já presentes no Éden.
- Cada equipe possui uma única conta Canva oficial compartilhada para edição dos seus portfólios durante a temporada.
- A edição assistida no Canva (v1) cobre alterações de texto, formatação textual e remoção/substituição de elementos simples suportados pela plataforma; criação de gráficos complexos do zero (como cronogramas Gantt vetoriais) é tratada como orientação no chat.
- Documentos de contexto e arquivos de portfólio são fornecidos em formato PDF legível (ou designs nativos do Canva); OCR pesado para documentos escaneados de baixíssima qualidade não é um requisito dedicado além da capacidade multimodal nativa do serviço de análise.
- A sincronização de novas mensagens entre membros da mesma equipe ocorre via atualização periódica leve e recarga após ações, sem necessidade de infraestrutura dedicada de WebSockets na v1.
