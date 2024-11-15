/*
  Warnings:

  - Made the column `checkedInAt` on table `EventCheckIn` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "EventCheckIn" ALTER COLUMN "checkedInAt" SET NOT NULL;

-- CreateTable
CREATE TABLE "GuestConversationNote" (
    "id" TEXT NOT NULL,
    "guestConversationId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuestConversationNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestConversation" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "guestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "GuestConversation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestConversation_guestId_number_key" ON "GuestConversation"("guestId", "number");

-- AddForeignKey
ALTER TABLE "GuestConversationNote" ADD CONSTRAINT "GuestConversationNote_guestConversationId_fkey" FOREIGN KEY ("guestConversationId") REFERENCES "GuestConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestConversation" ADD CONSTRAINT "GuestConversation_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestConversation" ADD CONSTRAINT "GuestConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
