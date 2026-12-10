-- Badge design chosen by the organiser, and the visits of an event's public pages.
ALTER TABLE "events" ADD COLUMN "badge_design" JSONB;

CREATE TABLE "event_visits" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "visitor_id" UUID NOT NULL,
    "registration_id" UUID,
    "page" TEXT NOT NULL,
    "visits" INTEGER NOT NULL DEFAULT 1,
    "first_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_visits_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "event_visits_event_id_visitor_id_key" ON "event_visits"("event_id", "visitor_id");
CREATE INDEX "event_visits_organization_id_event_id_last_seen_at_idx" ON "event_visits"("organization_id", "event_id", "last_seen_at");

ALTER TABLE "event_visits" ADD CONSTRAINT "event_visits_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_visits" ADD CONSTRAINT "event_visits_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_visits" ADD CONSTRAINT "event_visits_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
