/*
  Warnings:

  - A unique constraint covering the columns `[guestId,number]` on the table `GuestConversation` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "GuestConversation_userId_guestId_number_key";

-- CreateIndex
CREATE UNIQUE INDEX "GuestConversation_guestId_number_key" ON "GuestConversation"("guestId", "number");
