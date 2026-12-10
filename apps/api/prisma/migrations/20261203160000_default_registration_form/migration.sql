-- Events that have no registration form yet start with the default questions.
WITH created AS (
  INSERT INTO "registration_forms" ("id", "organization_id", "event_id", "title", "created_at", "updated_at")
  SELECT gen_random_uuid(), e."organization_id", e."id", 'Registration form', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
  FROM "events" e
  WHERE NOT EXISTS (SELECT 1 FROM "registration_forms" f WHERE f."event_id" = e."id")
  RETURNING "id", "organization_id"
)
INSERT INTO "registration_fields"
  ("id", "organization_id", "form_id", "key", "label", "type", "required", "sort_order", "created_at", "updated_at")
SELECT gen_random_uuid(), c."organization_id", c."id", d."key", d."label", d."type"::"RegistrationFieldType", d."required", d."position", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM created c
CROSS JOIN (VALUES
  ('name', 'Name', 'TEXT', true, 1),
  ('country', 'Country', 'TEXT', false, 2),
  ('phone', 'Phone', 'PHONE', false, 3),
  ('email', 'Email', 'EMAIL', true, 4),
  ('address', 'Address', 'TEXT', false, 5)
) AS d("key", "label", "type", "required", "position");
