/*
  Warnings:

  - You are about to drop the column `clientId` on the `Connection` table. All the data in the column will be lost.
  - You are about to drop the column `salesforceId` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `Template` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `Template` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,providerName]` on the table `Connection` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[instagramHandle]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[igsid]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[eventId,type]` on the table `Template` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `Connection` table without a default value. This is not possible if the table is not empty.
  - Added the required column `eventId` to the `Template` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `Template` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TemplateType" AS ENUM ('INVITATION', 'FOLLOW_UP');

-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('react', 'unreact');

-- AlterEnum
ALTER TYPE "Channel" ADD VALUE 'TWITTER';

-- DropForeignKey
ALTER TABLE "Connection" DROP CONSTRAINT "Connection_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Template" DROP CONSTRAINT "Template_clientId_fkey";

-- DropIndex
DROP INDEX "Connection_clientId_idx";

-- DropIndex
DROP INDEX "Connection_clientId_providerName_key";

-- DropIndex
DROP INDEX "Contact_salesforceId_key";

-- DropIndex
DROP INDEX "Template_clientId_name_key";

-- AlterTable
ALTER TABLE "Connection" DROP COLUMN "clientId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Contact" DROP COLUMN "salesforceId",
ADD COLUMN     "igsid" TEXT,
ALTER COLUMN "lastName" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "clientId",
DROP COLUMN "name",
ADD COLUMN     "eventId" TEXT NOT NULL,
ADD COLUMN     "type" "TemplateType" NOT NULL;

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "contactId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "providerId" TEXT NOT NULL,
    "providerCreatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reaction" (
    "id" TEXT NOT NULL,
    "action" "ReactionType" NOT NULL,
    "reaction" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "reactorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Message_providerId_key" ON "Message"("providerId");

-- CreateIndex
CREATE INDEX "Message_contactId_idx" ON "Message"("contactId");

-- CreateIndex
CREATE UNIQUE INDEX "Reaction_messageId_reactorId_key" ON "Reaction"("messageId", "reactorId");

-- CreateIndex
CREATE INDEX "Connection_userId_idx" ON "Connection"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Connection_userId_providerName_key" ON "Connection"("userId", "providerName");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_instagramHandle_key" ON "Contact"("instagramHandle");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_igsid_key" ON "Contact"("igsid");

-- CreateIndex
CREATE UNIQUE INDEX "Template_eventId_type_key" ON "Template"("eventId", "type");

-- AddForeignKey
ALTER TABLE "Connection" ADD CONSTRAINT "Connection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reaction" ADD CONSTRAINT "Reaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("providerId") ON DELETE CASCADE ON UPDATE CASCADE;
