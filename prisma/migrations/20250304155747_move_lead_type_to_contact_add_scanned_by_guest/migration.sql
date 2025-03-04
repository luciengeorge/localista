/*
  Warnings:

  - You are about to drop the column `leadType` on the `Guest` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "ContactLeadType" AS ENUM ('HOT', 'COLD');

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "leadType" "ContactLeadType";

-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "leadType",
ADD COLUMN     "scannedById" TEXT;

-- DropEnum
DROP TYPE "GuestLeadType";

-- AddForeignKey
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_scannedById_fkey" FOREIGN KEY ("scannedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
