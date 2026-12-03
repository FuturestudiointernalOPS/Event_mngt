-- Modules a platform administrator gives an organisation; they apply to all its events.
ALTER TABLE "organizations" ADD COLUMN "module_keys" JSONB;
