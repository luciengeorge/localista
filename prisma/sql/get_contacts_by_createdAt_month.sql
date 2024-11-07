SELECT
  DATE_TRUNC('month', c."createdAt") AS month,
  COUNT(*)::integer AS total
FROM "Contact" c
WHERE c."createdAt" >= DATE_TRUNC('month', NOW() - INTERVAL '1 year')
GROUP BY month
ORDER BY month ASC
