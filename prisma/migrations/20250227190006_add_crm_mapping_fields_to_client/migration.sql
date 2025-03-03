-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "preferences" JSONB DEFAULT '{ "syncCrm": false }';

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "crmModule" TEXT;
