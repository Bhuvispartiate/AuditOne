-- ==============================================================================
-- ROLE-BASED ACCESS CONTROL (RBAC) & ROW-LEVEL SECURITY (RLS)
-- Secure Database Partitioning for:
--   1. Super Admin & Directors: Full firm access across all modules
--   2. Employees / Associates: Only their assigned tasks, projects, and documents
--      (STRICTLY BLOCKED from company invoices, payments, bank receipts, and vault)
--   3. Clients: Strictly only their own company deliverables and invoices
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Helper Functions to identify user, role, and assignments in PostgreSQL
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_current_user_email()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT LOWER(COALESCE(auth.jwt()->>'email', ''));
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  u_email text := public.get_current_user_email();
  u_role text;
BEGIN
  IF u_email IS NULL OR u_email = '' THEN
    RETURN false;
  END IF;

  -- 1. Primary Super Admin email
  IF u_email IN ('rohitaju21@gmail.com') THEN
    RETURN true;
  END IF;

  -- 2. Lookup role from employees table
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

CREATE OR REPLACE FUNCTION public.get_current_client_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT client_id FROM public.client_contacts 
  WHERE LOWER(email) = public.get_current_user_email() 
  LIMIT 1;
$$;

-- ------------------------------------------------------------------------------
-- 2. SECURE CONFIDENTIAL FINANCE & BILLING TABLES (Admins Only)
-- Regular employees receive 0 rows in Network tab when querying these
-- ------------------------------------------------------------------------------

DO $$
DECLARE
    tbl text;
    pol record;
    finance_tables text[] := ARRAY[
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
    FOREACH tbl IN ARRAY finance_tables LOOP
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

            -- Admins have full access. Clients can only see their own invoices/payments if applicable.
            IF tbl IN ('invoices', 'payments') THEN
                EXECUTE format('
                    CREATE POLICY "Admin full access and client self access on %I"
                    ON public.%I
                    FOR ALL
                    TO authenticated
                    USING (
                        public.is_admin() OR 
                        client_id = public.get_current_client_id()
                    )
                    WITH CHECK (
                        public.is_admin()
                    );', tbl, tbl);
            ELSIF tbl = 'invoice_items' THEN
                EXECUTE format('
                    CREATE POLICY "Admin full access and client self access on invoice_items"
                    ON public.invoice_items
                    FOR ALL
                    TO authenticated
                    USING (
                        public.is_admin() OR 
                        EXISTS (
                            SELECT 1 FROM public.invoices inv 
                            WHERE inv.id = invoice_items.invoice_id 
                            AND inv.client_id = public.get_current_client_id()
                        )
                    )
                    WITH CHECK (
                        public.is_admin()
                    );');
            ELSE
                -- Strictly Admin Only (Receipts, Advance Ledgers, Task Billings, Vault)
                EXECUTE format('
                    CREATE POLICY "Admin only access on %I"
                    ON public.%I
                    FOR ALL
                    TO authenticated
                    USING (public.is_admin())
                    WITH CHECK (public.is_admin());', tbl, tbl);
            END IF;
        END IF;
    END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 3. CLIENTS & CONTACTS (Admins have full access, Clients see only self)
-- ------------------------------------------------------------------------------

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow direct full access to clients" ON public.clients;
DROP POLICY IF EXISTS "Admin full access and client self access on clients" ON public.clients;

CREATE POLICY "Admin full access and client self access on clients"
ON public.clients
FOR ALL
TO authenticated
USING (
    public.is_admin() OR 
    id = public.get_current_client_id() OR
    relationship_manager_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email())
)
WITH CHECK (
    public.is_admin()
);

-- ------------------------------------------------------------------------------
-- 4. TASKS & DELIVERABLES (Admins see all, Employees see assigned only)
-- ------------------------------------------------------------------------------

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow direct full access to tasks" ON public.tasks;
DROP POLICY IF EXISTS "Role based task access" ON public.tasks;

CREATE POLICY "Role based task access"
ON public.tasks
FOR ALL
TO authenticated
USING (
    public.is_admin() OR
    client_id = public.get_current_client_id() OR
    assigned_employee_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email()) OR
    EXISTS (
        SELECT 1 FROM public.projects p 
        WHERE p.id = tasks.project_id 
        AND p.project_manager_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email())
    )
)
WITH CHECK (
    public.is_admin() OR
    assigned_employee_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email())
);

-- ------------------------------------------------------------------------------
-- 5. PROJECTS (Admins see all, Employees see managed/assigned only)
-- ------------------------------------------------------------------------------

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow direct full access to projects" ON public.projects;
DROP POLICY IF EXISTS "Role based project access" ON public.projects;

CREATE POLICY "Role based project access"
ON public.projects
FOR ALL
TO authenticated
USING (
    public.is_admin() OR
    client_id = public.get_current_client_id() OR
    project_manager_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email()) OR
    EXISTS (
        SELECT 1 FROM public.tasks t 
        WHERE t.project_id = projects.id 
        AND t.assigned_employee_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email())
    )
)
WITH CHECK (
    public.is_admin() OR
    project_manager_id IN (SELECT id FROM public.employees WHERE LOWER(email) = public.get_current_user_email())
);
