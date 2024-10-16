-- AlterTable
ALTER TABLE "EventConfig" ADD COLUMN     "btnColor" TEXT NOT NULL DEFAULT '#ea560c';

UPDATE "EventConfig"
SET "btnColor" = '#ea560c'
WHERE "btnColor" IS NULL;
