/*
  Warnings:

  - You are about to drop the column `scannedAt` on the `Guest` table. All the data in the column will be lost.
  - You are about to drop the column `scannedById` on the `Guest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Guest" DROP CONSTRAINT "Guest_scannedById_fkey";

-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "scannedAt",
DROP COLUMN "scannedById",
ADD COLUMN     "capturedAt" TIMESTAMP(3),
ADD COLUMN     "capturedById" TEXT;

-- AddForeignKey
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_capturedById_fkey" FOREIGN KEY ("capturedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
