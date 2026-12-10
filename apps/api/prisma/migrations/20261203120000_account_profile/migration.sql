-- What a person says about themselves on the platform.
ALTER TABLE "users"
  ADD COLUMN "company_name" TEXT,
  ADD COLUMN "job_title" TEXT,
  ADD COLUMN "sector" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "country" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "bio" TEXT,
  ADD COLUMN "website_url" TEXT,
  ADD COLUMN "goal" TEXT,
  ADD COLUMN "profile_completed_at" TIMESTAMP(3);

-- The questions are for newcomers: accounts that already exist are not stopped.
UPDATE "users" SET "profile_completed_at" = CURRENT_TIMESTAMP;
