-- CreateEnum
CREATE TYPE "EmailStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'OPENED', 'CLICKED', 'BOUNCED', 'DELIVERY_ERROR');

-- AlterTable
ALTER TABLE "Email" ADD COLUMN     "status" "EmailStatus" NOT NULL DEFAULT 'PENDING';
