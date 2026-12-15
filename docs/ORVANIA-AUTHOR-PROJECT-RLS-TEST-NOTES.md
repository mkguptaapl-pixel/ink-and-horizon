# ORVANIA author project RLS test notes

The migration intentionally grants authors INSERT on descriptive project columns but does not grant INSERT on the UUID primary-key column. The database generates project IDs through the column default.

The disposable RLS test therefore creates a project with only `author_id` and `title`, captures the returned UUID with psql `\\gset`, and uses that generated identifier for the version metadata and object path assertions. This keeps the test aligned with the least-privilege column grants instead of broadening the application grant merely to satisfy a test fixture.

The test remains synthetic PostgreSQL coverage. It does not prove live Supabase Auth, Storage API, or project-specific policy behavior.
