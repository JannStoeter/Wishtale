-- Wishtale: E-Mail vor der Wunschliste (145, Jann). Gastkonten tragen die Adresse in user_metadata.contact ({email, at}).
-- Nur eine Lese-Funktion für Admins, keine Tabelle. Die Adressen verschwinden mit dem Gastkonto (Cron nach 30 Tagen) oder gehen ins gesicherte Konto über.
-- Zurück: drop function public.admin_guest_contacts(int);

create or replace function public.admin_guest_contacts(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz := now() - make_interval(days => d);
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return (
    select coalesce(jsonb_agg(row order by row->>'at' desc), '[]'::jsonb) from (
      select jsonb_build_object(
        'email', u.raw_user_meta_data->'contact'->>'email',
        'at', coalesce(u.raw_user_meta_data->'contact'->>'at', u.created_at::text),
        'saved', not coalesce(u.is_anonymous, false),
        'wishes', (select count(*) from public.profiles p join public.wishes w on w.profile_id = p.id where p.owner_id = u.id and w.status in ('offen', 'plan'))
      ) as row
      from auth.users u
      where u.raw_user_meta_data ? 'contact' and u.created_at >= since
      limit 500
    ) s
  );
end $$;
revoke execute on function public.admin_guest_contacts(int) from public, anon, authenticated;
grant execute on function public.admin_guest_contacts(int) to authenticated;
