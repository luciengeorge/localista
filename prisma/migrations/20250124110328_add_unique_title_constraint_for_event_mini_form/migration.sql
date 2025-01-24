/*
  Warnings:

  - A unique constraint covering the columns `[eventId,title]` on the table `MiniGuestForm` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "MiniGuestForm_eventId_title_key" ON "MiniGuestForm"("eventId", "title");
