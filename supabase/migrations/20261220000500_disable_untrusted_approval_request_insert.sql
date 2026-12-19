-- Disable browser-authenticated approval creation until a trusted canonicalization boundary exists.
-- The caller-JWT Agent Office API cannot prove that a browser did not bypass strict
-- raw-byte parsing and digest computation by calling PostgREST directly.
-- Existing approval rows remain readable/decidable under the existing Owner workflow;
-- only new direct authenticated INSERTs are disabled.
begin;

drop policy if exists "Agent Office L3 requests approval"
  on public.agent_office_approval_requests;

revoke insert on table public.agent_office_approval_requests
  from public, anon, authenticated;

commit;
