-- ==============================================================================
-- LINEAR AUDIT PMS - SUPABASE SCHEMA SYNC SCRIPT
-- Run this script in the Supabase Dashboard -> SQL Editor -> Run
-- It safely creates all missing tables with IF NOT EXISTS and sets up permissions.
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. CLIENT PORTAL SETTINGS & 10-SLOT DASHBOARD GRAPHS & ACTIVITY
-- ==============================================================================

-- Ensure 'CLIENT' role exists in roles table if roles table is present
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'roles') THEN
        INSERT INTO public.roles (name, code, description, hierarchy_level, is_system)
        VALUES ('Client', 'CLIENT', 'External client organization representative with portal access', 100, true)
        ON CONFLICT (code) DO NOTHING;
    END IF;
END $$;

-- Table: client_portal_settings
CREATE TABLE IF NOT EXISTS public.client_portal_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    access_enabled BOOLEAN NOT NULL DEFAULT false,
    enabled_by UUID,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_client_portal_settings_client UNIQUE (client_id)
);

CREATE INDEX IF NOT EXISTS idx_client_portal_settings_client_id 
    ON public.client_portal_settings(client_id);
CREATE INDEX IF NOT EXISTS idx_client_portal_settings_access 
    ON public.client_portal_settings(access_enabled);

-- Table: client_dashboard_graphs (10 configurable graph slots per client)
CREATE TABLE IF NOT EXISTS public.client_dashboard_graphs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    graph_number INT NOT NULL CHECK (graph_number BETWEEN 1 AND 10),
    graph_title VARCHAR(255) NOT NULL,
    chart_type VARCHAR(50) NOT NULL,
    data_source VARCHAR(50) NOT NULL,
    x_axis VARCHAR(100) NOT NULL,
    y_axis VARCHAR(100) NOT NULL,
    aggregation VARCHAR(20) NOT NULL DEFAULT 'COUNT',
    date_filter VARCHAR(50) DEFAULT 'ALL',
    group_by VARCHAR(100),
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_client_graph_slot UNIQUE (client_id, graph_number)
);

CREATE INDEX IF NOT EXISTS idx_client_dashboard_graphs_client 
    ON public.client_dashboard_graphs(client_id);
CREATE INDEX IF NOT EXISTS idx_client_dashboard_graphs_active 
    ON public.client_dashboard_graphs(client_id, is_enabled);

-- Table: client_task_activity
CREATE TABLE IF NOT EXISTS public.client_task_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    user_id UUID,
    user_email VARCHAR(255),
    user_name VARCHAR(255),
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    remarks TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_task_activity_task 
    ON public.client_task_activity(task_id);
CREATE INDEX IF NOT EXISTS idx_client_task_activity_client 
    ON public.client_task_activity(client_id);

-- ==============================================================================
-- 2. FINANCE: BULK INVOICE BATCHES, RECURRING INVOICES & INVOICE REQUESTS
-- ==============================================================================

-- Table: bulk_invoice_batches
CREATE TABLE IF NOT EXISTS public.bulk_invoice_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_code VARCHAR(100) NOT NULL UNIQUE,
    batch_name VARCHAR(255),
    total_clients INT NOT NULL DEFAULT 0,
    total_tasks INT NOT NULL DEFAULT 0,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Approval',
    created_by UUID,
    created_by_name VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: recurring_invoices
CREATE TABLE IF NOT EXISTS public.recurring_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_code VARCHAR(100) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    frequency VARCHAR(50) NOT NULL DEFAULT 'Monthly',
    base_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    next_issue_date DATE,
    end_date DATE,
    auto_generate BOOLEAN NOT NULL DEFAULT false,
    auto_approve BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(50) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: invoice_requests
CREATE TABLE IF NOT EXISTS public.invoice_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_number VARCHAR(100) NOT NULL UNIQUE,
    request_type VARCHAR(50) NOT NULL DEFAULT 'single',
    bulk_batch_id UUID REFERENCES public.bulk_invoice_batches(id) ON DELETE SET NULL,
    recurring_invoice_id UUID REFERENCES public.recurring_invoices(id) ON DELETE SET NULL,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name VARCHAR(255),
    client_legal_name VARCHAR(255),
    client_gstin VARCHAR(50),
    client_address TEXT,
    requested_by UUID,
    requested_by_name VARCHAR(150),
    subtotal NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_gst NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    place_of_supply VARCHAR(100) DEFAULT 'Tamil Nadu',
    is_interstate BOOLEAN DEFAULT false,
    notes TEXT,
    terms_conditions TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Approval',
    approved_by UUID,
    approved_by_name VARCHAR(150),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    generated_invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    generated_invoice_number VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoice_requests_client ON public.invoice_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_invoice_requests_status ON public.invoice_requests(status);
CREATE INDEX IF NOT EXISTS idx_invoice_requests_batch ON public.invoice_requests(bulk_batch_id);

-- Table: invoice_request_items
CREATE TABLE IF NOT EXISTS public.invoice_request_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_request_id UUID NOT NULL REFERENCES public.invoice_requests(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    task_code VARCHAR(50),
    task_title VARCHAR(250),
    description TEXT NOT NULL,
    sac_code VARCHAR(50) DEFAULT '998222',
    billable_task_total NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    billable_task_remaining NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoice_request_items_request 
    ON public.invoice_request_items(invoice_request_id);

-- ==============================================================================
-- 3. ENABLE RLS AND GRANT ACCESS TO AUTHENTICATED & ANON USERS
-- ==============================================================================
ALTER TABLE public.client_portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_dashboard_graphs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_task_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_invoice_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_request_items ENABLE ROW LEVEL SECURITY;

-- Allow full access for authenticated staff/admin
DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to client_portal_settings" ON public.client_portal_settings FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to client_dashboard_graphs" ON public.client_dashboard_graphs FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to client_task_activity" ON public.client_task_activity FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to bulk_invoice_batches" ON public.bulk_invoice_batches FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to recurring_invoices" ON public.recurring_invoices FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to invoice_requests" ON public.invoice_requests FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow authenticated full access to invoice_request_items" ON public.invoice_request_items FOR ALL TO authenticated USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Ensure employees columns and permissive policies exist
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS team_id UUID;
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS team_name VARCHAR(100);
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS designation_name VARCHAR(100);
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS role_code VARCHAR(50) DEFAULT 'EMPLOYEE';

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to employees" ON public.employees FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Ensure office_geo_configs table and permissive policies exist
CREATE TABLE IF NOT EXISTS public.office_geo_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    office_name VARCHAR(200) NOT NULL,
    address TEXT,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    radius_meters INT NOT NULL DEFAULT 60,
    is_active BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.office_geo_configs ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.office_geo_configs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.office_geo_configs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to office_geo_configs" ON public.office_geo_configs FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Ensure tracker_categories and tracker_items tables and permissive policies exist
CREATE TABLE IF NOT EXISTS public.tracker_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    color VARCHAR(50) DEFAULT '#4F46E5',
    icon VARCHAR(50) DEFAULT 'FileSpreadsheet',
    sort_order INT DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tracker_categories ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to tracker_categories" ON public.tracker_categories FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.tracker_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    link TEXT NOT NULL,
    description TEXT,
    icon_type VARCHAR(50) DEFAULT 'sheets',
    tags TEXT[],
    color VARCHAR(50),
    sort_order INT DEFAULT 1,
    click_count INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tracker_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to tracker_items" ON public.tracker_items FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ==============================================================================
-- FINANCE & BILLING RESTRUCTURE TABLES
-- ==============================================================================

-- 1. Table: task_billing_payloads
CREATE TABLE IF NOT EXISTS public.task_billing_payloads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    is_billable BOOLEAN NOT NULL DEFAULT true,
    fee_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    advance_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0,
    reimbursements JSONB NOT NULL DEFAULT '[]'::jsonb,
    service_subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    taxable_reimbursement_subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    non_taxable_reimbursement_subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18,
    cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_gst NUMERIC(12, 2) NOT NULL DEFAULT 0,
    final_payable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_task_billing_task UNIQUE (task_id)
);

ALTER TABLE public.task_billing_payloads ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to task_billing_payloads" ON public.task_billing_payloads FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Table: receipts
CREATE TABLE IF NOT EXISTS public.receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number VARCHAR(100) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name VARCHAR(255) NOT NULL,
    client_legal_name VARCHAR(255),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    transaction_description TEXT NOT NULL,
    bank_reference VARCHAR(150) NOT NULL,
    payment_mode VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
    amount NUMERIC(12, 2) NOT NULL,
    receipt_type VARCHAR(50) NOT NULL, -- 'Advance' or 'Set-off Claim'
    allocated_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unallocated_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'Active',
    created_by_name VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to receipts" ON public.receipts FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Table: receipt_allocations
CREATE TABLE IF NOT EXISTS public.receipt_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_id UUID NOT NULL REFERENCES public.receipts(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    invoice_number VARCHAR(100),
    task_id UUID,
    task_code VARCHAR(100),
    task_title TEXT,
    bill_status VARCHAR(50),
    allocated_amount NUMERIC(12, 2) NOT NULL,
    allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backwards-compatible alteration in case table already exists
ALTER TABLE public.receipt_allocations ALTER COLUMN invoice_id DROP NOT NULL;
ALTER TABLE public.receipt_allocations ALTER COLUMN invoice_number DROP NOT NULL;
ALTER TABLE public.receipt_allocations ADD COLUMN IF NOT EXISTS task_id UUID;
ALTER TABLE public.receipt_allocations ADD COLUMN IF NOT EXISTS task_code VARCHAR(100);
ALTER TABLE public.receipt_allocations ADD COLUMN IF NOT EXISTS task_title TEXT;
ALTER TABLE public.receipt_allocations ADD COLUMN IF NOT EXISTS bill_status VARCHAR(50);

ALTER TABLE public.receipt_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to receipt_allocations" ON public.receipt_allocations FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Table: client_advance_ledger
CREATE TABLE IF NOT EXISTS public.client_advance_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    entry_type VARCHAR(50) NOT NULL, -- 'RECEIPT_ADVANCE', 'INVOICE_ADJUSTMENT', 'SET_OFF_ALLOCATION', 'REFUND'
    amount NUMERIC(12, 2) NOT NULL,
    balance_after NUMERIC(12, 2) NOT NULL DEFAULT 0,
    reference_id UUID,
    reference_type VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by_name VARCHAR(150)
);

ALTER TABLE public.client_advance_ledger ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to client_advance_ledger" ON public.client_advance_ledger FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 5. Table: system_settings
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    updated_by UUID,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    EXECUTE 'CREATE POLICY "Allow direct full access to system_settings" ON public.system_settings FOR ALL USING (true) WITH CHECK (true)';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Notify PostgREST to reload its schema cache
NOTIFY pgrst, 'reload schema';
