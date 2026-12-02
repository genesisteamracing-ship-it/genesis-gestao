# Quickstart & Validation Guide: Vestiário e Customização Desbloqueável do Avatar

**Feature**: `011-pixel-avatar-wardrobe`
**Date**: 2026-12-01

## 1. Pré-requisitos e Banco de Dados Seguro

No diretório `stem-erp/`:

1. Executar backup obrigatório antes de qualquer alteração de schema (Regra 12):
   ```powershell
   npm run db:backup
   ```
2. Sincronizar o schema Prisma com segurança (cria `UserAvatarConfig` e `AvatarWardrobePurchase` sem perda de dados):
   ```powershell
   npm run db:safe-push
   ```

## 2. Validação Automatizada (Quality Gates)

No diretório `stem-erp/`:

```powershell
npx tsc --noEmit
npm run lint
npm test
```

### Cobertura Esperada nos Testes
- **Unitários (`src/lib/__tests__/avatar-wardrobe.test.ts`)**:
  - Cálculo de pontos da temporada (tarefas concluídas, bônus no prazo, presenças), níveis e saldo disponível após compras.
  - Desbloqueio híbrido (itens livres, itens por conquista/nível e itens raros por compra).
  - Cálculo automático e desempate determinístico do "Destaque da Semana".
  - Validação Zod de `saveAvatarConfigSchema` e `purchaseWardrobeItemSchema`, incluindo rejeição de itens bloqueados e compras sem saldo.
- **Layout (`src/lib/__tests__/office-layout.test.ts`)**:
  - Substituição da sala `BRIEFING_ROOM` ("Recepção") pela sala `WARDROBE_ROOM` ("Vestiário") no mapa.
- **Componentes (`src/components/office/__tests__/pixel-avatar-wardrobe.test.tsx`)**:
  - Renderização do `PixelAvatar` com tons de pele, cabelos, óculos + boné/headset, sobreposição do capacete, 3 uniformes especiais e coroa/estrela somente quando `isWeeklyHighlight === true`.
  - Abertura do `AvatarWardrobeDialog` ao clicar na sala "Vestiário", pré-visualização em tempo real, compra de item raro, salvamento e restauração ao padrão.

## 3. Validação Manual End-to-End

1. Iniciar o servidor local em `stem-erp/`:
   ```powershell
   npm run dev
   ```
2. Acessar `/office` autenticado como um integrante (`TEAM_LEAD` ou `ADMIN`):
   - Confirmar que a antiga sala **"Recepção"** foi substituída pela sala **"Vestiário"** na Ala Norte do mapa.
   - Clicar na sala **"Vestiário"** → verificar abertura do modal com pré-visualização ampliada do próprio personagem, nível e saldo de pontos.
   - Alterar **tom de pele**, **estilo de cabelo**, **cor do cabelo** e **cor do uniforme** → confirmar atualização instantânea na pré-visualização → clicar em **Salvar Avatar** → recarregar a página e confirmar persistência no mapa e no painel lateral.
   - Testar combinação de **Óculos + Boné/Headset** e verificar sobreposição limpa do **Capacete de Corrida** (após compra com pontos).
   - Verificar que itens bloqueados exibem o requisito objetivo e impedem salvamento.
   - Verificar que apenas o **Destaque da Semana** pode equipar **Coroa** ou **Estrela** discreta.
   - Clicar em **Restaurar padrão** e confirmar retorno ao visual automático sem perder itens raros comprados.
3. Alternar entre **Tema Claro** e **Tema Escuro** e testar em viewport mobile (`375px`) garantindo ausência de overflow horizontal e legibilidade total.
4. Acessar `/office` com perfil **Auditor** (`AUDITOR`) e confirmar que não é possível editar ou salvar o Vestiário.
