-- CreateTable
CREATE TABLE "EventLogo" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "cloudflareId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL,
    "requiredSignedURLs" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventLogo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventLogoVariant" (
    "id" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventLogoVariant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventLogo_eventId_key" ON "EventLogo"("eventId");

-- AddForeignKey
ALTER TABLE "EventLogo" ADD CONSTRAINT "EventLogo_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventLogoVariant" ADD CONSTRAINT "EventLogoVariant_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "EventLogo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
