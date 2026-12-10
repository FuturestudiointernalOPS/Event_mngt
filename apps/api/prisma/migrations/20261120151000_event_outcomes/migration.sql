-- Post-event outcomes (funding, pilots, partnerships, mentorship).
CREATE TYPE "OutcomeKind" AS ENUM ('FUNDING', 'PILOT', 'PARTNERSHIP', 'MENTORSHIP', 'OTHER');

CREATE TABLE "event_outcomes" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "kind" "OutcomeKind" NOT NULL,
    "title" TEXT NOT NULL,
    "profile_id" UUID,
    "introduction_id" UUID,
    "amount_cents" INTEGER,
    "currency" TEXT,
    "notes" TEXT,
    "occurred_on" DATE,
    "recorded_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "event_outcomes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "event_outcomes_amount_check" CHECK ("amount_cents" IS NULL OR "amount_cents" >= 0)
);

CREATE INDEX "event_outcomes_organization_id_event_id_kind_idx" ON "event_outcomes"("organization_id", "event_id", "kind");

ALTER TABLE "event_outcomes" ADD CONSTRAINT "event_outcomes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_outcomes" ADD CONSTRAINT "event_outcomes_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_outcomes" ADD CONSTRAINT "event_outcomes_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "participant_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Existing organisations are entitled to the new capabilities, as new ones will be.
INSERT INTO "organization_capabilities" ("id", "organization_id", "capability_key")
SELECT gen_random_uuid(), o."id", k.key
FROM "organizations" o
CROSS JOIN (VALUES ('outcomes.view'), ('outcomes.manage')) AS k(key)
ON CONFLICT ("organization_id", "capability_key") DO NOTHING;
