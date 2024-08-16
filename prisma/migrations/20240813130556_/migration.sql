/*
  Warnings:

  - The `rsvp` column on the `Guest` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "Rsvp" AS ENUM ('YES', 'NO', 'MAYBE', 'PENDING');

-- AlterTable
ALTER TABLE "Guest" DROP COLUMN "rsvp",
ADD COLUMN     "rsvp" "Rsvp" NOT NULL DEFAULT 'PENDING';

-- DropEnum
DROP TYPE "RSVP";
