-- ============================================================================
-- TRIAL & FEATURE LOCKDOWN MANAGEMENT SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.trial_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  is_trial_enabled BOOLEAN NOT NULL DEFAULT true,
  plan_name TEXT NOT NULL DEFAULT 'Free Trial Version',
  firm_name TEXT DEFAULT 'Trial Practice',
  contact_email TEXT NOT NULL DEFAULT 'support@auditone.com',
  contact_phone TEXT DEFAULT '',
  trial_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  trial_expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '14 days'),
  locked_features JSONB NOT NULL DEFAULT '{
    "trackers": true,
    "vault": true,
    "reports": true,
    "documents": true,
    "whatsapp": true,
    "settings": true,
    "attendance": false,
    "billing": false
  }'::jsonb,
  max_clients INTEGER DEFAULT 10,
  max_employees INTEGER DEFAULT 5,
  max_tasks INTEGER DEFAULT 25,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

INSERT INTO public.trial_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.trial_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  login_email TEXT NOT NULL,
  employee_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'suspended', 'converted')),
  trial_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  trial_expires_at TIMESTAMPTZ NOT NULL,
  locked_features JSONB NOT NULL DEFAULT '{
    "trackers": true,
    "vault": true,
    "reports": true,
    "documents": true,
    "whatsapp": true,
    "settings": true,
    "attendance": false,
    "billing": false
  }'::jsonb,
  max_clients INTEGER DEFAULT 10,
  max_employees INTEGER DEFAULT 5,
  max_tasks INTEGER DEFAULT 25,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

ALTER TABLE public.trial_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "trial_settings_read_all" ON public.trial_settings;
CREATE POLICY "trial_settings_read_all" ON public.trial_settings
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "trial_settings_write_authenticated" ON public.trial_settings;
CREATE POLICY "trial_settings_write_authenticated" ON public.trial_settings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "trial_accounts_all_authenticated" ON public.trial_accounts;
CREATE POLICY "trial_accounts_all_authenticated" ON public.trial_accounts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.upgrade_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_name TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT,
  requested_feature TEXT,
  trial_account_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'dismissed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.upgrade_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "upgrade_requests_all_authenticated" ON public.upgrade_requests;
CREATE POLICY "upgrade_requests_all_authenticated" ON public.upgrade_requests
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
