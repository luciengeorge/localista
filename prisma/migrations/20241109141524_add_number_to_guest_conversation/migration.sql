/*
  Warnings:

  - A unique constraint covering the columns `[userId,guestId,number]` on the table `GuestConversation` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "GuestConversation" ADD COLUMN     "number" SERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "GuestConversation_userId_guestId_number_key" ON "GuestConversation"("userId", "guestId", "number");
