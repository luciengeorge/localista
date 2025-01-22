WITH new_forms AS (
  INSERT INTO "MiniGuestForm" ("id", "eventId", "title", "createdAt", "updatedAt")
  SELECT
    gen_random_uuid(), -- Generates UUID for new form
    "id" as "eventId",
    'Event Form' as "title",
    CURRENT_TIMESTAMP as "createdAt",
    CURRENT_TIMESTAMP as "updatedAt"
  FROM "Event" e
  WHERE NOT EXISTS (
    SELECT 1 FROM "MiniGuestForm" mgf
    WHERE mgf."eventId" = e."id"
  )
  RETURNING "id" as "formId"
),
email_fields AS (
  INSERT INTO "MiniGuestFormField" ("id", "formId", "fieldType", "coreField", "createdAt", "updatedAt")
  SELECT
    gen_random_uuid(),
    "formId",
    'CORE',
    'EMAIL',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  FROM new_forms
),
phone_fields AS (
  INSERT INTO "MiniGuestFormField" ("id", "formId", "fieldType", "coreField", "createdAt", "updatedAt")
  SELECT
    gen_random_uuid(),
    "formId",
    'CORE',
    'PHONE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  FROM new_forms
)
SELECT count(*) FROM new_forms;
