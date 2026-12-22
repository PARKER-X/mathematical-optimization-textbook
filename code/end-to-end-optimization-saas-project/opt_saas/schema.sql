-- Not run: needs PostgreSQL.
CREATE TABLE organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  plan_tier TEXT NOT NULL DEFAULT 'pro',
  max_concurrent_jobs INTEGER NOT NULL DEFAULT 3 CHECK (max_concurrent_jobs > 0)
);

CREATE TABLE dataset_versions (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id),
  checksum TEXT NOT NULL,
  s3_uri TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, id)
);

CREATE TABLE optimization_jobs (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id),
  dataset_version_id UUID NOT NULL,
  idempotency_key TEXT NOT NULL,
  model_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED')),
  solver_config JSONB NOT NULL,
  result_summary JSONB,
  solve_seconds NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (org_id, dataset_version_id) REFERENCES dataset_versions(org_id, id),
  UNIQUE (org_id, idempotency_key)
);

CREATE INDEX idx_jobs_org_status ON optimization_jobs (org_id, status, created_at DESC);
