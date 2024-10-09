/*
  Warnings:

  - Made the column `firstName` on table `Contact` required. This step will fail if there are existing NULL values in that column.
  - Made the column `lastName` on table `Contact` required. This step will fail if there are existing NULL values in that column.
  - Made the column `email` on table `Contact` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Contact" ALTER COLUMN "firstName" SET NOT NULL,
ALTER COLUMN "lastName" SET NOT NULL,
ALTER COLUMN "email" SET NOT NULL;
