/*
  Warnings:

  - You are about to drop the column `segments` on the `Template` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Template_eventId_type_channel_key";

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "segments",
ADD COLUMN     "blastSentAt" TIMESTAMP(3),
ADD COLUMN     "emailAccountId" TEXT;

-- CreateIndex
CREATE INDEX "Template_eventId_type_channel_idx" ON "Template"("eventId", "type", "channel");

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_emailAccountId_fkey" FOREIGN KEY ("emailAccountId") REFERENCES "EmailAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
