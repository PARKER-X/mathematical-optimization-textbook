-- Not run: needs a PostgreSQL server. The database itself keeps customers apart.
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs FORCE ROW LEVEL SECURITY;  -- also for the owner of the table

CREATE POLICY only_mine ON jobs
    USING (customer = current_setting('app.customer', true))
    WITH CHECK (customer = current_setting('app.customer', true));

-- The web process, at the start of each request:
BEGIN;
SELECT set_config('app.customer', 'apex', true);  -- true: until COMMIT
SELECT * FROM jobs;                               -- no WHERE, and still only Apex
COMMIT;
