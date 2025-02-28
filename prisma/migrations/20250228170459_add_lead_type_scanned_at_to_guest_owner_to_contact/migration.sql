-- CreateEnum
CREATE TYPE "GuestLeadType" AS ENUM ('HOT', 'COLD');

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "ownerId" TEXT;

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN     "leadType" "GuestLeadType",
ADD COLUMN     "scannedAt" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
