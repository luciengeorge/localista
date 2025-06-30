/*
  Warnings:

  - You are about to drop the column `customerIoApiKey` on the `Client` table. All the data in the column will be lost.
  - You are about to drop the column `customerIoEnabled` on the `Client` table. All the data in the column will be lost.
  - You are about to drop the column `customerIoSiteId` on the `Client` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Client" DROP COLUMN "customerIoApiKey",
DROP COLUMN "customerIoEnabled",
DROP COLUMN "customerIoSiteId";
