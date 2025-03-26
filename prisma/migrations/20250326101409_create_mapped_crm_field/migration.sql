-- CreateTable
CREATE TABLE "MappedCrmField" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "provider" "CrmProvider" NOT NULL,
    "unifiedObjectType" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "fromValue" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "toValue" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MappedCrmField_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MappedCrmField_provider_from_to_key" ON "MappedCrmField"("provider", "from", "to");

-- AddForeignKey
ALTER TABLE "MappedCrmField" ADD CONSTRAINT "MappedCrmField_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
