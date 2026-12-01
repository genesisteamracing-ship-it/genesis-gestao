# Quickstart & Validation Guide: Micro-animações e Expressões Reativas

## Pré-requisitos
- Workspace em `stem-erp/` com dependências instaladas (`npm install`).

## Validação Automatizada

Execute dentro de `stem-erp/`:

```powershell
# 1. Verificação de tipos estrita
npx tsc --noEmit

# 2. Linting
npm run lint

# 3. Bateria completa de testes (inclui office-animations.test.tsx e office-view.test.tsx)
npm test
```

## Cenários de Validação Manual (`/office`)

1. **Estados Operacionais (US1)**:
   - Abrir `/office` com integrantes em `WORKING`, `IDLE` e `OVERDUE`.
   - Confirmar digitação alternada + monitor ativo em `WORKING`.
   - Confirmar piscar periódico + vapor na caneca em `IDLE`.
   - Confirmar gotinha de suor animada em `OVERDUE`.
2. **Celebração de Conclusão (US2)**:
   - Concluir uma tarefa atribuída a um integrante em `/tarefas` e abrir `/office` (ou aguardar/acionar "Atualizar" em `/office`).
   - Confirmar pose de braços erguidos + balão `"Concluída! +20 pts"` e retorno automático após 6 segundos.
3. **Streak Ativo (US3)**:
   - Verificar integrante com 2+ presenças em dias consecutivos (ancoradas em hoje ou ontem): chama pixelada visível junto ao nome com tooltip `"Sequência ativa: N dias"`.
   - Verificar integrante sem streak: nenhuma chama exibida.
4. **Acessibilidade & Temas (US4)**:
   - Ativar `prefers-reduced-motion: reduce` nas DevTools (Rendering → Emulate CSS media feature): todas as animações pausam mantendo elementos visíveis.
   - Alternar tema Claro / Escuro e confirmar contraste nítido.
