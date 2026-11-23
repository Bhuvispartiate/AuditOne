-- ==============================================================================
-- BULLETPROOF ROW-LEVEL SECURITY (RLS) FOR SUPABASE
-- 1. Blocks any unauthorized / uninvited Google account from receiving data.
-- 2. Allows Rohit (rohitaju21@gmail.com), active employees, and verified clients.
-- 3. Protects Finance & Vault strictly for Administrators.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Helper Function: Is caller an authorized firm member?
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_authorized_user()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  u_email text := LOWER(COALESCE(auth.jwt()->>'email', ''));
BEGIN
  IF u_email IS NULL OR u_email = '' THEN
    RETURN false;
  END IF;

  -- 1. Primary Super Admin
  IF u_email = 'rohitaju21@gmail.com' THEN
    RETURN true;
  END IF;

  -- 2. Active Employee
  IF EXISTS (
    SELECT 1 FROM public.employees 
    WHERE LOWER(email) = u_email 
    AND (is_active = true OR is_active IS NULL)
  ) THEN
    RETURN true;
  END IF;

  -- 3. Client Contact
  IF EXISTS (
    SELECT 1 FROM public.client_contacts 
    WHERE LOWER(email) = u_email
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. Helper Function: Is caller a Super Admin or Director/Head?
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  u_email text := LOWER(COALESCE(auth.jwt()->>'email', ''));
  u_role text;
BEGIN
  IF u_email IS NULL OR u_email = '' THEN
    RETURN false;
  END IF;

  -- 1. Super Admin email
  IF u_email = 'rohitaju21@gmail.com' THEN
    RETURN true;
  END IF;

  -- 2. Employee role check
  SELECT role_code INTO u_role 
  FROM public.employees 
  WHERE LOWER(email) = u_email 
  LIMIT 1;

  IF u_role IN ('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'HEAD') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. Apply Authorized-Only Access across General Tables
-- (tasks, projects, clients, services, engagements, workflows, etc.)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    tbl text;
    pol record;
    general_tables text[] := ARRAY[
        'tasks',
        'projects',
        'clients',
        'client_contacts',
        'client_addresses',
        'client_registrations',
        'client_bank_accounts',
        'services',
        'service_engagements',
        'employees',
        'task_categories',
        'task_sub_categories',
        'task_statuses',
        'task_comments',
        'workflow_templates',
        'workflow_milestones',
        'workflow_stages',
        'workflow_tasks',
        'teams',
        'team_members',
        'file_objects',
        'office_geo_configs',
        'client_portal_settings',
        'client_dashboard_graphs',
        'client_task_activity'
    ];
BEGIN
    FOREACH tbl IN ARRAY general_tables LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = tbl
        ) THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
            
            FOR pol IN (
                SELECT policyname FROM pg_policies 
                WHERE schemaname = 'public' AND tablename = tbl
            ) LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
            END LOOP;

            -- Authorized firm users have access; unauthorized emails get 0 rows
            EXECUTE format('
                CREATE POLICY "Authorized access on %I"
                ON public.%I
                FOR ALL
                TO authenticated
                USING (public.is_authorized_user())
                WITH CHECK (public.is_authorized_user());
            ', tbl, tbl);
        END IF;
    END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 4. Apply Strictly Admin-Only Access on Sensitive Financial & Vault Tables
-- (invoices, payments, receipts, ledger, vault credentials, audit logs)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    tbl text;
    pol record;
    sensitive_tables text[] := ARRAY[
        'invoices',
        'invoice_items',
        'payments',
        'receipts',
        'receipt_allocations',
        'client_advance_ledger',
        'task_billing_payloads',
        'invoice_requests',
        'invoice_approval_logs',
        'bulk_invoice_batches',
        'recurring_invoices',
        'vault_credentials',
        'vault_audit_logs',
        'vault_categories',
        'universal_recycle_bin'
    ];
BEGIN
    FOREACH tbl IN ARRAY sensitive_tables LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = tbl
        ) THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
            
            FOR pol IN (
                SELECT policyname FROM pg_policies 
                WHERE schemaname = 'public' AND tablename = tbl
            ) LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
            END LOOP;

            -- Strictly Admins (Rohit and designated Directors/Heads)
            EXECUTE format('
                CREATE POLICY "Admin only access on %I"
                ON public.%I
                FOR ALL
                TO authenticated
                USING (public.is_admin())
                WITH CHECK (public.is_admin());
            ', tbl, tbl);
        END IF;
    END LOOP;
END $$;
