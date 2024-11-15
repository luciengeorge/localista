-- DropForeignKey
ALTER TABLE "EventCheckIn" DROP CONSTRAINT "EventCheckIn_eventId_fkey";

-- DropForeignKey
ALTER TABLE "EventCheckIn" DROP CONSTRAINT "EventCheckIn_guestId_fkey";

-- AddForeignKey
ALTER TABLE "EventCheckIn" ADD CONSTRAINT "EventCheckIn_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventCheckIn" ADD CONSTRAINT "EventCheckIn_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
