/*
  Warnings:

  - You are about to drop the column `mailingStreet` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Contact` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[clientId,type,name]` on the table `CustomField` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "contact_addressableId";

-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "event_addressableId";

-- DropIndex
DROP INDEX "CustomField_clientId_name_key";

-- AlterTable
ALTER TABLE "Contact" DROP COLUMN "mailingStreet",
DROP COLUMN "type",
ALTER COLUMN "accountId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Address_accountId_idx" ON "Address"("accountId");

-- CreateIndex
CREATE INDEX "Address_addressableId_addressableType_idx" ON "Address"("addressableId", "addressableType");

-- CreateIndex
CREATE UNIQUE INDEX "CustomField_clientId_type_name_key" ON "CustomField"("clientId", "type", "name");
