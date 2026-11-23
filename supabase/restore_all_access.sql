-- ==============================================================================
-- SAFE & BULLETPROOF IMMEDIATE RESTORE SCRIPT
-- Restores full access to Tasks, Projects, Clients, and all related tables.
-- Uses dynamic execution so it never fails on missing or differently named tables.
-- ==============================================================================

DO $$
DECLARE
    tbl text;
    pol record;
    core_tables text[] := ARRAY[
        'tasks',
        'projects',
        'clients',
        'client_contacts',
        'client_addresses',
        'client_registrations',
        'client_bank_accounts',
        'services',
        'service_engagements',
        'invoices',
        'invoice_items',
        'payments',
        'employees',
        'task_categories',
        'task_sub_categories',
        'task_statuses',
        'task_comments',
        'workflow_templates',
        'workflow_milestones',
        'workflow_stages',
        'workflow_tasks'
    ];
BEGIN
    FOREACH tbl IN ARRAY core_tables LOOP
        -- Only run if the table actually exists in the database
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = tbl
        ) THEN
            -- Enable RLS safely
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
            
            -- Drop any existing restrictive policies on this table
            FOR pol IN (
                SELECT policyname FROM pg_policies 
                WHERE schemaname = 'public' AND tablename = tbl
            ) LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
            END LOOP;

            -- Create an open, unrestricted access policy so the app loads all data
            EXECUTE format('
                CREATE POLICY "Allow direct full access to %I"
                ON public.%I
                FOR ALL
                TO public
                USING (true)
                WITH CHECK (true);
            ', tbl, tbl);
            
            RAISE NOTICE 'Successfully restored open access on public.%', tbl;
        END IF;
    END LOOP;
END $$;
