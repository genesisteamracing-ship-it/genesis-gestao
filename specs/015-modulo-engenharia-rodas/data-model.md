# Data Model: Módulo de Engenharia e Comparador de Rodas

**Feature**: `015-modulo-engenharia-rodas` | **Date**: 2026-12-07

## Entities & Relationships

```mermaid
erDiagram
    Team ||--o{ EngineeringWheel : "owns"
    EngineeringWheel ||--o{ EngineeringWheelReading : "has readings"

    Team {
        string id PK
        string name
        string slug
    }

    EngineeringWheel {
        string id PK
        string teamId FK
        string name
        string normalizedName
        string notes "nullable"
        float weightGrams
        float diameterMm
        string imageUrl
        string imagePath
        float peakRpm
        float decayRateRpmPerSec
        float spinDurationSec
        datetime createdAt
        datetime updatedAt
    }

    EngineeringWheelReading {
        string id PK
        string wheelId FK
        float timeSeconds
        float rpm
    }
```

## Prisma Schema Addition (`stem-erp/prisma/schema.prisma`)

Em `model Team`, adicionar a relação:
```prisma
engineeringWheels  EngineeringWheel[]
```

Novos modelos:

```prisma
model EngineeringWheel {
  id                 String                    @id @default(cuid())
  teamId             String
  team               Team                      @relation(fields: [teamId], references: [id], onDelete: Cascade)
  name               String
  normalizedName     String
  notes              String?
  weightGrams        Float
  diameterMm         Float
  imageUrl           String
  imagePath          String
  peakRpm            Float
  decayRateRpmPerSec Float
  spinDurationSec    Float
  readings           EngineeringWheelReading[]
  createdAt          DateTime                  @default(now())
  updatedAt          DateTime                  @updatedAt

  @@unique([teamId, normalizedName])
  @@index([teamId])
}

model EngineeringWheelReading {
  id          String           @id @default(cuid())
  wheelId     String
  wheel       EngineeringWheel @relation(fields: [wheelId], references: [id], onDelete: Cascade)
  timeSeconds Float
  rpm         Float

  @@index([wheelId, timeSeconds])
}
```

## Validation Rules (Zod — `stem-erp/src/lib/validations/engineering-wheel.ts`)

| Campo | Regra |
| :--- | :--- |
| `name` | String obrigatória, `trim()`, mínimo 2 e máximo 100 caracteres; `normalizedName = name.trim().toLowerCase()` único por `teamId` |
| `weightGrams` | Número finito `> 0` e `<= 10000` (em gramas) |
| `diameterMm` | Número finito `> 0` e `<= 1000` (em milímetros) |
| `notes` | String opcional, máximo 500 caracteres |
| `imageUrl` | URL HTTPS válida obrigatória (gerada pelo upload no bucket) |
| `imagePath` | Caminho interno obrigatório no bucket (`{teamId}/wheels/{uuid}.{ext}`) |
| `readings` | Array com no mínimo 2 e no máximo 500 pontos; cada ponto com `timeSeconds >= 0` e `rpm >= 0`; exige pelo menos 2 instantes de tempo distintos (duração `> 0`); sem tempos duplicados após normalização |

## Derived Metrics (`stem-erp/src/lib/engineering-wheel-metrics.ts`)

Dado `readings` ordenado por `timeSeconds` crescente:
1. `peakPoint`: ponto com maior `rpm` (em caso de empate, o último ponto com esse `rpm` para iniciar o decaimento após o platô).
2. `peakRpm`: `peakPoint.rpm`.
3. `spinDurationSec`: `Number((lastPoint.timeSeconds - firstPoint.timeSeconds).toFixed(3))`.
4. `decayRateRpmPerSec`:
   - Se `lastPoint.timeSeconds > peakPoint.timeSeconds`:
     `Number(((peakPoint.rpm - lastPoint.rpm) / (lastPoint.timeSeconds - peakPoint.timeSeconds)).toFixed(2))`
   - Caso contrário: `0`.

## DTOs (`stem-erp/src/types/engineering.ts`)

- `EngineeringWheelReadingDTO`: `{ id?: string; timeSeconds: number; rpm: number }`
- `EngineeringWheelDTO`: `{ id: string; teamId: string; name: string; notes: string | null; weightGrams: number; diameterMm: number; imageUrl: string; imagePath: string; peakRpm: number; decayRateRpmPerSec: number; spinDurationSec: number; readings: EngineeringWheelReadingDTO[]; createdAt: string; updatedAt: string }`
- `WheelComparisonHighlightDTO`: `{ bestPeakRpmIds: string[]; bestDecayIds: string[]; bestWeightIds: string[] }`

## Extensibility Note (Future Phases)

Os futuros modelos `EngineeringBody`, `EngineeringWing` e `EngineeringCar` (que referenciará `wheelId`, `bodyId` e `wingId`) seguirão o mesmo padrão de isolamento por `teamId`, `normalizedName`, `imageUrl`/`imagePath` e reutilização do serviço `supabase-storage.ts`.
