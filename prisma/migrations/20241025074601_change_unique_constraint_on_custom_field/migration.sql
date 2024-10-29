/*
  Warnings:

  - A unique constraint covering the columns `[clientId,name]` on the table `CustomField` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "CustomField_clientId_type_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "CustomField_clientId_name_key" ON "CustomField"("clientId", "name");
