# Quickstart & Validation Guide: Diagrama de Caminho de Risco para Portfólio

**Feature**: `013-portfolio-risk-path`  
**Date**: 2026-11-30

## Comandos de Validação Automatizada

Execute a partir de `stem-erp/`:

```powershell
npx tsc --noEmit
npm run lint
npm test
```

## Cenários de Validação Ponta a Ponta

1. **Visualização do Fluxo Completo com Destaque da Equipe**:
   - Acesse `/tarefas?tab=risks` em uma equipe com tarefas vinculadas e ao menos um caminho de risco salvo.
   - Confirme que a aba abre por padrão na visão **Fluxo (Canvas)** exibindo `INÍCIO`, cartões chanfrados com nome e duração em dias (`X dias`), ramos paralelos em estilo claro e o caminho selecionado destacado nas cores da equipe com setas ortogonais.
   - Teste os controles de Zoom (`+`, `-`, Enquadrar) e o alternador `Fluxo (Canvas)` / `Lista`.
2. **Troca de Caminho Selecionado**:
   - Alterne o caminho no seletor **Caminho salvo** e confirme que o destaque no canvas acompanha imediatamente a nova sequência.
3. **Exportação PDF Vetorial para Portfólio (PT-BR e EN-US)**:
   - Clique em **Exportar PDF** em Português e verifique que o PDF gerado possui página única sem cortes, cartões chanfrados com nome e duração em dias, cores oficiais da equipe (azul/amarelo), setas ortogonais, legenda e rodapé limpo.
   - Alterne o idioma da plataforma para Inglês, clique novamente em **Exportar PDF** e confirme `START`, `days`, cabeçalho, legenda e nome do arquivo em inglês.
4. **Modo Somente Leitura (Auditor)**:
   - Com perfil `AUDITOR`, acesse `/tarefas?tab=risks`, confirme que o diagrama e o botão **Exportar PDF** funcionam normalmente e que os botões **Novo caminho** e **Editar caminho** não são exibidos.
