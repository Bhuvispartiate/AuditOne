-- ==============================================================================
-- DATABASE SECURITY HARDENING: STRICT ROW-LEVEL SECURITY (RLS)
-- Prevents unauthenticated data leaks via Supabase REST API (anon key)
-- Only verified authenticated sessions (valid user JWT) can read/write data
-- ==============================================================================

DO $$
DECLARE
    tbl text;
    pol record;
    tables text[] := ARRAY[
        'clients',
        'client_contacts',
        'client_addresses',
        'client_registrations',
        'client_bank_accounts',
        'services',
        'service_engagements',
        'projects',
        'tasks',
        'task_comments',
        'workflow_templates',
        'workflow_milestones',
        'invoices',
        'invoice_items',
        'payments',
        'employees',
        'documents',
        'document_folders',
        'task_billing_payloads',
        'receipts',
        'receipt_allocations',
        'client_advance_ledger',
        'bulk_invoice_batches',
        'invoice_requests',
        'invoice_approval_logs',
        'tracker_categories',
        'tracker_items',
        'universal_recycle_bin',
        'system_settings',
        'office_geo_configs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        -- 1. Check if the table exists in public schema
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = tbl
        ) THEN
            -- 2. Enable Row-Level Security
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

            -- 3. Drop all existing policies on this table to remove overly permissive ones (e.g. USING (true))
            FOR pol IN (
                SELECT policyname FROM pg_policies 
                WHERE schemaname = 'public' AND tablename = tbl
            ) LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
            END LOOP;

            -- 4. Create strict authenticated-only policy
            -- Only users with a valid Supabase JWT (logged-in session) can perform operations
            EXECUTE format('
                CREATE POLICY "Allow authenticated full access to %I"
                ON public.%I
                FOR ALL
                TO authenticated
                USING (auth.uid() IS NOT NULL)
                WITH CHECK (auth.uid() IS NOT NULL);', tbl, tbl);

            RAISE NOTICE 'Secured table public.% with authenticated-only RLS policy.', tbl;
        END IF;
    END LOOP;
END $$;
