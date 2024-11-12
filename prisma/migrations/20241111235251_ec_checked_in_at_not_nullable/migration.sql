/*
  Warnings:

  - Made the column `checkedInAt` on table `EventCheckIn` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "EventCheckIn" ALTER COLUMN "checkedInAt" SET NOT NULL;
