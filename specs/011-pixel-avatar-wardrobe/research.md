# Research & Architectural Decisions: Vestiário e Customização Desbloqueável do Avatar

**Feature**: `011-pixel-avatar-wardrobe`
**Date**: 2026-12-01

## 1. Persistência de Perfil e Compras de Itens Raros no Prisma

- **Decision**: Adicionar dois modelos dedicados (ou 1 campo JSON tipado + 1 tabela de compras, preferindo modelos relacionais limpos) no `stem-erp/prisma/schema.prisma`:
  1. `UserAvatarConfig` (1:1 com `User`, `userId @unique`): armazena as preferências salvas de aparência (`skinTone`, `hairStyle`, `hairTone`, `eyewear`, `headgear`, `uniform`, `outfitTone`, `weeklyHighlight`). A remoção do registro restaura o avatar para o visual automático por seed (`getAvatarTraits`).
  2. `AvatarWardrobePurchase` (N:1 com `User` e `Team`, `@@unique([userId, teamId, seasonYear, itemId])`): registra a compra definitiva de itens raros (`racing_helmet`, `pilot_suit`) por integrante, equipe e ano da temporada, armazenando `costPoints: Int` e `purchasedAt`.
- **Rationale**:
  - Isola completamente o domínio de Vestiário sem poluir a tabela `User` com 8+ colunas opcionais.
  - A chave única `[userId, teamId, seasonYear, itemId]` garante idempotência no banco de dados, impedindo cobrança duplicada de itens raros mesmo sob cliques concorrentes (Edge Case da spec).
  - Permite calcular o saldo disponível determinístico (`totalEarnedPoints - sum(purchases.costPoints)`) sem risco de dessincronia de carteira ou saldos negativos.
  - Segue estritamente a Regra 12 do projeto (`npm run db:backup` antes de alterar schema + `npm run db:safe-push` sem flags destrutivas).
- **Alternatives Considered**:
  - *Coluna JSON solta em `User` para tudo (incluindo compras)*: Rejeitada porque não permite constraint relacional de unicidade por temporada/item nem auditoria limpa de compras.
  - *Tabela de ledger completo de pontos*: Rejeitada por sobre-engenharia para v1; a pontuação da temporada já pode ser derivada deterministicamente de `Task` (`status = DONE`, `completedAt`, `endDate`) e `TrainingAttendance`, evitando duplicação de eventos.

## 2. Regras de Pontuação da Temporada, Níveis e Modelo Híbrido

- **Decision**: Implementar um motor puro e determinístico em `stem-erp/src/lib/avatar-wardrobe.ts` que calcula o progresso do integrante na temporada ativa (`seasonYear`) a partir de `Task` (onde o usuário participa como `R` ou `A` em `TaskAssignment` e `status === "DONE"`) e `TrainingAttendance`:
  - **Tarefa concluída**: `+20 pts` (alinhado diretamente ao balão `"Concluída! +20 pts"` da spec 010).
  - **Bônus de entrega no prazo** (`completedAt <= endDate` fim do dia): `+10 pts` adicionais (total `30 pts` por entrega no prazo).
  - **Presença registrada em treino/reunião**: `+10 pts` por dia presente.
  - **Níveis**: `Nível 1` (0 pts), `Nível 2` (60 pts), `Nível 3` (140 pts), `Nível 4` (240 pts), `Nível 5` (360 pts+).
  - **Catálogo Híbrido**:
    - **Livres (desde o início)**: 6 tons de pele (`skin_1`..`skin_6`), 6 estilos de cabelo (`short`, `spiky`, `bob`, `ponytail`, `curly`, `bald`), 8 cores de cabelo, 7 cores base de uniforme, `eyewear: "none"`, `headgear: "none"`, `uniform: "standard"`, `weeklyHighlight: "none"`.
    - **Desbloqueio automático por nível/conquista** (não gasta pontos):
      - `eyewear: "safety_shades"` (Óculos de proteção/escuros): 2 tarefas concluídas no prazo **ou** Nível 2 (60 pts).
      - `headgear: "team_cap"` (Boné da equipe): 3 presenças registradas **ou** Nível 2 (60 pts).
      - `headgear: "pit_headset"` (Fone headset de pit-wall): 5 tarefas concluídas **ou** Nível 3 (140 pts).
      - `uniform: "engineering_shirt"` (Camisa de engenharia): 3 tarefas concluídas no prazo **ou** Nível 3 (140 pts).
      - `uniform: "team_hoodie"` (Moletom da equipe): 5 presenças registradas **ou** Nível 4 (240 pts).
    - **Itens Raros (compráveis com saldo disponível de pontos da temporada)**:
      - `headgear: "racing_helmet"` (Capacete de corrida): `120 pts` de saldo disponível.
      - `uniform: "pilot_suit"` (Macacão de piloto): `150 pts` de saldo disponível.
    - **Destaque Especial (temporário, automático semanal)**:
      - `weeklyHighlight: "crown"` (Coroa discreta) e `weeklyHighlight: "star"` (Estrela discreta): liberados exclusivamente enquanto o integrante for o **Destaque da Semana**.
- **Rationale**: Combina metas atingíveis nas primeiras semanas de projeto (engajamento rápido para adolescentes/jovens) com itens raros aspiracionais que recompensam constância. A função pura permite 100% de cobertura por testes unitários determinísticos.
- **Alternatives Considered**:
  - *Exigir 1000+ pontos para itens iniciais*: Rejeitada porque desencoraja integrantes novos.

## 3. Cálculo Automático do "Destaque da Semana"

- **Decision**: Calcular o Destaque da Semana dentro do serviço de escritório (`office-service.ts`) usando uma função pura (`resolveWeeklyHighlightWinner`) sobre os últimos 7 dias corridos (ancorados no `todayIso` da equipe):
  - Soma pontos semanais de cada integrante ativo: tarefas concluídas nos últimos 7 dias (`+20 pts` + `+10 pts` se no prazo) + presenças nos últimos 7 dias (`+10 pts`).
  - Se ninguém pontuou (> 0 pts) nos últimos 7 dias, retorna `null` (ninguém recebe o título).
  - Desempate determinístico: (1) maior número de tarefas concluídas no prazo na semana → (2) maior número de presenças na semana → (3) maior `streakDays` → (4) ordem alfabética estável do `userId`.
  - Na renderização (`PixelAvatar`), o adorno `weeklyHighlight` salvo no perfil só é efetivamente exibido se `member.isWeeklyHighlight === true`, garantindo revogação automática sem perder o dado salvo.
- **Rationale**: 100% automático, transparente, auditável e imune a ambiguidades em empates ou semanas sem atividade.
- **Alternatives Considered**:
  - *Persistir um vencedor semanal em tabela separada via cron*: Rejeitada por adicionar complexidade operacional desnecessária quando os dados de `Task` e `TrainingAttendance` já são carregados no snapshot do escritório.

## 4. Substituição da Sala "Recepção" pela Sala Interativa "Vestiário" no Escritório Virtual

- **Decision**:
  - Em `stem-erp/src/lib/office-layout.ts`: substituir a zona `BRIEFING_ROOM` (`kind: "briefing"`, label `"Recepção"`) pela zona `WARDROBE_ROOM` (`kind: "wardrobe"`, label `"Vestiário"`), preservando sua posição na Ala Norte do mapa.
  - Em `stem-erp/src/components/office/office-pixel-props.tsx`: criar o componente cenográfico `PixelWardrobeDecor` (armários pixelados de vestiário, espelho e banco de pit-lane usando exclusivamente tokens semânticos) substituindo `PixelReceptionDecor` na sala.
  - Em `stem-erp/src/components/office/office-room-node.tsx` e `office-canvas.tsx`: tornar o nó `WARDROBE_ROOM` clicável e focável por teclado (`role="button"`, `tabIndex={0}`, `aria-label="Abrir Vestiário para personalizar seu avatar"`, hover sutil com destaque de borda `border-primary`), disparando `onOpenWardrobe()` ao clicar ou pressionar Enter/Espaço.
  - Também exibir um atalho discreto "Abrir Vestiário" no `OfficeHudPanel` quando o usuário selecionar a si mesmo, garantindo acesso fácil mesmo em viewports mobile onde o canvas pode estar com zoom reduzido.
- **Rationale**: Atende exatamente à decisão do usuário ("Substitua a recepção por vestiário no dash e o usuário ao clicar na sala de vestiário poderá trocar a roupa do personagem"), mantendo o padrão React Flow da Regra 11 e acessibilidade total da Regra 5.
- **Alternatives Considered**:
  - *Criar uma nova rota `/vestiario` na sidebar*: Rejeitada por decisão explícita do usuário na clarificação.

## 5. Tokens Semânticos para Tons de Pele e Cores de Cabelo (Zero Hardcoding)

- **Decision**: Registrar variáveis CSS semânticas dedicadas em `stem-erp/src/app/globals.css` (tanto em `:root` quanto em `.dark`, seguindo o mesmo padrão já usado em `--flag-br-*` e `--flag-us-*`):
  - `--avatar-skin-1` a `--avatar-skin-6` (6 tons de pele inclusivos naturais, do muito claro ao retinto, com sombras automáticas via `color-mix(in srgb, var(--avatar-skin-X) 76%, var(--pixel-ink, var(--foreground)))`).
  - `--avatar-hair-black`, `--avatar-hair-brown`, `--avatar-hair-blonde`, `--avatar-hair-ginger`, além dos tons semânticos já existentes (`--primary`, `--purple`, `--magenta`, `--success`) para cabelos estilizados/coloridos.
- **Rationale**: Cumpre rigorosamente o Princípio II da Constituição (zero hex/rgb/hsl em arquivos `.tsx`/`.ts`) enquanto entrega uma paleta inclusiva, natural e com ótimo contraste em modo claro e escuro.
- **Alternatives Considered**:
  - *Misturar apenas `--peach` e `--amber` via `color-mix`*: Rejeitada porque não permite representar adequadamente tons de pele médios e escuros naturais com fidelidade.
