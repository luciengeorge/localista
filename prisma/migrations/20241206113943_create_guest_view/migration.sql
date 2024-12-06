-- CreateEnum
CREATE TYPE "ViewFieldType" AS ENUM ('CORE', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ContactCoreField" AS ENUM ('EMAIL', 'FIRST_NAME', 'LAST_NAME', 'BIRTHDATE', 'DESCRIPTION', 'PHONE', 'INSTAGRAM_HANDLE');

-- CreateTable
CREATE TABLE "GuestViewField" (
    "id" TEXT NOT NULL,
    "fieldType" "ViewFieldType" NOT NULL,
    "coreField" "ContactCoreField",
    "customFieldId" TEXT,
    "guestViewId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestViewField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestView" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuestView_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestViewField_guestViewId_coreField_key" ON "GuestViewField"("guestViewId", "coreField");

-- CreateIndex
CREATE UNIQUE INDEX "GuestViewField_guestViewId_customFieldId_key" ON "GuestViewField"("guestViewId", "customFieldId");

-- AddForeignKey
ALTER TABLE "GuestViewField" ADD CONSTRAINT "GuestViewField_customFieldId_fkey" FOREIGN KEY ("customFieldId") REFERENCES "CustomField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestViewField" ADD CONSTRAINT "GuestViewField_guestViewId_fkey" FOREIGN KEY ("guestViewId") REFERENCES "GuestView"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestView" ADD CONSTRAINT "GuestView_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
