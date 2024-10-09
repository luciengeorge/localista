/*
  Warnings:

  - Added the required column `templateId` to the `Communication` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Communication" ADD COLUMN "templateId" TEXT;

-- Update existing Communications with the id of the first Template
UPDATE "Communication" c
SET "templateId" = (
    SELECT id
    FROM "Template"
    LIMIT 1
);

-- Make templateId NOT NULL after updating
ALTER TABLE "Communication" ALTER COLUMN "templateId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE CASCADE ON UPDATE CASCADE;
