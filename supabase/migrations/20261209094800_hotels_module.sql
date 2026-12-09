-- ============================================================================
-- AadiYatra: Hotel Listings, Owner Portal, Approval Workflow & 3 Manali Hotels
-- Migration: 20261209094800_hotels_module.sql
-- Run in Supabase: SQL Editor -> New query -> paste -> Run (or `supabase db push`).
-- Safe to re-run (uses IF NOT EXISTS, DROP POLICY IF EXISTS, ON CONFLICT).
-- Existing aadi_* tables (aadi_config, aadi_users, aadi_cab_bookings,
-- aadi_notifications, aadi_package_inquiries) are NOT modified or dropped.
-- Review the ASSUMPTIONS at the bottom before treating rates as final.
-- ============================================================================

-- =====================================================================
-- 0. Helpers
-- =====================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- 1. Profiles and roles (role can NOT be edited by users)
-- =====================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'hotel_owner', 'admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- FIRST ADMIN (run once, with YOUR email, after you have signed up in Supabase Auth):
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

-- =====================================================================
-- 2. Hotels
-- =====================================================================
create table if not exists public.hotels (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  destination text not null,                 -- 'manali', 'shimla', ...
  area text,                                 -- 'Nehru Kund', 'Rohtang Road'
  address text,
  location_note text,                        -- e.g. 'approx. 12 km' (say FROM where once confirmed)
  star_claim text,                           -- what the hotel says ('3 Star'). NOT shown publicly unless star_verified
  star_verified boolean not null default false,
  property_type text not null default 'hotel' check (property_type in ('hotel', 'homestay', 'resort', 'camp')),
  meal_plan_label text,                      -- original wording from the hotel
  meal_plans text[] not null default '{}',   -- normalised: breakfast, dinner, breakfast_or_dinner, lunch
  meal_timings jsonb,
  amenities text[] not null default '{}',    -- only things CONFIRMED to exist
  notes text[] not null default '{}',        -- honest notes shown to customers
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'approved', 'rejected', 'suspended')),
  review_note text,                          -- INTERNAL (why rejected / what to fix). Never public.
  pending_changes jsonb,                     -- owner edits to an approved hotel wait here for admin
  verified_by_team boolean not null default false,
  verified_on date,
  source text not null default 'admin' check (source in ('admin', 'owner')),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hotels_dest_status_idx on public.hotels (destination, status);

drop trigger if exists hotels_updated on public.hotels;
create trigger hotels_updated
  before update on public.hotels
  for each row execute function public.set_updated_at();

-- Who may manage a hotel (owner and their staff). Admin links them.
create table if not exists public.hotel_members (
  hotel_id uuid references public.hotels(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  primary key (hotel_id, user_id)
);

create or replace function public.owns_hotel(h uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.hotel_members where hotel_id = h and user_id = auth.uid()
  );
$$;

-- Private contact and legal details (never in public views)
create table if not exists public.hotels_private (
  hotel_id uuid primary key references public.hotels(id) on delete cascade,
  owner_name text,
  owner_phone text,
  owner_whatsapp text,
  owner_email text,
  gst_no text,
  registration_no text,                      -- homestay / hotel registration certificate number
  documents jsonb,                           -- paths in a PRIVATE storage bucket
  notes_internal text
);

-- Rates (per person). Supplier rates are NOT public: only admin, that hotel's owner, and server code (service role).
create table if not exists public.hotel_rates (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  occupancy_label text not null,             -- '1 Room - 2 Persons'
  rooms int not null default 1,
  persons int not null check (persons > 0),
  rate_per_person numeric(10, 2) not null check (rate_per_person > 0),
  basis text not null default 'per_person_per_night',
  basis_confirmed boolean not null default false,   -- ASSUMPTION flag, see bottom of file
  includes_tax boolean,                      -- null = unknown
  season text not null default 'standard',   -- standard / peak / off
  valid_from date,
  valid_to date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hotel_rates_unique unique (hotel_id, rooms, persons, season)
);

drop trigger if exists hotel_rates_updated on public.hotel_rates;
create trigger hotel_rates_updated
  before update on public.hotel_rates
  for each row execute function public.set_updated_at();

-- Owner price-change requests (history + approval). Bookings must SNAPSHOT the rate at quote time.
create table if not exists public.hotel_rate_changes (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  rate_id uuid references public.hotel_rates(id) on delete cascade,
  old_rate numeric(10, 2),
  new_rate numeric(10, 2) not null check (new_rate > 0),
  reason text,
  requested_by uuid default auth.uid() references auth.users(id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.hotel_images (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  storage_path text not null,
  category text not null default 'room'
    check (category in ('exterior', 'room', 'bathroom', 'view', 'common', 'food', 'road')),
  caption text,
  alt_text text,
  source text not null default 'hotel-provided' check (source in ('aadiyatra-team', 'hotel-provided', 'demo')),
  taken_on date,
  sort_order int not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists hotel_images_hotel_status_idx
  on public.hotel_images (hotel_id, status, sort_order);

-- A booking asks a hotel for rooms. Created ONLY by server code (service role).
create table if not exists public.hotel_booking_requests (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id),
  booking_ref text,                          -- link to your bookings/enquiries table
  check_in date not null,
  check_out date not null,
  rooms int not null check (rooms > 0),
  adults int not null check (adults > 0),
  children int not null default 0 check (children >= 0),
  guest_first_name text,                     -- minimum data. No phone until booking is confirmed.
  meal_plan text,
  quoted_rate jsonb,                         -- snapshot of the rate used
  status text not null default 'sent'
    check (status in ('sent', 'accepted', 'declined', 'expired', 'confirmed', 'cancelled')),
  respond_by timestamptz,
  responded_at timestamptz,
  owner_note text,
  created_at timestamptz not null default now(),
  check (check_out > check_in)
);

-- Enforce idempotency: at most one request per hotel per booking reference
create unique index if not exists hotel_booking_requests_booking_hotel_uidx
  on public.hotel_booking_requests (booking_ref, hotel_id)
  where booking_ref is not null;

revoke update on public.hotel_booking_requests from authenticated, anon;
grant update (status, owner_note, responded_at) on public.hotel_booking_requests to authenticated;

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  diff jsonb
);

-- =====================================================================
-- 3. Guard rails for owner edits & responses (triggers + admin functions)
-- =====================================================================
create or replace function public.enforce_owner_hotel_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- admins and server code (service role has no auth.uid()) may do anything
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if old.status = 'approved' then
    -- a live hotel cannot be changed directly; edits go to pending_changes for admin review
    if (to_jsonb(new) - 'pending_changes' - 'updated_at') is distinct from (to_jsonb(old) - 'pending_changes' - 'updated_at') then
      raise exception 'Approved hotels can only be changed via pending_changes (admin reviews it)';
    end if;
  else
    if new.status not in ('draft', 'pending_review') then
      raise exception 'Owners can only save as draft or submit for review';
    end if;
    if (new.verified_by_team, new.verified_on, new.star_verified, new.approved_by, new.approved_at, new.review_note, new.source)
       is distinct from
       (old.verified_by_team, old.verified_on, old.star_verified, old.approved_by, old.approved_at, old.review_note, old.source) then
      raise exception 'Verification and approval fields are admin-only';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists hotels_owner_guard on public.hotels;
create trigger hotels_owner_guard
  before update on public.hotels
  for each row execute function public.enforce_owner_hotel_edit();

create or replace function public.enforce_owner_booking_response()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if old.status <> 'sent' then
    raise exception 'Booking request can no longer be modified (current status: %)', old.status;
  end if;
  if old.respond_by is not null and now() > old.respond_by then
    raise exception 'Booking request response deadline has expired';
  end if;
  if new.status not in ('accepted', 'declined') then
    raise exception 'Owners may only accept or decline a pending booking request';
  end if;

  new.responded_at = coalesce(new.responded_at, now());
  return new;
end;
$$;

drop trigger if exists hotel_booking_requests_owner_guard on public.hotel_booking_requests;
create trigger hotel_booking_requests_owner_guard
  before update on public.hotel_booking_requests
  for each row execute function public.enforce_owner_booking_response();

-- Admin approves an owner's price change (applies it and keeps the history row)
create or replace function public.approve_rate_change(change_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare c public.hotel_rate_changes;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  select * into c from public.hotel_rate_changes where id = change_id and status = 'pending';
  if not found or c.rate_id is null then
    raise exception 'change not found, not pending, or has no rate_id';
  end if;
  update public.hotel_rates set rate_per_person = c.new_rate, updated_at = now() where id = c.rate_id;
  update public.hotel_rate_changes set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now() where id = change_id;
  insert into public.audit_log (actor, action, entity, entity_id, diff)
    values (auth.uid(), 'rate_change_approved', 'hotel_rates', c.rate_id, jsonb_build_object('old', c.old_rate, 'new', c.new_rate));
end;
$$;

create or replace function public.approve_hotel(hotel uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  update public.hotels
    set status = 'approved', approved_by = auth.uid(), approved_at = now(), review_note = null
    where id = hotel;
  insert into public.audit_log (actor, action, entity, entity_id)
    values (auth.uid(), 'hotel_approved', 'hotels', hotel);
end;
$$;

-- =====================================================================
-- 4. Row Level Security
-- =====================================================================
alter table public.hotels enable row level security;
alter table public.hotel_members enable row level security;
alter table public.hotels_private enable row level security;
alter table public.hotel_rates enable row level security;
alter table public.hotel_rate_changes enable row level security;
alter table public.hotel_images enable row level security;
alter table public.hotel_booking_requests enable row level security;
alter table public.audit_log enable row level security;

-- profiles
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "admin profiles" on public.profiles;
create policy "admin profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- admin: everything
do $$
declare t text;
begin
  foreach t in array array[
    'hotels', 'hotel_members', 'hotels_private', 'hotel_rates',
    'hotel_rate_changes', 'hotel_images', 'hotel_booking_requests', 'audit_log'
  ] loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format(
      'create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t
    );
  end loop;
end $$;

-- owners
drop policy if exists "owner hotels select" on public.hotels;
create policy "owner hotels select" on public.hotels
  for select to authenticated using (public.owns_hotel(id));

drop policy if exists "owner hotels update" on public.hotels;
create policy "owner hotels update" on public.hotels
  for update to authenticated using (public.owns_hotel(id)) with check (public.owns_hotel(id));

drop policy if exists "owner members select" on public.hotel_members;
create policy "owner members select" on public.hotel_members
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "owner private select" on public.hotels_private;
create policy "owner private select" on public.hotels_private
  for select to authenticated using (public.owns_hotel(hotel_id));

drop policy if exists "owner private insert" on public.hotels_private;
create policy "owner private insert" on public.hotels_private
  for insert to authenticated with check (public.owns_hotel(hotel_id));

drop policy if exists "owner private update" on public.hotels_private;
create policy "owner private update" on public.hotels_private
  for update to authenticated using (public.owns_hotel(hotel_id)) with check (public.owns_hotel(hotel_id));

drop policy if exists "owner rates select" on public.hotel_rates;
create policy "owner rates select" on public.hotel_rates
  for select to authenticated using (public.owns_hotel(hotel_id));

-- owners edit rates directly ONLY while the hotel is not live; afterwards they use hotel_rate_changes
drop policy if exists "owner rates write draft" on public.hotel_rates;
create policy "owner rates write draft" on public.hotel_rates
  for all to authenticated
  using (public.owns_hotel(hotel_id) and (select status from public.hotels h where h.id = hotel_id) in ('draft', 'rejected'))
  with check (public.owns_hotel(hotel_id) and (select status from public.hotels h where h.id = hotel_id) in ('draft', 'rejected'));

drop policy if exists "owner rate changes select" on public.hotel_rate_changes;
create policy "owner rate changes select" on public.hotel_rate_changes
  for select to authenticated using (public.owns_hotel(hotel_id));

drop policy if exists "owner rate changes insert" on public.hotel_rate_changes;
create policy "owner rate changes insert" on public.hotel_rate_changes
  for insert to authenticated
  with check (public.owns_hotel(hotel_id) and status = 'pending' and requested_by = auth.uid());

drop policy if exists "owner images select" on public.hotel_images;
create policy "owner images select" on public.hotel_images
  for select to authenticated using (public.owns_hotel(hotel_id));

drop policy if exists "owner images insert" on public.hotel_images;
create policy "owner images insert" on public.hotel_images
  for insert to authenticated with check (public.owns_hotel(hotel_id) and status = 'pending');

drop policy if exists "owner images update" on public.hotel_images;
create policy "owner images update" on public.hotel_images
  for update to authenticated
  using (public.owns_hotel(hotel_id) and status <> 'approved')
  with check (public.owns_hotel(hotel_id) and status = 'pending');

drop policy if exists "owner images delete" on public.hotel_images;
create policy "owner images delete" on public.hotel_images
  for delete to authenticated using (public.owns_hotel(hotel_id));

drop policy if exists "owner requests select" on public.hotel_booking_requests;
create policy "owner requests select" on public.hotel_booking_requests
  for select to authenticated using (public.owns_hotel(hotel_id));

drop policy if exists "owner requests respond" on public.hotel_booking_requests;
create policy "owner requests respond" on public.hotel_booking_requests
  for update to authenticated
  using (public.owns_hotel(hotel_id) and status = 'sent')
  with check (public.owns_hotel(hotel_id) and status in ('accepted', 'declined'));

-- =====================================================================
-- 5. Public views (what the website may show). NO rates, NO private data, NO internal notes.
-- =====================================================================
create or replace view public.hotels_public as
select
  id,
  slug,
  name,
  destination,
  area,
  address,
  location_note,
  case when star_verified then star_claim end as star_rating,   -- stars only when verified
  property_type,
  meal_plan_label,
  meal_plans,
  meal_timings,
  amenities,
  notes,
  verified_by_team,
  verified_on,
  source,
  updated_at
from public.hotels
where status = 'approved';

create or replace view public.hotel_images_public as
select
  i.id,
  i.hotel_id,
  i.storage_path,
  i.category,
  i.caption,
  i.alt_text,
  i.source,
  i.taken_on,
  i.sort_order
from public.hotel_images i
join public.hotels h on h.id = i.hotel_id
where i.status = 'approved' and h.status = 'approved';

grant select on public.hotels_public, public.hotel_images_public to anon, authenticated;

-- Service role grants for backend serverless routes
grant all privileges on table
  public.profiles,
  public.hotels,
  public.hotel_members,
  public.hotels_private,
  public.hotel_rates,
  public.hotel_rate_changes,
  public.hotel_images,
  public.hotel_booking_requests,
  public.audit_log
to service_role;
grant all privileges on all sequences in schema public to service_role;

-- =====================================================================
-- 6. Storage: Private bucket for hotel photos (served publicly ONLY via signed URLs)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('hotel-photos', 'hotel-photos', false)
on conflict (id) do nothing;

drop policy if exists "admin hotel photos" on storage.objects;
create policy "admin hotel photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'hotel-photos' and public.is_admin())
  with check (bucket_id = 'hotel-photos' and public.is_admin());

drop policy if exists "owner hotel photos read" on storage.objects;
create policy "owner hotel photos read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'hotel-photos'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
      then public.owns_hotel(((storage.foldername(name))[1])::uuid)
      else false
    end
  );

drop policy if exists "owner hotel photos insert" on storage.objects;
create policy "owner hotel photos insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'hotel-photos'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
      then public.owns_hotel(((storage.foldername(name))[1])::uuid)
      else false
    end
  );

drop policy if exists "owner hotel photos delete" on storage.objects;
create policy "owner hotel photos delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'hotel-photos'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
      then public.owns_hotel(((storage.foldername(name))[1])::uuid)
      else false
    end
  );

-- =====================================================================
-- 7. SEED: 3 Manali hotels (from the data you shared)
-- =====================================================================
insert into public.hotels (
  slug, name, destination, area, location_note, star_claim, star_verified,
  meal_plan_label, meal_plans, meal_timings, amenities, status, source, approved_at
)
values
(
  'the-kothi-paradise',
  'The Kothi Paradise',
  'manali',
  'Rohtang Road',
  'approx. 12 km (reference point to be confirmed)',
  '3 Star',
  false,
  'Breakfast or Dinner',
  array['breakfast_or_dinner'],
  '{"breakfast":"07:30-09:30","dinner":"20:00-22:00","kitchen":"07:30-22:00","applies_to":"CONFIRM per hotel"}'::jsonb,
  '{}',
  'approved',
  'admin',
  now()
),
(
  'snow-range-cottage',
  'Snow Range Cottage',
  'manali',
  'Nehru Kund',
  null,
  null,
  false,
  'Breakfast or Dinner',
  array['breakfast_or_dinner'],
  '{"breakfast":"07:30-09:30","dinner":"20:00-22:00","kitchen":"07:30-22:00","applies_to":"CONFIRM per hotel"}'::jsonb,
  array['lift'],
  'approved',
  'admin',
  now()
),
(
  'rohtang-villa',
  'Rohtang Villa',
  'manali',
  'Nehru Kund',
  null,
  null,
  false,
  'Breakfast - Dinner',
  array['breakfast', 'dinner'],
  '{"breakfast":"07:30-09:30","dinner":"20:00-22:00","kitchen":"07:30-22:00","applies_to":"CONFIRM per hotel"}'::jsonb,
  array['restaurant', 'room_service'],
  'approved',
  'admin',
  now()
)
on conflict (slug) do nothing;

insert into public.hotel_rates (hotel_id, occupancy_label, rooms, persons, rate_per_person)
select h.id, v.label, 1, v.persons, v.rate
from (values
  ('the-kothi-paradise', '1 Room - 2 Persons', 2, 1200),
  ('the-kothi-paradise', '1 Room - 3 Persons', 3,  900),
  ('snow-range-cottage', '1 Room - 1 Person',  1, 2000),
  ('snow-range-cottage', '1 Room - 2 Persons', 2, 1200),
  ('snow-range-cottage', '1 Room - 3 Persons', 3,  900),
  ('rohtang-villa',      '1 Room - 2 Persons', 2, 1250),
  ('rohtang-villa',      '1 Room - 3 Persons', 3, 1000)
) as v(slug, label, persons, rate)
join public.hotels h on h.slug = v.slug
on conflict on constraint hotel_rates_unique do nothing;

-- =====================================================================
-- ASSUMPTIONS TO CONFIRM (these are flagged in the data on purpose)
-- 1. Rates are stored as per person PER NIGHT (basis_confirmed = false). Confirm with each hotel.
-- 2. Tax (GST) included or not, season (peak/off), and valid_from/valid_to dates are UNKNOWN. Fill them in.
-- 3. 'Snow Range Cottage': your data said "Shnow Wrange Kotez". I used Snow Range Cottage. Please confirm the spelling.
-- 4. 'Breakfast or Dinner' is stored as ONE meal included (which one is not clear). 'Breakfast - Dinner' as both.
-- 5. The meal timings were shared once, not per hotel. They are copied to all 3 and marked CONFIRM per hotel.
-- 6. '3 Star' for Kothi Paradise is stored as a CLAIM. The website shows stars only after star_verified = true.
-- 7. Missing for all: photos, room types, check-in/out, owner contact (hotels_private), registration/GST, policies.
-- 8. Hotels with no amenities listed have an EMPTY list, which means "not provided yet", not "none".
-- =====================================================================
