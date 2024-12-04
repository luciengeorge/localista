-- CreateTable
CREATE TABLE "GuestView" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CustomFieldToGuestView" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CustomFieldToGuestView_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CustomFieldToGuestView_B_index" ON "_CustomFieldToGuestView"("B");

-- AddForeignKey
ALTER TABLE "GuestView" ADD CONSTRAINT "GuestView_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CustomFieldToGuestView" ADD CONSTRAINT "_CustomFieldToGuestView_A_fkey" FOREIGN KEY ("A") REFERENCES "CustomField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CustomFieldToGuestView" ADD CONSTRAINT "_CustomFieldToGuestView_B_fkey" FOREIGN KEY ("B") REFERENCES "GuestView"("id") ON DELETE CASCADE ON UPDATE CASCADE;
