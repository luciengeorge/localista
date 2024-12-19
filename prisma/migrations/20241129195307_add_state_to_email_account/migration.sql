-- CreateEnum
CREATE TYPE "EmailAccountState" AS ENUM ('init', 'syncing', 'connecting', 'connected', 'authenticationError', 'connectError', 'unset', 'disconnected');

-- AlterTable
ALTER TABLE "EmailAccount" ADD COLUMN     "state" "EmailAccountState";
