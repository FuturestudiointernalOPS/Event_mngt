-- Publishing, registration and check-in are granted by default, to existing events too.
UPDATE "organizations"
SET "module_keys" = (
  SELECT jsonb_agg(DISTINCT key)
  FROM jsonb_array_elements_text("module_keys"::jsonb || '["publishing","registration","checkin"]'::jsonb) AS key
)
WHERE jsonb_typeof("module_keys"::jsonb) = 'array';

INSERT INTO "event_modules" ("id", "event_id", "module_key", "enabled", "created_at", "updated_at")
SELECT gen_random_uuid(), e."id", m."key", true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "events" e
CROSS JOIN (VALUES ('publishing'), ('registration'), ('checkin')) AS m("key")
ON CONFLICT ("event_id", "module_key") DO UPDATE SET "enabled" = true, "updated_at" = CURRENT_TIMESTAMP;
