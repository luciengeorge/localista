/*
  Warnings:

  - You are about to drop the column `addressableId` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `addressableType` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `mobilePhone` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `salutation` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Contact` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[eventId]` on the table `Address` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[clientId,email]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `eventId` to the `Address` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "Address_accountId_fkey";

-- DropIndex
DROP INDEX "Address_accountId_idx";

-- DropIndex
DROP INDEX "Address_addressableId_addressableType_idx";

-- DropIndex
DROP INDEX "Address_addressableId_key";

-- AlterTable
ALTER TABLE "Address" DROP COLUMN "addressableId",
DROP COLUMN "addressableType",
DROP COLUMN "type",
ADD COLUMN     "eventId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Contact" DROP COLUMN "mobilePhone",
DROP COLUMN "name",
DROP COLUMN "salutation",
DROP COLUMN "title";

-- DropEnum
DROP TYPE "AddressType";

-- CreateIndex
CREATE UNIQUE INDEX "Address_eventId_key" ON "Address"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_clientId_email_key" ON "Contact"("clientId", "email");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
