-- AlterTable
ALTER TABLE "Chat" ADD COLUMN     "customerBlockedUntil" TIMESTAMP(3),
ADD COLUMN     "customerStrikes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "masterBlockedUntil" TIMESTAMP(3),
ADD COLUMN     "masterStrikes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN     "offsite" BOOLEAN NOT NULL DEFAULT false;

