-- ORVANIA seven-day Agent performance summary derived from verified execution history.
-- No Agent-supplied metrics are accepted; the view inherits underlying RLS.

begin;

create index if not exists agent_office_executions_agent_started_idx
  on public.agent_office_executions(agent_id,started_at desc);

create or replace view public.agent_office_performance_summary
with (security_invoker=true)
as
select
  a.id as agent_id,
  a.agent_key,
  a.display_name,
  a.department_id,
  count(e.id)::integer as execution_count_7d,
  (count(e.id) filter (where e.status='succeeded'))::integer as success_count_7d,
  (count(e.id) filter (where e.status='failed'))::integer as failure_count_7d,
  round(
    100.0 * (count(e.id) filter (where e.status='succeeded'))
    / nullif((count(e.id) filter (where e.status in ('succeeded','failed'))),0),
    1
  ) as success_rate_percent,
  round(
    avg(extract(epoch from (e.finished_at-e.started_at)))
      filter (where e.started_at is not null and e.finished_at is not null),
    1
  ) as average_duration_seconds,
  max(coalesce(e.finished_at,e.started_at)) as last_execution_at
from public.agent_office_agents a
left join public.agent_office_executions e
  on e.agent_id=a.id and e.started_at>=pg_catalog.now()-interval '7 days'
where public.agent_office_has_access(a.department_id,1)
group by a.id,a.agent_key,a.display_name,a.department_id;

revoke all on public.agent_office_performance_summary from public,anon;
grant select on public.agent_office_performance_summary to authenticated;

commit;
