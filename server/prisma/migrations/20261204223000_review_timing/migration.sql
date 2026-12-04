-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UpdateKind" ADD VALUE 'REVIEW_WRITTEN';
ALTER TYPE "UpdateKind" ADD VALUE 'REVIEW_SHOWN';

-- AlterTable
ALTER TABLE "CompletedDeal" ADD COLUMN     "reviewPublishAt" TIMESTAMP(3),
ADD COLUMN     "reviewWrittenAt" TIMESTAMP(3);

