-- ==============================================================================
-- PMS CLIENT PORTAL MODULE SCHEMA MIGRATION
-- File: supabase/migrations/20261121150000_client_portal_module.sql
-- Description:
--   Creates client_portal_settings, client_dashboard_graphs (10 slots),
--   and client_task_activity tables, introduces the CLIENT role,
--   and sets up secure RLS policies for multi-tenant client portal access.
-- ==============================================================================

BEGIN;

SET search_path = public, pg_temp;

-- 1. Ensure CLIENT role exists in roles table
INSERT INTO public.roles (name, code, description, hierarchy_level, is_system)
VALUES ('Client', 'CLIENT', 'External client organization representative with portal access', 100, true)
ON CONFLICT (code) DO NOTHING;

-- 2. Table: client_portal_settings
CREATE TABLE IF NOT EXISTS public.client_portal_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
    access_enabled BOOLEAN NOT NULL DEFAULT false,
    enabled_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_portal_settings_client_id 
    ON public.client_portal_settings(client_id);
CREATE INDEX IF NOT EXISTS idx_client_portal_settings_access 
    ON public.client_portal_settings(access_enabled);

-- 3. Table: client_dashboard_graphs (Exactly 10 configurable slots per client)
CREATE TABLE IF NOT EXISTS public.client_dashboard_graphs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    graph_number INT NOT NULL CHECK (graph_number BETWEEN 1 AND 10),
    graph_title VARCHAR(255) NOT NULL,
    chart_type VARCHAR(50) NOT NULL CHECK (chart_type IN (
        'Bar Chart', 
        'Horizontal Bar Chart', 
        'Line Chart', 
        'Area Chart', 
        'Pie Chart', 
        'Doughnut Chart', 
        'Stacked Bar Chart', 
        'Stacked Area Chart', 
        'Scatter Chart', 
        'Radar Chart'
    )),
    data_source VARCHAR(50) NOT NULL CHECK (data_source IN (
        'Projects', 
        'Tasks', 
        'Invoices', 
        'Payments'
    )),
    x_axis VARCHAR(100) NOT NULL,
    y_axis VARCHAR(100) NOT NULL,
    aggregation VARCHAR(20) NOT NULL DEFAULT 'COUNT' CHECK (aggregation IN ('COUNT', 'SUM', 'AVG', 'MIN', 'MAX')),
    date_filter VARCHAR(50) DEFAULT 'ALL' CHECK (date_filter IN (
        'ALL', 
        'THIS_MONTH', 
        'LAST_MONTH', 
        'THIS_QUARTER', 
        'THIS_YEAR', 
        'LAST_30_DAYS', 
        'LAST_90_DAYS', 
        'LAST_365_DAYS'
    )),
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

-- 4. Table: client_task_activity (Audits client-initiated status updates)
CREATE TABLE IF NOT EXISTS public.client_task_activity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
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

-- 5. Enable RLS on newly created tables
ALTER TABLE public.client_portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_dashboard_graphs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_task_activity ENABLE ROW LEVEL SECURITY;

-- 6. Helper Function: can_client_access_portal
CREATE OR REPLACE FUNCTION public.can_client_access_portal(check_client_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF check_client_id IS NULL THEN RETURN false; END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.client_portal_settings
    WHERE client_id = check_client_id AND access_enabled = true
  );
END;
$$;

-- 7. Policies for client_portal_settings
DROP POLICY IF EXISTS p_admin_all_client_portal_settings ON public.client_portal_settings;
CREATE POLICY p_admin_all_client_portal_settings ON public.client_portal_settings
    FOR ALL TO authenticated
    USING (public.is_user_admin() OR public.is_user_super_admin())
    WITH CHECK (public.is_user_admin() OR public.is_user_super_admin());

DROP POLICY IF EXISTS p_client_read_client_portal_settings ON public.client_portal_settings;
CREATE POLICY p_client_read_client_portal_settings ON public.client_portal_settings
    FOR SELECT TO authenticated
    USING (client_id = public.current_client_id());

-- 8. Policies for client_dashboard_graphs
DROP POLICY IF EXISTS p_admin_all_client_dashboard_graphs ON public.client_dashboard_graphs;
CREATE POLICY p_admin_all_client_dashboard_graphs ON public.client_dashboard_graphs
    FOR ALL TO authenticated
    USING (public.is_user_admin() OR public.is_user_super_admin())
    WITH CHECK (public.is_user_admin() OR public.is_user_super_admin());

DROP POLICY IF EXISTS p_client_read_client_dashboard_graphs ON public.client_dashboard_graphs;
CREATE POLICY p_client_read_client_dashboard_graphs ON public.client_dashboard_graphs
    FOR SELECT TO authenticated
    USING (
        client_id = public.current_client_id() 
        AND is_enabled = true 
        AND public.can_client_access_portal(client_id)
    );

-- 9. Policies for client_task_activity
DROP POLICY IF EXISTS p_admin_all_client_task_activity ON public.client_task_activity;
CREATE POLICY p_admin_all_client_task_activity ON public.client_task_activity
    FOR ALL TO authenticated
    USING (public.is_user_admin() OR public.is_user_super_admin())
    WITH CHECK (public.is_user_admin() OR public.is_user_super_admin());

DROP POLICY IF EXISTS p_client_access_client_task_activity ON public.client_task_activity;
CREATE POLICY p_client_access_client_task_activity ON public.client_task_activity
    FOR ALL TO authenticated
    USING (
        client_id = public.current_client_id()
        AND public.can_client_access_portal(client_id)
    )
    WITH CHECK (
        client_id = public.current_client_id()
        AND public.can_client_access_portal(client_id)
    );

COMMIT;
