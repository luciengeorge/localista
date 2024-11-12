-- @param {String} $1:clientId
SELECT
  DATE_TRUNC('month', ec."checkedInAt") AS month,
  ec."guestId" AS guestId,
  ec."eventId" AS eventId,
  COUNT(DISTINCT ROW(ec."guestId", ec."eventId"))::integer AS total,
  '#EA570C' as fill
FROM "EventCheckIn" ec
JOIN "Event" e ON e."id" = ec."eventId"
WHERE e."clientId" = $1
AND e."startDate" >= DATE_TRUNC('month', NOW() - INTERVAL '1 year')
GROUP BY month, eventId, guestId
ORDER BY month ASC
