-- @param {String} $1:clientId
SELECT
	g."rsvp" as rsvp,
	COUNT(*)::integer AS count,
  CASE
    WHEN g."rsvp" = 'NO' THEN '#ef4444'
    WHEN g."rsvp" = 'YES' THEN '#34d399'
    WHEN g."rsvp" = 'MAYBE' THEN '#DCDCDC'
    ELSE '#9ca3af'
  END AS fill
FROM
	"Guest" g
JOIN "Event" e ON e."id" = g."eventId"
WHERE e."clientId" = $1
AND g."rsvp" <> 'PENDING'
AND e."cancelledAt" IS NULL
GROUP BY
	rsvp;
