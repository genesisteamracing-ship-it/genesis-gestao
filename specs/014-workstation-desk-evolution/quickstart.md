# Quickstart & Validation Guide: Evolução Visual da Bancada em 7 Níveis

**Feature**: `014-workstation-desk-evolution`
**Date**: 2026-12-01

## 1. Banco de Dados Seguro (Zero Reset)

Em `stem-erp/`:
```powershell
npm run db:backup
npm run db:safe-push
npx prisma generate
```

## 2. Quality Gates Automatizados

Em `stem-erp/`:
```powershell
npx tsc --noEmit
npm run lint
npm test
```

### Cobertura Esperada
- **Unitários (`src/lib/__tests__/workstation-desk.test.ts`)**:
  - 7 níveis e títulos canônicos (*Calouro* a *Mestre Gênesis*).
  - Contagem acumulativa de marcos concluídos do setor (`0 → Nv.1`, `1 → Nv.2`, ..., `6+ → Nv.7`), independente da ordem.
  - Liberação total (1..7) para `SUPER_ADMIN` e fallback Nv.1 para integrante sem setor ou setor sem marcos.
  - Validação Zod de `createRecurringMilestoneSchema` e `saveAvatarConfigSchema` com `deskLevel`.
- **Componentes (`src/components/office/__tests__/workstation-desk-evolution.test.tsx`)**:
  - Renderização distinta dos 7 níveis em `PixelWorkstationDesk` e `PixelWorkstationChair` (`data-desk-level="1"`..`"7"`).
  - Aba **Bancada** no `AvatarWardrobeDialog`: zero botões de compra, bloqueio de níveis não alcançados para integrante comum e seleção livre de todos os 7 níveis para `SUPER_ADMIN`.
- **Módulo Marcos Recorrentes (`src/components/recurring-milestones/__tests__/recurring-milestones-view.test.tsx`)**:
  - Renderização da tabela paginada (10 itens + 4 controles), menu de engrenagem (`Settings`), abertura do modal de criação e estados vazio/sucesso.

## 3. Validação Manual End-to-End

1. Iniciar `npm run dev` em `stem-erp/` e entrar como **SuperAdmin**:
   - Abrir menu **Equipe & Acessos** na barra lateral → confirmar o novo item **Marcos Recorrentes** (`/marcos-recorrentes`).
   - Criar 1 ou 2 marcos recorrentes para um setor (ex.: Engenharia) → confirmar que eles aparecem na tabela paginada e são sincronizados no Gantt em `/tarefas`.
   - Acessar `/office` → clicar na sala **Vestiário** → abrir a aba **Bancada** → confirmar que todos os 7 níveis (*Calouro* até *Mestre Gênesis*) estão desbloqueados.
   - Testar salvar Nível 6 (*Lenda da Temporada*) e Nível 7 (*Mestre Gênesis*) → confirmar a nova bancada + cadeira no mapa (temas claro e escuro).
2. Entrar como **Integrante comum** (`TEAM_LEAD`):
   - Confirmar que **Marcos Recorrentes** não aparece na barra lateral e que `/marcos-recorrentes` bloqueia acesso.
   - Confirmar no `/office` que sua bancada reflete `min(7, 1 + marcosConcluídosDoSetor)` e que níveis acima aparecem bloqueados sem botão de compra.
3. Entrar como **Auditor** (`AUDITOR`):
   - Confirmar visualização das bancadas evoluídas no mapa sem possibilidade de edição.
