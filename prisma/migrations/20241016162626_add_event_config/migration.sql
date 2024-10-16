-- CreateTable
CREATE TABLE "EventConfig" (
    "id" TEXT NOT NULL,
    "titleColor" TEXT NOT NULL,
    "titleFont" TEXT NOT NULL,
    "titleFontSize" TEXT NOT NULL,
    "accentColor" TEXT NOT NULL,
    "accentFont" TEXT NOT NULL,
    "accentFontSize" TEXT NOT NULL,
    "textColor" TEXT NOT NULL,
    "textFont" TEXT NOT NULL,
    "textFontSize" TEXT NOT NULL,
    "btnColor" TEXT NOT NULL,
    "bgColor" TEXT NOT NULL,
    "showAttendance" BOOLEAN NOT NULL,
    "eventId" TEXT NOT NULL,

    CONSTRAINT "EventConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventConfig_eventId_key" ON "EventConfig"("eventId");

-- AddForeignKey
ALTER TABLE "EventConfig" ADD CONSTRAINT "EventConfig_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
