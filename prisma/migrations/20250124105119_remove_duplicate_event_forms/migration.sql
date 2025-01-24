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
