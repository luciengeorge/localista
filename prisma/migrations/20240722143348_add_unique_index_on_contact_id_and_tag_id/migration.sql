/*
  Warnings:

  - A unique constraint covering the columns `[tagId,contactId]` on the table `ContactTag` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ContactTag_tagId_contactId_key" ON "ContactTag"("tagId", "contactId");
