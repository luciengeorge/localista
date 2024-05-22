/*
  Warnings:

  - The values [EVENT] on the enum `AddressType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `addressableId` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `addressableType` on the `Address` table. All the data in the column will be lost.
  - You are about to drop the column `street2` on the `Address` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[customerId,type]` on the table `Address` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `customerId` to the `Address` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "AddressType_new" AS ENUM ('BILLING', 'SHIPPING');
ALTER TABLE "Address" ALTER COLUMN "type" TYPE "AddressType_new" USING ("type"::text::"AddressType_new");
ALTER TYPE "AddressType" RENAME TO "AddressType_old";
ALTER TYPE "AddressType_new" RENAME TO "AddressType";
DROP TYPE "AddressType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "customer_addressableId";

-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "event_addressableId";

-- DropIndex
DROP INDEX "Address_addressableId_addressableType_idx";

-- AlterTable
ALTER TABLE "Address" DROP COLUMN "addressableId",
DROP COLUMN "addressableType",
DROP COLUMN "street2",
ADD COLUMN     "customerId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "CustomFields" ALTER COLUMN "value" DROP NOT NULL;

-- DropEnum
DROP TYPE "AddressableType";

-- CreateTable
CREATE TABLE "Domain" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Domain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventAddress" (
    "id" TEXT NOT NULL,
    "street" TEXT,
    "street2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "eventId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventAddress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Domain_clientId_domain_key" ON "Domain"("clientId", "domain");

-- CreateIndex
CREATE UNIQUE INDEX "EventAddress_eventId_key" ON "EventAddress"("eventId");

-- CreateIndex
CREATE INDEX "Address_customerId_type_idx" ON "Address"("customerId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "Address_customerId_type_key" ON "Address"("customerId", "type");

-- AddForeignKey
ALTER TABLE "Domain" ADD CONSTRAINT "Domain_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventAddress" ADD CONSTRAINT "EventAddress_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
