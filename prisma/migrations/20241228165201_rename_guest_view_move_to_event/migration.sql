/*
  Warnings:

  - You are about to drop the `GuestView` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GuestViewField` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "GuestView" DROP CONSTRAINT "GuestView_clientId_fkey";

-- DropForeignKey
ALTER TABLE "GuestViewField" DROP CONSTRAINT "GuestViewField_customFieldId_fkey";

-- DropForeignKey
ALTER TABLE "GuestViewField" DROP CONSTRAINT "GuestViewField_guestViewId_fkey";

-- DropTable
DROP TABLE "GuestView";

-- DropTable
DROP TABLE "GuestViewField";

-- CreateTable
CREATE TABLE "MiniGuestFormField" (
    "id" TEXT NOT NULL,
    "fieldType" "ViewFieldType" NOT NULL,
    "coreField" "ContactCoreField",
    "customFieldId" TEXT,
    "formId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MiniGuestFormField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MiniGuestForm" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MiniGuestForm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MiniGuestFormField_formId_coreField_key" ON "MiniGuestFormField"("formId", "coreField");

-- CreateIndex
CREATE UNIQUE INDEX "MiniGuestFormField_formId_customFieldId_key" ON "MiniGuestFormField"("formId", "customFieldId");

-- AddForeignKey
ALTER TABLE "MiniGuestFormField" ADD CONSTRAINT "MiniGuestFormField_customFieldId_fkey" FOREIGN KEY ("customFieldId") REFERENCES "CustomField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MiniGuestFormField" ADD CONSTRAINT "MiniGuestFormField_formId_fkey" FOREIGN KEY ("formId") REFERENCES "MiniGuestForm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MiniGuestForm" ADD CONSTRAINT "MiniGuestForm_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
