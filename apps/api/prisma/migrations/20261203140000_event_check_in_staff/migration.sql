-- Check-in agents are added event by event.
ALTER TABLE "invitations" ADD COLUMN "event_id" UUID;
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "event_staff" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "event_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_staff_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "event_staff_event_id_member_id_key" ON "event_staff"("event_id", "member_id");
CREATE INDEX "event_staff_organization_id_member_id_idx" ON "event_staff"("organization_id", "member_id");
ALTER TABLE "event_staff" ADD CONSTRAINT "event_staff_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_staff" ADD CONSTRAINT "event_staff_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_staff" ADD CONSTRAINT "event_staff_member_id_fkey"
  FOREIGN KEY ("member_id") REFERENCES "organization_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Scanning does not need the participant records.
DELETE FROM "role_permissions"
WHERE "role_id" IN (SELECT "id" FROM "organization_roles" WHERE "key" = 'checkin_staff' AND "is_system")
  AND "permission_id" IN (SELECT "id" FROM "permissions" WHERE "key" = 'participant:read');
