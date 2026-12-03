-- ============================================================================
-- AadiYatra — Supabase PostgreSQL Schema
-- Paste and run this entire script in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Operations Configuration Table (min advance booking hours, etc.)
CREATE TABLE IF NOT EXISTS public.aadi_config (
  id TEXT PRIMARY KEY,
  min_advance_hours INTEGER NOT NULL DEFAULT 48 CHECK (min_advance_hours BETWEEN 12 AND 336),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.aadi_config (id, min_advance_hours)
VALUES ('cab_ops_config', 48)
ON CONFLICT (id) DO NOTHING;

-- 2. Users Table (Customers & Operations Staff)
CREATE TABLE IF NOT EXISTS public.aadi_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  phone_verified BOOLEAN NOT NULL DEFAULT TRUE,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aadi_users_email ON public.aadi_users (email);

-- 3. Private Outstation Cab Bookings Table
CREATE TABLE IF NOT EXISTS public.aadi_cab_bookings (
  id TEXT PRIMARY KEY,
  reference_id TEXT NOT NULL UNIQUE,
  idempotency_key TEXT,
  customer_id TEXT NOT NULL REFERENCES public.aadi_users(id) ON DELETE CASCADE,
  customer_details JSONB NOT NULL,
  journey_type TEXT NOT NULL CHECK (journey_type IN ('one-way', 'round-trip')),
  pickup TEXT NOT NULL,
  destination TEXT NOT NULL,
  travel_date TEXT NOT NULL,
  return_date TEXT,
  pickup_time TEXT NOT NULL DEFAULT '08:00 AM',
  trip_days INTEGER NOT NULL DEFAULT 1,
  adults INTEGER NOT NULL CHECK (adults >= 1),
  children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
  total_passengers INTEGER NOT NULL CHECK (total_passengers >= 1),
  vehicle_category_id TEXT NOT NULL CHECK (vehicle_category_id IN ('hatchback', 'sedan', 'suv', 'premium-suv', 'tempo')),
  vehicle_category_name TEXT NOT NULL,
  route_info JSONB NOT NULL,
  agreed_stops JSONB NOT NULL DEFAULT '[]'::jsonb,
  special_notes TEXT NOT NULL DEFAULT '',
  quoted_pricing JSONB NOT NULL,
  internal_supplier_pricing JSONB NOT NULL, -- Strictly private; never returned to customer endpoints
  revised_quotation JSONB,
  payment_status TEXT NOT NULL DEFAULT 'Pending Confirmation',
  status TEXT NOT NULL DEFAULT 'Request Received' CHECK (
    status IN (
      'Request Received',
      'Under Verification',
      'Awaiting Customer Approval',
      'Confirmed',
      'Driver Assigned',
      'Completed',
      'Cancelled',
      'Rejected'
    )
  ),
  driver_assignment JSONB,
  internal_notes TEXT NOT NULL DEFAULT '', -- Strictly private; never returned to customer endpoints
  cancellation_reason TEXT,
  cancellation_terms TEXT NOT NULL,
  status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aadi_cab_bookings_customer
  ON public.aadi_cab_bookings (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_aadi_cab_bookings_status
  ON public.aadi_cab_bookings (status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_aadi_cab_bookings_idem
  ON public.aadi_cab_bookings (customer_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 4. Booking Notifications & Email Delivery Log
CREATE TABLE IF NOT EXISTS public.aadi_notifications (
  id TEXT PRIMARY KEY,
  booking_id TEXT REFERENCES public.aadi_cab_bookings(id) ON DELETE CASCADE,
  reference_id TEXT,
  recipient_role TEXT NOT NULL CHECK (recipient_role IN ('customer', 'admin')),
  event_type TEXT NOT NULL,
  message TEXT NOT NULL,
  email_delivery JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aadi_notifications_booking
  ON public.aadi_notifications (booking_id, created_at DESC);

-- 5. Tour Package Callback Inquiries Table (from /package/:slug InquiryModal)
CREATE TABLE IF NOT EXISTS public.aadi_package_inquiries (
  id TEXT PRIMARY KEY,
  package_name TEXT NOT NULL,
  duration_text TEXT NOT NULL DEFAULT '',
  pickup_city TEXT NOT NULL DEFAULT '',
  travel_date TEXT NOT NULL DEFAULT '',
  travellers_summary TEXT NOT NULL DEFAULT '',
  price_per_person INTEGER NOT NULL DEFAULT 0,
  total_party_price INTEGER NOT NULL DEFAULT 0,
  selected_summary TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  special_requests TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aadi_package_inquiries_created
  ON public.aadi_package_inquiries (created_at DESC);

-- 6. Row-Level Security (RLS) + Server Role Grants
-- Locks down direct browser/anon-key queries so supplier margins, internal notes,
-- and password hashes cannot leak publicly. Server routes use SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.aadi_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aadi_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aadi_cab_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aadi_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aadi_package_inquiries ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON TABLE
  public.aadi_config,
  public.aadi_users,
  public.aadi_cab_bookings,
  public.aadi_notifications,
  public.aadi_package_inquiries
TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
