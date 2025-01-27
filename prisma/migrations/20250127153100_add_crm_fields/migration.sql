/*
  Warnings:

  - A unique constraint covering the columns `[crmId]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[crmId,crmProvider]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "CrmProvider" AS ENUM ('SALESFORCE', 'HUBSPOT');

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "crmId" TEXT,
ADD COLUMN     "crmProvider" "CrmProvider",
ADD COLUMN     "rating" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Contact_crmId_key" ON "Contact"("crmId");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_crmId_crmProvider_key" ON "Contact"("crmId", "crmProvider");
