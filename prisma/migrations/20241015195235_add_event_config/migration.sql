-- CreateTable
CREATE TABLE "EventConfig" (
    "id" TEXT NOT NULL,
    "bgColor" TEXT NOT NULL,
    "accentColor" TEXT NOT NULL,
    "textColor" TEXT NOT NULL,
    "fontSize" TEXT NOT NULL,
    "fontFamily" TEXT NOT NULL,
    "showAttendance" BOOLEAN NOT NULL,
    "eventId" TEXT NOT NULL,

    CONSTRAINT "EventConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventConfig_eventId_key" ON "EventConfig"("eventId");

-- AddForeignKey
ALTER TABLE "EventConfig" ADD CONSTRAINT "EventConfig_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
