WITH RankedForms AS (
    SELECT
        id,
        "eventId",
        title,
        ROW_NUMBER() OVER (PARTITION BY "eventId", title ORDER BY "createdAt" ASC) AS row_num
    FROM "MiniGuestForm"
    WHERE title = 'Event Form'
)
DELETE FROM "MiniGuestForm"
WHERE id IN (
    SELECT id FROM RankedForms WHERE row_num > 1
);

ALTER TABLE "MiniGuestForm"
ADD CONSTRAINT unique_event_form UNIQUE ("eventId", title);
