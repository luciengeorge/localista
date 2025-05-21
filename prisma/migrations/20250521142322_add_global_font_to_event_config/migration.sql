-- Create temporary column for title font
ALTER TABLE "EventConfig" ADD COLUMN "tempTitleFont" TEXT;

-- Save existing title font values (correct syntax with quoted column name)
UPDATE "EventConfig" SET "tempTitleFont" = "titleFont";

-- Execute the migration (this is the migration.sql file you shared)
ALTER TABLE "EventConfig" DROP COLUMN "accentFont",
DROP COLUMN "accentFontSize",
DROP COLUMN "textFont",
DROP COLUMN "textFontSize",
DROP COLUMN "titleFont",
DROP COLUMN "titleFontSize",
ADD COLUMN "font" TEXT NOT NULL DEFAULT 'default';

-- Set the new font column using saved title font values
UPDATE "EventConfig" SET "font" = "tempTitleFont" WHERE "tempTitleFont" IS NOT NULL;

-- Remove temporary column
ALTER TABLE "EventConfig" DROP COLUMN "tempTitleFont";
