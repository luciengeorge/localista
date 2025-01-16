-- CreateEnum
CREATE TYPE "WorkshopType" AS ENUM ('WORKSHOP', 'VISIT');

-- AlterTable
ALTER TABLE "Workshop" ADD COLUMN     "type" "WorkshopType" NOT NULL DEFAULT 'WORKSHOP';
