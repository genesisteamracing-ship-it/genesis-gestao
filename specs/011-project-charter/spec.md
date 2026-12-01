# Feature Specification: Submódulo Project Charter (Termo de Abertura do Projeto)

**Feature Branch**: `011-project-charter`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Preciso agora criar um sub-modulo no modulo de documentos Project Charter. esse modulo deve gerar o termo de abertura baseado na informações que foram cadastradas. Os tópicos são: 1. Members and Their Roles; 2. Project Description (campo texto manual); 3. Project Justification (campo texto manual); 4. Key Milestones (campo texto manual); 5. Evaluation Criteria (tabela conforme imagem anexada); 6. Assumptions (campos input para gerar bullet lists); 7. Constraints (campos input para gerar bullet lists); 8. Risks (tabela do PDF de riscos); 9. Stakeholders (do relatório PDF de stakeholders); 10. Communication Plan (da parte de comunicação); 11. Resources (preenchido manualmente); 12. Budget (do relatório de orçamento); 13. Signatures and Approval (gerado a partir de todos os membros cadastrados na equipe com exceção do superadmin)."

## Clarifications

### Session 2026-11-30

- Q: O Project Charter deve ser salvo como um documento único por equipe ou um documento separado para cada temporada da equipe? → A: Por equipe e temporada (um Project Charter independente para cada temporada ativa, preservando o histórico entre temporadas).
- Q: Como os usuários devem navegar entre a WBS e o Project Charter dentro do módulo de Documentos? → A: Subitens no menu lateral sob `Documentos` (`WBS` e `Project Charter`) com rotas dedicadas independentes.
- Q: Como a seção `1. Members and Their Roles` deve exibir as informações dos membros da equipe no Project Charter? → A: Puxar automaticamente os membros cadastrados na equipe e seus cargos (excluindo Superadmin), com campo editável para descrever as responsabilidades personalizadas de cada membro no Project Charter.
- Q: Qual deve ser o formato de preenchimento e exibição da seção `11. Resources` no formulário e no PDF gerado? → A: Inputs dinâmicos para gerar lista com marcadores (bullet list), no mesmo formato das seções `6. Assumptions` e `7. Constraints`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegação no Submódulo e Preenchimento das Seções Manuais do Project Charter (Priority: P1)

Como gestor ou membro autorizado de uma equipe, quero acessar o submódulo **Project Charter** dentro do módulo de **Documentos** para preencher, editar e salvar todas as informações manuais do Termo de Abertura do Projeto (responsabilidades por membro, Descrição, Justificativa, Marcos Principais, Critérios de Avaliação em tabela, e Premissas, Restrições e Recursos em listas de tópicos), mantendo os dados salvos por equipe e temporada para futuras revisões.

**Why this priority**: Sem o espaço dedicado dentro de Documentos e a persistência das entradas manuais (incluindo responsabilidades por membro, tabela de Critérios de Avaliação e listas dinâmicas de Premissas, Restrições e Recursos), não é possível montar um Termo de Abertura completo nem reutilizar o conteúdo ao longo da temporada.

**Independent Test**: Pode ser testado isoladamente navegando até o submódulo Project Charter no menu Documentos, preenchendo os campos textuais manuais (seções 2, 3 e 4), adicionando/editando/removendo linhas na tabela de Evaluation Criteria (seção 5) e itens nas listas de Assumptions (seção 6), Constraints (seção 7) e Resources (seção 11), salvando o formulário, recarregando a página e verificando que todos os dados permanecem preservados.

**Acceptance Scenarios**:

1. **Given** o usuário autenticado possui permissão de acesso ao módulo de Documentos, **When** acessa o menu lateral sob `Documentos`, **Then** visualiza subitens dedicados para `WBS` e `Project Charter`, cada um abrindo sua respectiva rota independente com título e descrição contextuais próprios.
2. **Given** o usuário está no submódulo Project Charter com permissão de edição, **When** preenche os campos de texto livre de `Project Description`, `Project Justification` e `Key Milestones` e clica em salvar, **Then** o sistema persiste os dados vinculados à equipe e temporada ativa e exibe confirmação clara de salvamento.
3. **Given** o usuário está editando a seção `5. Evaluation Criteria`, **When** adiciona uma nova linha e preenche as 5 colunas (`Acceptance Criteria`, `Testing and Evaluation`, `Delivery Date`, `Responsible Department`, `Review, Approval, and Acceptance`), **Then** a linha é exibida na tabela editável e persistida ao salvar, podendo também ser editada ou removida a qualquer momento.
4. **Given** o usuário está editando as seções `6. Assumptions`, `7. Constraints` ou `11. Resources`, **When** adiciona múltiplos itens por meio de campos de entrada individuais, edita ou remove itens e salva, **Then** todos os itens válidos são armazenados em ordem para serem apresentados como listas com marcadores (bullet lists) no documento final.
5. **Given** um usuário com perfil de somente leitura (ex.: Auditor) acessa o submódulo Project Charter, **When** visualiza a tela, **Then** todos os campos manuais são apresentados em modo somente leitura sem permitir alterações ou salvamento, mantendo disponível a visualização e a exportação do documento.

---

### User Story 2 - Consolidação Automática das Seções Integradas dos Demais Módulos (Priority: P2)

Como gestor da equipe, quero que o submódulo Project Charter reúna automaticamente os dados já cadastrados nos demais módulos da plataforma — Integrantes e Funções, Riscos, Stakeholders, Plano de Comunicação, Orçamento e bloco de Assinaturas — para evitar retrabalho manual e garantir que o Termo de Abertura esteja sempre sincronizado com a base oficial da equipe.

**Why this priority**: O principal diferencial do Project Charter integrado é consolidar em um único documento informações vivas de 5 módulos do sistema, eliminando cópias manuais propensas a erro e assegurando consistência para auditorias e bancas avaliadoras.

**Independent Test**: Pode ser testado cadastrando ou conferindo registros nos módulos de Equipe/Integrantes, Riscos, Stakeholders, Comunicação e Planejamento Orçamentário, abrindo o submódulo Project Charter e verificando que as seções automáticas (1, 8, 9, 10, 12 e 13) refletem os dados atuais da equipe ativa e excluem qualquer usuário com perfil Superadmin.

**Acceptance Scenarios**:

1. **Given** a equipe ativa possui integrantes cadastrados (incluindo membros regulares e eventual conta de Superadmin no sistema), **When** o usuário visualiza o Project Charter, **Then** a seção `1. Members and Their Roles` lista automaticamente os integrantes da equipe e seus respectivos cargos (excluindo Superadmin), disponibilizando um campo editável para detalhar as responsabilidades personalizadas de cada membro no documento.
2. **Given** a equipe possui registros nos módulos de Gestão de Riscos, Stakeholders, Plano de Comunicação e Planejamento Orçamentário, **When** o usuário visualiza o resumo das seções integradas no Project Charter, **Then** o sistema apresenta a situação atual e a prévia consolidada de `8. Risks`, `9. Stakeholders`, `10. Communication Plan` e `12. Budget` com base nos dados cadastrados para a equipe ativa.
3. **Given** a equipe possui membros cadastrados e existe um usuário Superadmin no sistema, **When** a seção `13. Signatures and Approval` é montada, **Then** todos os membros cadastrados na equipe ativa são incluídos no bloco de assinaturas e aprovação, e nenhum usuário com perfil Superadmin aparece na lista de assinaturas.
4. **Given** a equipe alterna de temporada ou atualiza registros em Riscos, Stakeholders, Comunicação, Orçamento ou Integrantes, **When** retorna ao Project Charter, **Then** as seções automáticas refletem automaticamente os dados mais recentes sem exigir recadastro manual.

---

### User Story 3 - Geração e Exportação do PDF Completo do Project Charter (Priority: P1)

Como gestor ou apresentador de portfólio, quero gerar e baixar o PDF oficial do **Project Charter** contendo todas as 13 seções numeradas na ordem correta, combinando os textos manuais, a tabela de Critérios de Avaliação, as listas de Premissas e Restrições em bullet points, as tabelas oficiais dos relatórios de Riscos, Stakeholders, Comunicação e Orçamento, e o bloco formal de Assinaturas e Aprovação.

**Why this priority**: A geração do documento PDF pronto para apresentação e assinatura é o objetivo central do submódulo e entrega o valor final esperado pelo usuário.

**Independent Test**: Pode ser testado preenchendo as seções manuais do Project Charter, acionando a ação "Exportar PDF" e inspecionando o arquivo PDF baixado para confirmar a presença, ordem, formatação e integridade de todas as 13 seções, tanto em Português quanto em Inglês.

**Acceptance Scenarios**:

1. **Given** as seções manuais do Project Charter foram salvas e os dados da equipe estão cadastrados, **When** o usuário aciona a geração do PDF do Project Charter, **Then** o sistema gera e faz o download de um documento PDF único contendo cabeçalho institucional da equipe e todas as 13 seções na ordem exata de 1 a 13.
2. **Given** a seção `5. Evaluation Criteria` possui critérios cadastrados, **When** o PDF é gerado, **Then** a seção é renderizada como uma tabela formal com cabeçalho `Evaluation Criteria` e as 5 colunas (`Acceptance Criteria`, `Testing and Evaluation`, `Delivery Date`, `Responsible Department`, `Review, Approval, and Acceptance`), preservando quebras de texto e paginação limpa.
3. **Given** as seções `6. Assumptions`, `7. Constraints` e `11. Resources` possuem itens cadastrados, **When** o PDF é gerado, **Then** cada item preenchido é renderizado como um tópico em formato de bullet list sob sua respectiva seção.
4. **Given** a equipe possui dados cadastrados nos módulos de Riscos, Stakeholders, Comunicação e Orçamento, **When** o PDF do Project Charter é gerado, **Then** as seções `8. Risks`, `9. Stakeholders`, `10. Communication Plan` e `12. Budget` apresentam tabelas estruturadas consistentes com os respectivos relatórios PDF já existentes na plataforma.
5. **Given** a seção `13. Signatures and Approval` é renderizada no PDF, **When** o documento é gerado, **Then** cada membro cadastrado da equipe (exceto Superadmin) possui um espaço estruturado de assinatura com linha para rubrica/assinatura, nome completo, função/cargo e campo de data.
6. **Given** o idioma Inglês está ativo na plataforma, **When** o usuário exporta o PDF do Project Charter, **Then** todos os títulos das 13 seções, cabeçalhos de tabelas, rótulos estruturais, rodapé e nome do arquivo são gerados em inglês e os conteúdos dinâmicos respeitam o mecanismo bilíngue existente na plataforma.

---

### Edge Cases

- **Seções automáticas sem dados cadastrados**: Quando a equipe ainda não cadastrou riscos, stakeholders, plano de comunicação, itens de orçamento ou integrantes, o Project Charter deve exibir claramente um estado vazio informativo na tela e incluir uma mensagem formal na respectiva seção do PDF (em vez de falhar ou omitir a numeração da seção).
- **Seções manuais parcialmente preenchidas**: O usuário deve conseguir salvar rascunhos parciais (por exemplo, preencher apenas as seções 2 e 3 e voltar depois para completar as demais) e ainda assim exportar uma versão de revisão do PDF, exibindo indicação neutra de conteúdo não informado nas seções manuais vazias.
- **Itens em branco nas listas de Premissas (6), Restrições (7) e Recursos (11) ou linhas vazias em Evaluation Criteria (5)**: Ao salvar ou gerar o PDF, entradas completamente vazias (apenas espaços em branco) devem ser ignoradas ou impedidas de gerar marcadores vazios ou linhas em branco no documento final.
- **Textos longos e grande volume de linhas nas tabelas**: Descrições extensas nas seções 1, 2, 3 e 4, listas extensas nas seções 6, 7 e 11, ou tabelas extensas em Evaluation Criteria, Risks, Stakeholders, Communication Plan e Budget, devem quebrar página automaticamente no PDF sem cortar texto, sem sobrepor rodapés e repetindo o cabeçalho da tabela quando uma tabela continuar na página seguinte.
- **Exclusão rigorosa do Superadmin**: Mesmo que o usuário autenticado operando o sistema seja um Superadmin visualizando uma equipe, ele nunca deve ser incluído nas seções `1. Members and Their Roles` nem `13. Signatures and Approval`.
- **Membros sem cargo/função definida**: Caso algum integrante da equipe não tenha cargo específico preenchido, as seções 1 e 13 devem exibir um rótulo padrão legível (ex.: "Membro da Equipe" / "Team Member") sem exibir valores vazios ou técnicos.
- **Falha ao carregar dados ou salvar**: Em caso de erro de rede ou falha de carregamento/salvamento, a interface deve apresentar mensagem clara de erro com opção de tentar novamente sem descartar o conteúdo digitado pelo usuário.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST organizar o módulo de **Documentos** com subitens navegáveis no menu lateral (`WBS` e `Project Charter`) apontando para rotas dedicadas independentes, mantendo compatibilidade com acessos diretos ao módulo e exibindo título e subtítulo contextuais próprios em cada tela.
- **FR-002**: O sistema MUST isolar e persistir os dados do Project Charter por equipe ativa e temporada selecionada, garantindo que cada equipe possua um Termo de Abertura independente por temporada e preserve o histórico de temporadas anteriores.
- **FR-003**: O sistema MUST compor a seção `1. Members and Their Roles` automaticamente a partir dos membros cadastrados na equipe ativa (excluindo usuários com perfil Superadmin), exibindo nome e cargo/função de cada integrante e permitindo preencher e persistir uma descrição personalizada das responsabilidades de cada membro no Project Charter.
- **FR-004**: O sistema MUST fornecer campos de texto multilinha editáveis e persistíveis para preenchimento manual das seções:
  - `2. Project Description`
  - `3. Project Justification`
  - `4. Key Milestones`
- **FR-005**: O sistema MUST fornecer uma tabela dinâmica editável para a seção `5. Evaluation Criteria` com exatamente as 5 colunas:
  - `Acceptance Criteria`
  - `Testing and Evaluation`
  - `Delivery Date`
  - `Responsible Department`
  - `Review, Approval, and Acceptance`
  permitindo adicionar, editar e remover linhas livremente.
- **FR-006**: O sistema MUST fornecer controles dinâmicos de lista com campos de entrada individuais para as seções `6. Assumptions`, `7. Constraints` e `11. Resources`, permitindo adicionar, editar e remover itens que serão renderizados como listas com marcadores (bullet lists) no documento final.
- **FR-007**: O sistema MUST integrar automaticamente a seção `8. Risks` utilizando os dados e a estrutura tabular do relatório PDF de Gestão de Riscos da equipe ativa.
- **FR-008**: O sistema MUST integrar automaticamente a seção `9. Stakeholders` utilizando os dados e a estrutura tabular do relatório PDF de Stakeholders da equipe ativa.
- **FR-009**: O sistema MUST integrar automaticamente a seção `10. Communication Plan` utilizando os dados e a estrutura tabular do módulo e relatório PDF de Plano de Comunicação da equipe ativa.
- **FR-010**: O sistema MUST integrar automaticamente a seção `12. Budget` utilizando os dados consolidados e a estrutura tabular do relatório PDF de Planejamento Orçamentário da equipe ativa, preservando a precisão monetária exata e a formatação oficial da moeda.
- **FR-011**: O sistema MUST gerar automaticamente a seção `13. Signatures and Approval` contendo um bloco formal de assinatura para cada membro cadastrado na equipe ativa, excluindo rigorosamente qualquer usuário com perfil Superadmin.
- **FR-012**: O sistema MUST permitir salvar alterações manuais do Project Charter a qualquer momento (incluindo salvamento parcial como rascunho) e recarregar os dados salvos em acessos futuros.
- **FR-013**: O sistema MUST gerar e baixar um documento PDF unificado do Project Charter contendo todas as 13 seções numeradas em ordem sequencial (`1` a `13`), com cabeçalho institucional da equipe, paginação automática, cabeçalhos de tabela repetidos em quebras de página e rodapé padronizado.
- **FR-014**: O sistema MUST respeitar as regras de controle de acesso do módulo de Documentos, garantindo que perfis somente leitura (como Auditor) possam visualizar o conteúdo e exportar o PDF, mas fiquem impedidos de alterar ou salvar campos manuais.
- **FR-015**: O sistema MUST respeitar o idioma ativo na plataforma (Português ou Inglês) tanto na interface do submódulo Project Charter quanto na exportação do PDF, aplicando o mecanismo bilíngue existente para rótulos estruturais e conteúdos dinâmicos quando o idioma Inglês estiver selecionado.
- **FR-016**: A interface do submódulo Project Charter MUST contemplar os estados de carregamento, erro com tentativa de recuperação, estado vazio para listas/tabelas sem registros e sucesso, funcionando de forma responsiva em telas móveis e desktop.

### Key Entities *(include if feature involves data)*

- **Project Charter (Termo de Abertura)**: Registro único por combinação de equipe e temporada que armazena os conteúdos manuais do documento (descrições personalizadas de responsabilidades por membro, Descrição do Projeto, Justificativa do Projeto, Marcos Principais, lista ordenada de Premissas, lista ordenada de Restrições, lista ordenada de Recursos e coleção ordenada de linhas de Critérios de Avaliação), além da data/hora de última atualização.
- **Evaluation Criterion (Critério de Avaliação)**: Item estruturado pertencente a um Project Charter, composto por cinco atributos textuais (Critério de Aceitação, Testes e Avaliação, Prazo de Entrega, Departamento Responsável, Revisão/Aprovação/Aceitação) e ordem de exibição.
- **Seções Consolidadas (Visão de Leitura)**: Agregação em tempo de consulta e exportação dos dados já cadastrados da equipe ativa provenientes dos módulos de Integrantes/Equipe (filtrado sem Superadmin), Gestão de Riscos, Stakeholders, Plano de Comunicação e Planejamento Orçamentário.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário autorizado consegue preencher todas as 7 seções manuais do Project Charter, salvar os dados e gerar o PDF completo com as 13 seções em menos de 5 minutos, sem necessidade de editar o documento fora da plataforma.
- **SC-002**: 100% dos PDFs gerados contêm todas as 13 seções numeradas na ordem exata (`1` a `13`), refletindo fielmente os dados salvos nas seções manuais e os dados atuais dos módulos integrados.
- **SC-003**: 0% dos documentos gerados (tanto na seção `1. Members and Their Roles` quanto na seção `13. Signatures and Approval`) incluem usuários com perfil Superadmin.
- **SC-004**: 100% das linhas da tabela `5. Evaluation Criteria` e dos itens das listas `6. Assumptions`, `7. Constraints` e `11. Resources` são preservados sem perda de dados após salvamento e recarregamento da página, e renderizados respectivamente como tabela de 5 colunas e bullet lists no PDF.
- **SC-005**: A geração e o download do PDF completo do Project Charter concluem em até 5 segundos para equipes com volume típico de registros (até 50 riscos, 30 stakeholders, 30 itens de comunicação e 50 itens de orçamento) no idioma padrão.
- **SC-006**: 100% dos fluxos de visualização, preenchimento e exportação funcionam sem quebra de layout ou perda de funcionalidade em viewports desktop e mobile.

## Assumptions

- **Relação 1:1 por equipe e temporada ativa**: Cada equipe mantém um documento de Project Charter editável por temporada ativa, preservando o histórico de temporadas anteriores e permitindo exportar novas versões do PDF sempre que atualizar campos manuais ou módulos integrados.
- **Prazos em `Delivery Date` na tabela `Evaluation Criteria`**: Conforme a imagem de referência anexada (ex.: *"Up to three weeks before the competition..."*, *"By early January."*), a coluna `Delivery Date` é tratada como texto livre (não restrita a um seletor de data fixa), permitindo prazos relativos ou descritivos.
- **Reaproveitamento das fontes de dados dos relatórios existentes**: As seções 8 (Riscos), 9 (Stakeholders), 10 (Plano de Comunicação) e 12 (Orçamento) reutilizam os mesmos dados e critérios de apresentação já consolidados nos relatórios PDF individuais de cada módulo, respeitando a temporada ativa quando aplicável (como no Orçamento).
- **Integração com o sistema bilíngue (PT/EN)**: Como a plataforma já conta com alternância de idioma PT/EN para interface e PDFs, o Project Charter seguirá automaticamente a preferência de idioma ativa do usuário.
- **Sem assinatura eletrônica com certificado digital neste escopo**: A seção `13. Signatures and Approval` gera o quadro formal de assinaturas no PDF pronto para impressão e assinatura física (ou assinatura externa em leitor de PDF), não incluindo fluxo de assinatura digital criptográfica dentro da plataforma nesta versão.
