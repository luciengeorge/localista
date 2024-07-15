/*
  Warnings:

  - The values [BOOLEAN] on the enum `CustomFieldDataType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `defaultValue` on the `CustomField` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CustomFieldDataType_new" AS ENUM ('TEXT', 'NUMBER', 'SELECT', 'DATETIME', 'URL', 'EMAIL', 'PHONE', 'MONEY');
ALTER TABLE "CustomField" ALTER COLUMN "datatype" TYPE "CustomFieldDataType_new" USING ("datatype"::text::"CustomFieldDataType_new");
ALTER TYPE "CustomFieldDataType" RENAME TO "CustomFieldDataType_old";
ALTER TYPE "CustomFieldDataType_new" RENAME TO "CustomFieldDataType";
DROP TYPE "CustomFieldDataType_old";
COMMIT;

-- AlterTable
ALTER TABLE "CustomField" DROP COLUMN "defaultValue",
ADD COLUMN     "defaultData" JSONB DEFAULT '{}';
