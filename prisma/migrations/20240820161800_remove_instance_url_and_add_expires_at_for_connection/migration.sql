/*
  Warnings:

  - You are about to drop the column `instanceUrl` on the `Connection` table. All the data in the column will be lost.
  - Added the required column `expiresAt` to the `Connection` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Connection" DROP COLUMN "instanceUrl",
ADD COLUMN     "expiresAt" TIMESTAMP(3) NOT NULL;
