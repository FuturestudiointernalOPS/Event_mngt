-- Organisations already entitled to approve registrations may also import them.
INSERT INTO "organization_capabilities" ("id", "organization_id", "capability_key", "created_at")
SELECT gen_random_uuid(), "organization_id", 'registrations.import', CURRENT_TIMESTAMP
FROM "organization_capabilities"
WHERE "capability_key" = 'registrations.approve'
ON CONFLICT ("organization_id", "capability_key") DO NOTHING;
