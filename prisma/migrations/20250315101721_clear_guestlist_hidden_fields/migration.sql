UPDATE "Event"
SET "guestlistHiddenFields" = ARRAY[]::TEXT[]
WHERE "guestlistHiddenFields" IS NOT NULL;
