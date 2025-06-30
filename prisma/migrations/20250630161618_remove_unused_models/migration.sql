/*
  Warnings:

  - You are about to drop the column `customerIoRegion` on the `Client` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Event` table. All the data in the column will be lost.
  - You are about to drop the `Enrichment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GuestConversation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GuestConversationNote` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GuestScan` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Meeting` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MeetingLink` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MeetingParticipant` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Workshop` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `WorkshopSession` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `WorkshopSessionAttendance` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Enrichment" DROP CONSTRAINT "Enrichment_eventId_fkey";

-- DropForeignKey
ALTER TABLE "GuestConversation" DROP CONSTRAINT "GuestConversation_guestId_fkey";

-- DropForeignKey
ALTER TABLE "GuestConversation" DROP CONSTRAINT "GuestConversation_userId_fkey";

-- DropForeignKey
ALTER TABLE "GuestConversationNote" DROP CONSTRAINT "GuestConversationNote_guestConversationId_fkey";

-- DropForeignKey
ALTER TABLE "GuestScan" DROP CONSTRAINT "GuestScan_enrichmentId_fkey";

-- DropForeignKey
ALTER TABLE "GuestScan" DROP CONSTRAINT "GuestScan_guestId_fkey";

-- DropForeignKey
ALTER TABLE "GuestScan" DROP CONSTRAINT "GuestScan_userId_fkey";

-- DropForeignKey
ALTER TABLE "Meeting" DROP CONSTRAINT "Meeting_meetingLinkId_fkey";

-- DropForeignKey
ALTER TABLE "MeetingLink" DROP CONSTRAINT "MeetingLink_connectionId_fkey";

-- DropForeignKey
ALTER TABLE "MeetingLink" DROP CONSTRAINT "MeetingLink_eventId_fkey";

-- DropForeignKey
ALTER TABLE "MeetingLink" DROP CONSTRAINT "MeetingLink_userId_fkey";

-- DropForeignKey
ALTER TABLE "MeetingParticipant" DROP CONSTRAINT "MeetingParticipant_contactId_fkey";

-- DropForeignKey
ALTER TABLE "MeetingParticipant" DROP CONSTRAINT "MeetingParticipant_meetingId_fkey";

-- DropForeignKey
ALTER TABLE "Workshop" DROP CONSTRAINT "Workshop_eventId_fkey";

-- DropForeignKey
ALTER TABLE "WorkshopSession" DROP CONSTRAINT "WorkshopSession_hostId_fkey";

-- DropForeignKey
ALTER TABLE "WorkshopSession" DROP CONSTRAINT "WorkshopSession_workshopId_fkey";

-- DropForeignKey
ALTER TABLE "WorkshopSessionAttendance" DROP CONSTRAINT "WorkshopSessionAttendance_guestId_fkey";

-- DropForeignKey
ALTER TABLE "WorkshopSessionAttendance" DROP CONSTRAINT "WorkshopSessionAttendance_sessionId_fkey";

-- AlterTable
ALTER TABLE "Client" DROP COLUMN "customerIoRegion";

-- AlterTable
ALTER TABLE "Event" DROP COLUMN "type";

-- DropTable
DROP TABLE "Enrichment";

-- DropTable
DROP TABLE "GuestConversation";

-- DropTable
DROP TABLE "GuestConversationNote";

-- DropTable
DROP TABLE "GuestScan";

-- DropTable
DROP TABLE "Meeting";

-- DropTable
DROP TABLE "MeetingLink";

-- DropTable
DROP TABLE "MeetingParticipant";

-- DropTable
DROP TABLE "Workshop";

-- DropTable
DROP TABLE "WorkshopSession";

-- DropTable
DROP TABLE "WorkshopSessionAttendance";

-- DropEnum
DROP TYPE "CustomerIoRegion";

-- DropEnum
DROP TYPE "EnrichmentStatus";

-- DropEnum
DROP TYPE "EventType";

-- DropEnum
DROP TYPE "WorkshopType";
