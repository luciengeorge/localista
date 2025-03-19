/*
  Warnings:

  - You are about to drop the column `capturedAt` on the `Guest` table. All the data in the column will be lost.
  - You are about to drop the column `capturedById` on the `Guest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Guest" DROP CONSTRAINT "Guest_capturedById_fkey";

-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "capturedAt",
DROP COLUMN "capturedById";
