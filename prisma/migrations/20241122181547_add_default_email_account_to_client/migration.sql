/*
  Warnings:

  - A unique constraint covering the columns `[defaultEmailAccountId]` on the table `Client` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "defaultEmailAccountId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Client_defaultEmailAccountId_key" ON "Client"("defaultEmailAccountId");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_defaultEmailAccountId_fkey" FOREIGN KEY ("defaultEmailAccountId") REFERENCES "EmailAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
