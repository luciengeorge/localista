/*
  Warnings:

  - You are about to drop the `EventAddress` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[addressableId]` on the table `Address` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `lastName` to the `Contact` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AddressType" ADD VALUE 'EVENT';
ALTER TYPE "AddressType" ADD VALUE 'MAILING';

-- DropForeignKey
ALTER TABLE "EventAddress" DROP CONSTRAINT "EventAddress_eventId_fkey";

-- DropIndex
DROP INDEX "Address_accountId_type_idx";

-- DropIndex
DROP INDEX "Address_accountId_type_key";

-- AlterTable
ALTER TABLE "Address" ADD COLUMN     "addressableId" TEXT,
ADD COLUMN     "addressableType" TEXT,
ADD COLUMN     "street2" TEXT,
ALTER COLUMN "accountId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "birthdate" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "lastName" TEXT NOT NULL,
ADD COLUMN     "mailingStreet" TEXT,
ADD COLUMN     "mobilePhone" TEXT,
ADD COLUMN     "photoUrl" TEXT,
ADD COLUMN     "salutation" TEXT,
ADD COLUMN     "title" TEXT;

-- DropTable
DROP TABLE "EventAddress";

-- CreateIndex
CREATE UNIQUE INDEX "Address_addressableId_key" ON "Address"("addressableId");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "event_addressableId" FOREIGN KEY ("addressableId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "contact_addressableId" FOREIGN KEY ("addressableId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
