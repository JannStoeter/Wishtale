-- Wishtale: Gastkonten zählen nicht als Konto (141, Jann: „ein neues Konto liegt erst nach abgeschlossener Registrierung vor, das andere ist nur ein potenzieller Nutzer“).
-- Konto = nicht anonym und E-Mail bestätigt (Google bestätigt sofort). Neu: Trichter der Gäste (potenzielle Nutzer › mit Wunsch › Konto).
-- Gäste tragen user_metadata.ghost (auch nach dem Sichern mit Google), Konten aus dem E-Mail-Weg eines Gasts user_metadata.from_ghost.
-- Nur Lese-Funktionen, keine Tabellen. Zurück: Fassungen aus 0011 und 0033 wieder einspielen.

create or replace function public.admin_usage(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz := date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' - make_interval(days => d - 1);
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'days', d,
    'daily', (
      select coalesce(jsonb_agg(row order by row->>'d'), '[]'::jsonb) from (
        select jsonb_build_object(
          'd', to_char(g, 'YYYY-MM-DD'),
          'visitors', (select count(distinct e.visitor) from public.events e where e.name = 'view' and (e.ts at time zone 'Europe/Berlin')::date = g),
          'signups', (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and (u.created_at at time zone 'Europe/Berlin')::date = g),
          'wishes', (select count(*) from public.wishes w where (w.created_at at time zone 'Europe/Berlin')::date = g)
        ) as row
        from generate_series((since at time zone 'Europe/Berlin')::date, (now() at time zone 'Europe/Berlin')::date, interval '1 day') as g
      ) s),
    'funnel', jsonb_build_object(
      'visitors',  (select count(distinct visitor) from public.events where name = 'view' and ts >= since),
      'cta',       (select count(distinct visitor) from public.events where name = 'cta' and ts >= since),
      'start',     (select count(distinct visitor) from public.events where name = 'start' and ts >= since),
      'quick',     (select count(distinct visitor) from public.events where name = 'choice' and label = 'quick' and ts >= since),
      'profile',   (select count(distinct visitor) from public.events where name = 'choice' and label = 'profile' and ts >= since),
      'submit',    (select count(distinct visitor) from public.events where name = 'signup_submit' and ts >= since),
      'accounts',  (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since),
      'with_wish', (select count(distinct p.owner_id) from public.profiles p join auth.users u on u.id = p.owner_id join public.wishes w on w.profile_id = p.id where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since)
    ),
    -- Gäste (141): stilles Gastkonto = potenzieller Nutzer. Konto erst nach abgeschlossener Registrierung (Google oder bestätigte E-Mail).
    'ghosts', jsonb_build_object(
      'potential', (select count(*) from auth.users u where (u.is_anonymous or u.raw_user_meta_data ? 'ghost') and u.created_at >= since),
      'with_wish', (select count(distinct u.id) from auth.users u join public.profiles p on p.owner_id = u.id join public.wishes w on w.profile_id = p.id
        where (u.is_anonymous or u.raw_user_meta_data ? 'ghost') and u.created_at >= since),
      'saved', (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since
        and (u.raw_user_meta_data ? 'ghost' or u.raw_user_meta_data ? 'from_ghost')),
      'open', (select count(*) from auth.users u where u.is_anonymous)
    ),
    'sources', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select coalesce(nullif(utm_source, ''), nullif(ref, ''), 'direkt') as source, count(distinct visitor) as visitors
      from public.events where name = 'view' and ts >= since group by 1 order by 2 desc limit 8) x),
    'campaigns', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select e.utm_campaign as campaign, count(distinct e.visitor) as visitors,
        (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.raw_user_meta_data->'utm'->>'campaign' = e.utm_campaign and u.created_at >= since) as accounts
      from public.events e where e.name = 'view' and e.ts >= since and coalesce(e.utm_campaign, '') <> ''
      group by e.utm_campaign order by 2 desc limit 8) x),
    'account_sources', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select coalesce(nullif(u.raw_user_meta_data->'utm'->>'source', ''), 'direkt oder unbekannt') as source, count(*) as accounts
      from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since group by 1 order by 2 desc limit 8) x),
    'devices', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select coalesce(device, 'unbekannt') as device, count(distinct visitor) as visitors from public.events where name = 'view' and ts >= since group by 1 order by 2 desc) x),
    'countries', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select coalesce(country, '??') as country, count(distinct visitor) as visitors from public.events where name = 'view' and ts >= since group by 1 order by 2 desc limit 6) x),
    'totals', jsonb_build_object(
      'accounts', (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null),
      'accounts_with_wish', (select count(distinct p.owner_id) from public.profiles p join auth.users u on u.id = p.owner_id join public.wishes w on w.profile_id = p.id where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null),
      'wishes', (select count(*) from public.wishes w join public.profiles p on p.id = w.profile_id where p.owner_id is not null and not p.is_demo),
      'wishes_period', (select count(*) from public.wishes where created_at >= since),
      'guest_views', (select count(*) from public.events where name = 'guest_view' and ts >= since),
      'reserved', (select count(*) from public.reservations where created_at >= since),
      'bought', (select count(*) from public.reservations where state = 'bought' and created_at >= since),
      'demo', (select count(distinct visitor) from public.events where name = 'demo' and ts >= since)
    )
  );
end $$;
revoke execute on function public.admin_usage(int) from public, anon, authenticated;
grant execute on function public.admin_usage(int) to authenticated;

create or replace function public.admin_funnel(p_days int default 1, p_source text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 1), 1), 365);
  since timestamptz := date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' - make_interval(days => d - 1);
  src text := nullif(lower(trim(coalesce(p_source, ''))), '');
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return (
    with ev as (
      select e.visitor, e.name, e.label, e.path, e.utm_source, e.ref from public.events e
      where e.ts >= since and e.visitor is not null and e.name in ('view', 'cta', 'start', 'choice', 'signup_submit', 'step')
    ),
    who as (
      select visitor, coalesce(max(nullif(utm_source, '')), max(nullif(ref, '')), 'direkt') as source from ev group by visitor
    ),
    f as (select ev.* from ev join who using (visitor) where src is null or who.source = src)
    select jsonb_build_object(
      'days', d,
      'source', src,
      'steps', jsonb_build_object(
        'landing',       (select count(distinct visitor) from f where name = 'view'),
        'cta',           (select count(distinct visitor) from f where name = 'cta'),
        'start',         (select count(distinct visitor) from f where name = 'start'),
        'name',          (select count(distinct visitor) from f where name = 'step' and label = 'name_ok'),
        'quick',         (select count(distinct visitor) from f where name = 'choice' and label = 'quick'),
        'profile',       (select count(distinct visitor) from f where name = 'choice' and label = 'profile'),
        'register_view', (select count(distinct visitor) from f where name = 'step' and label = 'register_view'),
        'submit',        (select count(distinct visitor) from f where name = 'signup_submit'),
        'google',        (select count(distinct visitor) from f where name = 'step' and label = 'google_up'),
        'sent',          (select count(distinct visitor) from f where name = 'step' and label = 'signup_sent'),
        'ghost',         (select count(distinct visitor) from f where name = 'step' and label = 'ghost_start'),
        'ghost_wish',    (select count(distinct visitor) from f where name = 'step' and label = 'ghost_wish'),
        'save_prompt',   (select count(distinct visitor) from f where name = 'step' and label like 'save_prompt:%'),
        'ghost_saved',   (select count(distinct visitor) from f where name = 'step' and label like 'ghost_saved:%')
      ),
      'errors', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select substr(label, 12) as kind, count(*) as n from f where name = 'step' and label like 'signup_err:%' group by 1 order by 2 desc) x),
      'ctas', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select coalesce(label, 'ohne') as label, count(distinct visitor) as visitors from f where name = 'cta' group by 1 order by 2 desc limit 8) x),
      'accounts', (select count(*) from auth.users u where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since
        and (src is null or coalesce(nullif(lower(u.raw_user_meta_data->'utm'->>'source'), ''), 'direkt') = src)),
      'with_wish', (select count(distinct u.id) from auth.users u join public.profiles p on p.owner_id = u.id join public.wishes w on w.profile_id = p.id
        where not coalesce(u.is_anonymous, false) and u.email_confirmed_at is not null and u.created_at >= since and (src is null or coalesce(nullif(lower(u.raw_user_meta_data->'utm'->>'source'), ''), 'direkt') = src)),
      'sources', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select source, count(*) as visitors from who group by 1 order by 2 desc limit 12) x)
    )
  );
end $$;
revoke execute on function public.admin_funnel(int, text) from public, anon, authenticated;
grant execute on function public.admin_funnel(int, text) to authenticated;
