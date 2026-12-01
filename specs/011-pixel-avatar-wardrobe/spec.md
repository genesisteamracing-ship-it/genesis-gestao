# Feature Specification: Vestiário e Customização Desbloqueável do Avatar

**Feature Branch**: `011-pixel-avatar-wardrobe`

**Created**: 2026-12-01

**Status**: Ready for Planning

**Input**: User description: "Vestiário simples (deixar cada um escolher cabelo, cor, óculos/boné/headset salvando no perfil). 1. Vestiário / Customização Desbloqueável do PixelAvatar - Hoje o visual do personagem é gerado automaticamente por seed em getAvatarTraits. Você pode liberar um Vestiário onde cada integrante personaliza o próprio boneco usando pontos da temporada: Itens desbloqueáveis por nível ou conquista: Cabeça: fone headset de pit-wall, capacete de corrida, boné da equipe, óculos de proteção/escuros. Uniforme: macacão de piloto, moletom da equipe, camisa de engenharia. Destaque especial: coroa ou estrela discreta temporária para quem ganhou o 'Destaque da Semana'. Por que funciona: Adolescentes e jovens valorizam muito identidade visual. Poder montar o próprio personagem (e mostrar um item raro que desbloqueou entregando tarefas no prazo) gera engajamento imediato. também quero que possa trocar a cor da pele do personagem"

## Clarifications

### Session 2026-12-01

- Q: Como os pontos da temporada devem liberar os acessórios e uniformes no Vestiário? → A: Modelo híbrido: itens intermediários são desbloqueados automaticamente por nível/conquista, enquanto itens raros (como capacete de corrida e macacão de piloto) são comprados gastando saldo de pontos da temporada.
- Q: Como deve ser definido qual integrante recebe o título temporário de "Destaque da Semana"? → A: Cálculo automático semanal com base na maior pontuação conquistada na semana (tarefas concluídas, entregas no prazo e presenças), sem intervenção manual.
- Q: O integrante pode combinar óculos com outro acessório de cabeça ou a categoria Cabeça aceita apenas um item por vez? → A: Óculos é escolhido de forma independente de boné, headset e capacete, permitindo combinações (com o capacete sobrepondo visualmente os óculos quando equipado).
- Q: Por onde o integrante deve acessar o Vestiário para personalizar seu personagem? → A: Substituir a sala "Recepção" no mapa do Escritório Virtual pela sala interativa "Vestiário"; ao clicar na sala de Vestiário, o integrante abre a personalização do próprio personagem.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Personalização básica de identidade visual no Vestiário (Priority: P1)

Como integrante da equipe, quero abrir o Vestiário do meu personagem para escolher livremente meu tom de pele, estilo de cabelo, cor do cabelo e cor base do uniforme, visualizando as mudanças em tempo real e salvando minha configuração no perfil, para que meu avatar me represente fielmente no escritório virtual.

**Why this priority**: É a entrega central de identidade e pertencimento. Sem a personalização básica persistida no perfil, o vestiário não existe. Liberar aparência física (pele e cabelo) sem restrição de pontos garante inclusão e engajamento imediato desde o primeiro acesso.

**Independent Test**: Pode ser testada isoladamente acessando o Vestiário com um integrante autenticado, alterando tom de pele, estilo de cabelo, cor do cabelo e cor do uniforme, salvando as alterações, recarregando a página e confirmando que o personagem no escritório virtual exibe exatamente a combinação salva.

**Acceptance Scenarios**:

1. **Given** um integrante autenticado visualizando o mapa do Escritório Virtual, **When** ele clica na sala interativa "Vestiário" (que substitui a antiga sala "Recepção"), **Then** o sistema abre o Vestiário exibindo uma pré-visualização ampliada do seu personagem com a aparência atual e opções organizadas por categoria (Pele, Cabelo, Óculos, Cabeça, Uniforme e Destaque).
2. **Given** o Vestiário aberto pelo integrante, **When** ele seleciona um tom de pele diferente, um estilo de cabelo, uma cor de cabelo ou uma cor de uniforme entre as opções liberadas, **Then** a pré-visualização do personagem é atualizada imediatamente antes mesmo de salvar.
3. **Given** alterações feitas no Vestiário, **When** o integrante confirma o salvamento, **Then** a configuração personalizada é gravada no seu perfil, o integrante recebe confirmação visual e o personagem passa a exibir a nova aparência no escritório virtual para todos os membros da equipe.
4. **Given** alterações feitas no Vestiário ainda não salvas, **When** o integrante fecha o Vestiário ou cancela a edição, **Then** nenhuma alteração é gravada no perfil e o personagem mantém a última aparência salva.

---

### User Story 2 - Progressão híbrida por conquistas e compra de itens raros com pontos da temporada (Priority: P2)

Como integrante da equipe, quero acompanhar meu nível, conquistas e saldo de pontos da temporada para desbloquear automaticamente acessórios e uniformes intermediários (óculos de proteção/escuros, boné da equipe, headset de pit-wall, camisa de engenharia e moletom da equipe) e comprar itens raros (capacete de corrida e macacão de piloto) usando meu saldo de pontos, para exibir minhas conquistas no meu personagem.

**Why this priority**: Transforma a personalização em um ciclo de motivação conectado às entregas e à participação na temporada, combinando progressão automática por entregas no prazo com o valor simbólico de juntar pontos para conquistar itens raros.

**Independent Test**: Pode ser testada comparando dois perfis com níveis e saldos distintos (um iniciante e um com tarefas concluídas no prazo e presenças acumuladas), verificando que itens liberados por nível/conquista ficam prontos para uso, itens raros podem ser comprados debitando o saldo disponível de pontos sem reduzir o nível do integrante, e itens bloqueados ou sem saldo suficiente exibem o critério necessário sem permitir salvamento.

**Acceptance Scenarios**:

1. **Given** o Vestiário aberto por um integrante, **When** ele visualiza as categorias Cabeça e Uniforme, **Then** o sistema exibe sua pontuação total acumulada (nível), seu saldo disponível de pontos da temporada e diferencia visualmente itens liberados, itens bloqueados por nível/conquista e itens raros disponíveis para compra com preço em pontos.
2. **Given** um item bloqueado por nível/conquista ou um item raro ainda não comprado, **When** o integrante visualiza ou seleciona esse item no catálogo, **Then** o sistema informa claramente o requisito para desbloqueio (meta de nível/entregas no prazo ou custo em pontos) e impede o salvamento do perfil com esse item equipado antes do desbloqueio/compra.
3. **Given** um integrante com saldo disponível de pontos suficiente para um item raro (capacete de corrida ou macacão de piloto), **When** ele confirma a compra desse item no Vestiário, **Then** o custo em pontos é debitado do seu saldo disponível (mantendo intactos sua pontuação total e nível), o item passa permanentemente para o estado desbloqueado na temporada e pode ser equipado e salvo.
4. **Given** um integrante que já atingiu o requisito de nível/conquista de um item intermediário ou comprou um item raro, **When** ele seleciona o item e salva o perfil, **Then** o item é equipado e passa a ser exibido no personagem no escritório virtual.
5. **Given** um integrante usando um acessório de cabeça ou uniforme especial, **When** ele escolhe a opção "Nenhum" para acessório de cabeça ou retorna ao uniforme padrão, **Then** o personagem remove o item opcional mantendo as demais escolhas de pele e cabelo e preservando o desbloqueio do item para uso futuro.

---

### User Story 3 - Destaque especial temporário para o Destaque da Semana (Priority: P3)

Como integrante que conquistou o título de "Destaque da Semana" pela minha performance semanal na equipe, quero poder exibir um adorno discreto temporário (coroa ou estrela) no meu personagem enquanto mantiver o título, para receber reconhecimento visível dos colegas sem poluir a tela.

**Why this priority**: Cria uma recompensa rotativa semanal que renova o engajamento de toda a equipe a cada ciclo, dando chance contínua para qualquer integrante brilhar mesmo que tenha entrado recentemente na temporada.

**Independent Test**: Pode ser testada com um integrante identificado como Destaque da Semana verificando que as opções de adorno temporário (coroa ou estrela discreta) ficam liberadas e visíveis no personagem, e validando que um integrante que não detém o título semanal não consegue equipar nem exibir o adorno.

**Acceptance Scenarios**:

1. **Given** um integrante reconhecido como Destaque da Semana no ciclo semanal vigente, **When** ele abre o Vestiário, **Then** a categoria de Destaque Especial libera a escolha entre coroa discreta, estrela discreta ou nenhum adorno.
2. **Given** um integrante que é Destaque da Semana e equipou a coroa ou a estrela, **When** o escritório virtual é exibido para a equipe, **Then** o adorno aparece de forma discreta e legível junto ao topo do personagem sem obstruir o nome ou o balão de tarefa.
3. **Given** um integrante que perdeu o título de Destaque da Semana no ciclo seguinte, **When** o escritório virtual é carregado, **Then** o adorno temporário deixa de ser exibido automaticamente, preservando todas as demais personalizações salvas no perfil.

---

### User Story 4 - Restauração ao visual padrão e convivência com perfis não personalizados (Priority: P4)

Como integrante ou membro observando o escritório virtual, quero que integrantes que ainda não usaram o Vestiário continuem com um visual único gerado automaticamente e que eu possa restaurar meu personagem ao padrão automático quando desejar, garantindo consistência visual em toda a equipe.

**Why this priority**: Garante adoção gradual sem quebra de experiência para equipes já existentes e oferece uma saída rápida caso o integrante queira voltar ao visual original.

**Independent Test**: Pode ser testada exibindo simultaneamente no escritório virtual integrantes com perfil personalizado e integrantes sem personalização salva, além de acionar a restauração ao padrão em um perfil personalizado e confirmar o retorno à aparência automática original.

**Acceptance Scenarios**:

1. **Given** um integrante que nunca salvou personalizações no Vestiário, **When** o escritório virtual é carregado, **Then** seu personagem é exibido com a aparência padrão gerada automaticamente de forma consistente.
2. **Given** um integrante com personalização salva no Vestiário, **When** ele aciona a opção de restaurar o visual padrão e confirma, **Then** a personalização manual é removida e o personagem volta a exibir a aparência automática padrão.

---

### Edge Cases

- **Tentativa de compra sem saldo ou compra duplicada**: Se o integrante tentar comprar um item raro com saldo disponível insuficiente, o sistema deve bloquear a compra informando quantos pontos faltam; se o item já foi comprado pelo integrante na temporada, não deve permitir cobrança duplicada.
- **Tentativa de equipar item ainda bloqueado**: Se houver tentativa de salvar um item cujos critérios de pontuação, conquista, compra ou Destaque da Semana não são atendidos pelo integrante, o sistema deve rejeitar o salvamento com mensagem clara explicando o bloqueio e manter a configuração anterior íntegra.
- **Combinação de acessório de cabeça, óculos e estilo de cabelo**: Óculos podem ser combinados livremente com boné da equipe ou headset de pit-wall; ao equipar itens que cobrem total ou parcialmente a cabeça (como boné ou capacete de corrida), o visual do personagem deve se adaptar harmoniosamente (com o capacete sobrepondo visualmente o cabelo e os óculos sem distorções).
- **Mudança de temporada ativa**: Quando a equipe alterna para outra temporada, a pontuação e os desbloqueios exibidos devem refletir a temporada em contexto; caso um item equipado deixe de estar elegível na nova temporada, o personagem exibe automaticamente o fallback liberado sem gerar erro na tela.
- **Perfil somente leitura ou sem vínculo de integrante**: Usuários com perfil de auditoria (somente leitura) ou contas sem vínculo a um integrante ativo da equipe não devem ver a ação de editar ou salvar o Vestiário de terceiros.
- **Empate ou ausência de atividade no Destaque da Semana**: Se nenhum integrante tiver atividade pontuada na semana corrente, ninguém recebe o título de Destaque da Semana; em caso de empate na liderança semanal, aplica-se um critério determinístico (como maior número de tarefas concluídas no prazo, seguido de maior sequência de presenças) para evitar ambiguidade.
- **Alternância entre tema claro e tema escuro**: Todos os tons de pele, cores de cabelo, acessórios, uniformes e indicadores de bloqueio/desbloqueio no Vestiário e no escritório virtual devem manter contraste legível em ambos os temas.
- **Dispositivos móveis**: O Vestiário deve permanecer totalmente utilizável em telas pequenas, com pré-visualização visível e seleção confortável por toque sem corte horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST substituir a antiga sala "Recepção" no mapa do Escritório Virtual pela sala interativa "Vestiário", permitindo que o integrante autenticado clique ou acione essa sala (inclusive por teclado/toque) para abrir o Vestiário e personalizar exclusivamente o próprio personagem.
- **FR-002**: O sistema MUST permitir a escolha livre (disponível desde o início, sem requisito de pontos) de:
  - Tom de pele (paleta inclusiva com ao menos 6 tons distintos e naturais);
  - Estilo de cabelo (incluindo os estilos existentes de cabelo curto, espetado, médio/bob, rabo de cavalo e cacheado, além de opção careca/raspado);
  - Cor do cabelo (paleta variada harmonizada com a identidade visual da plataforma);
  - Cor base do uniforme padrão.
- **FR-003**: O sistema MUST disponibilizar pré-visualização em tempo real do personagem dentro do Vestiário, refletindo imediatamente cada combinação escolhida antes da confirmação de salvamento.
- **FR-004**: O sistema MUST permitir salvar a personalização do personagem no perfil do integrante e exibi-la consistentemente no escritório virtual e em painéis de detalhe do integrante para toda a equipe.
- **FR-005**: O sistema MUST calcular e exibir no Vestiário a pontuação total acumulada na temporada (usada para nível), o saldo disponível de pontos (pontuação acumulada menos pontos gastos em itens raros) e o progresso de conquistas, derivados de atividades registradas na plataforma (conclusão de tarefas, entregas no prazo e presenças em treinos/reuniões).
- **FR-006**: O sistema MUST oferecer dois slots independentes de acessórios faciais/de cabeça, permitindo combinar óculos com boné ou headset (com o capacete sobrepondo visualmente os óculos quando equipado):
  - **Óculos**: Nenhum (padrão liberado) ou Óculos de proteção/escuros (desbloqueável por nível/conquista);
  - **Cabeça**: Nenhum (padrão liberado), Boné da equipe (desbloqueável por nível/conquista), Fone headset de pit-wall (desbloqueável por nível/conquista) ou Capacete de corrida (item raro comprável com saldo de pontos da temporada).
- **FR-007**: O sistema MUST oferecer opções na categoria **Uniforme**, contemplando obrigatoriamente:
  - Uniforme padrão da equipe (liberado desde o início);
  - Camisa de engenharia (desbloqueável por nível/conquista);
  - Moletom da equipe (desbloqueável por nível/conquista);
  - Macacão de piloto (item raro comprável com saldo de pontos da temporada).
- **FR-008**: O sistema MUST associar cada item não inicial ao seu modelo de liberação (nível/conquista automática ou compra com custo fixo em pontos para itens raros) e exibir esse critério de forma objetiva no catálogo.
- **FR-009**: O sistema MUST permitir que o integrante compre itens raros disponíveis quando possuir saldo suficiente de pontos da temporada, registrando a posse do item de forma permanente na temporada e debitando o valor apenas do saldo disponível (sem reduzir o nível ou a pontuação total acumulada), além de impedir salvamento com qualquer item ainda não desbloqueado/comprado.
- **FR-010**: O sistema MUST calcular automaticamente o "Destaque da Semana" da equipe a partir da maior pontuação acumulada na semana (somando tarefas concluídas, bônus de entregas no prazo e presenças registradas), sem necessidade de nomeação manual, liberando temporariamente a categoria **Destaque Especial** (coroa discreta ou estrela discreta) exclusivamente para o detentor do título vigente.
- **FR-011**: O sistema MUST revogar automaticamente a exibição do adorno de Destaque Especial quando o integrante deixar de ser o Destaque da Semana, sem perder nem sobrescrever as demais escolhas de pele, cabelo, cabeça e uniforme salvas no perfil.
- **FR-012**: O sistema MUST preservar a compatibilidade com todas as micro-animações e estados operacionais do personagem no escritório virtual (trabalhando, disponível, atrasado, comemoração e sequência ativa) independentemente da combinação de pele, cabelo, acessório de cabeça, uniforme ou destaque equipada.
- **FR-013**: O sistema MUST permitir que o integrante restaure seu personagem para o visual padrão automático a qualquer momento.
- **FR-014**: O sistema MUST manter o visual padrão automático para integrantes que ainda não salvaram personalizações, sem alterar ou corromper perfis existentes.
- **FR-015**: O sistema MUST restringir a edição de personalização do avatar apenas ao próprio integrante autenticado (impedindo que perfis somente leitura ou outros usuários alterem o avatar de terceiros).

### Key Entities *(include if feature involves data)*

- **Personalização de Avatar do Integrante**: Configuração salva no perfil do integrante contendo as escolhas de aparência (tom de pele, estilo de cabelo, cor do cabelo, óculos, acessório de cabeça, modelo de uniforme, cor do uniforme e adorno de destaque especial quando elegível).
- **Item do Catálogo do Vestiário**: Definição de cada opção selecionável (categoria, nome exibido, tipo de acesso — livre, desbloqueio por nível/conquista, compra por pontos como item raro ou título semanal — e descrição objetiva do requisito ou custo).
- **Registro de Desbloqueio/Compra de Item Raro**: Associação entre integrante, temporada e item raro adquirido com pontos, registrando o custo debitado para cálculo consistente do saldo disponível.
- **Progresso de Temporada do Integrante**: Resumo calculado das contribuições do integrante na temporada ativa (pontos acumulados totais, pontos gastos em itens raros, saldo disponível de pontos, nível atual, total de tarefas concluídas, total de tarefas concluídas no prazo, presenças registradas e indicador se detém o título de Destaque da Semana).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um integrante consegue abrir o Vestiário, personalizar tom de pele, cabelo, acessório e uniforme e salvar seu personagem em menos de 60 segundos na primeira tentativa.
- **SC-002**: 100% das personalizações salvas permanecem preservadas após recarregamento da página e são refletidas imediatamente no escritório virtual para todos os integrantes da equipe.
- **SC-003**: 100% dos itens bloqueados exibem seu critério de desbloqueio de forma compreensível e 0% das tentativas de salvar um item não desbloqueado são aceitas pelo sistema.
- **SC-004**: 100% das combinações válidas (tons de pele, cabelos, 4 acessórios de cabeça, 3 uniformes especiais + uniforme padrão e 2 adornos de Destaque da Semana) mantêm legibilidade visual e compatibilidade com as animações existentes nos temas claro e escuro, tanto em desktop quanto em dispositivos móveis.
- **SC-005**: O adorno de Destaque Especial é exibido exclusivamente para o integrante detentor do título de Destaque da Semana (100% de precisão na concessão e na revogação automática ao término do ciclo).

## Assumptions

- **Modelo híbrido de desbloqueio (conquista + compra de itens raros)**: Itens intermediários (óculos, boné, headset, camisa de engenharia e moletom) são liberados automaticamente ao atingir marcos de nível/conquistas, enquanto itens raros (capacete de corrida e macacão de piloto) são comprados gastando saldo de pontos da temporada. O gasto de pontos debita apenas o saldo disponível e nunca reduz o nível nem revoga conquistas já alcançadas. Compras são definitivas na temporada (sem reembolso/devolução nesta versão).
- **Cálculo de pontos da temporada a partir de dados existentes**: Como a plataforma já registra tarefas concluídas (com data de prazo e conclusão) e presenças em treinos/reuniões, a pontuação da temporada será derivada de forma transparente e consistente desses registros existentes (alinhada ao reforço visual de `+20 pts` por tarefa concluída já presente no escritório virtual, com bônus por entrega no prazo e participação em presenças).
- **Critério inicial de Destaque da Semana**: O título de "Destaque da Semana" é determinado automaticamente pelo maior desempenho pontuado nos últimos 7 dias dentro da equipe (com desempate por entregas no prazo e presenças), garantindo rotação semanal justa sem exigir operação manual de um coordenador.
- **Escopo de personalização**: Nesta primeira versão, o Vestiário é individual (cada integrante personaliza apenas o próprio personagem) e focado em aparência visual no escritório virtual e painéis que exibem o avatar pixelado. Troca de itens entre membros, reembolso/devolução de itens comprados ou editor livre de pixels ficam fora do escopo desta entrega.
- **Integração com o Escritório Virtual**: A sala interativa "Vestiário" substitui diretamente a antiga sala "Recepção" no mapa do Escritório Virtual, funcionando como o ponto natural e imersivo de entrada para a personalização do personagem sem adicionar novas rotas na barra lateral.
