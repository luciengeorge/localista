WITH OrderedFields AS (
    SELECT
        id,
        "stepId",
        ROW_NUMBER() OVER (PARTITION BY "stepId" ORDER BY "order" ASC) AS new_order
    FROM "FormField"
)
UPDATE "FormField"
SET "order" = OrderedFields.new_order
FROM OrderedFields
WHERE "FormField".id = OrderedFields.id;
