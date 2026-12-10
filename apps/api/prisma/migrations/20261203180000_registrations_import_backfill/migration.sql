-- Every organisation entitled to approve registrations may import them. Written in the
-- form the capability registry spec reads.
INSERT INTO "organization_capabilities" ("id", "organization_id", "capability_key", "created_at")
SELECT gen_random_uuid(), source."organization_id", added."key", CURRENT_TIMESTAMP
FROM "organization_capabilities" source
CROSS JOIN (VALUES ('registrations.import')) AS added("key")
WHERE source."capability_key" = 'registrations.approve'
ON CONFLICT ("organization_id", "capability_key") DO NOTHING;
