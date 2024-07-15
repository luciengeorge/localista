/*
  Warnings:

  - You are about to drop the column `value` on the `ContactCustomField` table. All the data in the column will be lost.
  - Changed the type of `datatype` on the `CustomField` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "CustomFieldDataType" AS ENUM ('TEXT', 'NUMBER', 'BOOLEAN', 'DATETIME', 'URL', 'EMAIL', 'PHONE', 'MONEY');

-- AlterTable
ALTER TABLE "ContactCustomField" DROP COLUMN "value",
ADD COLUMN     "data" JSONB DEFAULT '{}';

-- AlterTable
ALTER TABLE "CustomField" ADD COLUMN     "defaultValue" TEXT,
DROP COLUMN "datatype",
ADD COLUMN     "datatype" "CustomFieldDataType" NOT NULL;
