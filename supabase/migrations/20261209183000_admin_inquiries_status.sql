-- ============================================================================
-- AadiYatra: Package Inquiry Pipeline Statuses & Notes (Phase C)
-- Migration: 20261209183000_admin_inquiries_status.sql
-- Run in Supabase: SQL Editor -> New query -> paste -> Run (safe & additive).
-- ============================================================================

alter table public.aadi_package_inquiries
  add column if not exists status text not null default 'new',
  add column if not exists admin_notes text not null default '',
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'aadi_package_inquiries_status_check'
  ) then
    alter table public.aadi_package_inquiries
      add constraint aadi_package_inquiries_status_check
      check (status in ('new', 'contacted', 'quoted', 'booked', 'lost'));
  end if;
end $$;

create index if not exists idx_aadi_package_inquiries_status_created
  on public.aadi_package_inquiries (status, created_at desc);
