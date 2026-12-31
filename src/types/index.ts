// ============================================================================
// PROFESSIONAL SERVICE MANAGEMENT SYSTEM (PMS) — TYPES
// ============================================================================

export type RoleCode = 
  | 'SUPER_ADMIN' 
  | 'ADMIN'
  | 'DIRECTOR' 
  | 'HEAD' 
  | 'SUPERVISOR' 
  | 'EMPLOYEE' 
  | 'TRAINEE'
  | 'CLIENT';

export interface Role {
  id: string;
  name: string;
  code: RoleCode;
  description: string;
  hierarchy_level: number;
  is_system: boolean;
}

export interface Permission {
  id: string;
  module: string;
  action: string;
  code: string;
  description: string;
}

export interface Designation {
  id: string;
  title: string;
  code: string;
  level: number;
  description?: string;
}

export type DashboardTier = 
  | 'TIER_1_ADMIN'
  | 'TIER_2_MANAGEMENT' 
  | 'TIER_3_EXECUTION' 
  | 'TIER_4_TRAINING';

export interface EmployeeDashboardConfig {
  tier: DashboardTier;
  // Dashboard Section Visibility (What to show and not show)
  show_kpi_cards?: boolean;
  show_workload_chart?: boolean;
  show_deliverable_assignment?: boolean;
  show_review_approvals?: boolean;
  show_workpapers_hub?: boolean;
  show_filings_calendar?: boolean;
  show_reconciliation_hub?: boolean;
  show_training_checklist?: boolean;
  show_team_overview?: boolean;
  show_quick_actions?: boolean;
  show_activity_stream?: boolean;

  // Granular Operational Visibility & Permissions
  can_view_client_contact_details?: boolean;
  can_view_client_fees_billing?: boolean;
  can_assign_deliverables?: boolean;
  can_approve_deliverables?: boolean;
  can_export_reports?: boolean;
  can_access_vault?: boolean;
  can_view_vault?: boolean;
  can_view_tasks?: boolean;
  can_access_administration?: boolean;
  can_access_trackers?: boolean;
  can_access_documents?: boolean;
  can_access_workflows?: boolean;
  can_access_attendance?: boolean;
  can_edit_vault?: boolean;
  can_edit_clients?: boolean;
  can_edit_tasks?: boolean;
  can_edit_services?: boolean;
  can_edit_invoices?: boolean;
  can_edit_documents?: boolean;
  can_manage_workpapers?: boolean;
  can_vouch_reconciliations?: boolean;
  scope_all_team_work?: boolean; // false = strictly assigned only
}

export interface WorkpaperItem {
  id: string;
  reference_no: string;
  title: string;
  client_id?: string;
  client_name?: string;
  service_category?: string;
  task_id?: string;
  task_code?: string;
  prepared_by_id: string;
  prepared_by_name: string;
  reviewed_by_id?: string;
  reviewed_by_name?: string;
  status: 'Drafting' | 'In Progress' | 'Ready for Review' | 'Verified & Signed-off';
  filing_date?: string;
  filing_form?: string;
  file_name?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ReconciliationItem {
  id: string;
  reference_no: string;
  client_id?: string;
  client_name?: string;
  reconciliation_type: 'Bank & Cash' | 'Ledger vs Statement' | 'GST 2B vs Books' | 'TDS 26AS vs Books';
  task_id?: string;
  task_code?: string;
  assigned_to_id: string;
  assigned_to_name: string;
  supervisor_id?: string;
  supervisor_name?: string;
  total_records?: number;
  matched_count?: number;
  discrepancy_count?: number;
  status: 'In Progress' | 'Vouching Done' | 'Under Review' | 'Reconciled';
  period?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  employee_code: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  mobile_number: string;
  father_name?: string;
  date_of_birth?: string;
  designation_id?: string;
  designation_name?: string;
  supervisor_id?: string;
  supervisor_name?: string;
  team_id?: string;
  team_name?: string;
  joining_date: string;
  employment_status: 'Active' | 'Inactive' | 'Probation' | 'Notice Period' | 'Terminated';
  is_active: boolean;
  role_code?: RoleCode;
  client_id?: string;
  dashboard_tier?: DashboardTier;
  dashboard_config?: EmployeeDashboardConfig;
  assigned_projects_count?: number;
  assigned_tasks_count?: number;
  completed_tasks_count?: number;
  created_at: string;
}

export interface EmployeePrivateDetails {
  id: string;
  employee_id: string;
  bank_name: string;
  account_type: 'Savings' | 'Current' | 'Salary';
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
  aadhaar_number?: string;
  remarks?: string;
}

export interface Team {
  id: string;
  name: string;
  supervisor_id?: string;
  supervisor_name?: string;
  description?: string;
  status: 'Active' | 'Inactive';
  members?: TeamMember[];
  member_count?: number;
}

export interface TeamMember {
  id: string;
  team_id: string;
  employee_id: string;
  employee_name: string;
  designation?: string;
  role_in_team: string;
  is_active: boolean;
  joined_at: string;
}

export type ClientConstitution = 
  | 'Proprietorship' 
  | 'Partnership' 
  | 'LLP' 
  | 'Private Limited' 
  | 'Public Limited' 
  | 'Individual' 
  | 'Trust' 
  | 'Society' 
  | 'HUF' 
  | 'Other';

export type ClientStatus = 'Active' | 'Inactive' | 'On Hold' | 'Archived';

export interface Client {
  id: string;
  client_code: string;
  client_name: string;
  legal_name: string;
  nick_name?: string;
  folder_name?: string;
  reference_name?: string;
  constitution: ClientConstitution;
  category?: string;
  nature_of_income?: string;
  remarks?: string;
  relationship_manager_id?: string;
  relationship_manager_name?: string;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
  
  // Section B Contact
  contact?: ClientContact;
  contacts?: ClientContact[];
  // Section B Addresses
  addresses?: ClientAddress[];
  // Section C Registrations
  registration?: ClientRegistration;
  // Bank accounts
  bank_accounts?: ClientBankAccount[];

  // Aggregated Stats
  active_services_count?: number;
  total_projects_count?: number;
  completed_projects_count?: number;
  pending_tasks_count?: number;
  total_invoiced_amount?: number;
  total_payments_received?: number;
  outstanding_amount?: number;
  advance_balance?: number;
}

export interface ClientContact {
  id: string;
  client_id: string;
  contact_person: string;
  designation?: string;
  mobile_number: string;
  email: string;
  is_primary: boolean;
}

export interface ClientAddress {
  id: string;
  client_id: string;
  address_type: 'Registered' | 'Communication' | 'Branch' | 'Factory';
  street_address: string;
  city: string;
  state: string;
  pin_code: string;
  country: string;
  is_primary: boolean;
}

export interface ClientRegistration {
  id: string;
  client_id: string;
  pan?: string;
  gstin?: string;
  cin?: string;
  dob_or_doi?: string;
  additional_registrations?: Array<{
    type: string;
    value: string;
    date_of_registration?: string;
    status?: 'Active' | 'Inactive';
    remarks?: string;
  }>;
}

export interface ClientBankAccount {
  id: string;
  client_id: string;
  bank_name: string;
  account_number: string;
  account_holder_name?: string;
  ifsc_code: string;
  branch_name?: string;
  account_type: string;
  upi_id?: string;
  is_primary: boolean;
}

export interface Service {
  id: string;
  service_code?: string;
  service_name: string;
  description: string;
  default_fee: number;
  default_gst_rate: number;
  billing_type: 'One-time' | 'Recurring';
  status: 'Active' | 'Inactive';
  created_at: string;
  updated_at?: string;
}

export type BillingFrequency = 'One-time' | 'Monthly' | 'Quarterly' | 'Half-yearly' | 'Annually' | 'Custom';
export type EngagementStatus = 'Active' | 'Completed' | 'Paused' | 'Terminated';

export interface ServiceEngagement {
  id: string;
  client_id: string;
  client_name?: string;
  service_id: string;
  service_name?: string;
  service_code?: string;
  agreed_fee: number;
  gst_rate: number;
  billing_frequency: BillingFrequency;
  payment_terms: string;
  relationship_manager_id?: string;
  relationship_manager_name?: string;
  start_date: string;
  end_date?: string;
  status: EngagementStatus;
  remarks?: string;
  created_at: string;
  fee_revisions?: ServiceFeeRecord[];
}

export interface ServiceFeeRecord {
  id: string;
  engagement_id: string;
  old_fee: number;
  new_fee: number;
  effective_from: string;
  reason: string;
  revised_by_name?: string;
  created_at: string;
}

export type ProjectType = 'Client Project' | 'Internal Project' | 'General Project';
export type ProjectPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type ProjectStatus = 'Not Started' | 'In Progress' | 'Under Review' | 'On Hold' | 'Completed' | 'Cancelled';

export interface Project {
  id: string;
  project_code: string;
  project_name: string;
  project_type: ProjectType;
  client_id?: string;
  client_name?: string;
  service_engagement_id?: string;
  service_name?: string;
  description: string;
  project_manager_id?: string;
  project_manager_name?: string;
  priority: ProjectPriority;
  start_date: string;
  due_date: string;
  status: ProjectStatus;
  progress_percentage: number;
  assigned_employees?: Array<{ id: string; full_name: string; role_in_project?: string }>;
  tasks?: Task[];
  created_at: string;
  updated_at: string;
}

export type TaskStatusColor = "slate" | "violet" | "amber" | "sky" | "rose" | "emerald";

export interface TaskStatusConfig {
  id: string;
  label: string;
  color: TaskStatusColor;
  isCompleted?: boolean;
}

export type TaskStatus = string;

export type TaskBillingStatus = 'To Be Billed' | 'Partially Billed' | 'Billed';

export interface TaskSubCategory {
  id: string;
  category_id: string;
  name: string;
  code?: string;
  description?: string;
  whatsapp_enabled?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TaskCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  color?: string;
  icon?: string;
  whatsapp_enabled?: boolean;
  sub_categories: TaskSubCategory[];
  created_at: string;
  updated_at?: string;
}

export interface Task {
  id: string;
  task_code: string;
  project_id?: string;
  project_name?: string;
  workflow_id?: string;
  workflow_name?: string;
  client_id?: string;
  client_name?: string;
  service_id?: string;
  service_name?: string;
  service_engagement_id?: string;
  parent_task_id?: string;
  category_id?: string;
  category_name?: string;
  sub_category_id?: string;
  sub_category_name?: string;
  project_workflow_stage_id?: string;
  milestone_id?: string;
  milestone_title?: string;
  stage_id?: string;
  stage_title?: string;
  sub_stage_id?: string;
  sub_stage_title?: string;
  title: string;
  description: string;
  assigned_employee_id?: string;
  assigned_employee_name?: string;
  assigned_employee_ids?: string[];
  assigned_employees?: Array<{
    id: string;
    full_name: string;
    designation?: string;
    email?: string;
  }>;
  whatsapp_enabled?: boolean;
  priority: ProjectPriority;
  start_date?: string;
  due_date: string;
  status: TaskStatus;
  created_by?: string;
  created_by_name?: string;
  completed_at?: string;
  created_at: string;
  updated_at?: string;
  subtasks?: Task[];
  comments_count?: number;
  attachments_count?: number;

  // Task Management - Finance & Billing Integration
  is_billable?: boolean;
  billing_amount?: number;
  billed_amount?: number;
  paid_amount?: number;
  remaining_amount?: number;
  pending_approval_amount?: number;
  billing_status?: TaskBillingStatus;
  billing_description?: string;
  currency?: string;
  billing_payload?: TaskBillingPayload;
}

export interface CommentReadReceipt {
  employee_id: string;
  employee_name: string;
  read_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  employee_id: string;
  employee_name: string;
  comment: string;
  read_by?: CommentReadReceipt[];
  mentioned_employee_ids?: string[];
  created_at: string;
}

export interface WorkflowDocumentAttachment {
  id: string;
  name: string;
  url?: string;
  size?: string;
  uploaded_at: string;
  uploaded_by?: string;
}

export interface WorkflowSubtaskTemplate {
  id: string;
  title: string;
  description?: string;
  start_day_offset: number;
  duration_days: number;
  start_date?: string;
  due_date?: string;
  priority?: ProjectPriority;
  status?: TaskStatus;
  assigned_employee_id?: string;
  assigned_employee_name?: string;
  default_comments?: string[];
  documents?: WorkflowDocumentAttachment[];
  subtasks?: WorkflowSubtaskTemplate[];
}

export interface WorkflowProjectTaskTemplate {
  id: string;
  task_name: string;
  description: string;
  sequence_number: number;
  start_day_offset: number;
  duration_days: number;
  start_date?: string;
  due_date?: string;
  priority: ProjectPriority;
  status: TaskStatus;
  assigned_employee_id?: string;
  assigned_employee_name?: string;
  subtasks: WorkflowSubtaskTemplate[];
  default_comments: string[];
  documents?: WorkflowDocumentAttachment[];
}

export interface WorkflowSubStageTemplate {
  id: string;
  sub_stage_name: string;
  description?: string;
  sequence_number: number;
  tasks: WorkflowProjectTaskTemplate[];
}

export interface WorkflowStageTemplate {
  id: string;
  stage_name: string;
  description?: string;
  sequence_number: number;
  sub_stages: WorkflowSubStageTemplate[];
}

export interface WorkflowMilestoneTemplate {
  id: string;
  title: string;
  description?: string;
  sequence_number: number;
  start_date?: string;
  end_date?: string;
  allocated_client_ids?: string[];
  stages: WorkflowStageTemplate[];
}

export interface WorkflowTemplate {
  id: string;
  workflow_code: string;
  workflow_name: string;
  goal_title?: string;
  service_id?: string;
  service_name?: string;
  description: string;
  is_active: boolean;
  version: number;
  stages_count?: number;
  created_at: string;
  updated_at?: string;
  whatsapp_enabled?: boolean;
  milestones?: WorkflowMilestoneTemplate[];
  template_tasks?: WorkflowProjectTaskTemplate[];
  versions?: WorkflowTemplateVersion[];
}

export interface WorkflowTemplateVersion {
  id: string;
  workflow_template_id: string;
  version_number: number;
  is_published: boolean;
  published_at?: string;
  stages: WorkflowStage[];
  conditions?: WorkflowCondition[];
}

export interface WorkflowStage {
  id: string;
  template_version_id: string;
  stage_name: string;
  description: string;
  sequence_number: number;
  default_days: number;
  tasks: WorkflowTaskTemplate[];
}

export interface WorkflowTaskTemplate {
  id: string;
  stage_id: string;
  task_name: string;
  description: string;
  sequence_number: number;
  default_days: number;
  priority: ProjectPriority;
  is_mandatory: boolean;
}

export interface WorkflowCondition {
  id: string;
  template_version_id: string;
  stage_id?: string;
  field_name: string; // e.g., 'constitution', 'gstin_available'
  operator: string;
  field_value: string;
  is_active: boolean;
}

export interface ProjectWorkflow {
  id: string;
  project_id: string;
  template_version_id: string;
  status: 'Active' | 'Completed' | 'Suspended';
  stages: ProjectWorkflowStage[];
}

export interface ProjectWorkflowStage {
  id: string;
  project_workflow_id: string;
  stage_name: string;
  description: string;
  sequence_number: number;
  assigned_supervisor_id?: string;
  assigned_supervisor_name?: string;
  start_date?: string;
  due_date?: string;
  status: 'Pending' | 'In Progress' | 'Under Review' | 'Approved' | 'Rejected';
  approved_by_name?: string;
  approved_at?: string;
  remarks?: string;
}

export type InvoiceStatus = 'Draft' | 'Finalized' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';

export interface Invoice {
  id: string;
  invoice_number: string;
  financial_year: string;
  client_id: string;
  client_name?: string;
  service_engagement_id?: string;
  service_name?: string;
  invoice_date: string;
  due_date: string;
  place_of_supply: string;
  is_interstate: boolean;
  reverse_charge: boolean;

  client_legal_name: string;
  client_address: string;
  client_pan?: string;
  client_gstin?: string;
  client_state?: string;
  client_contact?: string;

  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst: number;
  grand_total: number;
  tds_section?: string;
  tds_rate?: number;
  tds_amount?: number;
  net_payable?: number;
  paid_amount: number;
  outstanding_balance: number;

  status: InvoiceStatus;
  advance_adjusted?: number;
  terms_label?: string;
  pdf_file_object_id?: string;
  notes?: string;
  terms_conditions?: string;
  created_by_name?: string;
  finalized_at?: string;
  cancelled_at?: string;
  cancel_reason?: string;
  created_at: string;
  updated_at?: string;
  items: InvoiceItem[];
  payments?: Payment[];
}

export interface InvoiceItem {
  id: string;
  invoice_id?: string;
  service_id?: string;
  task_id?: string;
  task_code?: string;
  description: string;
  sub_description?: string;
  sac_code?: string;
  quantity: number;
  rate: number;
  discount_amount: number;
  taxable_amount: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}

export type PaymentMode = 
  | 'Bank Transfer' 
  | 'NEFT' 
  | 'RTGS' 
  | 'UPI' 
  | 'Cheque' 
  | 'Credit Card' 
  | 'Debit Card' 
  | 'Cash' 
  | 'Other';

export interface Payment {
  id: string;
  payment_number: string;
  client_id: string;
  client_name?: string;
  invoice_id?: string;
  invoice_number?: string;
  service_engagement_id?: string;
  payment_date: string;
  amount: number;
  payment_mode: PaymentMode;
  transaction_reference?: string;
  received_by?: string;
  received_by_name?: string;
  receipt_file_object_id?: string;
  remarks?: string;
  status: 'Pending' | 'Completed' | 'Bounced' | 'Refunded';
  created_at: string;
  updated_at?: string;
}

// ============================================================================
// PMS CENTRAL FINANCE & INVOICE MANAGEMENT TYPES
// ============================================================================

export type InvoiceRequestType = 'single' | 'bulk' | 'recurring';
export type InvoiceApprovalStatus = 'Pending Approval' | 'Approved' | 'Rejected';
export type RecurringFrequency = 'Weekly' | 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
export type RecurringInvoiceStatus = 'Active' | 'Paused' | 'Terminated';

export interface BulkInvoiceBatch {
  id: string;
  batch_code: string;
  created_by?: string;
  created_by_name?: string;
  total_clients: number;
  total_tasks: number;
  total_amount: number;
  status: InvoiceApprovalStatus;
  created_at: string;
}

export interface InvoiceRequestItem {
  id: string;
  invoice_request_id?: string;
  task_id?: string;
  task_code?: string;
  task_title?: string;
  description: string;
  sac_code?: string;
  billable_task_total?: number;
  billable_task_remaining?: number;
  amount: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}

export interface InvoiceRequest {
  id: string;
  request_number: string;
  request_type: InvoiceRequestType;
  bulk_batch_id?: string;
  recurring_invoice_id?: string;
  workflow_id?: string;
  workflow_name?: string;
  client_id: string;
  client_name: string;
  client_legal_name?: string;
  client_gstin?: string;
  client_address?: string;
  requested_by?: string;
  requested_by_name?: string;
  subtotal: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst: number;
  grand_total: number;
  place_of_supply: string;
  is_interstate: boolean;
  title?: string;
  notes?: string;
  admin_comment?: string;
  terms_conditions?: string;
  status: InvoiceApprovalStatus;
  approved_by?: string;
  approved_by_name?: string;
  approved_at?: string;
  rejection_reason?: string;
  generated_invoice_id?: string;
  generated_invoice_number?: string;
  created_at: string;
  updated_at: string;
  items: InvoiceRequestItem[];
}

export interface RecurringInvoice {
  id: string;
  schedule_code: string;
  client_id: string;
  client_name: string;
  workflow_id: string;
  workflow_name: string;
  task_id?: string;
  task_title?: string;
  task_code?: string;
  service_id?: string;
  service_name?: string;
  title: string;
  description?: string;
  frequency: RecurringFrequency;
  base_amount: number;
  gst_rate: number;
  tax_amount: number;
  total_amount: number;
  start_date: string;
  end_date?: string;
  next_billing_date: string;
  last_generated_date?: string;
  invoices_generated_count: number;
  status: RecurringInvoiceStatus;
  auto_submit_for_approval: boolean;
  notes?: string;
  created_by?: string;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceApprovalLog {
  id: string;
  invoice_request_id: string;
  action: 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'INVOICE_GENERATED';
  actor_id?: string;
  actor_name: string;
  notes?: string;
  created_at: string;
}

// ============================================================================
// TASK BILLING OVERVIEW & RESTRUCTURE TYPES
// ============================================================================

export interface TaskBillingFeeItem {
  id: string;
  title: string;
  description?: string;
  amount: number;
  tax_rate: number; // e.g. 18 for 18% GST
}

export interface TaskBillingReimbursement {
  id: string;
  title: string;
  description?: string;
  amount: number;
  type: 'taxable' | 'non_taxable';
  tax_rate?: number; // e.g. 18
}

export interface TaskBillingPayload {
  id: string;
  task_id: string;
  task_title?: string;
  task_code?: string;
  client_id: string;
  client_name?: string;
  category_name?: string;
  recurring_schedule_id?: string;
  recurring_schedule_code?: string;
  recurring_frequency?: string;
  is_billable: boolean;
  fee_items: TaskBillingFeeItem[];
  advance_adjustment: number;
  reimbursements: TaskBillingReimbursement[];
  service_subtotal: number;
  taxable_reimbursement_subtotal: number;
  non_taxable_reimbursement_subtotal: number;
  taxable_amount: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst: number;
  final_payable_amount: number;
  status: 'draft' | 'saved_billing' | 'invoiced';
  created_at: string;
  updated_at: string;
}

// ============================================================================
// RECEIPT & BANK RECONCILIATION TYPES
// ============================================================================

export type ReceiptType = 'Advance' | 'Set-off Claim';

export interface ReceiptAllocation {
  id?: string;
  receipt_id?: string;
  invoice_id?: string;
  invoice_number?: string;
  task_id?: string;
  task_code?: string;
  task_title?: string;
  bill_status?: 'saved_billing' | 'draft';
  allocated_amount: number;
  allocated_at?: string;
}

export interface Receipt {
  id: string;
  receipt_number: string;
  client_id: string;
  client_name: string;
  client_legal_name?: string;
  transaction_date: string;
  transaction_description: string;
  bank_reference: string;
  payment_mode: PaymentMode;
  amount: number;
  receipt_type: ReceiptType;
  allocated_amount: number;
  unallocated_amount: number;
  status: 'Active' | 'Cancelled';
  allocations: ReceiptAllocation[];
  created_by_name?: string;
  created_at: string;
  updated_at?: string;
}

export interface ClientAdvanceLedgerEntry {
  id: string;
  client_id: string;
  entry_type: 'RECEIPT_ADVANCE' | 'INVOICE_ADJUSTMENT' | 'SET_OFF_ALLOCATION' | 'REFUND';
  amount: number;
  balance_after: number;
  reference_id: string;
  reference_type: 'receipt' | 'invoice' | 'task_billing';
  notes?: string;
  created_at: string;
  created_by_name?: string;
}

// ============================================================================
// BULK INVOICE TEMPLATE & CLIENT DRAFT TYPES
// ============================================================================

export interface BulkInvoiceClientDraft {
  id: string;
  batch_id: string;
  client_id: string;
  client_name: string;
  client_legal_name: string;
  client_gstin?: string;
  client_address?: string;
  fee_items: TaskBillingFeeItem[];
  reimbursements: TaskBillingReimbursement[];
  service_subtotal: number;
  taxable_reimbursement_subtotal: number;
  non_taxable_reimbursement_subtotal: number;
  taxable_amount: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst: number;
  grand_total: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Finalized' | 'Rejected';
  invoice_request_id?: string;
  generated_invoice_id?: string;
  generated_invoice_number?: string;
  updated_at: string;
}

export interface BulkInvoiceTemplate {
  id: string;
  batch_code: string;
  title: string;
  description?: string;
  fee_items: TaskBillingFeeItem[];
  reimbursements?: TaskBillingReimbursement[];
  gst_rate: number;
  notes?: string;
  status: InvoiceApprovalStatus;
  created_at: string;
  client_drafts: BulkInvoiceClientDraft[];
}

// ============================================================================
// ACCOUNTS RECEIVABLE METRICS
// ============================================================================

export interface AccountsReceivableMetrics {
  total_invoiced: number;
  total_received: number;
  total_outstanding: number;
  total_client_advances: number;
  partially_paid_count: number;
  partially_paid_amount: number;
  fully_paid_count: number;
  fully_paid_amount: number;
  overdue_count: number;
  overdue_amount: number;
  partially_paid_invoices?: number;
  fully_paid_invoices?: number;
  overdue_invoices?: number;
}

export type DocumentCategory = 
  | 'Client' 
  | 'PAN' 
  | 'GST' 
  | 'CIN' 
  | 'Employee' 
  | 'Bank' 
  | 'Project' 
  | 'Task' 
  | 'Invoice' 
  | 'Payment Receipt' 
  | 'Workflow' 
  | 'Other';

export interface FileObject {
  id: string;
  bucket_name: string;
  r2_object_key: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  category: DocumentCategory;
  entity_type?: string;
  entity_id?: string;
  uploaded_by?: string;
  uploaded_by_name?: string;
  version_number: number;
  expiry_date?: string;
  download_url?: string;
  created_at: string;
  folder_id?: string;
  folder_name?: string;
  is_deleted?: boolean;
  deleted_at?: string;
  deleted_by?: string;
  deleted_by_name?: string;
  recovery_deadline?: string; // 25 days from deleted_at
}

export interface DocumentFolder {
  id: string;
  name: string;
  path: string;
  client_id?: string;
  client_name?: string;
  description?: string;
  created_at: string;
  created_by?: string;
  created_by_name?: string;
  is_deleted?: boolean;
  deleted_at?: string;
  deleted_by?: string;
  deleted_by_name?: string;
  recovery_deadline?: string;
}

export interface Notification {
  id: string;
  recipient_employee_id: string;
  title: string;
  message: string;
  type: 
    | 'task_assigned' 
    | 'project_created' 
    | 'task_deadline' 
    | 'task_overdue' 
    | 'workflow_stage' 
    | 'workflow_approval' 
    | 'payment_received' 
    | 'payment_pending' 
    | 'invoice_generated' 
    | 'invoice_overdue' 
    | 'document_expiring' 
    | 'task_comment_mention'
    | 'system';
  reference_type?: string;
  reference_id?: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  employee_id?: string;
  employee_name?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: Record<string, any>;
  created_at: string;
}

export interface DashboardKPIs {
  totalClients: number;
  activeClients: number;
  totalServices: number;
  activeProjects: number;
  pendingTasks: number;
  completedTasks: number;
  totalEmployees: number;
  pendingPaymentsCount: number;
  totalRevenueInvoiced: number;
  totalPaymentsReceived: number;
  outstandingReceivables: number;
}

export interface OfficeGeoConfig {
  location_name: string;
  address?: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  updated_at: string;
  updated_by_name?: string;
}

export type AttendanceStatus = 'Present' | 'Checked Out' | 'Out of Range';

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code?: string;
  date: string;
  check_in_at: string;
  check_out_at?: string;
  latitude: number;
  longitude: number;
  accuracy_meters?: number;
  distance_meters: number;
  allowed_radius_meters: number;
  status: AttendanceStatus;
  matched: boolean;
  location_name?: string;
  face_verified?: boolean;
  blinks_count?: number;
  created_at: string;
}

export type UniversalRecycleBinType =
  | 'client'
  | 'task'
  | 'category'
  | 'sub-category'
  | 'workflow'
  | 'document'
  | 'folder'
  | 'project'
  | 'vault-credential';

export interface UniversalRecycleBinItem {
  id: string;
  item_id: string;
  item_type: UniversalRecycleBinType;
  title: string;
  code?: string;
  subtitle?: string;
  category_name?: string;
  client_name?: string;
  raw_data: any;
  deleted_at: string;
  deleted_by?: string;
  deleted_by_name?: string;
  recovery_deadline: string;
}

// ============================================================================
// CREDENTIAL VAULT (AES-256-GCM SECURE PASSWORDS & PORTAL LOGINS)
// ============================================================================

export type VaultCategory =
  | 'Taxation'
  | 'Corporate / MCA'
  | 'Banking & Finance'
  | 'Payroll & Labour'
  | 'Government & DGFT'
  | 'Cloud & Software'
  | 'Other'
  | string;

export interface VaultCategoryItem {
  id: string;
  name: string;
  code: string;
  description?: string;
  color?: string;
  icon?: string;
  custom_fields?: Array<{ label: string; default_value?: string }>;
  created_at: string;
  updated_at?: string;
  is_system?: boolean;
}

export interface VaultPasswordHistoryEntry {
  id: string;
  password_encrypted: string;
  changed_at: string;
  changed_by_id?: string;
  changed_by_name: string;
}

export interface VaultCredential {
  id: string;
  portal_name: string;
  login_url: string;
  username: string;
  password_encrypted: string;
  registered_email?: string;
  registered_mobile?: string;
  account_holder_name?: string;
  category: VaultCategory;
  client_id?: string;
  client_name?: string;
  assigned_employee_ids?: string[];
  assigned_employee_names?: string;
  notes?: string;
  custom_fields?: Array<{ label: string; value: string }>;
  password_history?: VaultPasswordHistoryEntry[];
  last_password_changed_at: string;
  rotation_reminder_days: number;
  created_at: string;
  updated_at: string;
  created_by_id?: string;
  created_by_name?: string;
}

export type VaultAuditAction =
  | 'VIEW'
  | 'COPY_PASSWORD'
  | 'COPY_USERNAME'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'RESTORE'
  | 'EXPORT';

export interface VaultAuditLog {
  id: string;
  credential_id: string;
  portal_name: string;
  action: VaultAuditAction;
  performed_by_id: string;
  performed_by_name: string;
  timestamp: string;
  details?: string;
  client_name?: string;
}

export interface WhatsAppTemplate {
  id: string;
  title: string;
  category: 'Task' | 'Subtask' | 'Workflow' | 'General';
  content: string;
  created_at: string;
  updated_at?: string;
}

// ============================================================================
// CLIENT PORTAL & DASHBOARD GRAPH BUILDER TYPES
// ============================================================================

export interface ClientPortalSettings {
  id: string;
  client_id: string;
  access_enabled: boolean;
  enabled_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type ClientChartType =
  | 'Bar Chart'
  | 'Horizontal Bar Chart'
  | 'Line Chart'
  | 'Area Chart'
  | 'Pie Chart'
  | 'Doughnut Chart'
  | 'Stacked Bar Chart'
  | 'Stacked Area Chart'
  | 'Scatter Chart'
  | 'Radar Chart';

export type ClientGraphDataSource =
  | 'Projects'
  | 'Tasks'
  | 'Invoices'
  | 'Payments';

export type ClientGraphAggregation =
  | 'COUNT'
  | 'SUM'
  | 'AVG'
  | 'MIN'
  | 'MAX';

export type ClientGraphDateFilter =
  | 'ALL'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_QUARTER'
  | 'THIS_YEAR'
  | 'LAST_30_DAYS'
  | 'LAST_90_DAYS'
  | 'LAST_365_DAYS';

export interface ClientDashboardGraphConfig {
  id: string;
  client_id: string;
  graph_number: number; // 1 to 10
  graph_title: string;
  chart_type: ClientChartType;
  data_source: ClientGraphDataSource;
  x_axis: string;
  y_axis: string;
  aggregation: ClientGraphAggregation;
  date_filter: ClientGraphDateFilter;
  group_by?: string;
  is_enabled: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface ClientTaskActivity {
  id: string;
  task_id: string;
  client_id: string;
  user_id?: string;
  user_email?: string;
  user_name?: string;
  old_status?: string;
  new_status: string;
  remarks?: string;
  changed_at: string;
}

export interface ClientGraphDataResult {
  title: string;
  chart_type: ClientChartType;
  data: Record<string, any>[];
  xKey: string;
  yKeys: string[];
  aggregation: ClientGraphAggregation;
  totalRecords: number;
  summaryValue?: number | string;
}

export interface TrackerCategory {
  id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  sort_order?: number;
  created_at: string;
  updated_at?: string;
}

export interface TrackerItem {
  id: string;
  category_id: string;
  name: string;
  link: string;
  description?: string;
  icon_type?: 'excel' | 'sheets' | 'drive' | 'link' | 'document';
  tags?: string[];
  color?: string;
  sort_order?: number;
  is_pinned?: boolean;
  click_count?: number;
  created_at: string;
  updated_at?: string;
}

// ============================================================================
// TRIAL & SUBSCRIPTION MANAGEMENT TYPES
// ============================================================================

export type TrialFeatureKey =
  | 'dashboard'
  | 'clients'
  | 'vault'
  | 'tasks'
  | 'services'
  | 'workflows'
  | 'billing'
  | 'employees'
  | 'attendance'
  | 'trackers'
  | 'documents'
  | 'reports'
  | 'recycle_bin'
  | 'whatsapp'
  | 'settings';

export type TrialFeatureLocks = Record<TrialFeatureKey, boolean>;

export interface TrialUsageLimits {
  max_clients: number | null;   // null or 0 = unlimited
  max_employees: number | null; // null or 0 = unlimited
  max_tasks: number | null;     // null or 0 = unlimited
}

export interface TrialSettings {
  id: string;
  is_trial_enabled: boolean;
  plan_name: string;
  firm_name?: string;
  contact_email: string;
  contact_phone?: string;
  trial_started_at: string;
  trial_expires_at: string;
  locked_features: TrialFeatureLocks;
  max_clients: number | null;
  max_employees: number | null;
  max_tasks: number | null;
  updated_at: string;
  updated_by?: string;
}

export type TrialAccountStatus = 'active' | 'expired' | 'suspended' | 'converted';

export interface TrialClientAccount {
  id: string;
  firm_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  login_email: string;
  employee_id?: string;
  status: TrialAccountStatus;
  trial_started_at: string;
  trial_expires_at: string;
  locked_features: TrialFeatureLocks;
  max_clients: number | null;
  max_employees: number | null;
  max_tasks: number | null;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export type UpgradeRequestStatus = 'pending' | 'approved' | 'dismissed';

export interface UpgradeRequest {
  id: string;
  firm_name: string;
  requester_name: string;
  requester_email: string;
  requester_phone?: string;
  requested_feature?: string;
  trial_account_id?: string;
  status: UpgradeRequestStatus;
  notes?: string;
  created_at: string;
}




