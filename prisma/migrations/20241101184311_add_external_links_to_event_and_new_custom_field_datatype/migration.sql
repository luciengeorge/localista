-- AlterEnum
ALTER TYPE "CustomFieldDataType" ADD VALUE 'BOOLEAN';

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "externalLandingPageUrl" TEXT,
ADD COLUMN     "externalRsvpUrl" TEXT;
