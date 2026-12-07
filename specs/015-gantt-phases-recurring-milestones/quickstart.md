# Quickstart Validation Guide: Fases no Gantt e Marcos Recorrentes

## Prerequisites

1. Banco de dados sincronizado de forma segura a partir de `stem-erp/`:
   ```bash
   npm run db:backup
   npm run db:safe-push
   ```
2. Qualidade estática e testes automatizados:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm test
   ```

## Validation Scenarios

### Cenário 1: Criar e visualizar Fase no Gantt
1. Acesse `/tarefas` na aba **Gantt**.
2. Clique em **Nova Fase** (ou no botão `+` da linha `FASES`).
3. Preencha:
   - Nome: `Fase 1 - ONBOARDING`
   - Início / Término: intervalo desejado
   - Cor: `Azul` (`PRIMARY`)
4. Salve e confirme:
   - A linha `FASES` aparece imediatamente abaixo da linha de datas exibindo `FASE 1 - ONBOARDING`.
   - Uma faixa azul translúcida destaca a coluna de datas correspondente sobre as linhas de tarefas.

### Cenário 2: Marco Recorrente para Todos os Setores vinculado à Fase
1. Como `SUPER_ADMIN`, acesse `/marcos-recorrentes`.
2. Clique em **Novo Marco**.
3. Selecione:
   - Setor: **Todos os setores**
   - Fase vinculada: `Fase 1 - ONBOARDING`
   - Título: `Conclusão do Onboarding`
4. Salve e confirme:
   - A tabela exibe `Todos os setores` na coluna Setor e `Fase 1 - ONBOARDING` na coluna Fase.
   - No Gantt de `/tarefas`, o losango `Conclusão do Onboarding` aparece automaticamente na data de término de `Fase 1 - ONBOARDING`.

### Cenário 3: Reajuste da data final da fase
1. No Gantt, clique sobre `Fase 1 - ONBOARDING` na linha `FASES`.
2. Altere a data de término para 5 dias depois e salve.
3. Confirme que o marco recorrente vinculado acompanhou automaticamente para a nova data final da fase.
