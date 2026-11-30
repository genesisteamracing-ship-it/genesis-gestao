# Feature Specification: Presença nos Treinos — Faltas Justificadas e Filtro Mensal

**Feature Branch**: `010-presenca-faltas-justificadas`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Preciso criar agora uma função para colocar faltas justificadas e no gráfico precisa aparecer em amarelo. Somente o gestor e o admin/superadmin pode colocar uma falta justificada de algum aluno. Presenças e Faltas por Treino: preciso que tenha um filtro que eu posso selecionar o mês. Ele deve sempre mostrar por mês. procure se já tem uma spec da presença, se não tiver você deve criar uma para manter registrado no sistema essas novas features."

## Clarifications

### Session 2026-11-30

- Q: Como uma falta justificada deve impactar o cálculo da taxa percentual de frequência dos alunos e setores? → A: Neutra (não penaliza): `Presenças / (Total de Treinos - Faltas Justificadas)`, com fallback para `100%` quando todos os treinos do período forem justificados e `0%` quando não houver treinos contabilizados, exibindo faltas justificadas separadamente em amarelo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar e Gerenciar Faltas Justificadas por Gestor ou Admin (Priority: P1)

Como gestor da equipe ou administrador/superadministrador da plataforma, quero poder registrar uma falta justificada para um aluno/integrante em uma data de treino (com justificativa opcional) e também poder editá-la ou removê-la caso necessário, para diferenciar ausências justificadas de faltas injustificadas no histórico da equipe.

**Why this priority**: É a funcionalidade central solicitada pelo usuário e altera diretamente a precisão do controle de frequência da equipe, diferenciando faltas sem justificativa de ausências devidamente comunicadas.

**Independent Test**: Pode ser testada integralmente autenticando-se como gestor ou admin/superadmin, acessando o módulo de Presença nos Treinos, registrando uma falta justificada para um aluno em uma data de treino específica e verificando que o registro é salvo, exibido com destaque amarelo na listagem/detalhes e persistido após recarregar a página.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com perfil de Gestor, Admin ou SuperAdmin na tela de Presença nos Treinos, **When** ele seleciona um aluno ausente em um treino (ou aciona a ação de justificar falta escolhendo aluno, data do treino e motivo opcional) e confirma, **Then** a falta daquele aluno naquela data passa a constar como **Falta Justificada** e os indicadores e gráficos são atualizados imediatamente.
2. **Given** um aluno que já possui uma **Falta Justificada** registrada em uma data de treino, **When** o Gestor, Admin ou SuperAdmin edita o motivo ou remove a justificativa, **Then** o sistema atualiza o registro (ou retorna o aluno ao estado de falta injustificada para aquele treino) e recalcula os indicadores e gráficos.
3. **Given** um aluno que já possui **Presença** registrada em uma data de treino, **When** o Gestor, Admin ou SuperAdmin tenta registrar uma falta justificada para o mesmo aluno na mesma data, **Then** o sistema impede a duplicidade conflitante ou informa claramente que o aluno já possui presença registrada naquela data.

---

### User Story 2 - Controle de Acesso Restrito para Faltas Justificadas (Priority: P1)

Como responsável pela governança da equipe, quero que apenas Gestores, Admins e SuperAdmins possam registrar, editar ou remover faltas justificadas, impedindo que alunos/integrantes comuns ou auditores alterem justificativas de falta.

**Why this priority**: Garante a integridade e a confiabilidade dos registros de frequência; sem essa restrição, qualquer integrante poderia justificar as próprias faltas sem aprovação da gestão.

**Independent Test**: Pode ser testada autenticando-se com um perfil de aluno/integrante comum e com um perfil de auditor, verificando que os controles de registrar/editar/remover falta justificada não ficam disponíveis na interface e que qualquer tentativa direta de executar a operação é bloqueada com mensagem de permissão negada.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado como aluno/integrante comum (sem perfil de Gestor, Admin ou SuperAdmin), **When** ele acessa a tela de Presença nos Treinos, **Then** ele visualiza normalmente as faltas justificadas em amarelo nos gráficos e listagens, mas não vê botões ou ações para criar, editar ou remover faltas justificadas.
2. **Given** um usuário autenticado com perfil de Auditor (somente leitura), **When** ele acessa a tela de Presença nos Treinos, **Then** ele pode apenas consultar dados e gráficos, sem acesso a nenhuma ação de criação ou alteração de faltas justificadas.
3. **Given** uma tentativa de requisição para registrar, editar ou remover uma falta justificada originada por um usuário que não seja Gestor, Admin ou SuperAdmin, **When** o sistema valida a autorização da operação, **Then** a operação é rejeitada e nenhuma alteração é persistida.

---

### User Story 3 - Exibição de Faltas Justificadas em Amarelo nos Gráficos e Relatórios (Priority: P1)

Como gestor ou integrante da equipe, quero que as faltas justificadas apareçam claramente destacadas na cor amarela nos gráficos de frequência (como "Presenças e Faltas por Treino", "Frequência por Integrante" e "Proporção Geral"), diferenciadas das presenças (verde) e das faltas injustificadas (vermelho).

**Why this priority**: Permite leitura visual imediata da saúde de frequência da equipe, distinguindo ausências problemáticas (vermelho) de ausências justificadas (amarelo).

**Independent Test**: Pode ser testada registrando ao menos uma presença, uma falta injustificada e uma falta justificada em um mês com treinos e verificando que todos os gráficos exibem a série "Faltas Justificadas" na cor amarela semântica, com legenda e tooltip correspondentes.

**Acceptance Scenarios**:

1. **Given** um treino que possui presenças, faltas injustificadas e faltas justificadas, **When** o usuário visualiza o gráfico "Presenças e Faltas por Treino", **Then** o gráfico exibe três séries distintas por data de treino: **Presenças** (verde), **Faltas Justificadas** (amarelo) e **Faltas** (vermelho), com legenda e tooltip exibindo as três contagens.
2. **Given** integrantes com histórico contendo presenças, faltas injustificadas e faltas justificadas, **When** o usuário visualiza o gráfico "Frequência por Integrante", **Then** a barra de cada integrante exibe os segmentos empilhados de **Presenças** (verde), **Faltas Justificadas** (amarelo) e **Faltas** (vermelho).
3. **Given** registros de frequência contendo faltas justificadas, **When** o usuário visualiza o gráfico de proporção geral, os cartões de resumo, as tabelas e o relatório individual do integrante, **Then** as faltas justificadas aparecem contabilizadas separadamente com identificação visual amarela, sem se misturarem às faltas injustificadas.

---

### User Story 4 - Filtro Mensal Obrigatório em "Presenças e Faltas por Treino" (Priority: P2)

Como gestor ou integrante da equipe, quero selecionar o mês desejado diretamente no gráfico "Presenças e Faltas por Treino" para que ele sempre exiba os treinos de um único mês por vez, mantendo o gráfico limpo, legível e organizado cronologicamente.

**Why this priority**: À medida que os treinos se acumulam ao longo da temporada, exibir todos os treinos sem recorte mensal polui o eixo horizontal do gráfico; a visualização mensal fixa garante clareza contínua na análise.

**Independent Test**: Pode ser testada acessando a tela de Presença nos Treinos com treinos cadastrados em meses diferentes, verificando que o gráfico "Presenças e Faltas por Treino" exibe inicialmente apenas os treinos de um único mês e que, ao trocar o mês no filtro, apenas os treinos do mês selecionado são renderizados.

**Acceptance Scenarios**:

1. **Given** treinos registrados em múltiplos meses (por exemplo, outubro e novembro), **When** o usuário abre a tela de Presença nos Treinos, **Then** o gráfico "Presenças e Faltas por Treino" exibe um filtro de seleção de mês e mostra exclusivamente os treinos pertencentes ao mês selecionado por padrão.
2. **Given** o gráfico "Presenças e Faltas por Treino" exibindo o mês atual, **When** o usuário seleciona outro mês no filtro mensal (por exemplo, outubro), **Then** o gráfico atualiza imediatamente para mostrar apenas os treinos daquele mês, mantendo a exibição das séries de Presenças (verde), Faltas Justificadas (amarelo) e Faltas (vermelho).
3. **Given** o usuário seleciona um mês em que não houve nenhum treino registrado, **When** o gráfico renderiza o mês selecionado, **Then** exibe um estado vazio claro informando que não há treinos registrados no mês selecionado.

---

### Edge Cases

- **Mês atual sem treinos registrados**: Quando o usuário abre a tela no início de um novo mês sem treinos ainda lançados, o filtro mensal deve permitir navegar facilmente para meses anteriores com treinos e exibir estado vazio claro para meses sem registros.
- **Justificativa em data sem treino**: O sistema deve impedir que seja registrada uma falta justificada para uma data em que não houve treino da equipe (ou exigir que a data corresponda a uma data de treino válida).
- **Mudança de presença para falta justificada (e vice-versa)**: Caso um aluno receba presença posteriormente em uma data que estava marcada como falta justificada, o sistema deve manter consistência entre os estados, evitando que o mesmo aluno conte simultaneamente como presente e como falta justificada no mesmo dia.
- **Isolamento entre equipes (multitenancy)**: Um gestor ou admin de uma equipe não pode visualizar nem registrar faltas justificadas para alunos de outra equipe (exceto SuperAdmin operando no contexto da equipe selecionada).
- **Mês com apenas presenças ou apenas faltas**: O gráfico "Presenças e Faltas por Treino" deve renderizar normalmente mesmo quando a contagem de faltas justificadas no mês selecionado for zero.
- **Dispositivos móveis**: O seletor de mês no cabeçalho do gráfico e os controles de justificar falta devem se adaptar corretamente em telas pequenas sem quebra de layout ou corte horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir registrar uma **Falta Justificada** para um aluno/integrante da equipe em uma data de treino específica, com campo opcional de motivo/observação da justificativa.
- **FR-002**: O sistema MUST permitir editar o motivo ou remover uma falta justificada previamente registrada, revertendo o status do aluno naquela data de treino para falta injustificada.
- **FR-003**: O sistema MUST restringir a criação, edição e remoção de faltas justificadas exclusivamente a usuários com perfil de **Gestor**, **Admin** ou **SuperAdmin** (respeitando o isolamento por equipe).
- **FR-004**: O sistema MUST ocultar ou bloquear controles de gestão de faltas justificadas para alunos/integrantes comuns e auditores (somente leitura), além de validar a permissão no servidor antes de persistir qualquer alteração.
- **FR-005**: O sistema MUST garantir unicidade de status por aluno e data de treino na mesma equipe, impedindo que um mesmo aluno possua simultaneamente "Presença" e "Falta Justificada" no mesmo dia de treino.
- **FR-006**: O sistema MUST exibir as faltas justificadas na cor **amarela semântica** do padrão visual da aplicação nos gráficos de presença: "Presenças e Faltas por Treino", "Frequência por Integrante" e "Proporção Geral".
- **FR-007**: O sistema MUST exibir a contagem de faltas justificadas de forma separada das faltas injustificadas nos resumos de frequência, tabelas de acompanhamento e relatórios individuais dos integrantes.
- **FR-008**: O gráfico **"Presenças e Faltas por Treino"** MUST exibir sempre um recorte **mensal** (um único mês por vez), nunca misturando treinos de meses distintos no mesmo eixo.
- **FR-009**: O gráfico **"Presenças e Faltas por Treino"** MUST disponibilizar um filtro seletor de mês (mês/ano) que permita ao usuário escolher qual mês deseja visualizar.
- **FR-010**: O filtro mensal do gráfico **"Presenças e Faltas por Treino"** MUST iniciar selecionado por padrão no mês atual (ou, caso não existam treinos no mês atual, manter seleção válida com feedback claro de estado vazio e navegação para meses disponíveis).
- **FR-011**: O sistema MUST registrar quem aplicou a justificativa da falta e a data/hora do registro para fins de rastreabilidade e auditoria da equipe.
- **FR-012**: O sistema MUST tratar faltas justificadas como neutras no cálculo da taxa de frequência (`Presenças / (Total de Treinos - Faltas Justificadas)`), retornando `100%` quando todos os treinos do período forem justificados e `0%` quando não houver treinos contabilizados, mantendo a contagem de faltas justificadas exibida separadamente em amarelo.

### Key Entities *(include if feature involves data)*

- **Registro de Frequência de Treino (Training Attendance)**: Representa a situação de um integrante da equipe em uma data de treino específica. Atributos principais: equipe, integrante, data do treino, status de frequência (**Presente** ou **Falta Justificada** — sendo a **Falta Injustificada** derivada para integrantes sem registro em um dia com treino), motivo/observação opcional, usuário responsável pela justificativa e data/hora do registro.
- **Série Mensal de Treinos (Monthly Training Series)**: Agregação cronológica dos dias de treino dentro de um mês selecionado (`YYYY-MM`), consolidando para cada dia: data do treino, quantidade de presenças, quantidade de faltas justificadas e quantidade de faltas injustificadas.
- **Resumo de Frequência do Integrante (Member Attendance Summary)**: Visão consolidada por integrante contendo total de treinos contabilizados, total de presenças, total de faltas justificadas, total de faltas injustificadas e taxa de frequência.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um Gestor, Admin ou SuperAdmin consegue registrar uma falta justificada para um aluno em menos de 30 segundos, com atualização imediata dos gráficos e contadores na tela.
- **SC-002**: 100% das tentativas de criar, editar ou remover faltas justificadas por usuários sem perfil de Gestor, Admin ou SuperAdmin são bloqueadas tanto na interface quanto na validação de autorização.
- **SC-003**: 100% das faltas justificadas registradas aparecem visualmente diferenciadas em amarelo nos gráficos de presença, com legendas e tooltips consistentes em relação às tabelas e relatórios individuais.
- **SC-004**: O gráfico "Presenças e Faltas por Treino" exibe exclusivamente os treinos do mês selecionado em 100% dos cenários de navegação e troca de mês, sem exibir datas fora do mês filtrado.
- **SC-005**: Em telas desktop e mobile, o usuário consegue alternar entre meses no gráfico "Presenças e Faltas por Treino" e identificar visualmente a proporção entre presenças, faltas justificadas e faltas injustificadas sem sobreposição de rótulos ou quebra de layout.

## Assumptions

- **Perfis autorizados**: Consideram-se autorizados a gerenciar faltas justificadas os perfis administrativos e de gestão da plataforma e da equipe (SuperAdmin, Admin e Gestor da equipe). Integrantes comuns (alunos sem papel de gestão) e auditores (somente leitura) possuem acesso apenas de visualização às faltas justificadas.
- **Cálculo da taxa de frequência**: Faltas justificadas são contabilizadas separadamente das faltas injustificadas e não penalizam o aluno no cálculo da taxa de presença (`Presenças / (Total de Treinos - Faltas Justificadas)`), com fallback para `100%` quando todos os treinos do período forem justificados e `0%` quando não houver treinos contabilizados.
- **Motivo da justificativa**: O preenchimento de um motivo textual ao justificar uma falta é opcional (para agilizar o lançamento rotineiro), mas incentivado para manter histórico claro em relatórios e auditorias.
- **Escopo do filtro mensal**: O filtro de seleção de mês aplica-se especificamente ao gráfico **"Presenças e Faltas por Treino"**, garantindo que ele exiba sempre um mês por vez, independentemente do filtro global de período (ex.: 30 dias, 90 dias, Temporada) usado nos demais indicadores da página.
- **Cores semânticas**: A cor amarela das faltas justificadas segue a paleta semântica de alerta/aviso do padrão visual da aplicação, preservando acessibilidade e contraste tanto no tema claro quanto no tema escuro.
