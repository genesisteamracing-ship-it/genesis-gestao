-- Additive non-destructive migration for EngineeringWheel & EngineeringWheelReading
CREATE TABLE IF NOT EXISTS "EngineeringWheel" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "notes" TEXT,
    "weightGrams" DOUBLE PRECISION NOT NULL,
    "diameterMm" DOUBLE PRECISION NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "peakRpm" DOUBLE PRECISION NOT NULL,
    "decayRateRpmPerSec" DOUBLE PRECISION NOT NULL,
    "spinDurationSec" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EngineeringWheel_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "EngineeringWheelReading" (
    "id" TEXT NOT NULL,
    "wheelId" TEXT NOT NULL,
    "timeSeconds" DOUBLE PRECISION NOT NULL,
    "rpm" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "EngineeringWheelReading_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "EngineeringWheel_teamId_normalizedName_key"
    ON "EngineeringWheel"("teamId", "normalizedName");

CREATE INDEX IF NOT EXISTS "EngineeringWheel_teamId_idx"
    ON "EngineeringWheel"("teamId");

CREATE INDEX IF NOT EXISTS "EngineeringWheelReading_wheelId_timeSeconds_idx"
    ON "EngineeringWheelReading"("wheelId", "timeSeconds");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'EngineeringWheel_teamId_fkey'
    ) THEN
        ALTER TABLE "EngineeringWheel"
            ADD CONSTRAINT "EngineeringWheel_teamId_fkey"
            FOREIGN KEY ("teamId") REFERENCES "Team"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'EngineeringWheelReading_wheelId_fkey'
    ) THEN
        ALTER TABLE "EngineeringWheelReading"
            ADD CONSTRAINT "EngineeringWheelReading_wheelId_fkey"
            FOREIGN KEY ("wheelId") REFERENCES "EngineeringWheel"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
