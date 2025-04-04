/*
  Warnings:

  - A unique constraint covering the columns `[enrichmentId]` on the table `GuestScan` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "EnrichmentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "GuestScan" ADD COLUMN     "enrichmentId" TEXT,
ALTER COLUMN "guestId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Enrichment" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "companyName" TEXT,
    "companyPosition" TEXT,
    "phone" TEXT,
    "linkedinProfileUrl" TEXT,
    "status" "EnrichmentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enrichment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestScan_enrichmentId_key" ON "GuestScan"("enrichmentId");

-- AddForeignKey
ALTER TABLE "Enrichment" ADD CONSTRAINT "Enrichment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestScan" ADD CONSTRAINT "GuestScan_enrichmentId_fkey" FOREIGN KEY ("enrichmentId") REFERENCES "Enrichment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
