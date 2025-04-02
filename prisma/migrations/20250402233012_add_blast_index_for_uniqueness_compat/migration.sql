/*
  Warnings:

  - A unique constraint covering the columns `[eventId,type,blastIndex,channel]` on the table `Template` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Template" DROP CONSTRAINT "Template_emailAccountId_fkey";

-- DropIndex
DROP INDEX "Template_eventId_type_channel_key";

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "blastIndex" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Template_eventId_type_blastIndex_channel_key" ON "Template"("eventId", "type", "blastIndex", "channel");

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_emailAccountId_fkey" FOREIGN KEY ("emailAccountId") REFERENCES "EmailAccount"("accountId") ON DELETE CASCADE ON UPDATE CASCADE;
