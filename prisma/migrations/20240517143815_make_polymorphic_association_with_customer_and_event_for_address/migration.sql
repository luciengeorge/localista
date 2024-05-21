/*
  Warnings:

  - You are about to drop the column `customerId` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `Event` table. All the data in the column will be lost.
  - Added the required column `addressableId` to the `Address` table without a default value. This is not possible if the table is not empty.
  - Added the required column `addressableType` to the `Address` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `type` on the `Address` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "AddressableType" AS ENUM ('CUSTOMER', 'EVENT');

-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('BILLING', 'SHIPPING', 'EVENT');

-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "Address_customerId_fkey";

-- DropIndex
DROP INDEX "Address_customerId_idx";

-- AlterTable
ALTER TABLE "Address" DROP COLUMN "customerId",
ADD COLUMN     "addressableId" TEXT NOT NULL,
ADD COLUMN     "addressableType" "AddressableType" NOT NULL,
DROP COLUMN "type",
ADD COLUMN     "type" "AddressType" NOT NULL;

-- AlterTable
ALTER TABLE "Event" DROP COLUMN "address";

-- CreateIndex
CREATE INDEX "Address_addressableId_addressableType_idx" ON "Address"("addressableId", "addressableType");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "customer_addressableId" FOREIGN KEY ("addressableId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "event_addressableId" FOREIGN KEY ("addressableId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
