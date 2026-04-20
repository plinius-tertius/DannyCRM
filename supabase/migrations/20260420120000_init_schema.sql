-- DannyCRM v1 schema
-- Tables: profiles, contacts, deals, notes, deal_activity
-- RLS: reps CRUD their own records, managers SELECT all

-- Roles enum
create type user_role as enum ('rep', 'manager');

-- Deal stage enum
create type deal_stage as enum ('new', 'qualified', 'won', 'lost');

-- ============================================================
-- profiles: 1-to-1 with auth.users
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role user_role not null default 'rep',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile when a new auth user is inserted
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- contacts
-- ============================================================
create table contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  company text,
  job_title text,
  owner_id uuid not null references profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contacts_owner_id_idx on contacts(owner_id);
create index contacts_full_name_idx on contacts(full_name);
create index contacts_email_idx on contacts(email);
create index contacts_company_idx on contacts(company);

-- ============================================================
-- deals
-- ============================================================
create table deals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_id uuid not null references contacts(id) on delete restrict,
  amount numeric(14, 2),
  stage deal_stage not null default 'new',
  expected_close_date date,
  owner_id uuid not null references profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stage_changed_at timestamptz not null default now()
);

create index deals_owner_id_idx on deals(owner_id);
create index deals_contact_id_idx on deals(contact_id);
create index deals_stage_idx on deals(stage);

-- ============================================================
-- notes (parent = exactly one of contact_id or deal_id)
-- ============================================================
create table notes (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  author_id uuid not null references profiles(id) on delete restrict,
  contact_id uuid references contacts(id) on delete cascade,
  deal_id uuid references deals(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_one_parent check (
    (contact_id is not null)::int + (deal_id is not null)::int = 1
  )
);

create index notes_contact_id_idx on notes(contact_id);
create index notes_deal_id_idx on notes(deal_id);
create index notes_author_id_idx on notes(author_id);

-- ============================================================
-- deal_activity (immutable audit log)
-- ============================================================
create table deal_activity (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  actor_id uuid not null references profiles(id) on delete restrict,
  kind text not null,
  field_name text,
  from_value text,
  to_value text,
  created_at timestamptz not null default now()
);

create index deal_activity_deal_id_idx on deal_activity(deal_id);
create index deal_activity_created_at_idx on deal_activity(created_at desc);

-- ============================================================
-- Triggers
-- ============================================================

-- updated_at maintenance
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger contacts_set_updated_at before update on contacts
  for each row execute function set_updated_at();
create trigger deals_set_updated_at before update on deals
  for each row execute function set_updated_at();
create trigger notes_set_updated_at before update on notes
  for each row execute function set_updated_at();
create trigger profiles_set_updated_at before update on profiles
  for each row execute function set_updated_at();

-- Block contact delete if linked deals exist (PRD Q1)
create or replace function block_contact_delete_with_deals()
returns trigger
language plpgsql
as $$
declare
  linked_count int;
begin
  select count(*) into linked_count from deals where contact_id = old.id;
  if linked_count > 0 then
    raise exception 'Cannot delete contact: % deal(s) still linked. Reassign or delete the deals first.', linked_count
      using errcode = 'foreign_key_violation';
  end if;
  return old;
end;
$$;

create trigger contacts_block_delete_with_deals
  before delete on contacts
  for each row execute function block_contact_delete_with_deals();

-- Track stage changes on deals (and field edits for activity log per PRD Q4)
create or replace function log_deal_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid;
begin
  actor := auth.uid();

  if tg_op = 'UPDATE' then
    if new.stage is distinct from old.stage then
      new.stage_changed_at := now();
      insert into deal_activity (deal_id, actor_id, kind, field_name, from_value, to_value)
      values (new.id, actor, 'stage_change', 'stage', old.stage::text, new.stage::text);
    end if;

    if new.amount is distinct from old.amount then
      insert into deal_activity (deal_id, actor_id, kind, field_name, from_value, to_value)
      values (new.id, actor, 'edit', 'amount', old.amount::text, new.amount::text);
    end if;

    if new.expected_close_date is distinct from old.expected_close_date then
      insert into deal_activity (deal_id, actor_id, kind, field_name, from_value, to_value)
      values (new.id, actor, 'edit', 'expected_close_date', old.expected_close_date::text, new.expected_close_date::text);
    end if;

    if new.name is distinct from old.name then
      insert into deal_activity (deal_id, actor_id, kind, field_name, from_value, to_value)
      values (new.id, actor, 'edit', 'name', old.name, new.name);
    end if;

    if new.contact_id is distinct from old.contact_id then
      insert into deal_activity (deal_id, actor_id, kind, field_name, from_value, to_value)
      values (new.id, actor, 'edit', 'contact_id', old.contact_id::text, new.contact_id::text);
    end if;
  elsif tg_op = 'INSERT' then
    insert into deal_activity (deal_id, actor_id, kind, field_name, to_value)
    values (new.id, actor, 'created', null, new.stage::text);
  end if;

  return new;
end;
$$;

create trigger deals_log_changes
  before insert or update on deals
  for each row execute function log_deal_changes();

-- ============================================================
-- RLS policies
-- ============================================================

alter table profiles enable row level security;
alter table contacts enable row level security;
alter table deals enable row level security;
alter table notes enable row level security;
alter table deal_activity enable row level security;

-- Helper: is current user a manager?
create or replace function is_manager()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'manager'
  );
$$;

-- profiles: any authenticated user can read (needed to show owner/author names),
-- but only own row writable. Role changes happen out-of-band.
create policy profiles_select on profiles
  for select to authenticated using (true);
create policy profiles_update_own on profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- contacts: rep CRUD own, manager SELECT all
create policy contacts_select on contacts
  for select to authenticated using (owner_id = auth.uid() or is_manager());
create policy contacts_insert on contacts
  for insert to authenticated with check (owner_id = auth.uid());
create policy contacts_update_own on contacts
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy contacts_delete_own on contacts
  for delete to authenticated using (owner_id = auth.uid());

-- deals: rep CRUD own, manager SELECT all
create policy deals_select on deals
  for select to authenticated using (owner_id = auth.uid() or is_manager());
create policy deals_insert on deals
  for insert to authenticated with check (owner_id = auth.uid());
create policy deals_update_own on deals
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy deals_delete_own on deals
  for delete to authenticated using (owner_id = auth.uid());

-- notes: author CRUD own, manager SELECT all
create policy notes_select on notes
  for select to authenticated using (author_id = auth.uid() or is_manager());
create policy notes_insert on notes
  for insert to authenticated with check (author_id = auth.uid());
create policy notes_update_own on notes
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy notes_delete_own on notes
  for delete to authenticated using (author_id = auth.uid());

-- deal_activity: read for owners + managers, no direct writes (trigger-only)
create policy deal_activity_select on deal_activity
  for select to authenticated using (
    is_manager() or
    exists (select 1 from deals where deals.id = deal_activity.deal_id and deals.owner_id = auth.uid())
  );
