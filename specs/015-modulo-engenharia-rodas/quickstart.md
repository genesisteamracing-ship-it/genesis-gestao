# Quickstart & Validation Guide: Módulo de Engenharia e Comparador de Rodas

**Feature**: `015-modulo-engenharia-rodas` | **Date**: 2026-12-07

## 1. Pré-requisitos de Ambiente

No arquivo `stem-erp/.env` (nunca versionado), configure as variáveis de servidor do Supabase Storage:

```env
SUPABASE_URL="https://<seu-projeto>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
SUPABASE_ENGINEERING_BUCKET="engineering-assets"
```

No painel do Supabase Storage:
1. Crie um bucket **público** chamado `engineering-assets`.
2. Mantenha leitura pública habilitada para exibição das imagens; a escrita será feita exclusivamente pelo servidor usando `SUPABASE_SERVICE_ROLE_KEY`.

## 2. Sincronização Segura do Banco e Dependências

A partir de `stem-erp/`:

```powershell
npm install @supabase/supabase-js
npm run db:backup
npm run db:safe-push
```

> Nunca execute `prisma db push --force-reset` ou `--accept-data-loss`.

## 3. Validações Automatizadas

A partir de `stem-erp/`:

```powershell
npx tsc --noEmit
npm run lint
npm test
```

## 4. Cenários de Verificação Manual Ponta a Ponta

1. **Navegação (US1)**:
   - Faça login e abra o grupo **Engenharia** na barra lateral.
   - Acesse `/engenharia/rodas`, `/engenharia/corpo`, `/engenharia/aerofolio` e `/engenharia/carro-completo`.
   - Confirme título/subtítulo distintos por página e estado vazio estruturado nos três sub-módulos futuros.
2. **Cadastro de Rodas + Foto + Leituras (US2)**:
   - Em `/engenharia/rodas`, clique em **Nova Roda**.
   - Tente salvar sem foto → deve bloquear com erro de validação.
   - Envie uma foto JPG/PNG/WebP (<= 5 MB), preencha Nome (`Roda V1`), Peso (`18.5`), Diâmetro (`32`) e cole pontos `Tempo;RPM` (ex.: `0;12000`, `2;10800`, `4;9500`, `6;8100`).
   - Confirme a prévia calculada de RPM Máximo, Duração e Decaimento (`RPM/s`) e salve.
   - Tente cadastrar outra roda com nome `roda v1` → deve bloquear por duplicidade na equipe.
   - Cadastre `Roda V2` com foto e curva distinta.
3. **Comparador Visual (US3)**:
   - Selecione apenas 1 roda → botão **Comparar** permanece desabilitado.
   - Selecione `Roda V1` e `Roda V2` → clique em **Comparar selecionadas (2)**.
   - Valide: curva `Tempo (s) × RPM` sobreposta, gráficos de barras (Peso, Diâmetro, RPM Máx, Decaimento) e cards lado a lado com fotos e destaques de melhor desempenho.
   - Com 6 rodas marcadas, confirme que a 7ª caixa de seleção fica bloqueada com aviso de limite.
4. **Edição, Limpeza de Foto e Exclusão (US2)**:
   - No menu de engrenagem (`Settings`), edite a foto de `Roda V1` e confirme que a nova imagem substitui a anterior no bucket.
   - Exclua uma roda e confirme remoção da tabela e do arquivo no bucket.
5. **Controle de Acesso (US4)**:
   - Acesse com usuário `AUDITOR`: confirme que visualiza a tabela e consegue comparar rodas, mas não vê botões de criar/editar/excluir.
   - Valide layout responsivo em desktop (`1280px`) e mobile (`375px` com menu gaveta).
