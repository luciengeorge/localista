/*
  Warnings:

  - A unique constraint covering the columns `[eventId,type,channel]` on the table `Template` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "EmailAccountType" AS ENUM ('gmail', 'imap', 'gmailService', 'outlook', 'mailRu', 'oauth2');

-- AlterEnum
ALTER TYPE "Channel" ADD VALUE 'SMS';

-- DropIndex
DROP INDEX "Template_eventId_type_key";

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "rawBody" JSONB,
ADD COLUMN     "subject" TEXT;

-- CreateTable
CREATE TABLE "EmailAccount" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "type" "EmailAccountType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "connectionId" TEXT NOT NULL,

    CONSTRAINT "EmailAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmailAccount_connectionId_key" ON "EmailAccount"("connectionId");

-- CreateIndex
CREATE UNIQUE INDEX "EmailAccount_accountId_key" ON "EmailAccount"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "Template_eventId_type_channel_key" ON "Template"("eventId", "type", "channel");

-- AddForeignKey
ALTER TABLE "EmailAccount" ADD CONSTRAINT "EmailAccount_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "Connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
