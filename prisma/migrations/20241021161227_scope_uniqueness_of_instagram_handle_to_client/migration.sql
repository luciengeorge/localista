/*
  Warnings:

  - A unique constraint covering the columns `[clientId,instagramHandle]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Contact_instagramHandle_key";

-- CreateIndex
CREATE UNIQUE INDEX "Contact_clientId_instagramHandle_key" ON "Contact"("clientId", "instagramHandle");
