-- AlterTable
ALTER TABLE "Customer" ALTER COLUMN "type" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CustomFields" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomFields_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "CustomFields" ADD CONSTRAINT "CustomFields_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
