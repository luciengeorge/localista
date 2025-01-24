-- Remove MiniGuestFormFields with RATING core field
DELETE FROM "MiniGuestFormField" WHERE "coreField" = 'RATING';

-- Remove RATING from ContactCoreField enum
ALTER TYPE "ContactCoreField" RENAME TO "ContactCoreField_old";
CREATE TYPE "ContactCoreField" AS ENUM ('EMAIL', 'FIRST_NAME', 'LAST_NAME', 'BIRTHDATE', 'DESCRIPTION', 'PHONE', 'INSTAGRAM_HANDLE');

-- Update MiniGuestFormField to use new enum
ALTER TABLE "MiniGuestFormField"
ALTER COLUMN "coreField" TYPE "ContactCoreField"
USING ("coreField"::text::"ContactCoreField");

-- Drop rating column from Contact table
ALTER TABLE "Contact" DROP COLUMN "rating";

-- Add rating column to Guest table
ALTER TABLE "Guest" ADD COLUMN "rating" INTEGER;

-- Drop old enum
DROP TYPE "ContactCoreField_old";
