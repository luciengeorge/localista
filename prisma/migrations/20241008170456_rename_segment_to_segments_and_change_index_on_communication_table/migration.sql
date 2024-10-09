/*
  Warnings:

  - You are about to drop the column `type` on the `Communication` table. All the data in the column will be lost.
  - You are about to drop the column `segment` on the `Template` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[guestId,templateId]` on the table `Communication` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Communication_guestId_channel_type_key";

-- AlterTable
ALTER TABLE "Communication" DROP COLUMN "type";

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "segment",
ADD COLUMN     "segments" "Segment"[] DEFAULT ARRAY['ALL']::"Segment"[];

-- CreateIndex
CREATE UNIQUE INDEX "Communication_guestId_templateId_key" ON "Communication"("guestId", "templateId");
