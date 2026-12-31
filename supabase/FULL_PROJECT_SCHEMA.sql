-- FULL PROJECT CONSOLIDATED SCHEMA

-- SOURCE: d:\New folder (3) - Copy\supabase\clean_production_schema.sql

-- ============================================================================
-- PMS & CA FIRM MANAGEMENT SUITE — CLEAN PRODUCTION SCHEMA
-- Complete, Pure Schema without any Mock Data, Dummy Clients, or Autofill
-- Ready to run directly in the Supabase SQL Editor
-- ============================================================================

-- 0. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. AUTHENTICATION, ROLES & PERMISSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_code VARCHAR(50) NOT NULL UNIQUE,
    role_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system_role BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE roles ADD COLUMN IF NOT EXISTS role_code VARCHAR(50);
ALTER TABLE roles ADD COLUMN IF NOT EXISTS role_name VARCHAR(100);
ALTER TABLE roles ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE roles ADD COLUMN IF NOT EXISTS is_system_role BOOLEAN DEFAULT false;

CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    module VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    permission_code VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    encrypted_password VARCHAR(255),
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- ============================================================================
-- 2. ORGANIZATIONAL STRUCTURE & EMPLOYEES
-- ============================================================================

CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_name VARCHAR(100) NOT NULL UNIQUE,
    department_code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    head_employee_id UUID,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS designations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    designation_name VARCHAR(100) NOT NULL UNIQUE,
    designation_code VARCHAR(20) NOT NULL UNIQUE,
    level INT NOT NULL DEFAULT 1,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    employee_code VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(75) NOT NULL,
    last_name VARCHAR(75) NOT NULL,
    full_name VARCHAR(150) GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email VARCHAR(255) NOT NULL UNIQUE,
    mobile_number VARCHAR(20),
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    designation_id UUID REFERENCES designations(id) ON DELETE SET NULL,
    designation_name VARCHAR(100),
    team_id UUID,
    team_name VARCHAR(100),
    reports_to_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    role_code VARCHAR(50) DEFAULT 'Staff',
    employment_type VARCHAR(50) NOT NULL DEFAULT 'Full-Time',
    employment_status VARCHAR(30) NOT NULL DEFAULT 'Active',
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    exit_date DATE,
    profile_photo_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE departments ADD COLUMN IF NOT EXISTS head_employee_id UUID;
ALTER TABLE departments
    DROP CONSTRAINT IF EXISTS fk_departments_head;
ALTER TABLE departments
    ADD CONSTRAINT fk_departments_head FOREIGN KEY (head_employee_id) REFERENCES employees(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS employee_private_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID NOT NULL UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
    pan VARCHAR(20),
    aadhaar_masked VARCHAR(20),
    bank_account_encrypted TEXT,
    bank_name VARCHAR(100),
    bank_ifsc VARCHAR(20),
    pf_uan VARCHAR(30),
    esi_number VARCHAR(30),
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_name VARCHAR(100) NOT NULL UNIQUE,
    team_code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,
    team_lead_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    role_in_team VARCHAR(50) NOT NULL DEFAULT 'Member',
    joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    UNIQUE(team_id, employee_id)
);

ALTER TABLE employees ADD COLUMN IF NOT EXISTS team_id UUID;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS team_name VARCHAR(100);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS designation_name VARCHAR(100);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS role_code VARCHAR(50) DEFAULT 'Staff';
ALTER TABLE employees
    DROP CONSTRAINT IF EXISTS fk_employees_team;
ALTER TABLE employees
    ADD CONSTRAINT fk_employees_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL;

-- ============================================================================
-- 3. STORAGE & REPOSITORY FILE OBJECTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS file_objects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    storage_bucket VARCHAR(100) NOT NULL DEFAULT 'firm-documents',
    storage_path TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(100),
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    file_category VARCHAR(50) DEFAULT 'General',
    version INT NOT NULL DEFAULT 1,
    checksum_sha256 VARCHAR(64),
    uploaded_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    uploaded_by_name VARCHAR(150),
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. CLIENTS 360, CONTACTS, ADDRESSES & REGISTRATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_code VARCHAR(30) NOT NULL UNIQUE,
    client_name VARCHAR(200) NOT NULL,
    legal_name VARCHAR(200) NOT NULL,
    nick_name VARCHAR(100),
    folder_name VARCHAR(150),
    reference_name VARCHAR(150),
    constitution VARCHAR(50) NOT NULL DEFAULT 'Proprietorship',
    category VARCHAR(50),
    nature_of_income TEXT,
    relationship_manager_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE clients ADD COLUMN IF NOT EXISTS nick_name VARCHAR(100);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS folder_name VARCHAR(150);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS reference_name VARCHAR(150);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS nature_of_income TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS category VARCHAR(50);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS remarks TEXT;

CREATE TABLE IF NOT EXISTS client_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    contact_person VARCHAR(150) NOT NULL,
    designation VARCHAR(100),
    mobile_number VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    address_type VARCHAR(50) NOT NULL DEFAULT 'Registered',
    street_address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pin_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'India',
    is_primary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
    pan VARCHAR(20),
    gstin VARCHAR(30),
    cin VARCHAR(30),
    dob_or_doi DATE,
    additional_registrations JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_bank_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    bank_name VARCHAR(150) NOT NULL,
    account_number_encrypted TEXT NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    account_type VARCHAR(50) NOT NULL DEFAULT 'Current',
    is_primary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    file_id UUID NOT NULL REFERENCES file_objects(id) ON DELETE CASCADE,
    document_type VARCHAR(100) NOT NULL,
    document_number VARCHAR(100),
    valid_until DATE,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    verified_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. SERVICES & ENGAGEMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_code VARCHAR(30) NOT NULL UNIQUE,
    service_name VARCHAR(150) NOT NULL,
    description TEXT,
    default_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    default_gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    billing_type VARCHAR(50) NOT NULL DEFAULT 'Recurring',
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_engagements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    agreed_fee NUMERIC(12, 2) NOT NULL,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    billing_frequency VARCHAR(50) NOT NULL DEFAULT 'Monthly',
    payment_terms VARCHAR(100) DEFAULT 'Immediate',
    relationship_manager_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE clients ADD COLUMN IF NOT EXISTS nick_name VARCHAR(100);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS folder_name VARCHAR(150);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS reference_name VARCHAR(150);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS nature_of_income TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS category VARCHAR(50);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS remarks TEXT;

CREATE TABLE IF NOT EXISTS service_fee_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_engagement_id UUID NOT NULL REFERENCES service_engagements(id) ON DELETE CASCADE,
    effective_from DATE NOT NULL,
    fee_amount NUMERIC(12, 2) NOT NULL,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    reason_for_change TEXT,
    approved_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 6. WORKFLOW TEMPLATES & CASCADE STAGES
-- ============================================================================

CREATE TABLE IF NOT EXISTS workflow_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    workflow_name VARCHAR(150) NOT NULL UNIQUE,
    workflow_code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    whatsapp_enabled BOOLEAN DEFAULT true,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_template_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_template_id UUID NOT NULL REFERENCES workflow_templates(id) ON DELETE CASCADE,
    version_number INT NOT NULL DEFAULT 1,
    is_published BOOLEAN NOT NULL DEFAULT false,
    definition JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(workflow_template_id, version_number)
);

CREATE TABLE IF NOT EXISTS workflow_stages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_template_id UUID NOT NULL REFERENCES workflow_templates(id) ON DELETE CASCADE,
    stage_name VARCHAR(150) NOT NULL,
    stage_order INT NOT NULL DEFAULT 1,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_template_id UUID NOT NULL REFERENCES workflow_templates(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    milestone_order INT NOT NULL DEFAULT 1,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_sub_stages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_stage_id UUID NOT NULL REFERENCES workflow_stages(id) ON DELETE CASCADE,
    sub_stage_name VARCHAR(150) NOT NULL,
    sub_stage_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_stage_id UUID NOT NULL REFERENCES workflow_stages(id) ON DELETE CASCADE,
    workflow_sub_stage_id UUID REFERENCES workflow_sub_stages(id) ON DELETE SET NULL,
    task_name VARCHAR(200) NOT NULL,
    task_order INT NOT NULL DEFAULT 1,
    duration_days INT NOT NULL DEFAULT 1,
    start_day_offset INT NOT NULL DEFAULT 0,
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
    default_assignee_role VARCHAR(50),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_subtasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_task_id UUID NOT NULL REFERENCES workflow_tasks(id) ON DELETE CASCADE,
    subtask_name VARCHAR(200) NOT NULL,
    subtask_order INT NOT NULL DEFAULT 1,
    duration_days INT NOT NULL DEFAULT 1,
    start_day_offset INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_conditions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_stage_id UUID NOT NULL REFERENCES workflow_stages(id) ON DELETE CASCADE,
    target_stage_id UUID NOT NULL REFERENCES workflow_stages(id) ON DELETE CASCADE,
    condition_expression TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. PROJECTS & WORKFLOW EXECUTION
-- ============================================================================

CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_code VARCHAR(30) NOT NULL UNIQUE,
    project_name VARCHAR(200) NOT NULL,
    project_type VARCHAR(50) NOT NULL DEFAULT 'Client Project',
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    service_engagement_id UUID REFERENCES service_engagements(id) ON DELETE SET NULL,
    description TEXT,
    project_manager_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'In Progress',
    progress_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'Contributor',
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(project_id, employee_id)
);

CREATE TABLE IF NOT EXISTS project_milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_workflows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    workflow_template_id UUID REFERENCES workflow_templates(id) ON DELETE SET NULL,
    current_stage_id UUID REFERENCES workflow_stages(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_workflow_stages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_workflow_id UUID NOT NULL REFERENCES project_workflows(id) ON DELETE CASCADE,
    stage_id UUID NOT NULL REFERENCES workflow_stages(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    sign_off_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 8. TASKS, SUBTASKS, ASSIGNMENTS & DISCUSSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_code VARCHAR(30) NOT NULL UNIQUE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    project_workflow_stage_id UUID REFERENCES project_workflow_stages(id) ON DELETE SET NULL,
    title VARCHAR(250) NOT NULL,
    description TEXT,
    assigned_employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
    start_date DATE DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'To Do',
    category_id VARCHAR(100),
    sub_category_id VARCHAR(100),
    milestone_id VARCHAR(100),
    milestone_title VARCHAR(200),
    stage_id VARCHAR(100),
    stage_title VARCHAR(200),
    sub_stage_id VARCHAR(100),
    sub_stage_title VARCHAR(200),
    whatsapp_enabled BOOLEAN DEFAULT true,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Drop legacy hardcoded status constraint if present from earlier migrations to support dynamic statuses
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check;
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_priority_check;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS category_id VARCHAR(100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sub_category_id VARCHAR(100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS milestone_id VARCHAR(100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS milestone_title VARCHAR(200);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS stage_id VARCHAR(100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS stage_title VARCHAR(200);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sub_stage_id VARCHAR(100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sub_stage_title VARCHAR(200);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS whatsapp_enabled BOOLEAN DEFAULT true;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS client_name VARCHAR(200);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_billable BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billed_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS remaining_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pending_approval_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_status VARCHAR(30) NOT NULL DEFAULT 'To Be Billed';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_description TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'INR';

CREATE TABLE IF NOT EXISTS task_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(task_id, employee_id)
);

CREATE TABLE IF NOT EXISTS task_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    file_id UUID NOT NULL REFERENCES file_objects(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 9. INVOICING, BILLING & PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS invoice_sequences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    financial_year VARCHAR(10) NOT NULL,
    prefix VARCHAR(20) NOT NULL DEFAULT 'INV',
    next_number INT NOT NULL DEFAULT 1,
    padding INT NOT NULL DEFAULT 4,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(financial_year, prefix)
);

CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    service_engagement_id UUID REFERENCES service_engagements(id) ON DELETE SET NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_amount NUMERIC(12, 2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
    status VARCHAR(30) NOT NULL DEFAULT 'Draft',
    pdf_file_id UUID REFERENCES file_objects(id) ON DELETE SET NULL,
    notes TEXT,
    terms_and_conditions TEXT,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    item_order INT NOT NULL DEFAULT 1,
    description TEXT NOT NULL,
    hsn_sac VARCHAR(20),
    quantity NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    unit_price NUMERIC(12, 2) NOT NULL,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    line_total NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_number VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(12, 2) NOT NULL,
    payment_mode VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
    transaction_reference VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'Cleared',
    recorded_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    allocated_amount NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS credit_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    credit_note_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL,
    reason TEXT NOT NULL,
    issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    reminder_type VARCHAR(50) NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    channel VARCHAR(30) NOT NULL DEFAULT 'Email',
    recipient_email VARCHAR(255),
    recipient_phone VARCHAR(20),
    status VARCHAR(30) NOT NULL DEFAULT 'Sent'
);

-- ============================================================================
-- 9B. CENTRALIZED FINANCE: BULK BATCHES, RECURRING INVOICES & APPROVAL REQUESTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS bulk_invoice_batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    batch_code VARCHAR(50) NOT NULL UNIQUE,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_by_name VARCHAR(150),
    total_clients INT NOT NULL DEFAULT 0,
    total_tasks INT NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending Approval',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recurring_invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    schedule_code VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    client_name VARCHAR(200) NOT NULL,
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    service_name VARCHAR(200),
    title VARCHAR(250) NOT NULL,
    description TEXT,
    frequency VARCHAR(30) NOT NULL DEFAULT 'Monthly',
    base_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    next_billing_date DATE NOT NULL,
    last_generated_date DATE,
    invoices_generated_count INT NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    auto_submit_for_approval BOOLEAN NOT NULL DEFAULT true,
    notes TEXT,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_by_name VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_number VARCHAR(50) NOT NULL UNIQUE,
    request_type VARCHAR(30) NOT NULL DEFAULT 'single',
    bulk_batch_id UUID REFERENCES bulk_invoice_batches(id) ON DELETE SET NULL,
    recurring_invoice_id UUID REFERENCES recurring_invoices(id) ON DELETE SET NULL,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    client_name VARCHAR(200) NOT NULL,
    client_legal_name VARCHAR(200),
    client_gstin VARCHAR(50),
    client_address TEXT,
    requested_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    requested_by_name VARCHAR(150),
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_gst NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    place_of_supply VARCHAR(100) DEFAULT 'Tamil Nadu',
    is_interstate BOOLEAN DEFAULT false,
    notes TEXT,
    terms_conditions TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending Approval',
    approved_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    approved_by_name VARCHAR(150),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    generated_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    generated_invoice_number VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_request_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_request_id UUID NOT NULL REFERENCES invoice_requests(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    task_code VARCHAR(50),
    task_title VARCHAR(250),
    description TEXT NOT NULL,
    sac_code VARCHAR(20),
    billable_task_total NUMERIC(12, 2) DEFAULT 0.00,
    billable_task_remaining NUMERIC(12, 2) DEFAULT 0.00,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_approval_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_request_id UUID NOT NULL REFERENCES invoice_requests(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    actor_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    actor_name VARCHAR(150) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 10. NOTIFICATIONS, AUDIT & SYSTEM CONFIGURATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50),
    entity_id VARCHAR(100),
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    actor_name VARCHAR(150) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100),
    details JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS approval_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    approval_type VARCHAR(50) NOT NULL,
    requested_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS office_geo_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    office_name VARCHAR(100) NOT NULL,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    radius_meters INT NOT NULL DEFAULT 100,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    status VARCHAR(30) NOT NULL DEFAULT 'Present',
    check_in_lat NUMERIC(10, 7),
    check_in_lng NUMERIC(10, 7),
    is_within_geo BOOLEAN DEFAULT true,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(employee_id, attendance_date)
);

-- ============================================================================
-- 11. PRACTICE TASK CATEGORIES, SUB-GROUPS, STATUSES & RECYCLE BIN
-- ============================================================================

CREATE TABLE IF NOT EXISTS task_statuses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    status_order INT NOT NULL DEFAULT 1,
    name VARCHAR(50) NOT NULL UNIQUE,
    label VARCHAR(50) NOT NULL UNIQUE,
    color VARCHAR(30) NOT NULL DEFAULT 'slate',
    is_terminal BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_categories (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    description TEXT,
    color VARCHAR(30) NOT NULL DEFAULT 'violet',
    icon VARCHAR(50) NOT NULL DEFAULT 'Layers',
    whatsapp_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_sub_categories (
    id VARCHAR(100) PRIMARY KEY,
    category_id VARCHAR(100) NOT NULL REFERENCES task_categories(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    description TEXT,
    whatsapp_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS universal_recycle_bin (
    id VARCHAR(100) PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    entity_name VARCHAR(255) NOT NULL,
    entity_code VARCHAR(50),
    data JSONB NOT NULL,
    deleted_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    deleted_by_name VARCHAR(150),
    deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    permanent_delete_eligible_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS whatsapp_templates (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    content TEXT NOT NULL,
    template_type VARCHAR(50) NOT NULL DEFAULT 'general',
    variables JSONB DEFAULT '[]'::jsonb,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 12. ENCRYPTED CREDENTIAL VAULT & AUDIT TRAIL (AES-256-GCM READY)
-- ============================================================================

CREATE TABLE IF NOT EXISTS vault_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_name TEXT NOT NULL,
    login_url TEXT,
    username TEXT NOT NULL,
    password_encrypted TEXT NOT NULL,
    registered_email TEXT,
    registered_mobile TEXT,
    account_holder_name TEXT,
    category TEXT DEFAULT 'Taxation',
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    client_name TEXT,
    assigned_employee_ids JSONB DEFAULT '[]'::jsonb,
    assigned_employee_names TEXT,
    notes TEXT,
    password_history JSONB DEFAULT '[]'::jsonb,
    last_password_changed_at TIMESTAMPTZ DEFAULT NOW(),
    rotation_reminder_days INT DEFAULT 90,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_by_name TEXT
);

CREATE TABLE IF NOT EXISTS vault_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id UUID,
    portal_name TEXT NOT NULL,
    action TEXT NOT NULL,
    performed_by_id UUID,
    performed_by_name TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    details TEXT,
    client_name TEXT
);

-- ============================================================================
-- 13. PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
CREATE INDEX IF NOT EXISTS idx_client_contacts_client_id ON client_contacts(client_id);
CREATE INDEX IF NOT EXISTS idx_client_addresses_client_id ON client_addresses(client_id);
CREATE INDEX IF NOT EXISTS idx_client_bank_accounts_client_id ON client_bank_accounts(client_id);
CREATE INDEX IF NOT EXISTS idx_service_engagements_client_id ON service_engagements(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_employee ON tasks(assigned_employee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_category_id ON tasks(category_id);
CREATE INDEX IF NOT EXISTS idx_tasks_sub_category_id ON tasks(sub_category_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_task ON task_assignments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_emp ON task_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_client_id ON payments(client_id);
CREATE INDEX IF NOT EXISTS idx_vault_credentials_client ON vault_credentials(client_id);
CREATE INDEX IF NOT EXISTS idx_vault_audit_logs_cred ON vault_audit_logs(credential_id);

-- ============================================================================
-- 14. ROW LEVEL SECURITY (RLS) & DIRECT WEB ACCESS POLICIES
-- ============================================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE designations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_fee_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_sub_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_workflow_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE office_geo_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_sub_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE universal_recycle_bin ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_invoice_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_approval_logs ENABLE ROW LEVEL SECURITY;

-- Apply Open Access Policies to enable persistent read/write for all application modules
DO $$
DECLARE
    tbl text;
    tbls text[] := ARRAY[
        'roles', 'permissions', 'role_permissions', 'users', 'user_roles',
        'departments', 'designations', 'employees', 'employee_private_details',
        'teams', 'team_members', 'file_objects', 'clients', 'client_contacts',
        'client_addresses', 'client_registrations', 'client_bank_accounts', 'client_documents',
        'services', 'service_engagements', 'service_fee_records', 'workflow_templates',
        'workflow_template_versions', 'workflow_stages', 'workflow_milestones',
        'workflow_sub_stages', 'workflow_tasks', 'workflow_subtasks', 'workflow_conditions',
        'projects', 'project_assignments', 'project_milestones', 'project_workflows',
        'project_workflow_stages', 'tasks', 'task_assignments', 'task_comments',
        'task_attachments', 'task_status_history', 'invoice_sequences', 'invoices',
        'invoice_items', 'payments', 'payment_allocations', 'credit_notes',
        'payment_reminders', 'notifications', 'activity_logs', 'system_settings',
        'approval_records', 'office_geo_configs', 'attendance_records', 'task_statuses',
        'task_categories', 'task_sub_categories', 'universal_recycle_bin', 'whatsapp_templates',
        'vault_credentials', 'vault_audit_logs', 'bulk_invoice_batches', 'recurring_invoices',
        'invoice_requests', 'invoice_request_items', 'invoice_approval_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tbls LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Direct access to %I" ON %I;', tbl, tbl);
        EXECUTE format('CREATE POLICY "Direct access to %I" ON %I FOR ALL USING (true) WITH CHECK (true);', tbl, tbl);
    END LOOP;
END $$;

-- ============================================================================
-- ============================================================================
-- 15. PURE DDL SCHEMA COMPLETE (NO INSERT / ZERO SEED DATA)
-- This schema contains only tables, constraints, indexes, triggers and RLS policies.
-- Zero mock data, zero dummy clients, zero mock tasks, and zero seed records.
-- Add roles, statuses, categories, templates, and records through the application.
-- ============================================================================

-- SOURCE: d:\New folder (3) - Copy\supabase\finance_invoice_management_schema.sql

-- ============================================================================
-- PMS FINANCE & INVOICE MANAGEMENT - DDL SCHEMA / MIGRATION SCRIPT
-- Pure DDL Script: Zero Mock Data, Zero INSERT statements.
-- Safe to run on new or existing Supabase PostgreSQL databases.
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TASK MANAGEMENT - BILLING INTEGRATION COLUMNS & DYNAMIC STATUS
-- ============================================================================
-- Drop legacy hardcoded status constraint if present from older schemas
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check;
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_priority_check;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_billable BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billed_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS remaining_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pending_approval_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_status VARCHAR(50) NOT NULL DEFAULT 'To Be Billed';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS billing_description TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'INR';

-- Constraint on billing_status
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_tasks_billing_status'
    ) THEN
        ALTER TABLE tasks ADD CONSTRAINT chk_tasks_billing_status 
            CHECK (billing_status IN ('To Be Billed', 'Partially Billed', 'Billed'));
    END IF;
END $$;

-- Indexes for task billing queries
CREATE INDEX IF NOT EXISTS idx_tasks_billing ON tasks(is_billable, billing_status);
CREATE INDEX IF NOT EXISTS idx_tasks_billable_client ON tasks(client_id, is_billable, status);

-- ============================================================================
-- 2. BULK INVOICE BATCHES
-- ============================================================================
CREATE TABLE IF NOT EXISTS bulk_invoice_batches (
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

-- Defensive upgrades for bulk_invoice_batches
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS batch_code VARCHAR(100);
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS batch_name VARCHAR(255);
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(150);
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS total_clients INT DEFAULT 0;
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS total_tasks INT DEFAULT 0;
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS total_amount NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE bulk_invoice_batches ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pending Approval';

CREATE INDEX IF NOT EXISTS idx_bulk_batches_status ON bulk_invoice_batches(status);

-- ============================================================================
-- 3. RECURRING INVOICES (RETAINERS - INDEPENDENT OF TASKS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS recurring_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_code VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    client_name VARCHAR(200) NOT NULL DEFAULT '',
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    service_name VARCHAR(200),
    title VARCHAR(250) NOT NULL DEFAULT '',
    description TEXT,
    frequency VARCHAR(50) NOT NULL DEFAULT 'Monthly',
    base_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    tax_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    next_billing_date DATE NOT NULL DEFAULT CURRENT_DATE,
    last_generated_date DATE,
    invoices_generated_count INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'Active',
    auto_submit_for_approval BOOLEAN NOT NULL DEFAULT true,
    notes TEXT,
    created_by UUID,
    created_by_name VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Defensive upgrades for recurring_invoices
ALTER TABLE recurring_invoices ADD COLUMN IF NOT EXISTS schedule_code VARCHAR(50);
ALTER TABLE recurring_invoices ADD COLUMN IF NOT EXISTS client_name VARCHAR(200) DEFAULT '';
ALTER TABLE recurring_invoices ADD COLUMN IF NOT EXISTS title VARCHAR(250) DEFAULT '';
ALTER TABLE recurring_invoices ADD COLUMN IF NOT EXISTS base_amount NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE recurring_invoices ADD COLUMN IF NOT EXISTS auto_submit_for_approval BOOLEAN DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_recurring_invoices_client ON recurring_invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_recurring_invoices_next_date ON recurring_invoices(next_billing_date, status);

-- ============================================================================
-- 4. INVOICE REQUESTS (APPROVAL PIPELINE FOR SINGLE, BULK, & RECURRING)
-- ============================================================================
CREATE TABLE IF NOT EXISTS invoice_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_number VARCHAR(100) NOT NULL UNIQUE,
    request_type VARCHAR(50) NOT NULL DEFAULT 'SINGLE', -- 'SINGLE', 'BULK', 'RECURRING'
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    bulk_batch_id UUID,
    recurring_profile_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Approval',
    subtotal NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_gst NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    place_of_supply VARCHAR(100) DEFAULT 'Tamil Nadu',
    is_interstate BOOLEAN DEFAULT false,
    notes TEXT,
    terms_conditions TEXT,
    rejection_reason TEXT,
    generated_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    generated_invoice_number VARCHAR(100),
    requested_by_id UUID,
    requested_by_name VARCHAR(150),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    approved_by UUID,
    approved_by_name VARCHAR(150),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure all columns exist on invoice_requests
ALTER TABLE invoice_requests ADD COLUMN IF NOT EXISTS request_type VARCHAR(50) DEFAULT 'SINGLE';
ALTER TABLE invoice_requests ADD COLUMN IF NOT EXISTS bulk_batch_id UUID;
ALTER TABLE invoice_requests ADD COLUMN IF NOT EXISTS recurring_profile_id UUID;
ALTER TABLE invoice_requests ADD COLUMN IF NOT EXISTS total_amount NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE invoice_requests ADD COLUMN IF NOT EXISTS grand_total NUMERIC(15,2) DEFAULT 0.00;

-- Clean up any orphaned bulk_batch_id and recurring_profile_id before adding foreign key constraints
UPDATE invoice_requests 
SET bulk_batch_id = NULL 
WHERE bulk_batch_id IS NOT NULL 
  AND bulk_batch_id NOT IN (SELECT id FROM bulk_invoice_batches);

UPDATE invoice_requests 
SET recurring_profile_id = NULL 
WHERE recurring_profile_id IS NOT NULL 
  AND recurring_profile_id NOT IN (SELECT id FROM recurring_invoices);

-- Add foreign key constraint safely
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'invoice_requests_bulk_batch_id_fkey'
    ) THEN
        ALTER TABLE invoice_requests 
            ADD CONSTRAINT invoice_requests_bulk_batch_id_fkey 
            FOREIGN KEY (bulk_batch_id) REFERENCES bulk_invoice_batches(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'invoice_requests_recurring_profile_id_fkey'
    ) THEN
        ALTER TABLE invoice_requests 
            ADD CONSTRAINT invoice_requests_recurring_profile_id_fkey 
            FOREIGN KEY (recurring_profile_id) REFERENCES recurring_invoices(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_invoice_requests_client ON invoice_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_invoice_requests_status ON invoice_requests(status);
CREATE INDEX IF NOT EXISTS idx_invoice_requests_batch ON invoice_requests(bulk_batch_id);

-- ============================================================================
-- 5. INVOICE REQUEST ITEMS (LINKED TO TASKS OR RECURRING SERVICES)
-- ============================================================================
CREATE TABLE IF NOT EXISTS invoice_request_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_request_id UUID NOT NULL REFERENCES invoice_requests(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    task_code VARCHAR(50),
    task_title VARCHAR(250),
    description TEXT NOT NULL,
    sac_code VARCHAR(50) DEFAULT '998222',
    billable_task_total NUMERIC(15,2) DEFAULT 0.00,
    billable_task_remaining NUMERIC(15,2) DEFAULT 0.00,
    quantity NUMERIC(10,2) NOT NULL DEFAULT 1.00,
    unit_price NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Defensive schema upgrade: ensure all columns exist
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS invoice_request_id UUID REFERENCES invoice_requests(id) ON DELETE CASCADE;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES tasks(id) ON DELETE SET NULL;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS task_code VARCHAR(50);
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS task_title VARCHAR(250);
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS sac_code VARCHAR(50) DEFAULT '998222';
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS billable_task_total NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS billable_task_remaining NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS amount NUMERIC(15,2) DEFAULT 0.00;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) DEFAULT 18.00;
ALTER TABLE invoice_request_items ADD COLUMN IF NOT EXISTS total_amount NUMERIC(15,2) DEFAULT 0.00;

CREATE INDEX IF NOT EXISTS idx_req_items_invoice_req ON invoice_request_items(invoice_request_id);
CREATE INDEX IF NOT EXISTS idx_req_items_task ON invoice_request_items(task_id);

-- ============================================================================
-- 6. INVOICE APPROVAL AUDIT LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS invoice_approval_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_request_id UUID NOT NULL REFERENCES invoice_requests(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    actor_id UUID,
    actor_name VARCHAR(150) NOT NULL,
    actor_role VARCHAR(100) DEFAULT 'Admin',
    notes TEXT,
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE invoice_approval_logs ADD COLUMN IF NOT EXISTS invoice_request_id UUID REFERENCES invoice_requests(id) ON DELETE CASCADE;
ALTER TABLE invoice_approval_logs ADD COLUMN IF NOT EXISTS actor_name VARCHAR(150);
ALTER TABLE invoice_approval_logs ADD COLUMN IF NOT EXISTS action VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_approval_logs_invoice_req ON invoice_approval_logs(invoice_request_id);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) & OPEN ACCESS POLICIES
-- ============================================================================
ALTER TABLE bulk_invoice_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_approval_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl text;
    tbls text[] := ARRAY[
        'bulk_invoice_batches',
        'recurring_invoices',
        'invoice_requests',
        'invoice_request_items',
        'invoice_approval_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tbls LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Direct access to %I" ON %I;', tbl, tbl);
        EXECUTE format('CREATE POLICY "Direct access to %I" ON %I FOR ALL USING (true) WITH CHECK (true);', tbl, tbl);
    END LOOP;
END $$;

-- SOURCE: d:\New folder (3) - Copy\supabase\run_all_missing_migrations.sql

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
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'code'
    ) THEN
        INSERT INTO public.roles (name, code, description, hierarchy_level, is_system)
        VALUES ('Client', 'CLIENT', 'External client organization representative with portal access', 100, true)
        ON CONFLICT (code) DO NOTHING;
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'role_code'
    ) THEN
        INSERT INTO public.roles (role_name, role_code, description, is_system_role)
        VALUES ('Client', 'CLIENT', 'External client organization representative with portal access', true)
        ON CONFLICT (role_code) DO NOTHING;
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

-- SOURCE: d:\New folder (3) - Copy\supabase\FIX_MISSING_TRIAL_AND_COLUMNS.sql

-- ============================================================================
-- FIX MISSING TABLES & COLUMNS FOR SUPABASE PROJECT (ueayddtooamvcxqlfdps)
-- Run this in Supabase Dashboard -> SQL Editor -> Run
-- Safe & idempotent (uses IF NOT EXISTS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TRIAL & FEATURE LOCKDOWN TABLES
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

-- 2. FIX MISSING COLUMNS ON EXISTING TABLES
ALTER TABLE IF EXISTS public.designations ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE IF EXISTS public.whatsapp_templates ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE IF EXISTS public.task_statuses ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS public.workflow_tasks ADD COLUMN IF NOT EXISTS sequence_number INTEGER DEFAULT 0;
ALTER TABLE IF EXISTS public.workflow_milestones ADD COLUMN IF NOT EXISTS sequence_number INTEGER DEFAULT 0;

-- Add teams -> employees foreign key if missing
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'teams')
     AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'employees') THEN
    ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS supervisor_id UUID;
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE constraint_name = 'teams_supervisor_id_fkey' AND table_name = 'teams'
    ) THEN
      ALTER TABLE public.teams
        ADD CONSTRAINT teams_supervisor_id_fkey
        FOREIGN KEY (supervisor_id) REFERENCES public.employees(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';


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
