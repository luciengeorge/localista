-- AlterTable
ALTER TABLE "Verification" ADD COLUMN     "clientId" TEXT;

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
