/*
  Warnings:

  - A unique constraint covering the columns `[emailAccountId,emailEngineId]` on the table `Email` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Email_emailAccountId_emailEngineId_key" ON "Email"("emailAccountId", "emailEngineId");
