-- DropForeignKey
ALTER TABLE "Client" DROP CONSTRAINT "Client_defaultEmailAccountId_fkey";

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_defaultEmailAccountId_fkey" FOREIGN KEY ("defaultEmailAccountId") REFERENCES "EmailAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
