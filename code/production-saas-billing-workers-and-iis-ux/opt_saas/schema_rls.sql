-- Not run: needs PostgreSQL.
-- Add Stripe customer mapping to the organizations table from schema.sql
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- Enable Postgres Row-Level Security on tenant-scoped tables
ALTER TABLE dataset_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dataset_versions FORCE ROW LEVEL SECURITY;

ALTER TABLE optimization_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE optimization_jobs FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_datasets ON dataset_versions
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
  WITH CHECK (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);

CREATE POLICY tenant_isolation_jobs ON optimization_jobs
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
  WITH CHECK (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);

-- Idempotent compute usage ledger (one billable record per completed job)
CREATE TABLE usage_events (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id),
  job_id UUID NOT NULL UNIQUE REFERENCES optimization_jobs(id),
  solve_seconds NUMERIC(10, 4) NOT NULL CHECK (solve_seconds >= 0),
  peak_memory_mb NUMERIC(10, 2) NOT NULL CHECK (peak_memory_mb >= 0),
  num_vars INTEGER NOT NULL CHECK (num_vars >= 0),
  compute_units INTEGER NOT NULL CHECK (compute_units > 0),
  stripe_meter_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_usage ON usage_events
  USING (org_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);
