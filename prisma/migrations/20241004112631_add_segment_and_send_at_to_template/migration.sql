-- CreateEnum
CREATE TYPE "Segment" AS ENUM ('ALL', 'OPENED', 'CLICKED', 'REPLIED', 'GOING', 'NOT_GOING', 'MAYBE');

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "segment" "Segment" NOT NULL DEFAULT 'ALL',
ADD COLUMN     "sendAt" TIMESTAMP(3);
