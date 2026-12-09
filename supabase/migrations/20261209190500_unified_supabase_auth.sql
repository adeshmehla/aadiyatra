-- ============================================================================
-- AadiYatra: Unified Supabase Auth Migration (Phase D)
-- Migration: 20261209190500_unified_supabase_auth.sql
-- Safe & additive: keeps legacy aadi_users untouched for rollback, drops the
-- FK constraint on aadi_cab_bookings.customer_id so Supabase Auth UUIDs fit,
-- backfills matching customer emails, and ensures new signups populate profiles.
-- ============================================================================

-- 1. Allow aadi_cab_bookings.customer_id (TEXT) to hold Supabase auth.users UUID strings
alter table public.aadi_cab_bookings
  drop constraint if exists aadi_cab_bookings_customer_id_fkey;

-- 2. Re-link existing bookings where customer email matches an existing Supabase Auth user
update public.aadi_cab_bookings b
set customer_id = u.id::text
from auth.users u
where lower(coalesce(b.customer_details->>'email', '')) = lower(coalesce(u.email, ''))
  and b.customer_id <> u.id::text;

-- 3. Populate full_name and phone on signup while strictly forcing role = 'customer'
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    'customer',
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), '')
  )
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name),
        phone = coalesce(public.profiles.phone, excluded.phone);
  return new;
end $$;
