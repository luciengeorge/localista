-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('OWNED', 'THIRD_PARTY');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "type" "EventType" NOT NULL DEFAULT 'OWNED';
