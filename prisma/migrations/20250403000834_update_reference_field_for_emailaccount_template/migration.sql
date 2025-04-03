-- DropForeignKey
ALTER TABLE "Template" DROP CONSTRAINT "Template_emailAccountId_fkey";

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_emailAccountId_fkey" FOREIGN KEY ("emailAccountId") REFERENCES "EmailAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
