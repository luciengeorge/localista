SELECT
  DATE_TRUNC('month', ec."checkedInAt") AS month,
  COUNT(*)::integer AS total
FROM "EventCheckIn" ec
JOIN "Event" e ON e."id" = ec."eventId"
WHERE e."startDate" >= DATE_TRUNC('month', NOW() - INTERVAL '1 year')
GROUP BY month
ORDER BY month ASC
