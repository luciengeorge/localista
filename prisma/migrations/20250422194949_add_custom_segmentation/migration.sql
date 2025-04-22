-- AlterEnum
ALTER TYPE "Segmentation" ADD VALUE 'CUSTOM';

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "guestIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
