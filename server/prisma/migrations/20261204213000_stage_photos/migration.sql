-- CreateEnum
CREATE TYPE "PhotoPhase" AS ENUM ('BEFORE', 'DURING', 'AFTER');

-- CreateTable
CREATE TABLE "StagePhoto" (
    "id" TEXT NOT NULL,
    "updateId" TEXT NOT NULL,
    "phase" "PhotoPhase" NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StagePhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StagePhoto_updateId_idx" ON "StagePhoto"("updateId");

-- AddForeignKey
ALTER TABLE "StagePhoto" ADD CONSTRAINT "StagePhoto_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "OrderUpdate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

