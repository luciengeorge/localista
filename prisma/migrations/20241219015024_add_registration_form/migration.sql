-- CreateEnum
CREATE TYPE "FieldType" AS ENUM ('CONTACT', 'CONTACTCUSTOM', 'RSVP');

-- CreateTable
CREATE TABLE "RegistrationForm" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "isInitial" BOOLEAN NOT NULL DEFAULT true,
    "redirectTo" TEXT,
    "submitButtonText" TEXT,

    CONSTRAINT "RegistrationForm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormStep" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT,
    "subTitle" TEXT,

    CONSTRAINT "FormStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormField" (
    "id" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "type" "FieldType" NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "base" BOOLEAN NOT NULL DEFAULT false,
    "labelHidden" BOOLEAN NOT NULL DEFAULT false,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "placeholder" TEXT,

    CONSTRAINT "FormField_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RegistrationForm_eventId_key" ON "RegistrationForm"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "FormField_stepId_order_key" ON "FormField"("stepId", "order");

-- AddForeignKey
ALTER TABLE "RegistrationForm" ADD CONSTRAINT "RegistrationForm_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormStep" ADD CONSTRAINT "FormStep_formId_fkey" FOREIGN KEY ("formId") REFERENCES "RegistrationForm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormField" ADD CONSTRAINT "FormField_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "FormStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Insert Registration Forms for All Existing Events
DO $$
DECLARE
    event RECORD;
    formId TEXT;
    stepId TEXT;
BEGIN
    -- Loop through all existing events
    FOR event IN SELECT id FROM "Event" LOOP
        -- Create a RegistrationForm for the event
        INSERT INTO "RegistrationForm" ("id", "eventId", "isInitial")
        VALUES (gen_random_uuid(), event.id, TRUE)
        RETURNING "id" INTO formId;

        -- Create a single FormStep for the RegistrationForm
        INSERT INTO "FormStep" ("id", "formId", "number", "title")
        VALUES (gen_random_uuid(), formId, 1, 'Are you going?')
        RETURNING "id" INTO stepId;

        -- Insert predefined FormFields for the FormStep
        INSERT INTO "FormField" ("id", "stepId", "order", "type", "name", "label", "base", "required")
        VALUES
            (gen_random_uuid(), stepId, 1, 'CONTACT', 'email', 'Email', TRUE, TRUE),
            (gen_random_uuid(), stepId, 2, 'CONTACT', 'firstName', 'First Name', TRUE, TRUE),
            (gen_random_uuid(), stepId, 3, 'CONTACT', 'lastName', 'Last Name', TRUE, TRUE),
            (gen_random_uuid(), stepId, 4, 'RSVP', 'rsvp', 'RSVP', TRUE, TRUE);
    END LOOP;
END $$;
