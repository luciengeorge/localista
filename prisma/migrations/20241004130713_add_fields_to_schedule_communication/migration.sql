/*
  Warnings:

  - You are about to drop the column `sendAt` on the `Template` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "Reference" AS ENUM ('INVITATION_EMAIL', 'FOLLOW_UP_EMAIL', 'EVENT_START', 'EVENT_END');

-- CreateEnum
CREATE TYPE "Relativeness" AS ENUM ('NOW', 'ON', 'IN');

-- CreateEnum
CREATE TYPE "TimeRelation" AS ENUM ('BEFORE', 'AFTER');

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "sendAt",
ADD COLUMN     "days" INTEGER,
ADD COLUMN     "reference" "Reference",
ADD COLUMN     "relativeness" "Relativeness" DEFAULT 'NOW',
ADD COLUMN     "timeRelation" "TimeRelation";
