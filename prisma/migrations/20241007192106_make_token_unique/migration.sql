/*
  Warnings:

  - A unique constraint covering the columns `[token]` on the table `Guest` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Guest_token_key" ON "Guest"("token");
