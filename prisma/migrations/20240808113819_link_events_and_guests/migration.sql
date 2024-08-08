/*
  Warnings:

  - You are about to drop the column `additionalLink` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `guestListApproval` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `publicGuestList` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the column `guestListId` on the `Guest` table. All the data in the column will be lost.
  - You are about to drop the `GuestList` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `eventId` to the `Guest` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Guest" DROP CONSTRAINT "Guest_guestListId_fkey";

-- DropForeignKey
ALTER TABLE "GuestList" DROP CONSTRAINT "GuestList_eventId_fkey";

-- AlterTable
ALTER TABLE "Event" DROP COLUMN "additionalLink",
DROP COLUMN "guestListApproval",
DROP COLUMN "publicGuestList";

-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "guestListId",
ADD COLUMN     "eventId" TEXT NOT NULL;

-- DropTable
DROP TABLE "GuestList";

-- AddForeignKey
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
