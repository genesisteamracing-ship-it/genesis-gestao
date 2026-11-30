# Quickstart & Validation Guide: Módulo Post Schedule

**Feature**: `012-post-schedule` | **Date**: 2026-11-30

## Pré-requisitos

- Working directory da aplicação: `stem-erp/`
- Variáveis `DATABASE_URL` e `DATABASE_URL_UNPOOLED` configuradas em `stem-erp/.env`
- Backup preventivo obrigatório antes de aplicar alterações no schema Prisma:

```powershell
cd stem-erp
npm run db:backup
npm run db:safe-push
npx prisma generate
```

## Validações Automatizadas

```powershell
cd stem-erp
npx tsc --noEmit
npm run lint
npm test
```

## Cenários de Validação Ponta a Ponta (Manual / E2E)

1. **Navegação e Layout Shell**
   - Acessar o sistema autenticado e verificar o item dedicado **Post Schedule** na barra lateral (`AppSidebar` em desktop e `MobileNavDrawer` em mobile `375x667`).
   - Confirmar presença de título e subtítulo contextuais no cabeçalho (`DashboardShell`).

2. **Feriados Nacionais (Fixos e Móveis)**
   - Navegar para Fevereiro/Março/Abril (Carnaval, Sexta-feira Santa, Páscoa), Junho (Corpus Christi), Novembro (Proclamação da República, Consciência Negra) e Dezembro (Natal) em diferentes anos (ex.: 2026 e 2027).
   - Confirmar exibição correta em todos os dias oficiais.

3. **Data de Aniversário nos Usuários & Exceção Superadmin**
   - Em `/integrantes`, tentar criar ou editar um membro (`TEAM_LEAD`, `FINANCE_MANAGER` ou `AUDITOR`) sem preencher `Data de Aniversário` → confirmar bloqueio de validação.
   - Preencher data válida, salvar e voltar ao `/post-schedule` no mês correspondente → confirmar exibição do nome do membro com ícone de **bolinho**.
   - Abrir criação/edição de um usuário `SUPER_ADMIN` → confirmar que o campo de data de aniversário não aparece, não é exigido e nenhum Superadmin é exibido no calendário.

4. **Cronograma de Posts & Temporada Ativa**
   - Criar um novo post (via botão `+ Novo Post` ou clicando em um dia no calendário) e confirmar que ele aparece imediatamente na célula do calendário e na aba `Cronograma` (tabela com paginação fixa em 10 itens e botão de engrenagem `Settings` para editar/excluir).
   - Editar a data e o status do post → confirmar movimentação no calendário.
   - Excluir o post → confirmar remoção do calendário e da tabela.

5. **Datas Comemorativas Personalizadas & RBAC (`AUDITOR`)**
   - Cadastrar um feriado local / data comemorativa personalizada e verificar sua exibição no calendário.
   - Acessar com perfil `AUDITOR` → confirmar visualização completa (calendário, feriados, aniversários e cronograma) com ações de criar/editar/excluir bloqueadas.
