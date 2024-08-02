/*
  Warnings:

  - You are about to drop the `Account` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `AccountCustomField` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Account" DROP CONSTRAINT "Account_clientId_fkey";

-- DropForeignKey
ALTER TABLE "AccountCustomField" DROP CONSTRAINT "AccountCustomField_accountId_fkey";

-- DropForeignKey
ALTER TABLE "AccountCustomField" DROP CONSTRAINT "AccountCustomField_customFieldId_fkey";

-- DropForeignKey
ALTER TABLE "Address" DROP CONSTRAINT "Address_accountId_fkey";

-- DropForeignKey
ALTER TABLE "Contact" DROP CONSTRAINT "Contact_accountId_fkey";

-- DropTable
DROP TABLE "Account";

-- DropTable
DROP TABLE "AccountCustomField";
