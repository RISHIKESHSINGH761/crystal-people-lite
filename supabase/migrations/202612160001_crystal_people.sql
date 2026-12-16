create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  department text not null,
  job_title text not null,
  role text not null check (role in ('manager', 'employee'))
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id),
  manager_id uuid not null references public.profiles(id),
  review_month date not null check (extract(day from review_month) = 1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comments text not null check (char_length(btrim(comments)) between 10 and 1500),
  created_at timestamptz not null default now(),
  constraint one_review_per_employee_month unique(employee_id, review_month)
);

create index reviews_month_idx on public.reviews(review_month desc);

alter table public.profiles enable row level security;
alter table public.reviews enable row level security;

create function public.is_manager() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'manager');
$$;
revoke all on function public.is_manager() from public;
grant execute on function public.is_manager() to authenticated;

revoke all on public.profiles, public.reviews from anon, authenticated;
grant select on public.profiles, public.reviews to authenticated;
grant insert (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comments)
  on public.reviews to authenticated;
grant all on public.profiles, public.reviews to service_role;

create policy profiles_read on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_manager()));

create policy reviews_read on public.reviews for select to authenticated
using (employee_id = (select auth.uid()) or (select public.is_manager()));

create policy reviews_insert on public.reviews for insert to authenticated
with check (
  (select public.is_manager())
  and manager_id = (select auth.uid())
  and review_month <= date_trunc('month', now() at time zone 'Asia/Kolkata')::date
  and exists (select 1 from public.profiles where id = employee_id and role = 'employee')
);

create table public.coach_cache (
  employee_id uuid primary key references public.profiles(id) on delete cascade,
  fingerprint text not null,
  started_at timestamptz not null default now(),
  result jsonb
);
create table public.coach_daily_usage (
  quota_day date primary key,
  requests integer not null
);
alter table public.coach_cache enable row level security;
alter table public.coach_daily_usage enable row level security;
revoke all on public.coach_cache, public.coach_daily_usage from anon, authenticated;
grant all on public.coach_cache, public.coach_daily_usage to service_role;

create function public.reserve_coach_request(subject uuid, input_hash text, daily_limit integer)
returns table (state text, previous_result jsonb, reservation timestamptz)
language plpgsql set search_path = '' as $$
declare
  entry public.coach_cache%rowtype;
  today date := timezone('UTC', now())::date;
  stamp timestamptz := clock_timestamp();
begin
  perform pg_advisory_xact_lock(503104);
  select * into entry from public.coach_cache where employee_id = subject;
  if entry.fingerprint = input_hash and entry.result is not null then
    return query select 'cached'::text, entry.result, entry.started_at;
    return;
  end if;
  if entry.result is null and entry.started_at > stamp - interval '40 seconds' then
    return query select 'busy'::text, null::jsonb, null::timestamptz;
    return;
  end if;
  if coalesce((select requests from public.coach_daily_usage where quota_day = today), 0) >= daily_limit then
    return query select 'quota'::text, null::jsonb, null::timestamptz;
    return;
  end if;
  insert into public.coach_daily_usage values (today, 1)
    on conflict (quota_day) do update set requests = public.coach_daily_usage.requests + 1;
  insert into public.coach_cache values (subject, input_hash, stamp, null)
    on conflict (employee_id) do update
    set fingerprint = excluded.fingerprint, started_at = excluded.started_at, result = null;
  return query select 'reserved'::text, null::jsonb, stamp;
end;
$$;
revoke all on function public.reserve_coach_request(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.reserve_coach_request(uuid, text, integer) to service_role;
