/*
  Warnings:

  - A unique constraint covering the columns `[hubspotUserId]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "hubspotUserId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_hubspotUserId_key" ON "User"("hubspotUserId");
