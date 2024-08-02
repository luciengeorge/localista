/*
  Warnings:

  - You are about to drop the column `accountId` on the `Contact` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Contact_accountId_idx";

-- AlterTable
ALTER TABLE "Contact" DROP COLUMN "accountId";
