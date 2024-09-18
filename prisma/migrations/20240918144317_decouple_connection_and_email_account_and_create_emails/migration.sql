/*
  Warnings:

  - You are about to drop the column `connectionId` on the `EmailAccount` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId]` on the table `EmailAccount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,type]` on the table `EmailAccount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,email]` on the table `EmailAccount` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `EmailAccount` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "EmailAccount" DROP CONSTRAINT "EmailAccount_connectionId_fkey";

-- DropIndex
DROP INDEX "EmailAccount_connectionId_key";

-- AlterTable
ALTER TABLE "EmailAccount" DROP COLUMN "connectionId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "Email" (
    "id" TEXT NOT NULL,
    "emailEngineId" TEXT NOT NULL,
    "uid" INTEGER NOT NULL,
    "emailId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "seen" BOOLEAN NOT NULL DEFAULT false,
    "subject" TEXT NOT NULL,
    "from" JSONB NOT NULL,
    "replyTo" JSONB NOT NULL,
    "to" JSONB NOT NULL,
    "messageId" TEXT NOT NULL,
    "textId" TEXT NOT NULL,
    "emailAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Email_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmailAccount_userId_key" ON "EmailAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EmailAccount_userId_type_key" ON "EmailAccount"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "EmailAccount_userId_email_key" ON "EmailAccount"("userId", "email");

-- AddForeignKey
ALTER TABLE "EmailAccount" ADD CONSTRAINT "EmailAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Email" ADD CONSTRAINT "Email_emailAccountId_fkey" FOREIGN KEY ("emailAccountId") REFERENCES "EmailAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
