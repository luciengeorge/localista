/*
  Warnings:

  - The values [SMS] on the enum `Channel` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Channel_new" AS ENUM ('WHATSAPP', 'EMAIL', 'TELEGRAM', 'INSTAGRAM');
ALTER TABLE "Contact" ALTER COLUMN "preferredCommunicationChannel" DROP DEFAULT;
ALTER TABLE "Contact" ALTER COLUMN "preferredCommunicationChannel" TYPE "Channel_new" USING ("preferredCommunicationChannel"::text::"Channel_new");
ALTER TABLE "Template" ALTER COLUMN "channel" TYPE "Channel_new" USING ("channel"::text::"Channel_new");
ALTER TYPE "Channel" RENAME TO "Channel_old";
ALTER TYPE "Channel_new" RENAME TO "Channel";
DROP TYPE "Channel_old";
ALTER TABLE "Contact" ALTER COLUMN "preferredCommunicationChannel" SET DEFAULT 'EMAIL';
COMMIT;
