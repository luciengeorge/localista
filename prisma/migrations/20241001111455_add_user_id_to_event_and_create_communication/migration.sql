/*
  Warnings:

  - You are about to drop the column `accountId` on the `Address` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[emailEngineId]` on the table `Email` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[uid]` on the table `Email` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[emailId]` on the table `Email` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[eventId,contactId]` on the table `Guest` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `Event` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Address" DROP COLUMN "accountId";

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "userId" TEXT;

-- Update existing Events with the id of the first User
UPDATE "Event" e
SET "userId" = (
    SELECT id
    FROM "User"
    LIMIT 1
);

-- Make userId NOT NULL after updating
ALTER TABLE "Event" ALTER COLUMN "userId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN     "channel" "Channel" NOT NULL DEFAULT 'EMAIL',
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Communication" (
    "id" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "channel" "Channel" NOT NULL DEFAULT 'EMAIL',
    "messageId" TEXT,
    "body" TEXT NOT NULL,
    "rawBody" JSONB,
    "subject" TEXT,
    "previewText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Communication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Email_emailEngineId_key" ON "Email"("emailEngineId");

-- CreateIndex
CREATE UNIQUE INDEX "Email_uid_key" ON "Email"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "Email_emailId_key" ON "Email"("emailId");

-- CreateIndex
CREATE UNIQUE INDEX "Guest_eventId_contactId_key" ON "Guest"("eventId", "contactId");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
