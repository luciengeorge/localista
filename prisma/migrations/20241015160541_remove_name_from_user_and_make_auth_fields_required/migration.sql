/*
  Warnings:

  - You are about to drop the column `name` on the `User` table. All the data in the column will be lost.
  - Made the column `numberOfEvents` on table `Client` required. This step will fail if there are existing NULL values in that column.
  - Made the column `teamSize` on table `Client` required. This step will fail if there are existing NULL values in that column.
  - Made the column `usage` on table `Client` required. This step will fail if there are existing NULL values in that column.
  - Made the column `firstName` on table `User` required. This step will fail if there are existing NULL values in that column.
  - Made the column `lastName` on table `User` required. This step will fail if there are existing NULL values in that column.
  - Made the column `role` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- Update the Client table with numberOfEvents to '0'
Update "Client" SET "numberOfEvents" = '1-5' WHERE "numberOfEvents" IS NULL;

-- AlterTable
ALTER TABLE "Client" ALTER COLUMN "numberOfEvents" SET NOT NULL,
ALTER COLUMN "teamSize" SET NOT NULL,
ALTER COLUMN "usage" SET NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "name",
ALTER COLUMN "firstName" SET NOT NULL,
ALTER COLUMN "lastName" SET NOT NULL,
ALTER COLUMN "role" SET NOT NULL;
