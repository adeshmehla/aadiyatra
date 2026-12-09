-- ============================================================================
-- AadiYatra: Hotel Partner Applications & Onboarding Migration (Phase B)
-- Migration: 20261209175500_partners_flow.sql
-- Run in Supabase: SQL Editor -> New query -> paste -> Run (or `supabase db push`).
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ============================================================================

create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  hotel_name text not null,
  destination text not null,
  area text,
  contact_name text not null,
  phone text not null,
  email text not null,
  message text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'invited', 'declined')),
  notes text,
  handled_by uuid references auth.users(id),
  hotel_id uuid references public.hotels(id) on delete set null
);

create index if not exists partner_applications_status_created_idx
  on public.partner_applications (status, created_at desc);

create index if not exists partner_applications_email_created_idx
  on public.partner_applications (lower(email), created_at desc);

-- Strict Row-Level Security: NO anon access; only server service_role & admin may read/write.
alter table public.partner_applications enable row level security;

drop policy if exists "admin partner_applications all" on public.partner_applications;
create policy "admin partner_applications all" on public.partner_applications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant all privileges on table public.partner_applications to service_role;
