-- Platform user administration permission (platform administrators only).
INSERT INTO "permissions" ("id", "key")
VALUES (gen_random_uuid(), 'platform:users')
ON CONFLICT ("key") DO NOTHING;
