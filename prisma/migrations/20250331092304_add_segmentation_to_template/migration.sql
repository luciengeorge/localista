-- CreateEnum
CREATE TYPE "Segmentation" AS ENUM ('ALL', 'CHECKED_IN', 'NO_SHOW', 'WAITLIST', 'GOING', 'NOT_GOING', 'MAYBE');

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "segmentation" "Segmentation" DEFAULT 'ALL';
