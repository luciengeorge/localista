-- AlterTable
ALTER TABLE "Email" ADD COLUMN     "bcc" JSONB,
ADD COLUMN     "cc" JSONB,
ALTER COLUMN "subject" DROP NOT NULL;
