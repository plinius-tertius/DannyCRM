-- Set explicit empty search_path on triggers per Supabase security advisor
create or replace function set_updated_at()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create or replace function block_contact_delete_with_deals()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare linked_count int;
begin
  select count(*) into linked_count from public.deals where contact_id = old.id;
  if linked_count > 0 then
    raise exception 'Cannot delete contact: % deal(s) still linked. Reassign or delete the deals first.', linked_count
      using errcode = 'foreign_key_violation';
  end if;
  return old;
end;
$$;
