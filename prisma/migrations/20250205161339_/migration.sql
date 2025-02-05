/*
  Warnings:

  - You are about to drop the column `consentedToMarkettingAt` on the `Guest` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "consentedToMarkettingAt",
ADD COLUMN     "consentedToMarketingAt" TIMESTAMP(3);
