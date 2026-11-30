# Data Model: Módulo Post Schedule

**Feature**: `012-post-schedule` | **Date**: 2026-11-30

## 1. Alterações em Modelos Existentes (`stem-erp/prisma/schema.prisma`)

### `User` (Extensão)

| Campo | Tipo Prisma | Restrições / Default | Descrição |
|-------|-------------|----------------------|-----------|
| `birthDate` | `DateTime? @db.Date` | Opcional no banco (compatibilidade com legados e `SUPER_ADMIN`); obrigatório via Zod na criação e edição quando `role !== "SUPER_ADMIN"`; sempre `null` quando `role === "SUPER_ADMIN"` | Data de aniversário do membro da equipe |
| `canAccessPostSchedule` | `Boolean` | `@default(true)` | Permissão granular de acesso ao módulo Post Schedule |
| `assignedPosts` | `ScheduledPost[]` | Relação `"PostAssignee"` | Posts atribuídos ao membro |
| `createdPosts` | `ScheduledPost[]` | Relação `"PostCreator"` | Posts criados pelo membro |
| `createdCustomHolidays` | `CustomHoliday[]` | Relação `"CustomHolidayCreator"` | Datas comemorativas criadas pelo membro |

### `Team` (Extensão)

| Campo | Tipo Prisma | Descrição |
|-------|-------------|-----------|
| `scheduledPosts` | `ScheduledPost[]` | Posts agendados pertencentes à equipe |
| `customHolidays` | `CustomHoliday[]` | Feriados locais e datas comemorativas da equipe |

---

## 2. Novos Enums

### `PostChannel`
- `INSTAGRAM` — Instagram
- `TIKTOK` — TikTok
- `LINKEDIN` — LinkedIn
- `YOUTUBE` — YouTube
- `X_TWITTER` — X / Twitter
- `OTHER` — Outro

### `PostFormat`
- `CAROUSEL_FEED` — Feed / Carrossel
- `REELS_SHORT` — Reels / Vídeo Curto
- `STORIES` — Stories
- `LONG_VIDEO` — Vídeo Longo
- `TEXT_ARTICLE` — Post Texto / Artigo

### `PostStatus`
- `IDEA` — Ideia
- `IN_PRODUCTION` — Em Produção
- `IN_REVIEW` — Em Revisão
- `SCHEDULED` — Agendado
- `PUBLISHED` — Publicado

---

## 3. Novos Modelos

### `ScheduledPost`

Representa uma publicação planejada no cronograma editorial da equipe para uma temporada específica.

| Campo | Tipo Prisma | Restrições / Default | Descrição |
|-------|-------------|----------------------|-----------|
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `teamId` | `String` | FK → `Team.id` (`onDelete: Cascade`) | Isolamento multitenant |
| `season` | `String` | Obrigatório | Temporada ativa vinculada (ex.: `"2025/2026"`) |
| `title` | `String` | Obrigatório (2..140 chars) | Título / tema do post |
| `description` | `String?` | Opcional (`@db.Text`) | Briefing ou rascunho de legenda |
| `scheduledDate` | `DateTime` | `@db.Date`, obrigatório | Data prevista de publicação |
| `scheduledTime` | `String?` | Opcional (`HH:mm`) | Horário previsto de publicação |
| `channel` | `PostChannel` | `@default(INSTAGRAM)` | Plataforma de publicação |
| `format` | `PostFormat` | `@default(CAROUSEL_FEED)` | Formato do conteúdo |
| `status` | `PostStatus` | `@default(IDEA)` | Status no fluxo editorial |
| `assigneeId` | `String?` | FK → `User.id` (`onDelete: SetNull`) | Membro responsável pelo post |
| `referenceUrl` | `String?` | Opcional (URL válida) | Link de referência, drive ou mídia |
| `createdById` | `String?` | FK → `User.id` (`onDelete: SetNull`) | Usuário autor do registro |
| `createdAt` | `DateTime` | `@default(now())` | Timestamp de criação |
| `updatedAt` | `DateTime` | `@updatedAt` | Timestamp de atualização |

**Índices**:
- `@@index([teamId, season, scheduledDate])`
- `@@index([teamId, season, status])`
- `@@index([teamId, assigneeId])`

### `CustomHoliday`

Representa feriados locais (estaduais/municipais) ou datas comemorativas relevantes cadastradas pela equipe.

| Campo | Tipo Prisma | Restrições / Default | Descrição |
|-------|-------------|----------------------|-----------|
| `id` | `String` | `@id @default(cuid())` | Identificador único |
| `teamId` | `String` | FK → `Team.id` (`onDelete: Cascade`) | Isolamento multitenant |
| `name` | `String` | Obrigatório (2..100 chars) | Nome do feriado ou data comemorativa |
| `date` | `DateTime` | `@db.Date`, obrigatório | Data de referência |
| `isRecurring` | `Boolean` | `@default(true)` | Se repete anualmente no mesmo dia/mês |
| `notes` | `String?` | Opcional (`@db.Text`) | Observação para planejamento de posts |
| `createdById` | `String?` | FK → `User.id` (`onDelete: SetNull`) | Usuário autor |
| `createdAt` | `DateTime` | `@default(now())` | Timestamp de criação |
| `updatedAt` | `DateTime` | `@updatedAt` | Timestamp de atualização |

**Índices**:
- `@@index([teamId, date])`

---

## 4. Entidades Computadas (Sem Persistência em Banco)

### `NationalHolidayDTO`
Calculado em tempo de execução por `getBrazilianNationalHolidays(year: number)`:
- `id: string` (ex.: `"br-2026-04-21"`)
- `name: string` (ex.: `"Tiradentes"`)
- `date: string` (`YYYY-MM-DD`)
- `kind: "NATIONAL"`

### `MemberBirthdayDTO`
Projetado a partir de `User` (`teamId`, `isActive: true`, `role !== "SUPER_ADMIN"`, `birthDate !== null`) para o ano exibido:
- `userId: string`
- `memberName: string`
- `date: string` (`YYYY-MM-DD` projetado no ano visualizado; `02-29` → `02-28` em anos não bissextos)
- `deliveryGroup: DeliveryGroup | null`

---

## 5. Regras de Validação e Transições de Estado

### Validação de `birthDate` em Usuários
- Se `role === "SUPER_ADMIN"`: campo não exibido na UI, não exigido e sempre persistido como `null`.
- Se `role !== "SUPER_ADMIN"`: obrigatório tanto em `createMemberSchema` quanto em `updateMemberAccessSchema`; deve corresponder a uma data real (`YYYY-MM-DD`), ano >= 1920 e não pode ser futura (`<= data atual`).

### Transições de Status de `ScheduledPost`
Qualquer transição entre `IDEA`, `IN_PRODUCTION`, `IN_REVIEW`, `SCHEDULED` e `PUBLISHED` é permitida livremente para membros com permissão de escrita, permitindo ajustes ágeis no fluxo editorial (ex.: voltar de `SCHEDULED` para `IN_REVIEW`).
