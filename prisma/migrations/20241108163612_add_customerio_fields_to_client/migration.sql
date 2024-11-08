-- CreateEnum
CREATE TYPE "CustomerIoRegion" AS ENUM ('EU', 'US');

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "customerIoApiKey" TEXT,
ADD COLUMN     "customerIoRegion" "CustomerIoRegion",
ADD COLUMN     "customerIoSiteId" TEXT;
