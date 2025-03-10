/*
  Warnings:

  - A unique constraint covering the columns `[eventId,slug]` on the table `MeetingLink` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "MeetingLink" DROP CONSTRAINT "MeetingLink_connectionId_fkey";

-- DropIndex
DROP INDEX "MeetingLink_connectionId_slug_key";

-- AlterTable
ALTER TABLE "MeetingLink" ALTER COLUMN "connectionId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "MeetingLink_eventId_slug_key" ON "MeetingLink"("eventId", "slug");

-- AddForeignKey
ALTER TABLE "MeetingLink" ADD CONSTRAINT "MeetingLink_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "Connection"("id") ON DELETE SET NULL ON UPDATE CASCADE;
