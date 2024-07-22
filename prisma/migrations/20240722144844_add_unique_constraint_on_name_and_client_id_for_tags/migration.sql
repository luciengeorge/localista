/*
  Warnings:

  - A unique constraint covering the columns `[clientId,name]` on the table `Tag` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Tag_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "Tag_clientId_name_key" ON "Tag"("clientId", "name");
