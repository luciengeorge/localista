/*
  Warnings:

  - You are about to drop the column `type` on the `CustomField` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "CustomField" DROP COLUMN "type";

-- DropEnum
DROP TYPE "CustomFieldType";
