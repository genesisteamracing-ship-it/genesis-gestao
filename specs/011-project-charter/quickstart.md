# Quickstart & Validation Guide: Submódulo Project Charter

**Feature**: `011-project-charter`  
**Date**: 2026-11-30

## Pré-requisitos

- Dependências instaladas em `stem-erp/` (`npm install`)
- Banco PostgreSQL acessível via `.env` em `stem-erp/`
- Backup executado antes de aplicar o novo modelo no schema:
  ```powershell
  cd stem-erp
  npm run db:backup
  npm run db:safe-push
  ```

## Comandos de Validação Automatizada

Execute a partir de `stem-erp/`:

```powershell
# 1. Verificação estática de tipos (TypeScript strict)
npx tsc --noEmit

# 2. Linting (ESLint)
npm run lint

# 3. Bateria de testes unitários e de layout/validação
npm test
```

## Cenários de Validação Ponta a Ponta (Manual / Playwright)

### Cenário 1: Navegação e Persistência por Equipe e Temporada
1. Faça login com um usuário com permissão ao módulo `Documentos` (não Auditor).
2. No menu lateral (desktop e gaveta mobile), expanda **Documentos** e clique em **Project Charter** (`/documentos/project-charter`).
3. Confirme que o cabeçalho exibe título e subtítulo próprios de Project Charter e que **WBS / EAP** (`/documentos`) continua acessível independentemente.
4. Preencha:
   - Responsabilidade de um integrante na Seção 1 (`Members and Their Roles`)
   - Textos nas Seções 2 (`Project Description`), 3 (`Project Justification`) e 4 (`Key Milestones`)
   - 2 linhas na tabela da Seção 5 (`Evaluation Criteria`) preenchendo as 5 colunas
   - Itens nas listas das Seções 6 (`Assumptions`), 7 (`Constraints`) e 11 (`Resources`)
5. Clique em **Salvar** e aguarde a confirmação visual.
6. Recarregue a página (`F5`) e confirme que todos os dados salvos foram restaurados intactos.

### Cenário 2: Exclusão de Superadmin e Consolidação dos Módulos
1. Confirme que existe um usuário `SUPER_ADMIN` cadastrado no sistema.
2. Verifique na Seção 1 (`Members and Their Roles`) e na prévia da Seção 13 (`Signatures and Approval`) que apenas membros ativos da equipe (sem `SUPER_ADMIN`) aparecem.
3. Confirme que as prévias das Seções 8 (`Risks`), 9 (`Stakeholders`), 10 (`Communication Plan`) e 12 (`Budget`) refletem os registros cadastrados nos respectivos módulos da equipe ativa.

### Cenário 3: Exportação PDF Bilíngue (PT-BR e EN-US)
1. Com o idioma em **Português**, clique em **Exportar PDF** e verifique no arquivo baixado:
   - Todas as 13 seções numeradas na ordem de `1` a `13`
   - Tabela de 5 colunas em `5. Evaluation Criteria`
   - Listas com marcadores (*bullet lists*) em `6`, `7` e `11`
   - Tabelas estruturadas de Riscos, Stakeholders, Plano de Comunicação e Orçamento em `8`, `9`, `10` e `12`
   - Bloco de assinaturas sem `SUPER_ADMIN` em `13`
2. Alterne o idioma da plataforma para **Inglês** (bandeira dos EUA), clique em **Exportar PDF** novamente e confirme que os títulos das 13 seções, colunas, rodapés e nome do arquivo estão em inglês, preservando nomes próprios e valores em `R$`.

### Cenário 4: Modo Somente Leitura (Auditor)
1. Faça login com um usuário `AUDITOR` com acesso a Documentos.
2. Acesse `/documentos/project-charter` e confirme que os campos não permitem edição, o botão de salvar está desabilitado/oculto e o botão **Exportar PDF** funciona normalmente.
