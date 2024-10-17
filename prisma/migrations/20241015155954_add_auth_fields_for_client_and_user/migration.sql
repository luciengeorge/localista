-- CreateEnum
CREATE TYPE "Usage" AS ENUM ('PERSONAL', 'TEAM');

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "numberOfEvents" TEXT,
ADD COLUMN     "teamSize" TEXT,
ADD COLUMN     "usage" "Usage";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "role" TEXT;

-- Update the Client table with teamSize to "1-3" and usage to "PERSONAL"
UPDATE "Client" SET "teamSize" = '1-3', "usage" = 'PERSONAL';

-- Update the User table with role to 'founder' and 'firstName' and 'lastName' to the splitted name of the user. If the user has only one name, set the firstName to the name and lastName to ''
UPDATE "User" SET "role" = 'founder', "firstName" = split_part("name", ' ', 1), "lastName" = CASE WHEN split_part("name", ' ', 2) IS NULL THEN '' ELSE split_part("name", ' ', 2) END;
