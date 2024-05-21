/*
  Warnings:

  - A unique constraint covering the columns `[customerId,key]` on the table `CustomFields` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "CustomFields_customerId_key_key" ON "CustomFields"("customerId", "key");
