# Quickstart & Validation Guide: Faltas Justificadas e Filtro Mensal

**Feature**: `010-presenca-faltas-justificadas`  
**Date**: 2026-11-30

## 1. Pré-requisitos e Banco de Dados (Zero Reset)

Antes de aplicar a alteração aditiva em `stem-erp/prisma/schema.prisma`:

```powershell
Set-Location stem-erp
npm run db:backup
npm run db:safe-push
```

> **Atenção**: Nunca utilizar `--force-reset` ou `--accept-data-loss`. A migração é 100% aditiva (`status @default(PRESENT)`, `justifiedById?`, `justifiedAt?`).

## 2. Validação Automatizada

```powershell
Set-Location stem-erp
npx tsc --noEmit
npm run lint
npm test
```

Resultados esperados:
- `tsc --noEmit`: 0 erros de tipagem.
- `npm run lint`: 0 erros de lint.
- `npm test`: todos os testes unitários e de componente passando, cobrindo:
  - `attendance-permissions.test.ts`: autorização estrita de Gestor/Admin/SuperAdmin e bloqueio de alunos comuns e auditores.
  - `training-attendance.test.ts`: fórmula neutra de taxa (`Presenças / (Total - Justificadas)`), contagens separadas e recorte mensal `YYYY-MM`.
  - `training-attendance-view.test.tsx`: visibilidade condicional dos controles de falta justificada, renderização da série amarela (`Faltas Justificadas`) e troca de mês no gráfico "Presenças e Faltas por Treino".

## 3. Validação Manual Ponta a Ponta

1. **Como Gestor / Admin / SuperAdmin** em `/presenca`:
   - Confirmar a presença do botão `+ Justificar Falta` e das opções no menu de engrenagem da tabela diária.
   - Registrar uma falta justificada para um aluno ausente em um treino existente (com motivo opcional) e confirmar atualização imediata.
   - Verificar que a barra amarela (`Faltas Justificadas`) aparece nos gráficos **Presenças e Faltas por Treino**, **Frequência por Integrante** e **Proporção Geral**.
   - Editar o motivo e depois remover a justificativa, confirmando que o aluno retorna para falta injustificada (`Faltas`).
2. **Como Aluno / Integrante comum ou Auditor**:
   - Confirmar que nenhum botão de justificar, editar ou remover falta aparece na tela.
   - Confirmar que tentativas diretas às Server Actions são rejeitadas com erro de permissão.
3. **Filtro Mensal de "Presenças e Faltas por Treino"**:
   - Verificar que o gráfico exibe apenas os treinos do mês selecionado por padrão.
   - Alternar o seletor de mês para um mês anterior com treinos e confirmar que somente as datas daquele mês aparecem no eixo X.
   - Selecionar um mês sem treinos e confirmar a exibição do estado vazio claro.
