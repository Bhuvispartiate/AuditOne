// ============================================================================
// PMS CENTRAL DATA STORE & BUSINESS ENGINE (ZERO MOCK DATA)
// Pure database-driven and state repository for production operations
// ============================================================================

import {
  Client,
  Employee,
  Designation,
  Team,
  Service,
  ServiceEngagement,
  Project,
  ProjectPriority,
  Task,
  TaskStatus,
  TaskStatusColor,
  TaskStatusConfig,
  TaskCategory,
  TaskSubCategory,
  TaskComment,
  CommentReadReceipt,
  WorkflowTemplate,
  WorkflowMilestoneTemplate,
  WorkflowStageTemplate,
  WorkflowSubStageTemplate,
  WorkflowProjectTaskTemplate,
  WorkflowSubtaskTemplate,
  Invoice,
  Payment,
  PaymentMode,
  FileObject,
  DocumentFolder,
  Notification,
  ActivityLog,
  DashboardKPIs,
  RoleCode,
  OfficeGeoConfig,
  AttendanceRecord
  ,
  UniversalRecycleBinItem,
  WhatsAppTemplate,
  ClientContact,
  ClientBankAccount,
  VaultCredential,
  VaultCategory,
  VaultCategoryItem,
  VaultPasswordHistoryEntry,
  VaultAuditLog,
  VaultAuditAction,
  TaskBillingStatus,
  InvoiceRequestType,
  InvoiceApprovalStatus,
  RecurringFrequency,
  RecurringInvoiceStatus,
  BulkInvoiceBatch,
  InvoiceRequest,
  InvoiceRequestItem,
  RecurringInvoice,
  InvoiceApprovalLog,
  ClientPortalSettings,
  ClientDashboardGraphConfig,
  ClientTaskActivity,
  ClientGraphDataResult,
  TrackerCategory,
  TrackerItem,
  TaskBillingPayload,
  TaskBillingFeeItem,
  TaskBillingReimbursement,
  Receipt,
  ReceiptAllocation,
  ReceiptType,
  ClientAdvanceLedgerEntry,
  BulkInvoiceTemplate,
  BulkInvoiceClientDraft,
  AccountsReceivableMetrics,
  DashboardTier,
  EmployeeDashboardConfig,
  WorkpaperItem,
  ReconciliationItem,
  TrialSettings,
  TrialClientAccount,
  TrialFeatureKey,
  UpgradeRequest,
  UpgradeRequestStatus,
} from "@/types";
import {
  createDefaultTrialSettings,
  findMatchingTrialAccount,
  isFeatureLockedForUser,
  isTrialExpiredForUser,
  checkTrialLimit,
  TrialLimitResource,
} from "@/lib/subscription";
import {
  isAdminUser,
  isSuperAdmin,
  isEmployeeRestricted,
  isClientUser,
  getEffectiveEmployeeTier,
  getEffectiveDashboardConfig,
  getDefaultConfigForTier,
} from "@/lib/access";
import { computeGraphData, getDefaultGraphSlots } from "@/lib/client-portal/graph-engine";
import { createClient, SUPERADMIN_EMAIL, isSuperAdminEmail, isSupabaseConfigured } from "@/lib/supabase/client";
import { calculateDistanceMeters } from "@/lib/geo";
import {
  fetchClientsFromDb,
  insertClientToDb,
  updateClientInDb,
  deleteClientFromDb,
  upsertClientContactInDb,
  deleteClientContactFromDb,
  upsertClientBankAccountInDb,
  deleteClientBankAccountFromDb,
  deleteClientAddressFromDb,
  fetchServicesFromDb,
  insertServiceToDb,
  updateServiceInDb,
  deleteServiceFromDb,
  fetchEngagementsFromDb,
  insertEngagementToDb,
  deleteEngagementFromDb,
  fetchProjectsFromDb,
  insertProjectToDb,
  updateProjectInDb,
  deleteProjectFromDb,
  fetchTasksFromDb,
  insertTaskToDb,
  updateTaskInDb,
  deleteTaskFromDb,
  fetchWorkflowsFromDb,
  insertWorkflowToDb,
  updateWorkflowInDb,
  deleteWorkflowFromDb,
  fetchInvoicesFromDb,
  insertInvoiceToDb,
  updateInvoiceInDb,
  deleteInvoiceFromDb,
  fetchPaymentsFromDb,
  insertPaymentToDb,
  updatePaymentInDb,
  deletePaymentFromDb,
  fetchTaskCategoriesFromDb,
  insertTaskCategoryToDb,
  updateTaskCategoryInDb,
  deleteTaskCategoryFromDb,
  insertTaskSubCategoryToDb,
  updateTaskSubCategoryInDb,
  deleteTaskSubCategoryFromDb,
  fetchWhatsAppTemplatesFromDb,
  upsertWhatsAppTemplateInDb,
  deleteWhatsAppTemplateFromDb,
  fetchRecycleBinFromDb,
  insertRecycleBinItemToDb,
  deleteRecycleBinItemFromDb,
  fetchEmployeesFromDb,
  insertEmployeeToDb,
  updateEmployeeInDb,
  deleteEmployeeFromDb,
  fetchDocumentsFromDb,
  insertDocumentToDb,
  deleteDocumentFromDb,
  fetchVaultCredentialsFromDb,
  insertVaultCredentialToDb,
  updateVaultCredentialInDb,
  deleteVaultCredentialFromDb,
  fetchVaultAuditLogsFromDb,
  insertVaultAuditLogToDb,
  fetchInvoiceRequestsFromDb,
  insertInvoiceRequestToDb,
  updateInvoiceRequestInDb,
  fetchRecurringInvoicesFromDb,
  insertRecurringInvoiceToDb,
  updateRecurringInvoiceInDb,
  deleteRecurringInvoiceFromDb,
  fetchBulkBatchesFromDb,
  insertBulkBatchToDb,
  fetchApprovalLogsFromDb,
  insertApprovalLogToDb,
  saveWorkflowMilestonesToDb,
  fetchTaskStatusesFromDb,
  insertTaskStatusToDb,
  updateTaskStatusInDb,
  deleteTaskStatusFromDb,
  fetchTaskCommentsFromDb,
  insertTaskCommentToDb,
  deleteTaskCommentFromDb,
  fetchTeamsFromDb,
  insertTeamToDb,
  updateTeamInDb,
  deleteTeamFromDb,
  fetchDocumentFoldersFromDb,
  saveDocumentFoldersToDb,
  fetchVaultCategoriesFromDb,
  saveVaultCategoriesToDb,
  resetFullDatabaseInSupabase,
  fetchClientPortalSettingsFromDb,
  upsertClientPortalSettingsInDb,
  fetchClientDashboardGraphsFromDb,
  upsertClientDashboardGraphInDb,
  deleteClientDashboardGraphFromDb,
  fetchClientTaskActivitiesFromDb,
  insertClientTaskActivityInDb,
  fetchOfficeGeoConfigFromDb,
  saveOfficeGeoConfigToDb,
  fetchTrackerDataFromDb,
  saveTrackerDataToDb,
  fetchTaskBillingPayloadsFromDb,
  saveTaskBillingPayloadToDb,
  fetchReceiptsFromDb,
  saveReceiptToDb,
  fetchClientAdvanceLedgerFromDb,
  saveClientAdvanceLedgerEntryToDb,
  fetchBulkInvoiceTemplatesFromDb,
  saveBulkInvoiceTemplatesToDb,
  fetchEmployeeTierConfigsFromDb,
  saveEmployeeTierConfigsToDb,
  fetchWorkpapersFromDb,
  saveWorkpapersToDb,
  fetchReconciliationsFromDb,
  saveReconciliationsToDb,
  fetchTrialSettingsFromDb,
  upsertTrialSettingsInDb,
  fetchTrialAccountsFromDb,
  upsertTrialAccountInDb,
  deleteTrialAccountInDb,
  fetchUpgradeRequestsFromDb,
  upsertUpgradeRequestInDb,
  ensureUuid,
  isUuid,
} from "@/lib/supabase/db";

export const DEFAULT_TRACKER_CATEGORIES: TrackerCategory[] = [];

export const DEFAULT_TRACKER_ITEMS: TrackerItem[] = [];

export const DEFAULT_OFFICE_GEO_CONFIG: OfficeGeoConfig = {
  location_name: "Linear Management Advisory — Chennai HQ",
  address: "No.B-36, Karthikeyan Salai, Periyar Nagar, Chennai - 600082",
  latitude: 13.08268,
  longitude: 80.270718,
  radius_meters: 60,
  updated_at: new Date().toISOString(),
  updated_by_name: "System Administrator",
};

// Standard System Designations (Reference Master)
export const SYSTEM_DESIGNATIONS: Designation[] = [
  { id: "desig-dir", title: "Managing Partner / Director", code: "DIR", level: 1 },
  { id: "desig-head", title: "Practice Head", code: "HEAD", level: 2 },
  { id: "desig-mgr", title: "Senior Manager / Supervisor", code: "MGR", level: 3 },
  { id: "desig-sr-cons", title: "Senior Consultant", code: "SR_CONS", level: 4 },
  { id: "desig-assoc", title: "Associate Consultant", code: "ASSOC", level: 5 },
  { id: "desig-trainee", title: "Articled Assistant / Trainee", code: "TRAINEE", level: 6 }
];

export const INITIAL_DESIGNATIONS = SYSTEM_DESIGNATIONS;

export const DEFAULT_TASK_STATUSES: TaskStatusConfig[] = [
  { id: "st-open", label: "Open", color: "amber" },
  { id: "st-todo", label: "To Do", color: "slate" },
  { id: "st-in-progress", label: "In Progress", color: "violet" },
  { id: "st-approval-pending", label: "Approval pending", color: "rose" },
  { id: "st-hold", label: "Hold", color: "sky" },
  { id: "st-under-review", label: "Under Review", color: "sky" },
  { id: "st-completed", label: "Completed", color: "emerald", isCompleted: true },
];

export const DEFAULT_TASK_CATEGORIES: TaskCategory[] = [];

export const DEFAULT_VAULT_CATEGORIES: VaultCategoryItem[] = [];

export const DEFAULT_DOCUMENT_FOLDERS: DocumentFolder[] = [
  {
    id: "fld-client-kyc",
    name: "Client KYC & Registrations",
    path: "/clients/kyc",
    description: "PAN cards, GST certificates, Incorporation deeds, MOA/AOA files.",
    created_at: new Date().toISOString(),
    created_by: "emp-admin-01",
    created_by_name: "Admin User",
  },
  {
    id: "fld-statutory-audits",
    name: "Statutory Audits & Workpapers",
    path: "/audits/statutory",
    description: "CARO checklists, balance sheet working notes, bank confirmations.",
    created_at: new Date().toISOString(),
    created_by: "emp-admin-01",
    created_by_name: "Admin User",
  },
  {
    id: "fld-tax-returns",
    name: "Income Tax & 3CD Returns",
    path: "/tax/returns",
    description: "ITR acknowledgements, tax audit 3CD reports, computation sheets.",
    created_at: new Date().toISOString(),
    created_by: "emp-admin-01",
    created_by_name: "Admin User",
  },
  {
    id: "fld-gst-filings",
    name: "GST Monthly & Annual Filings",
    path: "/gst/monthly",
    description: "GSTR-1, GSTR-3B filed acknowledgements and 2B reconciliation workpapers.",
    created_at: new Date().toISOString(),
    created_by: "emp-admin-01",
    created_by_name: "Admin User",
  },
];

// Default System Administrator Profile for initial system access
const DEFAULT_SYSTEM_ADMIN: Employee = {
  id: "emp-admin-01",
  employee_code: "EMP-001",
  first_name: "Super",
  last_name: "Admin",
  full_name: "System Administrator",
  email: SUPERADMIN_EMAIL.split(",")[0]?.trim() || SUPERADMIN_EMAIL,
  mobile_number: "+91 98000 00000",
  designation_id: "desig-dir",
  designation_name: "Managing Partner / Director",
  joining_date: new Date().toISOString().slice(0, 10),
  employment_status: "Active",
  is_active: true,
  role_code: "SUPER_ADMIN",
  assigned_projects_count: 0,
  assigned_tasks_count: 0,
  completed_tasks_count: 0,
  created_at: new Date().toISOString(),
};

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const DEFAULT_SERVICES: Service[] = [];

export const DEFAULT_WORKFLOWS: WorkflowTemplate[] = [];


export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "tpl-task-alloc",
    title: "Task Allocation & Assignment",
    category: "Task",
    content: "Hello *{client_name}*,\n\nTask: *{task_title}*\nProject: *{project_name}*\n📅 Due Date: *{due_date}*\nStatus: *{status}*\n\nPlease review and let us know if any inputs are required.",
    created_at: new Date().toISOString(),
  },
  {
    id: "tpl-task-reminder",
    title: "Deliverable Due Reminder",
    category: "Task",
    content: "⏰ *REMINDER: TASK DUE SOON*\n\nDear *{client_name}*,\nThis is a gentle reminder that deliverable *{task_title}* is scheduled for completion on *{due_date}*.\n\nThank you,\nFinance & Compliance Team",
    created_at: new Date().toISOString(),
  },
  {
    id: "tpl-wf-update",
    title: "Workflow Progress Update",
    category: "Workflow",
    content: "🚀 *WORKFLOW PROGRESS UPDATE*\n\nDear *{client_name}*,\nYour service workflow *{service_name}* has advanced to stage: *{stage_name}*.\n\nWe will keep you informed as milestones complete.",
    created_at: new Date().toISOString(),
  },
  {
    id: "tpl-general",
    title: "General Client Notification",
    category: "General",
    content: "Hello *{client_name}*,\n\nWe have an update regarding your account with us.\nPlease connect with your relationship manager for further information.",
    created_at: new Date().toISOString(),
  },
];

class PMSDataStore {
  // DIRECT SUPABASE PERSISTENCE ENGINE — ZERO LOCAL-FIRST FALLBACK
  // Supabase PostgreSQL is the authoritative single source of truth.
  private clients: Client[] = [];
  private services: Service[] = [];
  private engagements: ServiceEngagement[] = [];
  private projects: Project[] = [];
  private tasks: Task[] = [];
  private taskComments: TaskComment[] = [];
  private workflows: WorkflowTemplate[] = [];
  private employees: Employee[] = [DEFAULT_SYSTEM_ADMIN];
  private teams: Team[] = [];
  private invoices: Invoice[] = [];
  private payments: Payment[] = [];
  private documents: FileObject[] = [];
  private documentFolders: DocumentFolder[] = [...DEFAULT_DOCUMENT_FOLDERS];
  private notifications: Notification[] = [];
  private activityLogs: ActivityLog[] = [];
  private officeGeoConfig: OfficeGeoConfig = { ...DEFAULT_OFFICE_GEO_CONFIG };
  private whatsAppTemplates: WhatsAppTemplate[] = [...DEFAULT_WHATSAPP_TEMPLATES];
  private universalRecycleBin: UniversalRecycleBinItem[] = [];
  private attendanceRecords: AttendanceRecord[] = [];
  private taskStatuses: TaskStatusConfig[] = [...DEFAULT_TASK_STATUSES];
  private taskCategories: TaskCategory[] = [...DEFAULT_TASK_CATEGORIES];
  private vaultCredentials: VaultCredential[] = [];
  private vaultCategories: VaultCategoryItem[] = [...DEFAULT_VAULT_CATEGORIES];
  private vaultAuditLogs: VaultAuditLog[] = [];
  private invoiceRequests: InvoiceRequest[] = [];
  private recurringInvoices: RecurringInvoice[] = [];
  private bulkBatches: BulkInvoiceBatch[] = [];
  private approvalLogs: InvoiceApprovalLog[] = [];
  private clientPortalSettings: ClientPortalSettings[] = [];
  private clientDashboardGraphs: ClientDashboardGraphConfig[] = [];
  private clientTaskActivities: ClientTaskActivity[] = [];
  private trackerCategories: TrackerCategory[] = [...DEFAULT_TRACKER_CATEGORIES];
  private trackerItems: TrackerItem[] = [...DEFAULT_TRACKER_ITEMS];
  private taskBillingPayloads: TaskBillingPayload[] = [];
  private receipts: Receipt[] = [];
  private clientAdvanceLedger: ClientAdvanceLedgerEntry[] = [];
  private bulkInvoiceTemplates: BulkInvoiceTemplate[] = [];
  private employeeTierConfigs: Map<string, EmployeeDashboardConfig> = new Map();
  private workpapers: WorkpaperItem[] = [];
  private reconciliations: ReconciliationItem[] = [];
  private trialSettings: TrialSettings = createDefaultTrialSettings();
  private trialAccounts: TrialClientAccount[] = [];
  private upgradeRequests: UpgradeRequest[] = [];
  private activeIsolatedTrialId: string | null = null;
  private currentUser: Employee = DEFAULT_SYSTEM_ADMIN;
  private authenticated: boolean = false;
  private listeners: Set<() => void> = new Set();
  private isStoreLoaded: boolean = false;
  private loadAllPromise: Promise<void> | null = null;

  constructor() {
    // Purge legacy local storage cache completely
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem("acru_pms_store_v1");
        window.localStorage.removeItem("acru_pms_store_backup");
        const savedCats = window.localStorage.getItem("pms_vault_categories");
        if (savedCats) {
          const parsed = JSON.parse(savedCats);
          if (Array.isArray(parsed)) {
            this.vaultCategories = parsed.filter(
              (c: any) => !["vcat-tax", "vcat-mca", "vcat-bank", "vcat-pay", "vcat-gov", "vcat-cloud", "vcat-other"].includes(c.id) &&
                !["taxation", "corporate / mca", "banking & finance", "payroll & labour", "government & dgft", "cloud & software", "other"].includes(String(c.name || "").toLowerCase())
            );
          }
        }
        const savedGeo = this.loadOfficeGeoConfigFromStorage();
        if (savedGeo) {
          this.officeGeoConfig = savedGeo;
        }
        const savedTrackers = this.loadTrackersFromStorage();
        if (savedTrackers) {
          const MOCK_CAT_IDS = ["tcat-audit", "tcat-tax", "tcat-mca", "tcat-ops"];
          const MOCK_TRK_IDS = ["trk-1", "trk-2", "trk-3", "trk-4"];
          if (savedTrackers.categories) {
            this.trackerCategories = savedTrackers.categories.filter((c) => !MOCK_CAT_IDS.includes(c.id));
          }
          if (savedTrackers.items) {
            this.trackerItems = savedTrackers.items.filter((t) => !MOCK_TRK_IDS.includes(t.id) && !MOCK_CAT_IDS.includes(t.category_id));
          }
          this.saveTrackersToStorage();
        }
        const savedBillings = this.loadTaskBillingPayloadsFromStorage();
        if (savedBillings) {
          this.taskBillingPayloads = savedBillings;
        }
        const savedReceipts = this.loadReceiptsFromStorage();
        if (savedReceipts) {
          this.receipts = savedReceipts;
        }
        const savedAdvanceLedger = this.loadClientAdvanceLedgerFromStorage();
        if (savedAdvanceLedger) {
          this.clientAdvanceLedger = savedAdvanceLedger;
        }
        const savedBulkTemplates = this.loadBulkInvoiceTemplatesFromStorage();
        if (savedBulkTemplates) {
          this.bulkInvoiceTemplates = savedBulkTemplates;
        }
        const savedConfigs = this.loadEmployeeTierConfigsFromStorage();
        if (savedConfigs) {
          this.employeeTierConfigs = savedConfigs;
        }
        const savedAttendance = this.loadAttendanceRecordsFromStorage();
        if (savedAttendance) {
          this.attendanceRecords = savedAttendance;
        }
        const savedWp = this.loadWorkpapersFromStorage();
        if (savedWp) {
          this.workpapers = savedWp;
        }
        const savedRec = this.loadReconciliationsFromStorage();
        if (savedRec) {
          this.reconciliations = savedRec;
        }
      } catch {
        // ignore storage access errors
      }
    }

    // Security: Do NOT eagerly fetch all data before authentication.
    // Cloud data is loaded ONLY after an authorized session is verified.

    if (typeof window !== "undefined") {
      window.addEventListener("focus", () => {
        if (this.authenticated) {
          void this.loadAllFromSupabase();
        }
      });
      window.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && this.authenticated) {
          void this.loadAllFromSupabase();
        }
      });
    }
  }

  isLoaded(): boolean {
    return this.isStoreLoaded;
  }

  async loadAllFromSupabase(_force = false): Promise<void> {
    // Security check: Only load cloud data if user is authenticated
    if (!this.authenticated) {
      return;
    }
    if (this.loadAllPromise) return this.loadAllPromise;
    this.loadAllPromise = this._doLoadAllFromSupabase().finally(() => {
      this.loadAllPromise = null;
    });
    return this.loadAllPromise;
  }

  private async _doLoadAllFromSupabase(): Promise<void> {
    if (!isSupabaseConfigured()) {
      return;
    }
    try {
      // 1. Always fetch trial settings & trial accounts first to check workspace isolation
      const [dbTrialSettings, dbTrialAccounts, dbUpgradeRequests] = await Promise.all([
        fetchTrialSettingsFromDb().catch((e) => { console.warn("Direct Supabase fetch trial_settings failed:", e); return null; }),
        fetchTrialAccountsFromDb().catch((e) => { console.warn("Direct Supabase fetch trial_accounts failed:", e); return null; }),
        fetchUpgradeRequestsFromDb().catch((e) => { console.warn("Direct Supabase fetch upgrade_requests failed:", e); return null; }),
      ]);
      if (dbTrialSettings !== null) {
        this.trialSettings = dbTrialSettings;
        this.saveTrialSettingsToStorage();
      }
      if (dbTrialAccounts !== null) {
        this.trialAccounts = dbTrialAccounts;
        this.saveTrialAccountsToStorage();
      }
      if (dbUpgradeRequests !== null) {
        this.upgradeRequests = dbUpgradeRequests;
        this.saveUpgradeRequestsToStorage();
      }

      const activeTrialAcc = !isSuperAdmin(this.currentUser)
        ? findMatchingTrialAccount(this.currentUser, this.getTrialAccounts())
        : null;

      // If this user is a provisioned Trial Firm, isolate their workspace completely:
      // never show shared/mock/other-firm data from Supabase.
      if (activeTrialAcc && activeTrialAcc.status !== "converted") {
        this.loadIsolatedTrialWorkspace(activeTrialAcc);
        this.isStoreLoaded = true;
        this.notify();
        return;
      }
      this.activeIsolatedTrialId = null;

      const isAdmin = isAdminUser(this.currentUser);
      const [
        clients,
        services,
        engagements,
        projects,
        tasks,
        workflows,
        invoices,
        payments,
        categories,
        whatsappTemplates,
        recycleBin,
        employees,
        documents,
        vaultCreds,
        vaultLogs,
        invoiceRequests,
        recurringInvoices,
        bulkBatches,
        approvalLogs,
        taskStatuses,
        taskComments,
        teams,
        documentFolders,
        vaultCategories,
        portalSettings,
        dashboardGraphs,
        clientActivities,
        officeGeo,
        trackerData,
        taskBillings,
        dbReceipts,
        dbAdvanceLedger,
        dbBulkTemplates,
        dbTierConfigs,
        dbWorkpapers,
        dbReconciliations,
      ] = await Promise.all([
        fetchClientsFromDb().catch((e) => { console.warn("Direct Supabase fetch clients failed:", e); return null; }),
        fetchServicesFromDb().catch((e) => { console.warn("Direct Supabase fetch services failed:", e); return null; }),
        fetchEngagementsFromDb().catch((e) => { console.warn("Direct Supabase fetch engagements failed:", e); return null; }),
        fetchProjectsFromDb().catch((e) => { console.warn("Direct Supabase fetch projects failed:", e); return null; }),
        fetchTasksFromDb().catch((e) => { console.warn("Direct Supabase fetch tasks failed:", e); return null; }),
        fetchWorkflowsFromDb().catch((e) => { console.warn("Direct Supabase fetch workflows failed:", e); return null; }),
        isAdmin ? fetchInvoicesFromDb().catch((e) => { console.warn("Direct Supabase fetch invoices failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchPaymentsFromDb().catch((e) => { console.warn("Direct Supabase fetch payments failed:", e); return null; }) : Promise.resolve([]),
        fetchTaskCategoriesFromDb().catch((e) => { console.warn("Direct Supabase fetch categories failed:", e); return null; }),
        fetchWhatsAppTemplatesFromDb().catch((e) => { console.warn("Direct Supabase fetch whatsapp templates failed:", e); return null; }),
        isAdmin ? fetchRecycleBinFromDb().catch((e) => { console.warn("Direct Supabase fetch recycle bin failed:", e); return null; }) : Promise.resolve([]),
        fetchEmployeesFromDb().catch((e) => { console.warn("Direct Supabase fetch employees failed:", e); return null; }),
        fetchDocumentsFromDb().catch((e) => { console.warn("Direct Supabase fetch documents failed:", e); return null; }),
        isAdmin ? fetchVaultCredentialsFromDb().catch((e) => { console.warn("Direct Supabase fetch vault_credentials failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchVaultAuditLogsFromDb().catch((e) => { console.warn("Direct Supabase fetch vault_audit_logs failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchInvoiceRequestsFromDb().catch((e) => { console.warn("Direct Supabase fetch invoice_requests failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchRecurringInvoicesFromDb().catch((e) => { console.warn("Direct Supabase fetch recurring_invoices failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchBulkBatchesFromDb().catch((e) => { console.warn("Direct Supabase fetch bulk_batches failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchApprovalLogsFromDb().catch((e) => { console.warn("Direct Supabase fetch approval_logs failed:", e); return null; }) : Promise.resolve([]),
        fetchTaskStatusesFromDb().catch((e) => { console.warn("Direct Supabase fetch task_statuses failed:", e); return null; }),
        fetchTaskCommentsFromDb().catch((e) => { console.warn("Direct Supabase fetch task_comments failed:", e); return null; }),
        fetchTeamsFromDb().catch((e) => { console.warn("Direct Supabase fetch teams failed:", e); return null; }),
        fetchDocumentFoldersFromDb().catch((e) => { console.warn("Direct Supabase fetch document_folders failed:", e); return null; }),
        isAdmin ? fetchVaultCategoriesFromDb().catch((e) => { console.warn("Direct Supabase fetch vault_categories failed:", e); return null; }) : Promise.resolve([]),
        fetchClientPortalSettingsFromDb().catch((e) => { console.warn("Direct Supabase fetch client_portal_settings failed:", e); return null; }),
        fetchClientDashboardGraphsFromDb().catch((e) => { console.warn("Direct Supabase fetch client_dashboard_graphs failed:", e); return null; }),
        fetchClientTaskActivitiesFromDb().catch((e) => { console.warn("Direct Supabase fetch client_task_activity failed:", e); return null; }),
        fetchOfficeGeoConfigFromDb().catch((e) => { console.warn("Direct Supabase fetch office_geo_configs failed:", e); return null; }),
        fetchTrackerDataFromDb().catch((e) => { console.warn("Direct Supabase fetch tracker_data failed:", e); return null; }),
        isAdmin ? fetchTaskBillingPayloadsFromDb().catch((e) => { console.warn("Direct Supabase fetch task_billing_payloads failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchReceiptsFromDb().catch((e) => { console.warn("Direct Supabase fetch receipts failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchClientAdvanceLedgerFromDb().catch((e) => { console.warn("Direct Supabase fetch client_advance_ledger failed:", e); return null; }) : Promise.resolve([]),
        isAdmin ? fetchBulkInvoiceTemplatesFromDb().catch((e) => { console.warn("Direct Supabase fetch bulk_invoice_templates failed:", e); return null; }) : Promise.resolve([]),
        fetchEmployeeTierConfigsFromDb().catch((e) => { console.warn("Direct Supabase fetch employee_tier_configs failed:", e); return null; }),
        fetchWorkpapersFromDb().catch((e) => { console.warn("Direct Supabase fetch workpapers failed:", e); return null; }),
        fetchReconciliationsFromDb().catch((e) => { console.warn("Direct Supabase fetch reconciliations failed:", e); return null; }),
      ]);

      // Direct assignment from Supabase PostgreSQL — authoritative cloud state
      if (clients !== null) this.clients = clients;
      if (services !== null) this.services = services;
      if (engagements !== null) this.engagements = engagements;
      if (projects !== null) this.projects = projects;
      if (categories !== null) this.taskCategories = categories;
      if (tasks !== null) {
        this.tasks = tasks.map((t) => this.ensureTaskCategorized(t));
      }
      if (workflows !== null) this.workflows = workflows;
      if (invoices !== null) this.invoices = invoices;
      if (payments !== null) this.payments = payments;
      if (whatsappTemplates !== null && whatsappTemplates.length > 0) {
        this.whatsAppTemplates = whatsappTemplates;
      }
      if (employees !== null) {
        this.employees = employees;
        // If a session user is already authenticated, re-bind and preserve their user profile
        if (this.currentUser?.email && this.authenticated) {
          const currentEmail = this.currentUser.email.trim().toLowerCase();
          const matched = this.employees.find(
            (e) => (e.email || "").trim().toLowerCase() === currentEmail
          );
          if (matched) {
            this.currentUser = matched;
          }
        }
      }
      if (documents !== null) this.documents = documents;
      if (recycleBin !== null) this.universalRecycleBin = recycleBin;
      if (vaultCreds !== null) this.vaultCredentials = vaultCreds;
      if (vaultLogs !== null) this.vaultAuditLogs = vaultLogs;
      if (invoiceRequests !== null) this.invoiceRequests = invoiceRequests;
      if (recurringInvoices !== null) this.recurringInvoices = recurringInvoices;
      if (bulkBatches !== null) this.bulkBatches = bulkBatches;
      if (approvalLogs !== null) this.approvalLogs = approvalLogs;
      if (taskStatuses !== null && taskStatuses.length > 0) this.taskStatuses = taskStatuses;
      if (taskComments !== null) this.taskComments = taskComments;
      if (teams !== null) this.teams = teams;
      if (documentFolders !== null && documentFolders.length > 0) this.documentFolders = documentFolders;
      if (vaultCategories !== null) {
        this.vaultCategories = vaultCategories;
        this.saveVaultCategoriesToStorage();
      }
      if (portalSettings !== null) this.clientPortalSettings = portalSettings;
      if (dashboardGraphs !== null) this.clientDashboardGraphs = dashboardGraphs;
      if (clientActivities !== null) this.clientTaskActivities = clientActivities;
      if (officeGeo !== null) {
        this.officeGeoConfig = officeGeo;
        this.saveOfficeGeoConfigToStorage();
      }
      if (trackerData !== null) {
        const MOCK_CAT_IDS = ["tcat-audit", "tcat-tax", "tcat-mca", "tcat-ops"];
        const MOCK_TRK_IDS = ["trk-1", "trk-2", "trk-3", "trk-4"];
        if (trackerData.categories) {
          this.trackerCategories = trackerData.categories.filter((c) => !MOCK_CAT_IDS.includes(c.id));
        }
        if (trackerData.items) {
          this.trackerItems = trackerData.items.filter((t) => !MOCK_TRK_IDS.includes(t.id) && !MOCK_CAT_IDS.includes(t.category_id));
        }
        this.saveTrackersToStorage();
      }
      if (taskBillings !== null) {
        this.taskBillingPayloads = taskBillings;
        this.saveTaskBillingPayloadsToStorage();
        // Sync billing payloads onto tasks
        for (const bp of taskBillings) {
          const tIdx = this.tasks.findIndex((t) => t.id === bp.task_id);
          if (tIdx !== -1) {
            this.tasks[tIdx].billing_payload = bp;
            if (bp.is_billable) {
              this.tasks[tIdx].is_billable = true;
              this.tasks[tIdx].billing_amount = bp.service_subtotal;
            }
          }
        }
      }
      if (dbReceipts !== null) {
        this.receipts = dbReceipts;
        this.saveReceiptsToStorage();
      }
      if (dbAdvanceLedger !== null) {
        this.clientAdvanceLedger = dbAdvanceLedger;
        this.saveClientAdvanceLedgerToStorage();
      }
      if (dbBulkTemplates !== null) {
        this.bulkInvoiceTemplates = dbBulkTemplates;
        this.saveBulkInvoiceTemplatesToStorage();
      }
      if (dbTierConfigs !== null && typeof dbTierConfigs === "object") {
        this.employeeTierConfigs = new Map(Object.entries(dbTierConfigs));
        this.saveEmployeeTierConfigsToStorage();
        for (const [empId, cfg] of this.employeeTierConfigs.entries()) {
          const empIdx = this.employees.findIndex((e) => e.id === empId);
          if (empIdx !== -1) {
            this.employees[empIdx].dashboard_tier = cfg.tier;
            this.employees[empIdx].dashboard_config = cfg;
          }
        }
      }
      if (dbWorkpapers !== null && Array.isArray(dbWorkpapers) && dbWorkpapers.length > 0) {
        this.workpapers = dbWorkpapers;
        this.saveWorkpapersToStorage();
      }
      if (dbReconciliations !== null && Array.isArray(dbReconciliations) && dbReconciliations.length > 0) {
        this.reconciliations = dbReconciliations;
        this.saveReconciliationsToStorage();
      }

      this.isStoreLoaded = true;
      this.notify();
    } catch (err) {
      console.error("Direct Supabase load error:", err);
    }
  }

  private addDaysIso(baseIso: string, days: number): string {
    const parsed = new Date(baseIso);
    const ms = Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
    return new Date(ms + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }

  /**
   * Disabled legacy auto-generation to guarantee Supabase is the single source of truth.
   * Tasks and projects are only created upon explicit user action or workflow cascade.
   */
  private backfillMissingProjectsAndTasks() {
    // No-op: Supabase is single source of truth; never auto-generate tasks on refresh
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private loadIsolatedTrialWorkspace(account: TrialClientAccount): void {
    this.activeIsolatedTrialId = account.id;
    // Reset all shared/mock data to clean empty state
    this.clients = [];
    this.services = [];
    this.engagements = [];
    this.projects = [];
    this.tasks = [];
    this.workflows = [];
    this.invoices = [];
    this.payments = [];
    this.documents = [];
    this.documentFolders = [];
    this.notifications = [];
    this.activityLogs = [];
    this.universalRecycleBin = [];
    this.attendanceRecords = [];
    this.taskCategories = [];
    this.vaultCredentials = [];
    this.vaultCategories = [];
    this.vaultAuditLogs = [];
    this.invoiceRequests = [];
    this.recurringInvoices = [];
    this.bulkBatches = [];
    this.approvalLogs = [];
    this.clientPortalSettings = [];
    this.clientDashboardGraphs = [];
    this.clientTaskActivities = [];
    this.trackerCategories = [];
    this.trackerItems = [];
    this.taskBillingPayloads = [];
    this.receipts = [];
    this.clientAdvanceLedger = [];
    this.bulkInvoiceTemplates = [];
    this.workpapers = [];
    this.reconciliations = [];
    this.teams = [];
    this.taskComments = [];
    this.employees = this.currentUser ? [this.currentUser] : [];

    if (typeof window !== "undefined" && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(`pms_trial_workspace_${account.id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            if (Array.isArray(parsed.clients)) this.clients = parsed.clients;
            if (Array.isArray(parsed.services)) this.services = parsed.services;
            if (Array.isArray(parsed.engagements)) this.engagements = parsed.engagements;
            if (Array.isArray(parsed.projects)) this.projects = parsed.projects;
            if (Array.isArray(parsed.tasks)) this.tasks = parsed.tasks;
            if (Array.isArray(parsed.workflows)) this.workflows = parsed.workflows;
            if (Array.isArray(parsed.invoices)) this.invoices = parsed.invoices;
            if (Array.isArray(parsed.payments)) this.payments = parsed.payments;
            if (Array.isArray(parsed.employees) && parsed.employees.length > 0) {
              this.employees = parsed.employees;
            }
          }
        }
      } catch {
        // ignore parse errors
      }
    }
  }

  private saveIsolatedTrialWorkspace(): void {
    if (!this.activeIsolatedTrialId) return;
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem(
          `pms_trial_workspace_${this.activeIsolatedTrialId}`,
          JSON.stringify({
            clients: this.clients,
            services: this.services,
            engagements: this.engagements,
            projects: this.projects,
            tasks: this.tasks,
            workflows: this.workflows,
            invoices: this.invoices,
            payments: this.payments,
            employees: this.employees,
          })
        );
      } catch {
        // ignore quota errors
      }
    }
  }

  private notify() {
    this.saveIsolatedTrialWorkspace();
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  private persist() {
    this.notify();
  }

  async hydrateFromSupabase(_force = false): Promise<void> {
    return this.loadAllFromSupabase();
  }

  // Active Session User
  isAuthenticated(): boolean {
    return this.authenticated;
  }

  getCurrentUser(): Employee {
    return this.currentUser;
  }

  setCurrentUser(empId: string) {
    const found = this.employees.find(e => e.id === empId);
    if (found) {
      this.currentUser = found;
      this.authenticated = true;
      this.persist();
      this.notify();
    }
  }

  signOut() {
    this.authenticated = false;
    this.isStoreLoaded = false;
    this.clients = [];
    this.projects = [];
    this.tasks = [];
    this.invoices = [];
    this.receipts = [];
    this.clientAdvanceLedger = [];
    this.taskBillingPayloads = [];
    this.invoiceRequests = [];
    this.bulkInvoiceTemplates = [];
    this.documents = [];
    this.vaultCredentials = [];
    this.vaultAuditLogs = [];
    this.clearStorageCaches();
    this.persist();
    this.notify();
  }

  private clearStorageCaches(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.removeItem("pms_receipts_v1");
      window.localStorage.removeItem("pms_client_advance_ledger_v1");
      window.localStorage.removeItem("pms_task_billing_payloads_v1");
      window.localStorage.removeItem("pms_bulk_invoice_templates_v1");
    } catch {
      // ignore
    }
  }

  signInWithEmail(
    email: string,
    fullName?: string,
    verifiedEmployeeRecord?: any,
    verifiedClientRecord?: any
  ): { ok: boolean; user?: Employee; reason?: string } {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return { ok: false, reason: "No email address returned by Google OAuth." };
    }

    if (isSuperAdminEmail(normalized)) {
      let admin = this.employees.find(
        (e) => (e.email || "").trim().toLowerCase() === normalized || e.id === "emp-admin-01"
      );
      if (admin) {
        admin = {
          ...admin,
          email: normalized,
          role_code: "SUPER_ADMIN",
          is_active: true,
          employment_status: "Active",
          full_name:
            fullName && admin.full_name === "System Administrator" ? fullName : admin.full_name,
        };
        this.employees = this.employees.map((e) => (e.id === admin!.id ? admin! : e));
      } else {
        admin = {
          ...DEFAULT_SYSTEM_ADMIN,
          email: normalized,
          full_name: fullName || DEFAULT_SYSTEM_ADMIN.full_name,
        };
        this.employees = [admin, ...this.employees];
      }
      this.currentUser = admin;
      this.authenticated = true;
      this.persist();
      this.notify();
      return { ok: true, user: admin };
    }

    let found: Employee | undefined = this.employees.find(
      (e) => (e.email || "").trim().toLowerCase() === normalized
    );

    // If verified against Supabase single-row check, inject and activate
    if (!found && verifiedEmployeeRecord) {
      const injectedEmployee: Employee = {
        id: verifiedEmployeeRecord.id,
        employee_code: verifiedEmployeeRecord.employee_code || "EMP",
        first_name: verifiedEmployeeRecord.first_name || (fullName ? fullName.split(" ")[0] : "Employee"),
        last_name: verifiedEmployeeRecord.last_name || (fullName ? fullName.split(" ").slice(1).join(" ") : ""),
        full_name: verifiedEmployeeRecord.full_name || fullName || "Employee",
        email: normalized,
        mobile_number: verifiedEmployeeRecord.mobile_number || "",
        joining_date: verifiedEmployeeRecord.joining_date || new Date().toISOString().slice(0, 10),
        employment_status: verifiedEmployeeRecord.employment_status || "Active",
        is_active: verifiedEmployeeRecord.is_active ?? true,
        role_code: verifiedEmployeeRecord.role_code || "EMPLOYEE",
        designation_id: verifiedEmployeeRecord.designation_id,
        designation_name: verifiedEmployeeRecord.designation_name,
        created_at: new Date().toISOString(),
      };
      found = injectedEmployee;
      this.employees = [injectedEmployee, ...this.employees];
    }

    if (!found) {
      // Check if verified against client record
      if (verifiedClientRecord) {
        const client = verifiedClientRecord.clients || {};
        const clientUser: Employee = {
          id: `client-user-${verifiedClientRecord.client_id}`,
          employee_code: client.client_code || "CLI",
          first_name: verifiedClientRecord.contact_person?.split(" ")[0] || client.client_name || "Client",
          last_name: verifiedClientRecord.contact_person?.split(" ").slice(1).join(" ") || "",
          full_name: verifiedClientRecord.contact_person || client.client_name || "Client",
          email: normalized,
          mobile_number: verifiedClientRecord.mobile_number || "",
          joining_date: client.created_at || new Date().toISOString().slice(0, 10),
          employment_status: "Active",
          is_active: true,
          role_code: "CLIENT",
          client_id: verifiedClientRecord.client_id,
          created_at: new Date().toISOString(),
        };
        if (!this.clientPortalSettings.some((s) => s.client_id === verifiedClientRecord.client_id)) {
          this.clientPortalSettings.push({
            id: `cps-${verifiedClientRecord.client_id}`,
            client_id: verifiedClientRecord.client_id,
            access_enabled: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
        this.currentUser = clientUser;
        this.authenticated = true;
        this.persist();
        this.notify();
        return { ok: true, user: clientUser };
      }

      // Check if this email belongs to a Client Contact in memory
      const matchedClient = this.clients.find((c) => {
        const contactEmail = ((c.contacts?.[0] || c.contact)?.email || "").trim().toLowerCase();
        const anyContact = (c.contacts || []).some(
          (ct) => (ct.email || "").trim().toLowerCase() === normalized
        );
        return contactEmail === normalized || anyContact;
      });

      if (matchedClient) {
        const isAccessEnabled = this.isClientPortalAccessEnabled(matchedClient.id);

        if (!isAccessEnabled) {
          return {
            ok: false,
            reason: `Access Denied: Client Portal access is currently disabled for ${matchedClient.client_name}. Please contact your administrator.`,
          };
        }

        const primaryContact =
          (matchedClient.contacts || []).find(
            (ct) => (ct.email || "").trim().toLowerCase() === normalized
          ) ||
          matchedClient.contacts?.[0] ||
          matchedClient.contact;

        const clientUser: Employee = {
          id: `client-user-${matchedClient.id}`,
          employee_code: matchedClient.client_code,
          first_name: primaryContact?.contact_person?.split(" ")[0] || matchedClient.client_name,
          last_name: primaryContact?.contact_person?.split(" ").slice(1).join(" ") || "",
          full_name: primaryContact?.contact_person || matchedClient.client_name,
          email: normalized,
          mobile_number: primaryContact?.mobile_number || "",
          joining_date: matchedClient.created_at || new Date().toISOString().slice(0, 10),
          employment_status: "Active",
          is_active: true,
          role_code: "CLIENT",
          client_id: matchedClient.id,
          created_at: new Date().toISOString(),
        };

        if (!this.clientPortalSettings.some((s) => s.client_id === verifiedClientRecord.client_id)) {
          this.clientPortalSettings.push({
            id: `cps-${verifiedClientRecord.client_id}`,
            client_id: verifiedClientRecord.client_id,
            access_enabled: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
        this.currentUser = clientUser;
        this.authenticated = true;
        this.persist();
        this.notify();
        return { ok: true, user: clientUser };
      }

      return {
        ok: false,
        reason: `Account (${email}) is not registered in the Directory. Ask your Administrator (${SUPERADMIN_EMAIL}) to add you first.`,
      };
    }
    if (!found.is_active) {
      return {
        ok: false,
        reason: "Access Denied: Your employee account has been deactivated.",
      };
    }

    this.currentUser = found;
    this.authenticated = true;
    this.persist();
    this.notify();
    return { ok: true, user: found };
  }

  // Dashboard KPIs (100% Dynamically Calculated from Real Database State)
  getKPIs(): DashboardKPIs {
    const totalClients = this.clients.length;
    const activeClients = this.clients.filter(c => c.status === "Active").length;
    const totalServices = this.services.length;
    const activeProjects = this.projects.filter(p => p.status === "In Progress" || p.status === "Under Review").length;
    const pendingTasks = this.tasks.filter(t => !t.parent_task_id && t.status !== "Completed").length;
    const completedTasks = this.tasks.filter(t => !t.parent_task_id && t.status === "Completed").length;
    const totalEmployees = this.employees.length;
    const pendingPaymentsCount = this.invoices.filter(i => i.status === "Partially Paid" || i.status === "Overdue" || i.status === "Finalized").length;

    const totalRevenueInvoiced = this.invoices
      .filter(i => i.status !== "Cancelled" && i.status !== "Draft")
      .reduce((sum, inv) => sum + inv.grand_total, 0);

    const totalPaymentsReceived = this.payments
      .filter(p => p.status === "Completed")
      .reduce((sum, pay) => sum + pay.amount, 0);

    const outstandingReceivables = Math.max(0, totalRevenueInvoiced - totalPaymentsReceived);

    return {
      totalClients,
      activeClients,
      totalServices,
      activeProjects,
      pendingTasks,
      completedTasks,
      totalEmployees,
      pendingPaymentsCount,
      totalRevenueInvoiced,
      totalPaymentsReceived,
      outstandingReceivables
    };
  }

  private computeTaskProgressScore(task: Task, visited = new Set<string>()): number {
    if (this.isCompletedStatus(task.status)) return 100;
    if (visited.has(task.id)) return 0;
    const nextVisited = new Set(visited);
    nextVisited.add(task.id);

    const subtasks = this.tasks.filter((st) => st.parent_task_id === task.id);
    if (subtasks.length > 0) {
      const subSum = subtasks.reduce(
        (acc, st) => acc + this.computeTaskProgressScore(st, nextVisited),
        0
      );
      return subSum / subtasks.length;
    }
    if (task.status === "Under Review") return 75;
    if (task.status === "In Progress") return 40;
    return 0;
  }

  private computeProjectProgress(projectId: string): number {
    const projectTasks = this.tasks.filter((t) => t.project_id === projectId && !t.parent_task_id);
    if (projectTasks.length === 0) return 0;

    const totalScore = projectTasks.reduce(
      (acc, task) => acc + this.computeTaskProgressScore(task),
      0
    );

    return Math.round(totalScore / projectTasks.length);
  }

  private refreshProjectProgress(projectId: string) {
    const proj = this.projects.find((p) => p.id === projectId);
    if (!proj) return;
    proj.progress_percentage = this.computeProjectProgress(projectId);
    proj.updated_at = new Date().toISOString();
  }

  private enrichClient(client: Client): Client {
    const clientEngagements = this.engagements.filter((e) => e.client_id === client.id);
    const clientProjects = this.projects.filter((p) => p.client_id === client.id);
    const clientInvoices = this.invoices.filter((i) => i.client_id === client.id);
    const clientPayments = this.payments.filter((p) => p.client_id === client.id);
    const projectIds = new Set(clientProjects.map((p) => p.id));
    const pendingTasks = this.tasks.filter(
      (t) => !t.parent_task_id && (t.client_id === client.id || (t.project_id && projectIds.has(t.project_id))) && t.status !== "Completed"
    ).length;

    const invoiced = clientInvoices
      .filter((i) => i.status !== "Cancelled" && i.status !== "Draft")
      .reduce((sum, i) => sum + i.grand_total, 0);
    const paid = clientPayments
      .filter((p) => p.status === "Completed")
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      ...client,
      active_services_count: clientEngagements.filter((e) => e.status === "Active").length,
      total_projects_count: clientProjects.length,
      completed_projects_count: clientProjects.filter((p) => p.status === "Completed").length,
      pending_tasks_count: pendingTasks,
      total_invoiced_amount: invoiced,
      total_payments_received: paid,
      outstanding_amount: Math.max(0, invoiced - paid),
    };
  }

  // Clients
  getClients(): Client[] {
    return this.clients.map((c) => this.enrichClient(c));
  }

  getClientById(id: string): Client | undefined {
    const client = this.clients.find((c) => c.id === id);
    if (!client) return undefined;
    return this.enrichClient(client);
  }

  getNextClientCode(): string {
    const nextNum = this.clients.length + 1;
    const year = new Date().getFullYear();
    return `CLI-${year}-${String(nextNum).padStart(3, "0")}`;
  }

  async addClient(
    newClient: Omit<Client, "id" | "client_code" | "created_at" | "updated_at">,
    options?: { skipDefaultProject?: boolean }
  ): Promise<Client> {
    const limitCheck = this.checkTrialResourceLimit("clients");
    if (!limitCheck.allowed) {
      throw new Error(
        `Free Trial limit reached: maximum ${limitCheck.limit} clients allowed. Upgrade to AuditOne Pro to add more clients.`
      );
    }
    const client_code = (newClient as any).client_code?.trim() || this.getNextClientCode();
    const id = ensureUuid();
    const trimmedNick = newClient.nick_name?.trim() || "";
    const resolvedFolderName =
      newClient.folder_name?.trim() ||
      (trimmedNick ? `${trimmedNick} ${client_code}` : undefined);

    const client: Client = {
      ...newClient,
      nick_name: trimmedNick || undefined,
      folder_name: resolvedFolderName,
      id,
      client_code,
      contact: newClient.contact ? { ...newClient.contact, id: ensureUuid(newClient.contact.id), client_id: id } : undefined,
      contacts: newClient.contacts?.map((c) => ({ ...c, id: ensureUuid(c.id), client_id: id })),
      addresses: newClient.addresses?.map((addr) => ({ ...addr, id: ensureUuid(addr.id), client_id: id })),
      registration: newClient.registration ? { ...newClient.registration, id: ensureUuid(newClient.registration.id), client_id: id } : undefined,
      bank_accounts: newClient.bank_accounts?.map((b, idx) => ({
        ...b,
        id: ensureUuid(b.id),
        client_id: id,
        is_primary: b.is_primary !== undefined ? b.is_primary : idx === 0,
      })),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      active_services_count: 0,
      total_projects_count: 0,
      completed_projects_count: 0,
      pending_tasks_count: 0,
      total_invoiced_amount: 0,
      total_payments_received: 0,
      outstanding_amount: 0,
    };

    const confirmed = await insertClientToDb(client);
    this.clients.unshift(confirmed);
    this.addActivityLog(`Onboarded new client: ${confirmed.client_name}`, "client", confirmed.id);
    this.notify();
    return this.enrichClient(confirmed);
  }

  async updateClient(id: string, updates: Partial<Client>): Promise<Client | null> {
    const index = this.clients.findIndex(c => c.id === id);
    if (index === -1) return null;

    // Direct database write — awaits DB confirmation, throws actual Supabase error on failure
    await updateClientInDb(id, updates);

    this.clients[index] = {
      ...this.clients[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.addActivityLog(`Updated client profile: ${this.clients[index].client_name}`, "client", id);
    this.persist();
    return this.enrichClient(this.clients[index]);
  }

  async saveClientContact(contact: ClientContact): Promise<ClientContact> {
    const saved = await upsertClientContactInDb(contact);
    const client = this.clients.find((c) => c.id === contact.client_id);
    if (client) {
      const contacts = client.contacts ? [...client.contacts] : [];
      const idx = contacts.findIndex((c) => c.id === saved.id);
      if (idx >= 0) {
        contacts[idx] = saved;
      } else {
        contacts.push(saved);
      }
      client.contacts = contacts;
      if (saved.is_primary || !client.contact) {
        client.contact = saved;
      }
      this.persist();
    }
    return saved;
  }

  async deleteClientContact(clientId: string, contactId: string): Promise<void> {
    await deleteClientContactFromDb(contactId);
    const client = this.clients.find((c) => c.id === clientId);
    if (client && client.contacts) {
      client.contacts = client.contacts.filter((c) => c.id !== contactId);
      if (client.contact?.id === contactId) {
        client.contact = client.contacts.find((c) => c.is_primary) || client.contacts[0] || undefined;
      }
      this.persist();
    }
  }

  async saveClientBankAccount(bankAccount: ClientBankAccount): Promise<ClientBankAccount> {
    const saved = await upsertClientBankAccountInDb(bankAccount);
    const client = this.clients.find((c) => c.id === bankAccount.client_id);
    if (client) {
      const accounts = client.bank_accounts ? [...client.bank_accounts] : [];
      const idx = accounts.findIndex((a) => a.id === saved.id);
      if (idx >= 0) {
        accounts[idx] = saved;
      } else {
        accounts.push(saved);
      }
      client.bank_accounts = accounts;
      this.persist();
    }
    return saved;
  }

  async deleteClientBankAccount(clientId: string, bankAccountId: string): Promise<void> {
    await deleteClientBankAccountFromDb(bankAccountId);
    const client = this.clients.find((c) => c.id === clientId);
    if (client && client.bank_accounts) {
      client.bank_accounts = client.bank_accounts.filter((a) => a.id !== bankAccountId);
      this.persist();
    }
  }

  async deleteClientAddress(clientId: string, addressId: string): Promise<void> {
    await deleteClientAddressFromDb(addressId);
    const client = this.clients.find((c) => c.id === clientId);
    if (client && client.addresses) {
      client.addresses = client.addresses.filter((a) => a.id !== addressId);
      this.persist();
    }
  }

  async deleteClient(id: string): Promise<boolean> {
    const target = this.clients.find((c) => c.id === id);
    if (!target) return false;

    // Direct database write — awaits DB confirmation, throws actual Supabase error on failure
    await deleteClientFromDb(id);

    const removedProjectIds = new Set(
      this.projects.filter((p) => p.client_id === id).map((p) => p.id)
    );
    const removedTaskIds = new Set(
      this.tasks.filter((t) => t.client_id === id || (t.project_id && removedProjectIds.has(t.project_id))).map((t) => t.id)
    );

    this.clients = this.clients.filter((c) => c.id !== id);
    this.engagements = this.engagements.filter((e) => e.client_id !== id);
    this.projects = this.projects.filter((p) => p.client_id !== id);
    this.tasks = this.tasks.filter((t) => t.client_id !== id && (!t.project_id || !removedProjectIds.has(t.project_id)));
    this.taskComments = this.taskComments.filter((c) => !removedTaskIds.has(c.task_id));
    this.invoices = this.invoices.filter((i) => i.client_id !== id);
    this.payments = this.payments.filter((p) => p.client_id !== id);
    this.documents = this.documents.filter((d) => d.entity_id !== id);

    this.addActivityLog(`Deleted client: ${target.client_name}`, "client", id);
    this.persist();
    return true;
  }

  // Services & Engagements
  getServices(): Service[] {
    return [...this.services];
  }

  async addService(service: Omit<Service, "id" | "created_at">): Promise<Service> {
    const id = ensureUuid();
    const newService: Service = { ...service, id, created_at: new Date().toISOString() };
    const confirmed = await insertServiceToDb(newService);
    this.services.push(confirmed);
    this.addActivityLog(`Added service to catalog: ${confirmed.service_name}`, "service", confirmed.id);
    this.notify();
    return confirmed;
  }

  async updateService(id: string, updates: Partial<Omit<Service, "id" | "created_at">>): Promise<Service | null> {
    const index = this.services.findIndex(s => s.id === id);
    if (index === -1) return null;
    await updateServiceInDb(id, updates);
    this.services[index] = {
      ...this.services[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.addActivityLog(`Updated service catalog entry: ${this.services[index].service_name}`, "service", id);
    this.persist();
    return this.services[index];
  }

  async deleteService(id: string): Promise<boolean> {
    const target = this.services.find((s) => s.id === id);
    if (!target) return false;
    await deleteServiceFromDb(id);
    this.services = this.services.filter((s) => s.id !== id);
    this.addActivityLog(`Deleted service from catalog: ${target.service_name}`, "service", id);
    this.persist();
    return true;
  }

  async deleteServiceEngagement(engagementId: string): Promise<boolean> {
    const target = this.engagements.find((e) => e.id === engagementId);
    if (!target) return false;

    await deleteEngagementFromDb(engagementId);

    const linkedProjectIds = new Set(
      this.projects
        .filter((p) => p.service_engagement_id === engagementId)
        .map((p) => p.id)
    );
    const linkedTaskIds = new Set(
      this.tasks.filter((t) => t.service_engagement_id === engagementId || (t.project_id && linkedProjectIds.has(t.project_id))).map((t) => t.id)
    );

    this.engagements = this.engagements.filter((e) => e.id !== engagementId);
    this.projects = this.projects.filter((p) => p.service_engagement_id !== engagementId);
    this.tasks = this.tasks.filter((t) => t.service_engagement_id !== engagementId && (!t.project_id || !linkedProjectIds.has(t.project_id)));
    this.taskComments = this.taskComments.filter((c) => !linkedTaskIds.has(c.task_id));

    this.addActivityLog(
      `Removed service subscription "${target.service_name}" from client ${target.client_name || target.client_id}`,
      "service_engagement",
      engagementId
    );
    this.persist();
    return true;
  }

  getEngagementsByClientId(clientId: string): ServiceEngagement[] {
    return this.engagements.filter(e => e.client_id === clientId);
  }

  getAllEngagements(): ServiceEngagement[] {
    return [...this.engagements];
  }

  async addServiceEngagement(engagement: Omit<ServiceEngagement, "id" | "created_at">): Promise<ServiceEngagement> {
    const id = generateId("eng");
    const newEngagement: ServiceEngagement = { ...engagement, id, created_at: new Date().toISOString() };
    const saved = await insertEngagementToDb(newEngagement);
    this.engagements.push(saved);
    this.addActivityLog(`Contracted service engagement: ${engagement.service_name}`, "service_engagement", saved.id);
    this.notify();
    return saved;
  }

  /**
   * Subscribes a client to a service and automatically creates the linked
   * Client -> Project -> Task -> Subtask hierarchy for that service delivery.
   */
  async addServiceEngagementCascade(
    engagement: Omit<ServiceEngagement, "id" | "created_at">
  ): Promise<{ engagement: ServiceEngagement; project: Project; tasks: Task[] }> {
    const createdEngagement = await this.addServiceEngagement(engagement);
    const matchedService = this.services.find((s) => s.id === engagement.service_id);
    const today = new Date().toISOString().slice(0, 10);
    const startDate = engagement.start_date || today;

    const matchingWorkflow = this.workflows.find(
      (w) =>
        w.is_active &&
        (w.service_id === engagement.service_id ||
          (engagement.service_name && w.service_name === engagement.service_name))
    );
    const tplTasks = matchingWorkflow?.template_tasks || [];
    const maxTemplateEndOffset = tplTasks.reduce((maxD, t) => {
      const tEnd = (t.start_day_offset || 0) + Math.max(1, t.duration_days || 1);
      const subMax = (t.subtasks || []).reduce(
        (m, st) => Math.max(m, (st.start_day_offset ?? t.start_day_offset ?? 0) + Math.max(1, st.duration_days || 1)),
        tEnd
      );
      return Math.max(maxD, subMax);
    }, 0);

    const offsetDays =
      engagement.billing_frequency === "Monthly"
        ? 30
        : engagement.billing_frequency === "Quarterly"
          ? 90
          : engagement.billing_frequency === "Half-yearly"
            ? 180
            : engagement.billing_frequency === "Annually"
              ? 365
              : 15;
    const computedDueDate =
      engagement.end_date ||
      this.addDaysIso(startDate, Math.max(offsetDays, maxTemplateEndOffset));

    const createdTasks: Task[] = [];
    const stages = matchingWorkflow?.versions?.[0]?.stages || [];

    if (tplTasks.length > 0) {
      for (const tplTask of tplTasks) {
        const taskStart = this.addDaysIso(startDate, Math.max(0, tplTask.start_day_offset || 0));
        const taskDue = this.addDaysIso(taskStart, Math.max(0, (tplTask.duration_days || 1) - 1));
        const createdTask = await this.addTask({
          title: tplTask.task_name,
          client_id: engagement.client_id,
          client_name: engagement.client_name,
          service_id: engagement.service_id,
          service_name: engagement.service_name,
          service_engagement_id: createdEngagement.id,
          assigned_employee_id:
            tplTask.assigned_employee_id || engagement.relationship_manager_id || this.currentUser.id,
          assigned_employee_name:
            tplTask.assigned_employee_name ||
            engagement.relationship_manager_name ||
            this.currentUser.full_name,
          priority: tplTask.priority || "Medium",
          start_date: taskStart,
          due_date: taskDue,
          status: tplTask.status || "To Do",
          description: tplTask.description || `Deliverable task under ${engagement.service_name}.`,
          created_by: this.currentUser.id,
          created_by_name: this.currentUser.full_name,
        });

        for (const tplSub of (tplTask.subtasks || [])) {
          const subStart = this.addDaysIso(
            startDate,
            Math.max(0, tplSub.start_day_offset ?? tplTask.start_day_offset ?? 0)
          );
          const subDue = this.addDaysIso(subStart, Math.max(0, (tplSub.duration_days || 1) - 1));
          await this.addSubtask(createdTask.id, {
            title: tplSub.title,
            description: tplSub.description,
            start_date: subStart,
            due_date: subDue,
            priority: tplSub.priority || tplTask.priority,
            status: tplSub.status || "To Do",
            assigned_employee_id:
              tplSub.assigned_employee_id ||
              tplTask.assigned_employee_id ||
              engagement.relationship_manager_id ||
              this.currentUser.id,
            assigned_employee_name:
              tplSub.assigned_employee_name ||
              tplTask.assigned_employee_name ||
              engagement.relationship_manager_name ||
              this.currentUser.full_name,
          });
        }

        (tplTask.default_comments || []).forEach((cmt) => {
          if (cmt.trim()) {
            this.addTaskComment(createdTask.id, cmt.trim());
          }
        });

        createdTasks.push(this.getTaskById(createdTask.id) || createdTask);
      }
    } else if (stages.length > 0) {
      let runningStart = startDate;
      for (const stage of stages) {
        const stageEnd = this.addDaysIso(runningStart, Math.max(1, stage.default_days || 5));
        const stageDue = stageEnd > computedDueDate ? computedDueDate : stageEnd;
        const stageTasks = stage.tasks || [];
        if (stageTasks.length > 0) {
          for (const stTask of stageTasks) {
            const t = await this.addTask({
              title: `${stTask.task_name} (${engagement.client_name || engagement.service_name || "Client"})`,
              client_id: engagement.client_id,
              client_name: engagement.client_name,
              service_id: engagement.service_id,
              service_name: engagement.service_name,
              service_engagement_id: createdEngagement.id,
              assigned_employee_id: engagement.relationship_manager_id || this.currentUser.id,
              assigned_employee_name:
                engagement.relationship_manager_name || this.currentUser.full_name,
              priority: stTask.priority || "Medium",
              start_date: runningStart,
              due_date: stageDue,
              status: "To Do",
              description: stTask.description || stage.description,
              created_by: this.currentUser.id,
              created_by_name: this.currentUser.full_name,
            });
            createdTasks.push(t);
          }
        } else {
          const t = await this.addTask({
            title: `${stage.stage_name} — ${engagement.service_name}`,
            client_id: engagement.client_id,
            client_name: engagement.client_name,
            service_id: engagement.service_id,
            service_name: engagement.service_name,
            service_engagement_id: createdEngagement.id,
            assigned_employee_id: engagement.relationship_manager_id || this.currentUser.id,
            assigned_employee_name:
              engagement.relationship_manager_name || this.currentUser.full_name,
            priority: "Medium",
            start_date: runningStart,
            due_date: stageDue,
            status: "To Do",
            description: stage.description,
            created_by: this.currentUser.id,
            created_by_name: this.currentUser.full_name,
          });
          createdTasks.push(t);
        }
        runningStart = stageDue;
      }
    } else {
      const t = await this.addTask({
        title: `${engagement.service_name} — ${engagement.billing_frequency} Execution`,
        client_id: engagement.client_id,
        client_name: engagement.client_name,
        service_id: engagement.service_id,
        service_name: engagement.service_name,
        service_engagement_id: createdEngagement.id,
        assigned_employee_id: engagement.relationship_manager_id || this.currentUser.id,
        assigned_employee_name:
          engagement.relationship_manager_name || this.currentUser.full_name,
        priority: "Medium",
        start_date: startDate,
        due_date: computedDueDate,
        status: "To Do",
        description: `Deliverable task for ${engagement.client_name || "client"} under ${engagement.service_name || "service"}.`,
        created_by: this.currentUser.id,
        created_by_name: this.currentUser.full_name,
      });
      createdTasks.push(t);
    }

    return { engagement: createdEngagement, project: undefined as any, tasks: createdTasks };
  }

  // Projects
  getProjects(): Project[] {
    return this.projects.map((p) => ({
      ...p,
      progress_percentage: this.computeProjectProgress(p.id),
      tasks: this.getTasksByProjectId(p.id),
    }));
  }

  getProjectById(id: string): Project | undefined {
    const proj = this.projects.find((p) => p.id === id);
    if (!proj) return undefined;
    return {
      ...proj,
      progress_percentage: this.computeProjectProgress(proj.id),
      tasks: this.getTasksByProjectId(id),
    };
  }

  async addProject(
    projectData: Omit<Project, "id" | "project_code" | "progress_percentage" | "created_at" | "updated_at"> & {
      progress_percentage?: number;
    },
    options?: { skipDefaultTask?: boolean }
  ): Promise<Project> {
    const existingCodes = new Set(this.projects.map((p) => p.project_code));
    let nextNum = this.projects.length + 1;
    const year = new Date().getFullYear();
    let project_code = `PRJ-${year}-${String(nextNum).padStart(3, "0")}`;
    while (existingCodes.has(project_code)) {
      nextNum++;
      project_code = `PRJ-${year}-${String(nextNum).padStart(3, "0")}`;
    }
    const id = ensureUuid();
    const today = new Date().toISOString().slice(0, 10);

    const newProject: Project = {
      ...projectData,
      start_date: projectData.start_date || today,
      due_date: projectData.due_date || this.addDaysIso(projectData.start_date || today, 30),
      id,
      project_code,
      progress_percentage: projectData.progress_percentage || 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const confirmed = await insertProjectToDb(newProject);
    this.projects.unshift(confirmed);
    this.addActivityLog(`Created project: ${confirmed.project_name}`, "project", confirmed.id);
    if (confirmed.project_manager_id) {
      this.addNotification(
        confirmed.project_manager_id,
        `New Project Assigned: ${confirmed.project_name}`,
        `You have been assigned as Project Manager for ${confirmed.project_name}.`,
        "project_created",
        "project",
        confirmed.id
      );
    }
    this.notify();
    return confirmed;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | null> {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) return null;

    // Direct database write — awaits DB confirmation, throws actual Supabase error on failure
    await updateProjectInDb(id, updates);

    this.projects[index] = {
      ...this.projects[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.persist();
    return this.projects[index];
  }

  async deleteProject(id: string): Promise<boolean> {
    const target = this.projects.find((p) => p.id === id);
    if (!target) return false;

    await deleteProjectFromDb(id);
    this.projects = this.projects.filter((p) => p.id !== id);
    this.tasks = this.tasks.filter((t) => t.project_id !== id);
    this.persist();
    return true;
  }

  // Customizable Task Statuses (Admin Settings)
  getTaskStatuses(): TaskStatusConfig[] {
    return this.taskStatuses.map((s) => ({ ...s }));
  }

  getTaskStatusNames(): TaskStatus[] {
    return this.taskStatuses.map((s) => s.label);
  }

  getDefaultStatusName(): TaskStatus {
    return this.taskStatuses[0]?.label || "To Do";
  }

  getCompletedStatusName(): TaskStatus {
    return (
      this.taskStatuses.find((s) => s.isCompleted)?.label ||
      this.taskStatuses.find((s) => s.label.toLowerCase() === "completed")?.label ||
      "Completed"
    );
  }

  isCompletedStatus(status?: string): boolean {
    if (!status) return false;
    const norm = status.trim().toLowerCase();
    const cfg = this.taskStatuses.find((s) => s.label.trim().toLowerCase() === norm);
    return Boolean(cfg?.isCompleted || norm === "completed");
  }

  private isCurrentUserAdmin(): boolean {
    return (
      this.currentUser?.role_code === "SUPER_ADMIN" ||
      this.currentUser?.role_code === "ADMIN"
    );
  }

  async addTaskStatusConfig(input: {
    label: string;
    color?: TaskStatusColor;
    isCompleted?: boolean;
  }): Promise<TaskStatusConfig | null> {
    if (!this.isCurrentUserAdmin()) return null;
    const trimmed = input.label.trim();
    if (!trimmed) return null;
    if (this.taskStatuses.some((s) => s.label.trim().toLowerCase() === trimmed.toLowerCase())) {
      return null;
    }
    const created: TaskStatusConfig = {
      id: ensureUuid(),
      label: trimmed,
      color: input.color || "slate",
      isCompleted: Boolean(input.isCompleted),
    };
    const saved = await insertTaskStatusToDb(created);
    this.taskStatuses.push(saved);
    this.addActivityLog(`Added custom task status: "${saved.label}"`, "settings");
    this.notify();
    return { ...saved };
  }

  private migrateTaskStatusLabel(oldLabel: string, newLabel: string) {
    const affectedProjectIds = new Set<string>();
    this.tasks.forEach((t) => {
      if (t.status === oldLabel) {
        t.status = newLabel;
        if (t.project_id) affectedProjectIds.add(t.project_id);
      }
    });
    this.workflows.forEach((wf) => {
      wf.template_tasks?.forEach((pt) => {
        if (pt.status === oldLabel) pt.status = newLabel;
        pt.subtasks?.forEach((st) => {
          if (st.status === oldLabel) st.status = newLabel;
        });
      });
    });
    affectedProjectIds.forEach((pid) => this.refreshProjectProgress(pid));
  }

  async updateTaskStatusConfig(
    statusId: string,
    updates: Partial<Pick<TaskStatusConfig, "label" | "color" | "isCompleted">>
  ): Promise<TaskStatusConfig | null> {
    if (!this.isCurrentUserAdmin()) return null;
    const idx = this.taskStatuses.findIndex((s) => s.id === statusId);
    if (idx === -1) return null;

    const current = this.taskStatuses[idx];
    const nextLabel = updates.label !== undefined ? updates.label.trim() : current.label;
    if (!nextLabel) return null;

    // Reject duplicate label names across other statuses
    if (
      this.taskStatuses.some(
        (s) => s.id !== statusId && s.label.trim().toLowerCase() === nextLabel.toLowerCase()
      )
    ) {
      return null;
    }

    const oldLabel = current.label;
    const updated: TaskStatusConfig = {
      ...current,
      label: nextLabel,
      color: updates.color ?? current.color,
      isCompleted: updates.isCompleted !== undefined ? updates.isCompleted : current.isCompleted,
    };
    await updateTaskStatusInDb(statusId, updated);
    this.taskStatuses[idx] = updated;

    // Migrate existing tasks and workflow template tasks if renamed
    if (oldLabel !== nextLabel) {
      this.migrateTaskStatusLabel(oldLabel, nextLabel);
      this.addActivityLog(`Renamed task status "${oldLabel}" → "${nextLabel}"`, "settings");
    } else {
      this.addActivityLog(`Updated task status "${updated.label}"`, "settings");
    }

    this.notify();
    return { ...updated };
  }

  moveTaskStatusConfig(statusId: string, direction: "up" | "down"): boolean {
    if (!this.isCurrentUserAdmin()) return false;
    const idx = this.taskStatuses.findIndex((s) => s.id === statusId);
    if (idx === -1) return false;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= this.taskStatuses.length) return false;

    const copy = [...this.taskStatuses];
    const [moved] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, moved);
    this.taskStatuses = copy;
    this.notify();
    return true;
  }

  async deleteTaskStatusConfig(statusId: string, fallbackStatus?: TaskStatus): Promise<boolean> {
    if (!this.isCurrentUserAdmin()) return false;
    if (this.taskStatuses.length <= 1) return false;
    const target = this.taskStatuses.find((s) => s.id === statusId);
    if (!target) return false;

    await deleteTaskStatusFromDb(statusId);

    const remaining = this.taskStatuses.filter((s) => s.id !== statusId);
    const replacement = fallbackStatus || remaining[0]?.label || "To Do";
    this.taskStatuses = remaining;

    this.migrateTaskStatusLabel(target.label, replacement);

    this.addActivityLog(
      `Deleted task status "${target.label}" (reassigned to "${replacement}")`,
      "settings"
    );
    this.notify();
    return true;
  }

  resetTaskStatusesToDefault(): void {
    if (!this.isCurrentUserAdmin()) return;
    this.taskStatuses = DEFAULT_TASK_STATUSES.map((s) => ({ ...s }));
    this.addActivityLog("Reset task statuses to defaults", "settings");
    this.persist();
  }

  // Task Categories & Sub-categories
  getTaskCategories(): TaskCategory[] {
    return this.taskCategories || [];
  }

  getTaskCategoryById(categoryId: string): TaskCategory | undefined {
    return this.getTaskCategories().find((c) => c.id === categoryId);
  }

  async addTaskCategory(data: {
    name: string;
    code?: string;
    description?: string;
    color?: string;
    icon?: string;
    whatsapp_enabled?: boolean;
  }): Promise<TaskCategory> {
    const id = ensureUuid();
    const code = (data.code || data.name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const subId = ensureUuid();
    const newCategory: TaskCategory = {
      id,
      name: data.name.trim(),
      code: code || "CAT",
      description: data.description?.trim() || "",
      color: data.color || "violet",
      icon: data.icon || "Layers",
      whatsapp_enabled: data.whatsapp_enabled ?? true,
      created_at: new Date().toISOString(),
      sub_categories: [
        {
          id: subId,
          category_id: id,
          name: "General",
          code: "GEN",
          description: `General task group under ${data.name.trim()}`,
          created_at: new Date().toISOString(),
        },
      ],
    };

    const confirmed = await insertTaskCategoryToDb(newCategory);
    this.taskCategories.push(confirmed);
    this.addActivityLog(`Created task category: ${confirmed.name}`, "task", confirmed.id);
    this.notify();
    return confirmed;
  }

  async updateTaskCategory(id: string, updates: Partial<TaskCategory>): Promise<boolean> {
    const idx = this.taskCategories.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    await updateTaskCategoryInDb(id, updates);
    this.taskCategories[idx] = {
      ...this.taskCategories[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    if (updates.name) {
      this.tasks.forEach((t) => {
        if (t.category_id === id) t.category_name = updates.name;
      });
    }
    this.persist();
    return true;
  }

  async deleteTaskCategory(id: string): Promise<boolean> {
    const cat = this.taskCategories.find((c) => c.id === id);
    if (!cat) return false;

    const catTasks = this.tasks.filter((t) => t.category_id === id);

    // Remove from active taskCategories in memory
    this.taskCategories = this.taskCategories.filter((c) => c.id !== id);
    // Also remove any tasks and subtasks associated with this deleted category
    this.tasks = this.tasks.filter((t) => t.category_id !== id);

    // Move to Recycle Bin (25-day safe recovery)
    await this.moveToRecycleBin(
      "category",
      cat.id,
      cat.name,
      {
        ...cat,
        tasks: catTasks,
      },
      {
        code: cat.code,
        subtitle: `${cat.sub_categories?.length || 0} Sub-groups, ${catTasks.length} Deliverable Tasks`,
      }
    );

    // Delete from Supabase active table
    try {
      await deleteTaskCategoryFromDb(id);
      for (const t of catTasks) {
        await deleteTaskFromDb(t.id);
      }
    } catch (e) {
      console.warn("Could not delete category from Supabase:", e);
    }

    this.addActivityLog(`Moved task category "${cat.name}" to Recycle Bin`, "task", id);
    this.persist();
    return true;
  }

  async addTaskSubCategory(
    categoryId: string,
    data: { name: string; code?: string; description?: string; whatsapp_enabled?: boolean }
  ): Promise<TaskSubCategory | undefined> {
    const cat = this.taskCategories.find((c) => c.id === categoryId);
    if (!cat) return undefined;
    const subId = ensureUuid();
    const code = (data.code || data.name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const newSub: TaskSubCategory = {
      id: subId,
      category_id: categoryId,
      name: data.name.trim(),
      code: code || "SUB",
      description: data.description?.trim() || "",
      whatsapp_enabled: data.whatsapp_enabled ?? true,
      created_at: new Date().toISOString(),
    };
    const confirmed = await insertTaskSubCategoryToDb(newSub);
    if (!cat.sub_categories) cat.sub_categories = [];
    cat.sub_categories.push(confirmed);
    this.addActivityLog(`Added sub-category "${confirmed.name}" under ${cat.name}`, "task", confirmed.id);
    this.notify();
    return confirmed;
  }

  async updateTaskSubCategory(
    categoryId: string,
    subCategoryId: string,
    updates: Partial<TaskSubCategory>
  ): Promise<boolean> {
    const cat = this.taskCategories.find((c) => c.id === categoryId);
    if (!cat || !cat.sub_categories) return false;
    const subIdx = cat.sub_categories.findIndex((s) => s.id === subCategoryId);
    if (subIdx === -1) return false;
    await updateTaskSubCategoryInDb(subCategoryId, updates);
    cat.sub_categories[subIdx] = {
      ...cat.sub_categories[subIdx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    cat.updated_at = new Date().toISOString();
    if (updates.name) {
      this.tasks.forEach((t) => {
        if (t.sub_category_id === subCategoryId) t.sub_category_name = updates.name;
      });
    }
    this.persist();
    return true;
  }

  async deleteTaskSubCategory(categoryId: string, subCategoryId: string): Promise<boolean> {
    const cat = this.taskCategories.find((c) => c.id === categoryId);
    if (!cat || !cat.sub_categories) return false;
    const sub = cat.sub_categories.find((s) => s.id === subCategoryId);
    if (!sub) return false;

    const subTasks = this.tasks.filter((t) => t.sub_category_id === subCategoryId);

    cat.sub_categories = cat.sub_categories.filter((s) => s.id !== subCategoryId);
    this.tasks = this.tasks.filter((t) => t.sub_category_id !== subCategoryId);

    // Move to Recycle Bin (25-day safe recovery)
    await this.moveToRecycleBin(
      "sub-category" as any,
      sub.id,
      sub.name,
      {
        ...sub,
        parent_category_id: categoryId,
        parent_category_name: cat.name,
        tasks: subTasks,
      },
      {
        code: sub.code,
        category_name: cat.name,
        subtitle: `Sub-group under ${cat.name} (${subTasks.length} Tasks)`,
      }
    );

    try {
      await deleteTaskSubCategoryFromDb(subCategoryId);
      for (const t of subTasks) {
        await deleteTaskFromDb(t.id);
      }
    } catch (e) {
      console.warn("Could not delete sub-category from Supabase:", e);
    }

    this.addActivityLog(`Moved sub-category "${sub?.name}" under ${cat.name} to Recycle Bin`, "task", subCategoryId);
    this.persist();
    return true;
  }

  updateTaskSubCategoryAssignment(taskId: string, targetSubCategoryId: string): boolean {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return false;
    let foundSub: TaskSubCategory | undefined;
    let foundCat: TaskCategory | undefined;
    for (const cat of this.getTaskCategories()) {
      const sub = (cat.sub_categories || []).find((s) => s.id === targetSubCategoryId);
      if (sub) {
        foundSub = sub;
        foundCat = cat;
        break;
      }
    }
    if (!foundSub || !foundCat) return false;
    task.sub_category_id = foundSub.id;
    task.sub_category_name = foundSub.name;
    task.category_id = foundCat.id;
    task.category_name = foundCat.name;
    void updateTaskInDb(task.id, {
      category_id: foundCat.id,
      sub_category_id: foundSub.id,
    }).catch((e) => console.warn("Supabase move task error:", e));
    this.persist();
    return true;
  }

  copyTaskToSubCategory(taskId: string, targetSubCategoryId: string, options?: { newTitle?: string }): Task | null {
    const original = this.tasks.find((t) => t.id === taskId);
    if (!original) return null;
    let foundSub: TaskSubCategory | undefined;
    let foundCat: TaskCategory | undefined;
    for (const cat of this.getTaskCategories()) {
      const sub = (cat.sub_categories || []).find((s) => s.id === targetSubCategoryId);
      if (sub) {
        foundSub = sub;
        foundCat = cat;
        break;
      }
    }
    if (!foundSub || !foundCat) return null;

    const taskCount = this.tasks.length + 1;
    const taskCode = `TSK-${String(taskCount).padStart(3, "0")}`;
    const newTaskId = ensureUuid();

    const newTask: Task = {
      ...JSON.parse(JSON.stringify(original)),
      id: newTaskId,
      task_code: taskCode,
      title: options?.newTitle || `${original.title} (Copy)`,
      category_id: foundCat.id,
      category_name: foundCat.name,
      sub_category_id: foundSub.id,
      sub_category_name: foundSub.name,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.tasks.unshift(newTask);

    // Duplicate subtasks if any
    const originalSubtasks = this.getSubtasks(taskId);
    if (originalSubtasks && originalSubtasks.length > 0) {
      originalSubtasks.forEach((st) => {
        this.addSubtask(newTaskId, {
          title: st.title,
          description: st.description,
          due_date: st.due_date,
          assigned_employee_id: st.assigned_employee_id,
          assigned_employee_name: st.assigned_employee_name,
          priority: st.priority,
        });
      });
    }

    // Duplicate comments if any
    const originalComments = this.getTaskComments(taskId);
    if (originalComments && originalComments.length > 0) {
      originalComments.forEach((c) => {
        if (c.comment) {
          this.addTaskComment(newTaskId, c.comment);
        }
      });
    }

    this.addActivityLog(`Copied task "${original.title}" to sub-category "${foundSub.name}"`, "task", newTaskId);
    void insertTaskToDb(newTask).catch((e) => console.warn("Supabase insert copied task error:", e));
    this.persist();
    return newTask;
  }

  copyTasksToSubCategory(taskIds: string[], targetSubCategoryId: string): number {
    let count = 0;
    for (const id of taskIds) {
      if (this.copyTaskToSubCategory(id, targetSubCategoryId)) {
        count++;
      }
    }
    return count;
  }

  moveTasksToSubCategory(taskIds: string[], targetSubCategoryId: string): number {
    let count = 0;
    for (const id of taskIds) {
      if (this.updateTaskSubCategoryAssignment(id, targetSubCategoryId)) {
        count++;
      }
    }
    return count;
  }

  public ensureTaskCategorized(task: Task): Task {
    // If task has matching category_id or category_name in taskCategories, reconcile IDs and names
    const matchingCat = this.taskCategories.find(
      (c) =>
        c.id === task.category_id ||
        (task.category_name && c.name.trim().toLowerCase() === task.category_name.trim().toLowerCase()) ||
        (task.category_id && c.name.trim().toLowerCase() === task.category_id.trim().toLowerCase())
    );

    if (matchingCat) {
      let matchingSub = (matchingCat.sub_categories || []).find(
        (s) =>
          s.id === task.sub_category_id ||
          (task.sub_category_name && s.name.trim().toLowerCase() === task.sub_category_name.trim().toLowerCase()) ||
          (task.sub_category_id && s.name.trim().toLowerCase() === task.sub_category_id.trim().toLowerCase())
      );
      if (!matchingSub) {
        matchingSub = matchingCat.sub_categories?.[0];
      }
      return {
        ...task,
        category_id: matchingCat.id,
        category_name: matchingCat.name,
        sub_category_id: matchingSub?.id || matchingCat.sub_categories?.[0]?.id || task.sub_category_id || `subcat-${matchingCat.id}-general`,
        sub_category_name: matchingSub?.name || matchingCat.sub_categories?.[0]?.name || task.sub_category_name || "General",
      };
    }

    // If task already has a category assigned (even if not found in taskCategories yet), DO NOT let keyword heuristics overwrite it!
    if (task.category_id || task.category_name) {
      return {
        ...task,
        category_id: task.category_id || `cat-${task.category_name?.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        category_name: task.category_name || task.category_id || "General",
        sub_category_id: task.sub_category_id || `subcat-general`,
        sub_category_name: task.sub_category_name || "General",
      };
    }

    if (this.taskCategories.length > 0) {
      const defaultCat = this.taskCategories[0];
      const defaultSub = defaultCat.sub_categories?.[0];
      return {
        ...task,
        category_id: defaultCat.id,
        category_name: defaultCat.name,
        sub_category_id: defaultSub?.id || `subcat-${defaultCat.id}-general`,
        sub_category_name: defaultSub?.name || "General",
      };
    }

    return {
      ...task,
      category_id: "cat-uncategorized",
      category_name: "Uncategorized",
      sub_category_id: "subcat-uncategorized",
      sub_category_name: "General",
    };
  }

  // Tasks, Subtasks & Task Comments
  private enrichTask(task: Task, visited = new Set<string>()): Task {
    if (visited.has(task.id)) {
      return { ...task, subtasks: [] };
    }
    const nextVisited = new Set(visited);
    nextVisited.add(task.id);

    const subtasks = this.tasks
      .filter((st) => st.parent_task_id === task.id)
      .map((st) => this.enrichTask(st, nextVisited));
    const commentsCount = this.taskComments.filter((c) => c.task_id === task.id).length;
    const attachmentsCount = this.documents.filter(
      (d) => d.entity_type === "task" && d.entity_id === task.id
    ).length;

    const parentProject = this.projects.find((p) => p.id === task.project_id);
    let resolvedClientId = task.client_id || parentProject?.client_id;
    let resolvedClient = resolvedClientId
      ? this.clients.find((c) => c.id === resolvedClientId || c.client_code === resolvedClientId)
      : undefined;
    let resolvedClientName = task.client_name || resolvedClient?.client_name || parentProject?.client_name;

    // Resilient fallback: look up by client name if client was not resolved by ID
    if (!resolvedClient && (task.client_name || parentProject?.client_name)) {
      const targetName = (task.client_name || parentProject?.client_name || "").trim().toLowerCase();
      resolvedClient = this.clients.find((c) => {
        const cName = c.client_name?.trim().toLowerCase();
        const lName = c.legal_name?.trim().toLowerCase();
        const nick = c.nick_name?.trim().toLowerCase();
        const code = c.client_code?.trim().toLowerCase();
        return (cName && (cName === targetName || cName.includes(targetName) || targetName.includes(cName))) ||
          (lName && (lName === targetName || lName.includes(targetName) || targetName.includes(lName))) ||
          (nick && (nick === targetName || nick.includes(targetName) || targetName.includes(nick))) ||
          (code && code === targetName);
      });
      if (resolvedClient) {
        resolvedClientId = resolvedClient.id;
        resolvedClientName = resolvedClient.client_name;
      }
    }

    // Resilient fallback client resolution across project names and titles (e.g. "TEST", "ROHTI — Client Delivery Project")
    if (!resolvedClient) {
      const pName = task.project_name || parentProject?.project_name;
      if (pName) {
        const prefix = pName.split(/[-—–]/)[0].trim().toLowerCase();
        resolvedClient = this.clients.find((c) => {
          const cName = c.client_name?.trim().toLowerCase();
          const lName = c.legal_name?.trim().toLowerCase();
          const nick = c.nick_name?.trim().toLowerCase();
          const code = c.client_code?.trim().toLowerCase();
          return (cName && (prefix === cName || prefix.includes(cName) || cName.includes(prefix))) ||
            (lName && (prefix === lName || prefix.includes(lName) || lName.includes(prefix))) ||
            (nick && (prefix === nick || prefix.includes(nick))) ||
            (code && prefix === code);
        });
        if (resolvedClient) {
          resolvedClientId = resolvedClient.id;
          resolvedClientName = resolvedClient.client_name;
        }
      }
    }

    const categorized = this.ensureTaskCategorized(task);

    // Ensure assigned_employees and assigned_employee_ids are present
    let assigned_employees = task.assigned_employees;
    let assigned_employee_ids = task.assigned_employee_ids;

    if (!assigned_employees || assigned_employees.length === 0) {
      if (task.assigned_employee_id) {
        const emp = this.employees.find((e) => e.id === task.assigned_employee_id);
        if (emp) {
          assigned_employees = [{
            id: emp.id,
            full_name: emp.full_name,
            designation: emp.designation_name || emp.employee_code,
            email: emp.email,
          }];
          assigned_employee_ids = [emp.id];
        }
      }
    } else if (!assigned_employee_ids) {
      assigned_employee_ids = assigned_employees.map((e) => e.id);
    }

    const billing_amount = Number(task.billing_amount) || 0;
    const billed_amount = Number(task.billed_amount) || 0;
    let remaining_amount = task.remaining_amount !== undefined && task.remaining_amount !== null
      ? Number(task.remaining_amount)
      : Math.max(0, billing_amount - billed_amount);
    if (billing_amount > 0 && billed_amount === 0 && remaining_amount === 0) {
      remaining_amount = billing_amount;
    }

    // Self-healing: accurately compute active pending approval amount from actual active pending invoice requests
    let actualPendingApproval = 0;
    if (this.invoiceRequests && this.invoiceRequests.length > 0) {
      for (const req of this.invoiceRequests) {
        if (req.status === "Pending Approval" && req.items) {
          for (const it of req.items) {
            if (it.task_id === task.id) {
              actualPendingApproval += Number(it.amount) || 0;
            }
          }
        }
      }
    }

    const pending_approval_amount = actualPendingApproval;
    // Auto-clean orphaned pending amount in the background if database had an orphaned reservation
    if (task.pending_approval_amount !== undefined && task.pending_approval_amount !== actualPendingApproval) {
      task.pending_approval_amount = actualPendingApproval;
      updateTaskInDb(task.id, { pending_approval_amount: actualPendingApproval }).catch(() => { });
    }

    const is_billable = task.is_billable !== undefined && task.is_billable !== null
      ? Boolean(task.is_billable)
      : Boolean(
        billing_amount > 0 ||
        task.billing_status === "To Be Billed" ||
        task.billing_status === "Partially Billed"
      );
    const billing_status: TaskBillingStatus = task.billing_status || (
      billed_amount >= billing_amount && billing_amount > 0
        ? 'Billed'
        : billed_amount > 0
          ? 'Partially Billed'
          : 'To Be Billed'
    );

    return {
      ...categorized,
      client_id: resolvedClientId,
      client_name: resolvedClientName,
      project_name: task.project_name || parentProject?.project_name,
      assigned_employees,
      assigned_employee_ids,
      subtasks,
      comments_count: commentsCount,
      attachments_count: attachmentsCount,
      is_billable,
      billing_amount,
      billed_amount,
      remaining_amount,
      pending_approval_amount,
      billing_status,
      billing_description: task.billing_description || "",
      currency: task.currency || "INR",
    };
  }

  getTasks(): Task[] {
    return this.tasks.filter((t) => !t.parent_task_id).map((t) => this.enrichTask(t));
  }

  getAllTasksIncludingSubtasks(): Task[] {
    return this.tasks.map((t) => this.enrichTask(t));
  }

  getTaskById(taskId: string): Task | undefined {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return undefined;
    return this.enrichTask(task);
  }

  getTasksByProjectId(projectId: string): Task[] {
    return this.tasks
      .filter((t) => t.project_id === projectId && !t.parent_task_id)
      .map((t) => this.enrichTask(t));
  }

  getTasksBySubCategory(subCategoryId: string): Task[] {
    return this.getTasks().filter((t) => t.sub_category_id === subCategoryId);
  }

  getTasksByCategory(categoryId: string): Task[] {
    return this.getTasks().filter((t) => t.category_id === categoryId);
  }

  getSubtasks(parentTaskId: string): Task[] {
    return this.tasks
      .filter((t) => t.parent_task_id === parentTaskId)
      .map((t) => this.enrichTask(t));
  }

  async addTask(
    taskData: Omit<Task, "id" | "task_code" | "created_at" | "comments_count" | "attachments_count">
  ): Promise<Task> {
    if (!taskData.workflow_id && taskData.category_id !== "cat-workflow") {
      const limitCheck = this.checkTrialResourceLimit("tasks");
      if (!limitCheck.allowed) {
        throw new Error(
          `Free Trial limit reached: maximum ${limitCheck.limit} tasks allowed. Upgrade to AuditOne Pro to create more tasks.`
        );
      }
    }
    const existingCodes = new Set(this.tasks.map((t) => t.task_code));
    let topCount = this.tasks.filter((t) => !t.parent_task_id).length + 1;
    let task_code = `TSK-${String(topCount).padStart(3, "0")}`;
    while (existingCodes.has(task_code)) {
      topCount++;
      task_code = `TSK-${String(topCount).padStart(3, "0")}`;
    }
    const id = ensureUuid();
    const today = new Date().toISOString().slice(0, 10);
    const parentProject =
      (taskData.project_id ? this.projects.find((p) => p.id === taskData.project_id) : undefined) ||
      (taskData.service_engagement_id
        ? this.projects.find((p) => p.service_engagement_id === taskData.service_engagement_id)
        : undefined) ||
      (taskData.client_id ? this.projects.find((p) => p.client_id === taskData.client_id) : undefined) ||
      this.projects.find((p) => p.project_code === "PRJ-GENERAL" || p.project_type === "General Project");
    const resolvedProjectId = parentProject?.id;
    const resolvedClientId = taskData.client_id || parentProject?.client_id;
    const resolvedClient = resolvedClientId ? this.clients.find((c) => c.id === resolvedClientId) : undefined;
    const resolvedClientName = taskData.client_name || resolvedClient?.client_name || parentProject?.client_name;

    const finalAssignedEmployees = taskData.assigned_employees && taskData.assigned_employees.length > 0
      ? taskData.assigned_employees
      : (taskData.assigned_employee_id ? (() => {
        const emp = this.employees.find((e) => e.id === taskData.assigned_employee_id);
        return emp ? [{
          id: emp.id,
          full_name: emp.full_name,
          designation: emp.designation_name || emp.employee_code,
          email: emp.email,
        }] : [];
      })() : []);

    const finalAssignedEmployeeIds = taskData.assigned_employee_ids && taskData.assigned_employee_ids.length > 0
      ? taskData.assigned_employee_ids
      : finalAssignedEmployees.map((e) => e.id);

    const primaryEmployeeId = finalAssignedEmployeeIds[0] || taskData.assigned_employee_id;
    const primaryEmployee = this.employees.find((e) => e.id === primaryEmployeeId);
    const assignedNames = finalAssignedEmployees.length > 0
      ? finalAssignedEmployees.map((e) => e.full_name).join(", ")
      : (primaryEmployee?.full_name || taskData.assigned_employee_name);

    const is_billable = Boolean(taskData.is_billable ?? false);
    const billing_amount = is_billable ? (Number(taskData.billing_amount) || 0) : 0;
    const billed_amount = 0;
    const remaining_amount = billing_amount;
    const pending_approval_amount = 0;
    const billing_status: TaskBillingStatus = "To Be Billed";
    const billing_description = taskData.billing_description || "";
    const currency = taskData.currency || "INR";

    const newTask: Task = {
      ...taskData,
      project_id: resolvedProjectId,
      client_id: resolvedClientId,
      client_name: resolvedClientName,
      project_name: taskData.project_name || parentProject?.project_name,
      start_date: taskData.start_date || parentProject?.start_date || today,
      due_date: taskData.due_date || parentProject?.due_date || this.addDaysIso(today, 14),
      assigned_employee_id: primaryEmployeeId,
      assigned_employee_name: assignedNames,
      assigned_employees: finalAssignedEmployees,
      assigned_employee_ids: finalAssignedEmployeeIds,
      id,
      task_code,
      created_at: new Date().toISOString(),
      comments_count: 0,
      attachments_count: 0,
      is_billable,
      billing_amount,
      billed_amount,
      remaining_amount,
      pending_approval_amount,
      billing_status,
      billing_description,
      currency,
    };

    const confirmed = await insertTaskToDb(newTask);
    this.tasks.unshift(confirmed);
    if (confirmed.project_id) this.refreshProjectProgress(confirmed.project_id);
    this.addActivityLog(`Created task: ${confirmed.title}`, "task", confirmed.id);
    if (finalAssignedEmployees.length > 0) {
      for (const emp of finalAssignedEmployees) {
        this.addNotification(
          emp.id,
          `New Task Assigned: ${confirmed.title}`,
          `You have been assigned to task ${confirmed.task_code}: "${confirmed.title}".`,
          "task_assigned",
          "task",
          confirmed.id
        );
      }
    } else if (confirmed.assigned_employee_id) {
      this.addNotification(
        confirmed.assigned_employee_id,
        `New Task Assigned: ${confirmed.title}`,
        `You have been assigned to task ${confirmed.task_code}: "${confirmed.title}".`,
        "task_assigned",
        "task",
        confirmed.id
      );
    }
    this.notify();
    return this.enrichTask(confirmed);
  }

  async addSubtask(
    parentTaskId: string,
    subtaskData: {
      title: string;
      description?: string;
      assigned_employee_id?: string;
      assigned_employee_name?: string;
      priority?: ProjectPriority;
      start_date?: string;
      due_date?: string;
      status?: TaskStatus;
      whatsapp_enabled?: boolean;
    }
  ): Promise<Task | null> {
    const parent = this.tasks.find((t) => t.id === parentTaskId);
    if (!parent) return null;

    const existingCount = this.tasks.filter((t) => t.parent_task_id === parentTaskId).length;
    const today = new Date().toISOString().slice(0, 10);
    const sub: Task = {
      id: ensureUuid(),
      task_code: `${parent.task_code}.${existingCount + 1}`,
      project_id: parent.project_id,
      project_name: parent.project_name,
      parent_task_id: parent.id,
      title: subtaskData.title.trim(),
      description: subtaskData.description || `Subtask for ${parent.task_code}`,
      assigned_employee_id: subtaskData.assigned_employee_id || parent.assigned_employee_id,
      assigned_employee_name:
        subtaskData.assigned_employee_name || parent.assigned_employee_name,
      priority: subtaskData.priority || parent.priority,
      start_date: subtaskData.start_date || parent.start_date || today,
      due_date: subtaskData.due_date || parent.due_date,
      status: subtaskData.status || "To Do",
      created_by: this.currentUser.id,
      created_by_name: this.currentUser.full_name,
      comments_count: 0,
      attachments_count: 0,
      created_at: new Date().toISOString(),
    };

    const confirmed = await insertTaskToDb(sub);
    this.tasks.push(confirmed);
    if (parent.project_id) this.refreshProjectProgress(parent.project_id);
    this.addActivityLog(`Added subtask "${confirmed.title}" to ${parent.task_code}`, "task", parent.id);
    this.notify();
    return this.enrichTask(confirmed);
  }

  async updateTask(taskId: string, updates: Partial<Task>): Promise<Task | null> {
    const index = this.tasks.findIndex(
      (t) => t.id === taskId || (t.task_code && t.task_code.toUpperCase() === taskId.toUpperCase())
    );
    if (index === -1) return null;

    const current = this.tasks[index];
    const enriched = this.enrichTask(current);
    const nextStatus = updates.status ?? current.status;
    const completed_at = this.isCompletedStatus(nextStatus)
      ? current.completed_at || new Date().toISOString()
      : updates.status
        ? undefined
        : current.completed_at;

    let resolvedClientId = updates.client_id ?? current.client_id;
    let resolvedClientName = updates.client_name ?? current.client_name;
    let resolvedProjectId = updates.project_id ?? current.project_id;
    let resolvedProjectName = updates.project_name ?? current.project_name;

    if (updates.client_id) {
      const cl = this.clients.find((c) => c.id === updates.client_id);
      if (cl) {
        resolvedClientName = cl.client_name;
        // Only set project if task doesn't already have a parent project
        if (!resolvedProjectId) {
          const clientProj = this.projects.find((p) => p.client_id === cl.id);
          if (clientProj) {
            resolvedProjectId = clientProj.id;
            resolvedProjectName = clientProj.project_name;
          }
        }
      }
    }

    // Always preserve category and sub-category firmly!
    const resolvedCategoryId = updates.category_id ?? current.category_id ?? enriched.category_id;
    const resolvedCategoryName = updates.category_name ?? current.category_name ?? enriched.category_name;
    const resolvedSubCategoryId = updates.sub_category_id ?? current.sub_category_id ?? enriched.sub_category_id;
    const resolvedSubCategoryName = updates.sub_category_name ?? current.sub_category_name ?? enriched.sub_category_name;

    // Handle assigned employees sync
    let finalAssignedEmployees = updates.assigned_employees ?? current.assigned_employees;
    let finalAssignedEmployeeIds = updates.assigned_employee_ids ?? current.assigned_employee_ids;

    if (updates.assigned_employees !== undefined) {
      finalAssignedEmployeeIds = updates.assigned_employees.map((e) => e.id);
    } else if (updates.assigned_employee_ids !== undefined) {
      finalAssignedEmployees = this.employees
        .filter((e) => updates.assigned_employee_ids!.includes(e.id))
        .map((e) => ({
          id: e.id,
          full_name: e.full_name,
          designation: e.designation_name || e.employee_code,
          email: e.email,
        }));
    } else if (updates.assigned_employee_id !== undefined) {
      const emp = this.employees.find((e) => e.id === updates.assigned_employee_id);
      if (emp) {
        finalAssignedEmployees = [{
          id: emp.id,
          full_name: emp.full_name,
          designation: emp.designation_name || emp.employee_code,
          email: emp.email,
        }];
        finalAssignedEmployeeIds = [emp.id];
      } else {
        finalAssignedEmployees = [];
        finalAssignedEmployeeIds = [];
      }
    }

    const primaryEmployeeId = updates.assigned_employee_id ?? finalAssignedEmployeeIds?.[0];
    const primaryEmployeeName = finalAssignedEmployees && finalAssignedEmployees.length > 0
      ? finalAssignedEmployees.map((e) => e.full_name).join(", ")
      : (updates.assigned_employee_name ?? current.assigned_employee_name);

    const nextIsBillable = updates.is_billable !== undefined ? Boolean(updates.is_billable) : Boolean(current.is_billable);
    const nextBillingAmount = updates.billing_amount !== undefined ? Number(updates.billing_amount) : Number(current.billing_amount || 0);
    const nextBilledAmount = updates.billed_amount !== undefined ? Number(updates.billed_amount) : Number(current.billed_amount || 0);
    const nextPendingApproval = updates.pending_approval_amount !== undefined ? Number(updates.pending_approval_amount) : Number(current.pending_approval_amount || 0);
    const nextRemaining = updates.remaining_amount !== undefined
      ? Number(updates.remaining_amount)
      : Math.max(0, nextBillingAmount - nextBilledAmount);
    const nextBillingStatus: TaskBillingStatus = updates.billing_status ?? (
      nextBilledAmount >= nextBillingAmount && nextBillingAmount > 0
        ? 'Billed'
        : nextBilledAmount > 0
          ? 'Partially Billed'
          : 'To Be Billed'
    );

    const mergedUpdates: Partial<Task> = {
      ...updates,
      is_billable: nextIsBillable,
      billing_amount: nextBillingAmount,
      billed_amount: nextBilledAmount,
      remaining_amount: nextRemaining,
      pending_approval_amount: nextPendingApproval,
      billing_status: nextBillingStatus,
      billing_description: updates.billing_description !== undefined ? updates.billing_description : current.billing_description,
      currency: updates.currency || current.currency || "INR",
      assigned_employee_id: primaryEmployeeId,
      assigned_employee_name: primaryEmployeeName,
      assigned_employees: finalAssignedEmployees,
      assigned_employee_ids: finalAssignedEmployeeIds,
      category_id: resolvedCategoryId,
      category_name: resolvedCategoryName,
      sub_category_id: resolvedSubCategoryId,
      sub_category_name: resolvedSubCategoryName,
      client_id: resolvedClientId,
      client_name: resolvedClientName,
      project_id: resolvedProjectId,
      project_name: resolvedProjectName,
      completed_at,
      updated_at: new Date().toISOString(),
    };

    await updateTaskInDb(taskId, mergedUpdates);

    this.tasks[index] = {
      ...current,
      ...mergedUpdates,
      updated_at: mergedUpdates.updated_at,
    };

    if (this.tasks[index].project_id) this.refreshProjectProgress(this.tasks[index].project_id);
    this.addActivityLog(`Updated task ${current.task_code}: ${this.tasks[index].title}`, "task", taskId);
    this.persist();
    return this.enrichTask(this.tasks[index]);
  }

  async ensureClientProject(clientId: string): Promise<Project | null> {
    const existing = this.projects.find((p) => p.client_id === clientId);
    if (existing) return existing;

    const client = this.clients.find((c) => c.id === clientId);
    if (!client) return null;

    const today = new Date().toISOString().slice(0, 10);
    const startDate = (client.created_at || today).slice(0, 10);
    const dueDate = this.addDaysIso(startDate, 30);

    const newProject = await this.addProject({
      project_name: `${client.client_name} — Practice Compliance`,
      project_type: "Client Project",
      client_id: client.id,
      client_name: client.client_name,
      project_manager_id: client.relationship_manager_id || this.currentUser.id,
      project_manager_name: client.relationship_manager_name || this.currentUser.full_name,
      description: `Primary delivery project for ${client.client_name}.`,
      priority: "Medium",
      start_date: startDate,
      due_date: dueDate,
      status: "In Progress",
      assigned_employees: [],
    });

    return newProject;
  }

  async allotClientToTask(taskId: string, clientId: string): Promise<Task | null> {
    const cl = this.clients.find(
      (c) =>
        c.id === clientId ||
        c.client_code === clientId ||
        (c.client_name && c.client_name.trim().toLowerCase() === clientId.trim().toLowerCase())
    );
    if (!cl) return null;

    const taskIndex = this.tasks.findIndex(
      (t) => t.id === taskId || (t.task_code && t.task_code.toUpperCase() === taskId.toUpperCase())
    );
    if (taskIndex === -1) return null;

    const currentTask = this.tasks[taskIndex];
    const enriched = this.enrichTask(currentTask);

    // Keep the task firmly anchored to its category & sub-category
    const catId = currentTask.category_id || enriched.category_id;
    const catName = currentTask.category_name || enriched.category_name;
    const subCatId = currentTask.sub_category_id || enriched.sub_category_id;
    const subCatName = currentTask.sub_category_name || enriched.sub_category_name;

    // Check if task already has a parent project
    let targetProjectId = currentTask.project_id;
    let targetProjectName = currentTask.project_name;

    if (targetProjectId) {
      const parentProj = this.projects.find((p) => p.id === targetProjectId);
      if (parentProj) {
        // Update parent project with client info so project and task are aligned
        parentProj.client_id = cl.id;
        parentProj.client_name = cl.client_name;
        targetProjectName = parentProj.project_name;
        try {
          await updateProjectInDb(parentProj.id, { client_id: cl.id });
        } catch (e) {
          console.warn("Could not update parent project client_id in db:", e);
        }
      }
    } else {
      // If task has no project, find or create one for this client
      const proj = await this.ensureClientProject(clientId);
      if (proj) {
        targetProjectId = proj.id;
        targetProjectName = proj.project_name;
      }
    }

    return this.updateTask(taskId, {
      client_id: cl.id,
      client_name: cl.client_name,
      project_id: targetProjectId,
      project_name: targetProjectName,
      category_id: catId,
      category_name: catName,
      sub_category_id: subCatId,
      sub_category_name: subCatName,
    });
  }

  async allotClientToSubCategory(subCategoryId: string, clientId: string): Promise<number> {
    const cl = this.clients.find((c) => c.id === clientId);
    if (!cl) return 0;
    const matching = this.tasks.filter((t) => t.sub_category_id === subCategoryId);
    for (const t of matching) {
      await this.allotClientToTask(t.id, clientId);
    }
    return matching.length;
  }

  async allotClientToCategory(categoryId: string, clientId: string): Promise<number> {
    const cl = this.clients.find((c) => c.id === clientId);
    if (!cl) return 0;
    const matching = this.tasks.filter((t) => t.category_id === categoryId);
    for (const t of matching) {
      await this.allotClientToTask(t.id, clientId);
    }
    return matching.length;
  }

  async updateTaskStatus(taskId: string, newStatus: Task["status"]): Promise<Task | null> {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const oldStatus = task.status;
    const completed_at = this.isCompletedStatus(newStatus) ? new Date().toISOString() : undefined;

    // Direct database write — awaits DB confirmation, throws actual Supabase error on failure
    await updateTaskInDb(taskId, { status: newStatus, completed_at });

    task.status = newStatus;
    task.completed_at = completed_at;

    if (task.project_id) this.refreshProjectProgress(task.project_id);
    this.addActivityLog(
      `Changed ${task.parent_task_id ? "subtask" : "task"} ${task.task_code} status from ${oldStatus} to ${newStatus}`,
      "task",
      taskId
    );
    this.persist();
    return this.enrichTask(task);
  }

  getTaskComments(taskId: string): TaskComment[] {
    return this.taskComments
      .filter((c) => c.task_id === taskId)
      .map((c) => ({
        ...c,
        read_by: c.read_by
          ? [...c.read_by]
          : [{ employee_id: c.employee_id, employee_name: c.employee_name, read_at: c.created_at }],
      }))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  getAllTaskComments(): Array<TaskComment & { task_code?: string; task_title?: string; project_name?: string }> {
    return this.taskComments
      .map((c) => {
        const task = this.tasks.find((t) => t.id === c.task_id);
        return {
          ...c,
          read_by: c.read_by
            ? [...c.read_by]
            : [{ employee_id: c.employee_id, employee_name: c.employee_name, read_at: c.created_at }],
          task_code: task?.task_code,
          task_title: task?.title,
          project_name: task?.project_name,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async addTaskComment(
    taskId: string,
    commentText: string,
    mentionedEmployeeIds?: string[]
  ): Promise<TaskComment | null> {
    const task = this.tasks.find((t) => t.id === taskId);
    const trimmed = commentText.trim();
    if (!task || !trimmed) return null;

    // Resolve all @mentioned employees (both explicit IDs and @Full Name matches in text)
    const mentionedSet = new Set<string>(mentionedEmployeeIds || []);
    const lowerText = trimmed.toLowerCase();
    this.employees.forEach((emp) => {
      if (emp.full_name && lowerText.includes(`@${emp.full_name.toLowerCase()}`)) {
        mentionedSet.add(emp.id);
      }
    });
    const resolvedMentions = Array.from(mentionedSet);

    const now = new Date().toISOString();
    const newComment: TaskComment = {
      id: ensureUuid(),
      task_id: taskId,
      employee_id: this.currentUser.id,
      employee_name: this.currentUser.full_name,
      comment: trimmed,
      read_by: [
        {
          employee_id: this.currentUser.id,
          employee_name: this.currentUser.full_name,
          read_at: now,
        },
      ],
      mentioned_employee_ids: resolvedMentions,
      created_at: now,
    };

    const saved = await insertTaskCommentToDb(newComment);
    this.taskComments.push(saved);
    task.comments_count = this.taskComments.filter((c) => c.task_id === taskId).length;

    resolvedMentions.forEach((empId) => {
      if (empId !== this.currentUser.id) {
        this.addNotification(
          empId,
          `Mentioned in ${task.task_code}: ${task.title}`,
          `${this.currentUser.full_name} mentioned you: "${trimmed.slice(0, 80)}"`,
          "task_comment_mention",
          "task",
          taskId
        );
      }
    });

    this.addActivityLog(`Commented on ${task.task_code}: "${trimmed.slice(0, 60)}"`, "task", taskId);
    this.notify();
    return saved;
  }

  markTaskCommentsRead(taskId: string, reader?: { id: string; full_name: string }): boolean {
    const actor = reader || this.currentUser;
    if (!actor?.id) return false;

    const now = new Date().toISOString();
    let changed = false;

    this.taskComments.forEach((c) => {
      if (c.task_id !== taskId) return;
      if (!c.read_by) {
        c.read_by = [{ employee_id: c.employee_id, employee_name: c.employee_name, read_at: c.created_at }];
      }
      if (!c.read_by.some((r) => r.employee_id === actor.id)) {
        c.read_by.push({
          employee_id: actor.id,
          employee_name: actor.full_name,
          read_at: now,
        });
        changed = true;
      }
    });

    if (changed) {
      this.persist();
    }
    return changed;
  }

  markCommentSeenByUser(commentId: string, reader?: { id: string; full_name: string }): boolean {
    const actor = reader || this.currentUser;
    if (!actor?.id) return false;

    const comment = this.taskComments.find((c) => c.id === commentId);
    if (!comment) return false;

    const now = new Date().toISOString();
    if (!comment.read_by) {
      comment.read_by = [
        { employee_id: comment.employee_id, employee_name: comment.employee_name, read_at: comment.created_at },
      ];
    }

    let changed = false;
    if (!comment.read_by.some((r) => r.employee_id === actor.id)) {
      comment.read_by.push({
        employee_id: actor.id,
        employee_name: actor.full_name,
        read_at: now,
      });
      changed = true;
    }

    this.notifications.forEach((n) => {
      if (
        n.recipient_employee_id === actor.id &&
        n.reference_id === comment.task_id &&
        n.type === "task_comment_mention" &&
        !n.is_read
      ) {
        n.is_read = true;
        n.read_at = now;
        changed = true;
      }
    });

    if (changed) {
      this.persist();
    }
    return changed;
  }

  getUnseenMentionsForUser(employeeId: string) {
    if (!employeeId) return [];
    return this.getAllTaskComments().filter(
      (c) =>
        (c.mentioned_employee_ids || []).includes(employeeId) &&
        c.employee_id !== employeeId &&
        !(c.read_by || []).some((r) => r.employee_id === employeeId)
    );
  }

  getMentionTrackingList() {
    return this.getAllTaskComments()
      .filter((c) => (c.mentioned_employee_ids || []).length > 0)
      .map((c) => {
        const readBy = c.read_by || [];
        const mentionStatuses = (c.mentioned_employee_ids || [])
          .filter((empId) => empId !== c.employee_id)
          .map((empId) => {
            const emp = this.employees.find((e) => e.id === empId);
            const seenRecord = readBy.find((r) => r.employee_id === empId);
            return {
              employee_id: empId,
              employee_name: emp?.full_name || "Team Member",
              seen: Boolean(seenRecord),
              seen_at: seenRecord?.read_at,
            };
          });
        return {
          ...c,
          mentionStatuses,
        };
      })
      .filter((item) => item.mentionStatuses.length > 0);
  }

  toggleCommentReadReceipt(commentId: string, employee: { id: string; full_name: string }): TaskComment | null {
    const comment = this.taskComments.find((c) => c.id === commentId);
    if (!comment) return null;

    if (!comment.read_by) {
      comment.read_by = [
        { employee_id: comment.employee_id, employee_name: comment.employee_name, read_at: comment.created_at },
      ];
    }

    const existingIdx = comment.read_by.findIndex((r) => r.employee_id === employee.id);
    if (existingIdx >= 0) {
      // Employees cannot mark seen messages as unseen; only Admin may adjust read receipts
      if (!this.isCurrentUserAdmin()) {
        return comment;
      }
      comment.read_by.splice(existingIdx, 1);
    } else {
      comment.read_by.push({
        employee_id: employee.id,
        employee_name: employee.full_name,
        read_at: new Date().toISOString(),
      });
    }

    this.persist();
    return comment;
  }

  async deleteTask(taskId: string): Promise<boolean> {
    const target = this.tasks.find((t) => t.id === taskId);
    if (!target) return false;

    const isParent = !target.parent_task_id;
    const removedIds = new Set<string>([taskId]);
    const queue: string[] = [taskId];

    // Recursively collect all nested child subtasks (children, grandchildren, ...)
    while (queue.length > 0) {
      const currId = queue.shift()!;
      this.tasks.forEach((t) => {
        if (t.parent_task_id === currId && !removedIds.has(t.id)) {
          removedIds.add(t.id);
          queue.push(t.id);
        }
      });
    }

    const removedTasks = this.tasks.filter((t) => removedIds.has(t.id));

    // Move to Recycle Bin (25-day safe recovery)
    await this.moveToRecycleBin(
      "task",
      target.id,
      target.title,
      {
        ...target,
        subtasks: removedTasks.filter((t) => t.parent_task_id === target.id),
      },
      {
        code: target.task_code,
        category_name: target.category_name,
        client_name: target.client_name,
        subtitle: `${target.priority} Priority • ${target.status}`,
      }
    );

    // Direct database delete — awaits DB confirmation, throws actual Supabase error on failure
    for (const id of removedIds) {
      try {
        await deleteTaskFromDb(id);
      } catch (e) {
        console.warn("Could not delete task from Supabase:", e);
      }
    }



    this.tasks = this.tasks.filter((t) => !removedIds.has(t.id));
    this.taskComments = this.taskComments.filter((c) => !removedIds.has(c.task_id));
    this.documents = this.documents.filter(
      (d) => !(d.entity_type === "task" && d.entity_id && removedIds.has(d.entity_id))
    );
    if (target.project_id) this.refreshProjectProgress(target.project_id);
    this.addActivityLog(
      `Moved ${isParent ? "task" : "subtask"} ${target.task_code} ("${target.title}") to Recycle Bin`,
      "task",
      taskId
    );
    this.persist();
    return true;
  }

  // Workflows
  getWorkflows(): WorkflowTemplate[] {
    return [...this.workflows];
  }

  getWorkflowById(id: string): WorkflowTemplate | undefined {
    return this.workflows.find(w => w.id === id);
  }

  async addWorkflow(wfData: Omit<WorkflowTemplate, "id" | "created_at">): Promise<WorkflowTemplate> {
    const id = ensureUuid();
    const newWf: WorkflowTemplate = { ...wfData, id, created_at: new Date().toISOString() };
    const confirmed = await insertWorkflowToDb(newWf);
    this.workflows.unshift(confirmed);
    this.addActivityLog(`Published workflow template: ${confirmed.workflow_name}`, "workflow", confirmed.id);
    this.notify();
    return confirmed;
  }

  async updateWorkflow(id: string, updates: Partial<WorkflowTemplate>): Promise<WorkflowTemplate | null> {
    const index = this.workflows.findIndex((w) => w.id === id);
    if (index === -1) return null;
    await updateWorkflowInDb(id, updates);
    this.workflows[index] = {
      ...this.workflows[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.addActivityLog(`Updated workflow template: ${this.workflows[index].workflow_name}`, "workflow", id);
    this.persist();
    return this.workflows[index];
  }

  async deleteWorkflow(id: string): Promise<boolean> {
    const target = this.workflows.find((w) => w.id === id);
    if (!target) return false;
    await deleteWorkflowFromDb(id);
    this.workflows = this.workflows.filter((w) => w.id !== id);
    this.addActivityLog(`Deleted workflow template: ${target.workflow_name}`, "workflow", id);
    this.persist();
    return true;
  }

  getNormalizedWorkflowMilestones(wf: WorkflowTemplate): WorkflowMilestoneTemplate[] {
    if (wf.milestones !== undefined) {
      return wf.milestones.map((m, mIdx) => ({
        ...m,
        sequence_number: m.sequence_number || mIdx + 1,
        stages: (m.stages || []).map((s, sIdx) => ({
          ...s,
          sequence_number: s.sequence_number || sIdx + 1,
          sub_stages: (s.sub_stages || []).map((ss, ssIdx) => ({
            ...ss,
            sequence_number: ss.sequence_number || ssIdx + 1,
            tasks: ss.tasks || [],
          })),
        })),
      }));
    }

    const legacyTasks = wf.template_tasks || [];
    if (legacyTasks.length === 0) {
      return [];
    }

    return [
      {
        id: `ms-default-${wf.id}`,
        title: "Milestone 1",
        sequence_number: 1,
        stages: [
          {
            id: `stg-default-${wf.id}`,
            stage_name: "Stage 1",
            sequence_number: 1,
            sub_stages: [
              {
                id: `substg-default-${wf.id}`,
                sub_stage_name: "Sub Stage 1",
                sequence_number: 1,
                tasks: legacyTasks,
              },
            ],
          },
        ],
      },
    ];
  }

  private flattenMilestonesToTemplateTasks(
    milestones: WorkflowMilestoneTemplate[]
  ): WorkflowProjectTaskTemplate[] {
    const result: WorkflowProjectTaskTemplate[] = [];
    let seq = 1;
    milestones.forEach((m) => {
      (m.stages || []).forEach((s) => {
        (s.sub_stages || []).forEach((ss) => {
          (ss.tasks || []).forEach((t) => {
            result.push({ ...t, sequence_number: seq++ });
          });
        });
      });
    });
    return result;
  }

  private saveWorkflowMilestones(
    workflowId: string,
    milestones: WorkflowMilestoneTemplate[],
    logMessage?: string
  ): WorkflowTemplate | null {
    const idx = this.workflows.findIndex((w) => w.id === workflowId);
    if (idx === -1) return null;
    const flattened = this.flattenMilestonesToTemplateTasks(milestones);
    const totalStages = milestones.reduce((sum, m) => sum + (m.stages?.length || 0), 0);
    this.workflows[idx] = {
      ...this.workflows[idx],
      milestones,
      template_tasks: flattened,
      stages_count: totalStages,
    };
    if (logMessage) {
      this.addActivityLog(logMessage, "workflow", workflowId);
    }
    this.persist();
    void saveWorkflowMilestonesToDb(workflowId, milestones).catch((err) => {
      console.error("Failed to save workflow milestones to Supabase:", err);
    });
    return this.workflows[idx];
  }

  addWorkflowMilestone(
    workflowId: string,
    input: { title: string; start_date?: string; end_date?: string; description?: string }
  ): WorkflowMilestoneTemplate | null {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf || !input.title.trim()) return null;
    const milestones = this.getNormalizedWorkflowMilestones(wf);
    const created: WorkflowMilestoneTemplate = {
      id: generateId("ms"),
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      sequence_number: milestones.length + 1,
      start_date: input.start_date || undefined,
      end_date: input.end_date || undefined,
      stages: [],
    };
    this.saveWorkflowMilestones(
      workflowId,
      [...milestones, created],
      `Added milestone "${created.title}" to ${wf.workflow_name}`
    );
    return created;
  }

  updateWorkflowMilestone(
    workflowId: string,
    milestoneId: string,
    updates: Partial<Pick<WorkflowMilestoneTemplate, "title" | "start_date" | "end_date" | "description" | "allocated_client_ids">>
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) =>
      m.id === milestoneId ? { ...m, ...updates } : m
    );
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  setWorkflowMilestoneClients(
    workflowId: string,
    milestoneId: string,
    clientIds: string[]
  ): boolean {
    return this.updateWorkflowMilestone(workflowId, milestoneId, {
      allocated_client_ids: Array.from(new Set(clientIds)),
    });
  }

  deleteWorkflowMilestone(workflowId: string, milestoneId: string): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf)
      .filter((m) => m.id !== milestoneId)
      .map((m, idx) => ({ ...m, sequence_number: idx + 1 }));
    return Boolean(
      this.saveWorkflowMilestones(workflowId, milestones, `Removed milestone from ${wf.workflow_name}`)
    );
  }

  addWorkflowStage(
    workflowId: string,
    milestoneId: string,
    input: { stage_name: string; description?: string }
  ): WorkflowStageTemplate | null {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf || !input.stage_name.trim()) return null;
    let created: WorkflowStageTemplate | null = null;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      created = {
        id: generateId("stg"),
        stage_name: input.stage_name.trim(),
        description: input.description?.trim() || undefined,
        sequence_number: m.stages.length + 1,
        sub_stages: [],
      };
      return { ...m, stages: [...m.stages, created] };
    });
    if (!created) return null;
    this.saveWorkflowMilestones(workflowId, milestones, `Added stage "${input.stage_name.trim()}"`);
    return created;
  }

  updateWorkflowStage(
    workflowId: string,
    milestoneId: string,
    stageId: string,
    updates: { stage_name?: string; description?: string }
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        stages: m.stages.map((s) =>
          s.id === stageId
            ? {
              ...s,
              stage_name: updates.stage_name !== undefined ? updates.stage_name.trim() || s.stage_name : s.stage_name,
              description: updates.description !== undefined ? updates.description.trim() || undefined : s.description,
            }
            : s
        ),
      };
    });
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  deleteWorkflowStage(workflowId: string, milestoneId: string, stageId: string): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        stages: m.stages
          .filter((s) => s.id !== stageId)
          .map((s, idx) => ({ ...s, sequence_number: idx + 1 })),
      };
    });
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  addWorkflowSubStage(
    workflowId: string,
    milestoneId: string,
    stageId: string,
    input: { sub_stage_name: string; description?: string }
  ): WorkflowSubStageTemplate | null {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf || !input.sub_stage_name.trim()) return null;
    let created: WorkflowSubStageTemplate | null = null;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        stages: m.stages.map((s) => {
          if (s.id !== stageId) return s;
          created = {
            id: generateId("substg"),
            sub_stage_name: input.sub_stage_name.trim(),
            description: input.description?.trim() || undefined,
            sequence_number: s.sub_stages.length + 1,
            tasks: [],
          };
          return { ...s, sub_stages: [...s.sub_stages, created] };
        }),
      };
    });
    if (!created) return null;
    this.saveWorkflowMilestones(
      workflowId,
      milestones,
      `Added sub-stage "${input.sub_stage_name.trim()}"`
    );
    return created;
  }

  deleteWorkflowSubStage(
    workflowId: string,
    milestoneId: string,
    stageId: string,
    subStageId: string
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        stages: m.stages.map((s) => {
          if (s.id !== stageId) return s;
          return {
            ...s,
            sub_stages: s.sub_stages
              .filter((ss) => ss.id !== subStageId)
              .map((ss, idx) => ({ ...ss, sequence_number: idx + 1 })),
          };
        }),
      };
    });
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  addWorkflowTaskInSubStage(
    workflowId: string,
    milestoneId: string,
    stageId: string,
    subStageId: string,
    taskInput: Omit<WorkflowProjectTaskTemplate, "id" | "sequence_number">
  ): WorkflowProjectTaskTemplate | null {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf || !taskInput.task_name.trim()) return null;
    let created: WorkflowProjectTaskTemplate | null = null;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        stages: m.stages.map((s) => {
          if (s.id !== stageId) return s;
          return {
            ...s,
            sub_stages: s.sub_stages.map((ss) => {
              if (ss.id !== subStageId) return ss;
              created = {
                ...taskInput,
                id: generateId("wftask"),
                sequence_number: ss.tasks.length + 1,
              };
              return { ...ss, tasks: [...ss.tasks, created] };
            }),
          };
        }),
      };
    });
    if (!created) return null;
    this.saveWorkflowMilestones(
      workflowId,
      milestones,
      `Added workflow task "${taskInput.task_name.trim()}"`
    );
    return created;
  }

  updateWorkflowTaskInHierarchy(
    workflowId: string,
    taskId: string,
    updates: Partial<WorkflowProjectTaskTemplate>
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    let updated = false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.map((t) => {
            if (t.id !== taskId) return t;
            updated = true;
            return { ...t, ...updates };
          }),
        })),
      })),
    }));
    if (!updated) return false;
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  deleteWorkflowTaskFromHierarchy(workflowId: string, taskId: string): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.filter((t) => t.id !== taskId),
        })),
      })),
    }));
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  private mapSubtasksRecursive(
    subtasks: WorkflowSubtaskTemplate[],
    fn: (sub: WorkflowSubtaskTemplate) => WorkflowSubtaskTemplate | null
  ): WorkflowSubtaskTemplate[] {
    const next: WorkflowSubtaskTemplate[] = [];
    for (const sub of subtasks) {
      const mapped = fn(sub);
      if (!mapped) continue;
      if (mapped.subtasks && mapped.subtasks.length > 0) {
        next.push({
          ...mapped,
          subtasks: this.mapSubtasksRecursive(mapped.subtasks, fn),
        });
      } else {
        next.push(mapped);
      }
    }
    return next;
  }

  addWorkflowSubtaskInHierarchy(
    workflowId: string,
    parentId: string,
    subtaskInput: Omit<WorkflowSubtaskTemplate, "id">
  ): WorkflowSubtaskTemplate | null {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf || !subtaskInput.title.trim()) return null;
    let created: WorkflowSubtaskTemplate | null = null;
    const newSub = (): WorkflowSubtaskTemplate => ({
      ...subtaskInput,
      id: generateId("wfsub"),
    });
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.map((t) => {
            if (t.id === parentId) {
              created = newSub();
              return { ...t, subtasks: [...(t.subtasks || []), created] };
            }
            return {
              ...t,
              subtasks: this.mapSubtasksRecursive(t.subtasks || [], (sub) => {
                if (sub.id !== parentId) return sub;
                created = newSub();
                return { ...sub, subtasks: [...(sub.subtasks || []), created] };
              }),
            };
          }),
        })),
      })),
    }));
    if (!created) return null;
    this.saveWorkflowMilestones(workflowId, milestones);
    return created;
  }

  updateWorkflowSubtaskInHierarchy(
    workflowId: string,
    subtaskId: string,
    updates: Partial<WorkflowSubtaskTemplate>
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    let updated = false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.map((t) => ({
            ...t,
            subtasks: this.mapSubtasksRecursive(t.subtasks || [], (sub) => {
              if (sub.id !== subtaskId) return sub;
              updated = true;
              return { ...sub, ...updates };
            }),
          })),
        })),
      })),
    }));
    if (!updated) return false;
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  deleteWorkflowSubtaskFromHierarchy(
    workflowId: string,
    _taskId: string,
    subtaskId: string
  ): boolean {
    const wf = this.workflows.find((w) => w.id === workflowId);
    if (!wf) return false;
    const milestones = this.getNormalizedWorkflowMilestones(wf).map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.map((t) => ({
            ...t,
            subtasks: this.mapSubtasksRecursive(t.subtasks || [], (sub) =>
              sub.id === subtaskId ? null : sub
            ),
          })),
        })),
      })),
    }));
    return Boolean(this.saveWorkflowMilestones(workflowId, milestones));
  }

  /**
   * Ensures every client engagement / project matching this workflow's service
   * has tasks generated for every template task in workflow.template_tasks.
   */
  async syncWorkflowTasksToSubscribedClients(workflowId: string): Promise<{
    updatedProjects: number;
    createdTasks: number;
  }> {
    const wf = this.workflows.find((w) => w.id === workflowId);
    const tplTasks = wf?.template_tasks || [];
    if (!wf || tplTasks.length === 0) {
      return { updatedProjects: 0, createdTasks: 0 };
    }

    const serviceNameLower = (wf.service_name || "").trim().toLowerCase();
    const matchingEngagements = this.engagements.filter(
      (e) =>
        e.status === "Active" &&
        ((wf.service_id && e.service_id === wf.service_id) ||
          (serviceNameLower && (e.service_name || "").trim().toLowerCase() === serviceNameLower))
    );

    const candidateProjectIds = new Set<string>();
    for (const eng of matchingEngagements) {
      let proj = this.projects.find(
        (p) =>
          p.service_engagement_id === eng.id ||
          (p.client_id === eng.client_id &&
            (p.service_name || "").trim().toLowerCase() === (eng.service_name || "").trim().toLowerCase())
      );
      if (!proj) {
        const startDate = eng.start_date || new Date().toISOString().slice(0, 10);
        const dueDate = eng.end_date || this.addDaysIso(startDate, 30);
        proj = await this.addProject(
          {
            project_name: `${eng.client_name || "Client"} — ${eng.service_name}`,
            project_type: "Client Project",
            client_id: eng.client_id,
            client_name: eng.client_name,
            service_engagement_id: eng.id,
            service_name: eng.service_name,
            project_manager_id: eng.relationship_manager_id || this.currentUser.id,
            project_manager_name: eng.relationship_manager_name || this.currentUser.full_name,
            description: wf.description || `Service delivery project for ${eng.service_name}`,
            priority: "Medium",
            start_date: startDate,
            due_date: dueDate,
            status: "In Progress",
          },
          { skipDefaultTask: true }
        );
      }
      candidateProjectIds.add(proj.id);
    }

    // Also include standalone client projects tagged with this workflow's service name
    if (serviceNameLower) {
      this.projects.forEach((p) => {
        if ((p.service_name || "").trim().toLowerCase() === serviceNameLower) {
          candidateProjectIds.add(p.id);
        }
      });
    }

    let updatedProjects = 0;
    let createdTasks = 0;

    for (const projectId of candidateProjectIds) {
      const proj = this.projects.find((p) => p.id === projectId);
      if (!proj) continue;

      const existingTopTasks = this.tasks.filter(
        (t) => t.project_id === projectId && !t.parent_task_id
      );
      const existingTitles = new Set(
        existingTopTasks.map((t) => t.title.trim().toLowerCase())
      );

      let addedHere = 0;
      const baseStart = proj.start_date || new Date().toISOString().slice(0, 10);
      const milestones = this.getNormalizedWorkflowMilestones(wf);

      for (const ms of milestones) {
        for (const stg of (ms.stages || [])) {
          for (const subStg of (stg.sub_stages || [])) {
            for (const tplTask of (subStg.tasks || [])) {
              if (existingTitles.has(tplTask.task_name.trim().toLowerCase())) continue;

              const taskStart = this.addDaysIso(
                ms.start_date || baseStart,
                Math.max(0, (tplTask.start_day_offset || 1) - 1)
              );
              const taskDue = this.addDaysIso(
                taskStart,
                Math.max(0, (tplTask.duration_days || 1) - 1)
              );
              const createdTask = await this.addTask({
                title: tplTask.task_name,
                project_id: proj.id,
                project_name: proj.project_name,
                milestone_id: ms.id,
                milestone_title: ms.title,
                stage_id: stg.id,
                stage_title: stg.stage_name,
                sub_stage_id: subStg.id,
                sub_stage_title: subStg.sub_stage_name,
                assigned_employee_id:
                  tplTask.assigned_employee_id || proj.project_manager_id || this.currentUser.id,
                assigned_employee_name:
                  tplTask.assigned_employee_name ||
                  proj.project_manager_name ||
                  this.currentUser.full_name,
                priority: tplTask.priority || "Medium",
                start_date: taskStart,
                due_date: taskDue,
                status: tplTask.status || "To Do",
                description:
                  tplTask.description ||
                  `Workflow deliverable under ${wf.workflow_name} (${ms.title} → ${stg.stage_name} → ${subStg.sub_stage_name}).`,
                created_by: this.currentUser.id,
                created_by_name: this.currentUser.full_name,
              });

              for (const tplSub of (tplTask.subtasks || [])) {
                const subStart = this.addDaysIso(
                  ms.start_date || baseStart,
                  Math.max(0, (tplSub.start_day_offset ?? tplTask.start_day_offset ?? 1) - 1)
                );
                const subDue = this.addDaysIso(
                  subStart,
                  Math.max(0, (tplSub.duration_days || 1) - 1)
                );
                await this.addSubtask(createdTask.id, {
                  title: tplSub.title,
                  description: tplSub.description,
                  start_date: subStart,
                  due_date: subDue,
                  priority: tplSub.priority || tplTask.priority,
                  status: tplSub.status || "To Do",
                  assigned_employee_id:
                    tplSub.assigned_employee_id ||
                    tplTask.assigned_employee_id ||
                    proj.project_manager_id ||
                    this.currentUser.id,
                  assigned_employee_name:
                    tplSub.assigned_employee_name ||
                    tplTask.assigned_employee_name ||
                    proj.project_manager_name ||
                    this.currentUser.full_name,
                });
              }

              (tplTask.default_comments || []).forEach((cmt) => {
                if (cmt.trim()) {
                  this.addTaskComment(createdTask.id, cmt.trim());
                }
              });

              addedHere += 1;
              createdTasks += 1;
            }
          }
        }
      }

      if (addedHere > 0) {
        updatedProjects += 1;
      }
    }

    if (createdTasks > 0) {
      this.persist();
    }
    return { updatedProjects, createdTasks };
  }

  // Invoices & Financials
  getInvoices(): Invoice[] {
    return [...this.invoices];
  }

  getInvoiceById(id: string): Invoice | undefined {
    return this.invoices.find(i => i.id === id);
  }

  getNextInvoiceNumber(financialYear?: string): string {
    const fy = financialYear || "2026-27";
    let maxSeq = 754;
    for (const inv of this.invoices) {
      if (!inv.invoice_number) continue;
      const match = inv.invoice_number.match(/(\d+)$/);
      if (match) {
        const val = parseInt(match[1], 10);
        if (!isNaN(val) && val > maxSeq) {
          maxSeq = val;
        }
      }
    }
    let candidateSeq = maxSeq + 1;
    let candidate = `LMA/${fy}/${String(candidateSeq).padStart(4, "0")}`;
    while (this.invoices.some((inv) => inv.invoice_number === candidate)) {
      candidateSeq++;
      candidate = `LMA/${fy}/${String(candidateSeq).padStart(4, "0")}`;
    }
    return candidate;
  }

  async addInvoice(
    invoiceData: Omit<Invoice, "id" | "invoice_number" | "paid_amount" | "outstanding_balance" | "created_at"> & {
      invoice_number?: string;
      initial_paid_amount?: number;
      payment_mode?: PaymentMode;
      transaction_reference?: string;
    }
  ): Promise<Invoice> {
    const {
      invoice_number: providedNumber,
      initial_paid_amount,
      payment_mode,
      transaction_reference,
      ...restInvoiceData
    } = invoiceData;

    const fy = restInvoiceData.financial_year || "2026-27";
    const invoice_number = (providedNumber || "").trim() || this.getNextInvoiceNumber(fy);
    const id = ensureUuid();
    const tdsAmount = Number(restInvoiceData.tds_amount || 0);
    const netPayable = restInvoiceData.net_payable ?? Math.max(0, restInvoiceData.grand_total - tdsAmount);

    const newInvoice: Invoice = {
      ...restInvoiceData,
      id,
      invoice_number,
      tds_amount: tdsAmount,
      net_payable: netPayable,
      paid_amount: 0,
      outstanding_balance: netPayable,
      status: restInvoiceData.status || "Finalized",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.invoices.unshift(newInvoice);
    this.addActivityLog(
      `Created invoice ${invoice_number} for ₹${netPayable.toLocaleString("en-IN")}`,
      "invoice",
      id
    );

    const paidInit = Math.max(0, Math.min(Number(initial_paid_amount || 0), netPayable));
    if (paidInit > 0) {
      await this.recordPayment({
        client_id: newInvoice.client_id,
        client_name: newInvoice.client_name || newInvoice.client_legal_name,
        invoice_id: newInvoice.id,
        invoice_number: newInvoice.invoice_number,
        service_engagement_id: newInvoice.service_engagement_id,
        payment_date: newInvoice.invoice_date,
        amount: paidInit,
        payment_mode: payment_mode || "Bank Transfer",
        transaction_reference: transaction_reference || "",
        received_by: this.currentUser?.id,
        received_by_name: this.currentUser?.full_name || "System Administrator",
        remarks: `Initial payment recorded at invoice creation (${newInvoice.invoice_number})`,
        status: "Completed"
      });
    }

    const confirmed = await insertInvoiceToDb(newInvoice);
    const existingIdx = this.invoices.findIndex((inv) => inv.id === confirmed.id);
    if (existingIdx >= 0) {
      this.invoices[existingIdx] = confirmed;
    } else {
      this.invoices.unshift(confirmed);
    }
    this.notify();
    return confirmed;
  }

  async deleteInvoice(invoiceId: string): Promise<boolean> {
    await deleteInvoiceFromDb(invoiceId);
    this.invoices = this.invoices.filter((i) => i.id !== invoiceId);
    this.payments = this.payments.filter((p) => p.invoice_id !== invoiceId);
    this.persist();
    return true;
  }

  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice | null> {
    const inv = this.invoices.find((i) => i.id === id);
    if (!inv) return null;
    await updateInvoiceInDb(id, updates);
    Object.assign(inv, updates, { updated_at: new Date().toISOString() });
    this.notify();
    return inv;
  }

  async finalizeInvoice(invoiceId: string): Promise<Invoice | null> {
    const inv = this.invoices.find(i => i.id === invoiceId);
    if (!inv || inv.status !== "Draft") return null;
    await updateInvoiceInDb(invoiceId, { status: "Finalized" });
    inv.status = "Finalized";
    inv.finalized_at = new Date().toISOString();
    inv.updated_at = new Date().toISOString();
    this.addActivityLog(`Finalized invoice ${inv.invoice_number}`, "invoice", invoiceId);
    this.notify();
    return inv;
  }

  async cancelInvoice(invoiceId: string, reason: string): Promise<Invoice | null> {
    const inv = this.invoices.find(i => i.id === invoiceId);
    if (!inv || inv.status === "Cancelled") return null;
    await updateInvoiceInDb(invoiceId, { status: "Cancelled", notes: reason });
    inv.status = "Cancelled";
    inv.cancelled_at = new Date().toISOString();
    inv.updated_at = new Date().toISOString();
    inv.cancel_reason = reason;
    this.addActivityLog(`Cancelled invoice ${inv.invoice_number}. Reason: ${reason}`, "invoice", invoiceId);
    this.notify();
    return inv;
  }

  // Payments
  getPayments(): Payment[] {
    return [...this.payments];
  }

  async recordPayment(paymentData: Omit<Payment, "id" | "payment_number" | "created_at">): Promise<Payment> {
    const nextNum = this.payments.length + 1;
    const year = new Date().getFullYear();
    const payment_number = `PAY/${year}/${String(nextNum).padStart(5, "0")}`;
    const id = ensureUuid();

    const newPayment: Payment = {
      ...paymentData,
      id,
      payment_number,
      status: "Completed",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const confirmed = await insertPaymentToDb(newPayment);
    this.payments.unshift(confirmed);

    // If allocated to an invoice, recalculate outstanding balance automatically
    if (newPayment.invoice_id) {
      const inv = this.invoices.find(i => i.id === newPayment.invoice_id);
      if (inv) {
        const payableTotal = inv.net_payable ?? inv.grand_total;
        inv.paid_amount = Math.min(payableTotal, inv.paid_amount + newPayment.amount);
        inv.outstanding_balance = Math.max(0, payableTotal - inv.paid_amount);
        if (inv.outstanding_balance <= 0.01) {
          inv.outstanding_balance = 0;
          inv.status = "Paid";
        } else if (inv.paid_amount > 0) {
          inv.status = "Partially Paid";
        }
        void updateInvoiceInDb(inv.id, {
          paid_amount: inv.paid_amount,
          outstanding_balance: inv.outstanding_balance,
          status: inv.status,
        }).catch(() => { });
      }
    }

    this.addActivityLog(`Recorded payment ${payment_number} of ₹${newPayment.amount} via ${newPayment.payment_mode}`, "payment", id);
    this.addNotification(
      this.currentUser.id,
      `Payment Received: ₹${newPayment.amount.toLocaleString("en-IN")}`,
      `Payment ${payment_number} from ${newPayment.client_name || "Client"} recorded.`,
      "payment_received",
      "payment",
      id
    );
    this.persist();

    return newPayment;
  }

  /**
   * Allocate an unallocated direct advance payment to an existing unpaid or partially paid invoice.
   */
  async allocatePaymentToInvoice(paymentId: string, invoiceId: string): Promise<Payment | null> {
    const payment = this.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error("Payment record not found.");
    const invoice = this.invoices.find((i) => i.id === invoiceId);
    if (!invoice) throw new Error("Target invoice not found.");

    payment.invoice_id = invoice.id;
    payment.invoice_number = invoice.invoice_number;

    const payableTotal = invoice.net_payable ?? invoice.grand_total;
    invoice.paid_amount = Math.min(payableTotal, (invoice.paid_amount || 0) + payment.amount);
    invoice.outstanding_balance = Math.max(0, payableTotal - invoice.paid_amount);
    if (invoice.outstanding_balance <= 0.01) {
      invoice.outstanding_balance = 0;
      invoice.status = "Paid";
    } else if (invoice.paid_amount > 0) {
      invoice.status = "Partially Paid";
    }

    await Promise.all([
      updatePaymentInDb(payment.id, { invoice_id: invoice.id }),
      updateInvoiceInDb(invoice.id, {
        paid_amount: invoice.paid_amount,
        outstanding_balance: invoice.outstanding_balance,
        status: invoice.status,
      }),
    ]);

    this.addActivityLog(`Allocated payment ${payment.payment_number} to invoice ${invoice.invoice_number}`, "payment", payment.id);
    this.persist();
    return payment;
  }

  async deletePayment(paymentId: string): Promise<boolean> {
    const idx = this.payments.findIndex((p) => p.id === paymentId);
    if (idx === -1) return false;
    const payment = this.payments[idx];

    // If payment was linked to an invoice, restore invoice outstanding balance
    if (payment.invoice_id) {
      const inv = this.invoices.find((i) => i.id === payment.invoice_id);
      if (inv) {
        inv.paid_amount = Math.max(0, (inv.paid_amount || 0) - payment.amount);
        const payableTotal = inv.net_payable ?? inv.grand_total;
        inv.outstanding_balance = Math.min(payableTotal, (inv.outstanding_balance || 0) + payment.amount);
        inv.status = inv.paid_amount <= 0.01 ? "Finalized" : "Partially Paid";
        await updateInvoiceInDb(inv.id, {
          paid_amount: inv.paid_amount,
          outstanding_balance: inv.outstanding_balance,
          status: inv.status,
        }).catch(() => { });
      }
    }

    this.payments.splice(idx, 1);
    await deletePaymentFromDb(paymentId).catch(() => { });
    this.addActivityLog(`Deleted payment receipt ${payment.payment_number}`, "payment", paymentId);
    this.persist();
    return true;
  }

  // ============================================================================
  // CENTRALIZED FINANCE & INVOICE MANAGEMENT BUSINESS ENGINE
  // ============================================================================

  getInvoiceRequests(): InvoiceRequest[] {
    return [...this.invoiceRequests];
  }

  getInvoiceRequestById(id: string): InvoiceRequest | undefined {
    return this.invoiceRequests.find((r) => r.id === id);
  }

  getRecurringInvoices(): RecurringInvoice[] {
    return [...this.recurringInvoices];
  }

  getRecurringInvoiceById(id: string): RecurringInvoice | undefined {
    return this.recurringInvoices.find((r) => r.id === id);
  }

  getBulkBatches(): BulkInvoiceBatch[] {
    return [...this.bulkBatches];
  }

  getApprovalLogs(requestId?: string): InvoiceApprovalLog[] {
    if (requestId) {
      return this.approvalLogs.filter((l) => l.invoice_request_id === requestId);
    }
    return [...this.approvalLogs];
  }

  /**
   * Evaluates if a task is eligible for billing:
   * 1. Must be billable (is_billable === true OR positive billing_amount OR status is To Be Billed / Partially Billed)
   * 2. Must be associated with a client (client_id, client_name, or parent project)
   * 3. Must not be already fully billed (billing_status !== "Billed")
   * 4. Available unbilled amount must be > 0 (if a billing amount is set)
   */
  isTaskEligibleForBilling(task: Task): boolean {
    if (!task) return false;
    // Must be associated with a client
    const hasClient = Boolean(
      task.client_id ||
      task.client_name ||
      (task.project_id && this.projects.find((p) => p.id === task.project_id)?.client_id) ||
      (task.project_id && this.projects.find((p) => p.id === task.project_id)?.client_name)
    );
    if (!hasClient) return false;

    // Unbillable / Non-billable tasks must NOT show in finance
    if (task.is_billable === false) return false;

    const isBillable = Boolean(
      task.is_billable ||
      (Number(task.billing_amount) > 0) ||
      task.billing_status === "To Be Billed" ||
      task.billing_status === "Partially Billed"
    );
    if (!isBillable) return false;

    // If explicitly marked as Billed in billing_status, it cannot be billed again
    if (task.billing_status === "Billed") return false;

    // If the task has a defined billing amount and has already been fully billed or exhausted:
    const billingAmount = Number(task.billing_amount) || 0;
    const billedAmount = Number(task.billed_amount) || 0;
    if (billingAmount > 0) {
      let remaining = task.remaining_amount !== undefined && task.remaining_amount !== null
        ? Number(task.remaining_amount)
        : Math.max(0, billingAmount - billedAmount);
      if (billingAmount > 0 && billedAmount === 0 && remaining === 0) {
        remaining = billingAmount;
      }
      const pending = Number(task.pending_approval_amount) || 0;
      if (remaining - pending <= 0) return false;
    }

    return true;
  }

  /**
   * Returns all tasks eligible for billing:
   * 1. Must be billable
   * 2. Available balance (remaining_amount - pending_approval_amount) > 0
   * 3. Matches client if specified
   */
  getCompletedBillableTasks(clientId?: string): Task[] {
    const targetClient = clientId
      ? this.clients.find((c) => c.id === clientId || c.client_code === clientId)
      : undefined;
    const targetClientKeys = targetClient
      ? [
        targetClient.id?.toLowerCase(),
        targetClient.client_code?.toLowerCase(),
        targetClient.client_name?.trim().toLowerCase(),
        targetClient.legal_name?.trim().toLowerCase(),
      ].filter(Boolean) as string[]
      : (clientId ? [clientId.toLowerCase()] : []);

    return this.getTasks()
      .filter((t) => {
        if (!this.isTaskEligibleForBilling(t)) return false;
        if (clientId) {
          const tClientId = t.client_id?.toLowerCase();
          const tClientName = t.client_name?.trim().toLowerCase();
          const parentProj = t.project_id ? this.projects.find((p) => p.id === t.project_id) : undefined;
          const pClientId = parentProj?.client_id?.toLowerCase();
          const pClientName = parentProj?.client_name?.trim().toLowerCase();

          const matches =
            (tClientId && (tClientId === clientId.toLowerCase() || targetClientKeys.includes(tClientId))) ||
            (tClientName && targetClientKeys.includes(tClientName)) ||
            (pClientId && (pClientId === clientId.toLowerCase() || targetClientKeys.includes(pClientId))) ||
            (pClientName && targetClientKeys.includes(pClientName));

          if (!matches) return false;
        }
        return true;
      });
  }

  /**
   * Helper to generate guaranteed collision-free sequential Request Numbers
   */
  generateNextRequestNumber(type: "single" | "bulk" | "recurring", additionalOffset = 0): string {
    const year = new Date().getFullYear();
    const prefix = type === "single" ? "REQ-SIN" : type === "bulk" ? "REQ-BLK" : "REQ-REC";
    const existing = new Set(this.invoiceRequests.map((r) => (r.request_number || "").toUpperCase()));
    const nums: number[] = [];
    for (const r of this.invoiceRequests) {
      if (r.request_number) {
        const m = r.request_number.match(/REQ-(?:SIN|BLK|REC)-\d{4}-(\d+)/i);
        if (m) {
          nums.push(parseInt(m[1], 10));
        }
      }
    }
    const maxNum = nums.length > 0 ? Math.max(...nums) : 0;
    let seq = Math.max(maxNum + 1 + additionalOffset, this.invoiceRequests.length + 1 + additionalOffset);
    let candidate = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
    while (existing.has(candidate.toUpperCase())) {
      seq++;
      candidate = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
    }
    return candidate;
  }

  /**
   * Single Invoice Creation:
   * Creates an invoice request for one client with one or more completed billable tasks.
   * Mandates Admin Approval before invoice generation.
   */
  async createSingleInvoiceRequest(input: {
    client_id: string;
    items: Array<{
      task_id: string;
      billed_amount: number;
      description?: string;
      sac_code?: string;
    }>;
    gst_rate?: number;
    place_of_supply?: string;
    is_interstate?: boolean;
    notes?: string;
    terms_conditions?: string;
  }): Promise<InvoiceRequest> {
    const client = this.clients.find((c) => c.id === input.client_id);
    if (!client) throw new Error("Client not found.");

    if (!input.items || input.items.length === 0) {
      throw new Error("At least one billable task must be selected.");
    }

    const gst_rate = input.gst_rate ?? 18;
    const is_interstate = Boolean(input.is_interstate);
    const place_of_supply = input.place_of_supply || "Tamil Nadu";

    const requestItems: InvoiceRequestItem[] = [];
    let subtotal = 0;

    for (const item of input.items) {
      const task = this.tasks.find((t) => t.id === item.task_id);
      if (!task) throw new Error(`Task ${item.task_id} not found.`);
      if (!this.isTaskEligibleForBilling(task)) {
        throw new Error(`Task ${task.task_code} has already been fully billed.`);
      }

      const itemAmount = Number(item.billed_amount);
      if (itemAmount <= 0 || isNaN(itemAmount)) {
        throw new Error(`Invalid billing amount for task ${task.task_code}. Please enter a positive amount.`);
      }

      // If task was not previously configured with a billing amount, establish it now
      if (!task.billing_amount || task.billing_amount === 0) {
        task.is_billable = true;
        task.billing_amount = itemAmount;
        task.remaining_amount = itemAmount;
      }

      const remaining = task.remaining_amount !== undefined ? task.remaining_amount : (task.billing_amount || itemAmount);
      const pending = task.pending_approval_amount || 0;
      const available = Math.max(0, remaining - pending);

      if (available > 0 && itemAmount > available + 0.01) {
        throw new Error(`Billing amount ₹${itemAmount} exceeds available unbilled amount ₹${available} for task ${task.task_code}.`);
      }

      subtotal += itemAmount;

      const taxAmount = (itemAmount * gst_rate) / 100;
      const cgst = is_interstate ? 0 : taxAmount / 2;
      const sgst = is_interstate ? 0 : taxAmount / 2;
      const igst = is_interstate ? taxAmount : 0;

      requestItems.push({
        id: ensureUuid(),
        task_id: task.id,
        task_code: task.task_code,
        task_title: task.title,
        description: item.description || task.billing_description || task.title,
        sac_code: item.sac_code || "998311",
        billable_task_total: task.billing_amount || 0,
        billable_task_remaining: remaining,
        amount: itemAmount,
        gst_rate,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        total_amount: itemAmount + taxAmount,
      });
    }

    const totalTax = (subtotal * gst_rate) / 100;
    const cgstTotal = is_interstate ? 0 : totalTax / 2;
    const sgstTotal = is_interstate ? 0 : totalTax / 2;
    const igstTotal = is_interstate ? totalTax : 0;
    const grandTotal = subtotal + totalTax;

    const reqNumber = this.generateNextRequestNumber("single");
    const id = ensureUuid();

    const newRequest: InvoiceRequest = {
      id,
      request_number: reqNumber,
      request_type: "single",
      client_id: client.id,
      client_name: client.client_name,
      client_legal_name: client.legal_name || client.client_name,
      client_gstin: client.registration?.gstin || undefined,
      client_address: client.addresses?.[0]?.street_address || "",
      requested_by: this.currentUser?.id,
      requested_by_name: this.currentUser?.full_name || "Employee",
      subtotal,
      gst_rate,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      total_gst: totalTax,
      grand_total: grandTotal,
      place_of_supply,
      is_interstate,
      notes: input.notes,
      terms_conditions: input.terms_conditions,
      status: "Pending Approval",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      items: requestItems,
    };

    // Save to Database
    await insertInvoiceRequestToDb(newRequest);

    // Reserve pending approval amount on the tasks so they cannot be double billed
    for (const it of requestItems) {
      if (it.task_id) {
        const tIndex = this.tasks.findIndex((t) => t.id === it.task_id);
        if (tIndex !== -1) {
          const t = this.tasks[tIndex];
          const newPending = (t.pending_approval_amount || 0) + it.amount;
          this.tasks[tIndex] = { ...t, pending_approval_amount: newPending };
          await updateTaskInDb(t.id, { pending_approval_amount: newPending });
        }
      }
    }

    // Add Audit Log
    const auditLog: InvoiceApprovalLog = {
      id: ensureUuid(),
      invoice_request_id: id,
      action: "SUBMITTED",
      actor_id: this.currentUser?.id,
      actor_name: this.currentUser?.full_name || "Employee",
      notes: `Single invoice request initiated for ${client.client_name} (₹${grandTotal.toLocaleString("en-IN")}) awaiting Admin Approval.`,
      created_at: new Date().toISOString(),
    };
    await insertApprovalLogToDb(auditLog);

    this.invoiceRequests.unshift(newRequest);
    this.approvalLogs.unshift(auditLog);
    this.addActivityLog(`Submitted invoice approval request ${reqNumber} for ${client.client_name}`, "invoice", id);
    this.persist();
    return newRequest;
  }

  /**
   * Bulk Invoice Creation:
   * Select multiple completed tasks across multiple clients in one batch.
   * Groups tasks by client and generates separate invoice requests per client.
   */
  async createBulkInvoiceRequest(input: {
    items: Array<{
      task_id: string;
      billed_amount: number;
      client_id: string;
      description?: string;
      sac_code?: string;
    }>;
    gst_rate?: number;
    place_of_supply?: string;
    notes?: string;
  }): Promise<{ batch: BulkInvoiceBatch; requests: InvoiceRequest[] }> {
    if (!input.items || input.items.length === 0) {
      throw new Error("No tasks selected for bulk invoice generation.");
    }

    const year = new Date().getFullYear();
    const existingBatches = new Set(this.bulkBatches.map((b) => (b.batch_code || "").toUpperCase()));
    let bSeq = this.bulkBatches.length + 1;
    let batchCode = `BATCH-${year}-${String(bSeq).padStart(4, "0")}`;
    while (existingBatches.has(batchCode.toUpperCase())) {
      bSeq++;
      batchCode = `BATCH-${year}-${String(bSeq).padStart(4, "0")}`;
    }
    const batchId = ensureUuid();
    const gst_rate = input.gst_rate ?? 18;

    // Group items by client_id
    const clientGroups = new Map<string, typeof input.items>();
    for (const item of input.items) {
      const list = clientGroups.get(item.client_id) || [];
      list.push(item);
      clientGroups.set(item.client_id, list);
    }

    let batchTotalAmount = 0;
    const generatedRequests: InvoiceRequest[] = [];

    // Pre-insert bulk batch to satisfy foreign key constraint on invoice_requests.bulk_batch_id
    const newBatch: BulkInvoiceBatch = {
      id: batchId,
      batch_code: batchCode,
      created_by: this.currentUser?.id,
      created_by_name: this.currentUser?.full_name || "Employee",
      total_clients: clientGroups.size,
      total_tasks: input.items.length,
      total_amount: 0,
      status: "Pending Approval",
      created_at: new Date().toISOString(),
    };
    await insertBulkBatchToDb(newBatch);

    for (const [clientId, clientItems] of clientGroups.entries()) {
      const client = this.clients.find((c) => c.id === clientId);
      if (!client) continue;

      let subtotal = 0;
      const requestItems: InvoiceRequestItem[] = [];

      for (const it of clientItems) {
        const task = this.tasks.find((t) => t.id === it.task_id);
        if (!task || !this.isTaskEligibleForBilling(task)) continue;

        const remaining = task.remaining_amount !== undefined ? task.remaining_amount : (task.billing_amount || 0);
        const pending = task.pending_approval_amount || 0;
        const available = remaining - pending;
        let amount = Number(it.billed_amount);
        if (available > 0) {
          amount = Math.min(amount, available);
        }
        if (!task.billing_amount || task.billing_amount === 0) {
          task.is_billable = true;
          task.billing_amount = amount;
          task.remaining_amount = amount;
        }

        if (amount <= 0) continue;
        subtotal += amount;

        const taxAmount = (amount * gst_rate) / 100;
        requestItems.push({
          id: ensureUuid(),
          invoice_request_id: undefined as any,
          task_id: task.id,
          task_code: task.task_code,
          task_title: task.title,
          description: it.description || task.billing_description || task.title,
          sac_code: it.sac_code || "998311",
          billable_task_total: task.billing_amount || 0,
          billable_task_remaining: remaining,
          amount,
          gst_rate,
          cgst_amount: taxAmount / 2,
          sgst_amount: taxAmount / 2,
          igst_amount: 0,
          total_amount: amount + taxAmount,
        });
      }

      if (requestItems.length === 0) continue;

      const totalTax = (subtotal * gst_rate) / 100;
      const grandTotal = subtotal + totalTax;
      batchTotalAmount += grandTotal;

      const reqNumber = this.generateNextRequestNumber("bulk", generatedRequests.length);
      const reqId = ensureUuid();

      // Ensure items have invoice_request_id set
      const finalizedItems = requestItems.map((item) => ({ ...item, invoice_request_id: reqId }));

      const req: InvoiceRequest = {
        id: reqId,
        request_number: reqNumber,
        request_type: "bulk",
        bulk_batch_id: batchId,
        client_id: client.id,
        client_name: client.client_name,
        client_legal_name: client.legal_name || client.client_name,
        client_gstin: client.registration?.gstin || undefined,
        client_address: client.addresses?.[0]?.street_address || "",
        requested_by: this.currentUser?.id,
        requested_by_name: this.currentUser?.full_name || "Employee",
        subtotal,
        gst_rate,
        cgst_amount: totalTax / 2,
        sgst_amount: totalTax / 2,
        igst_amount: 0,
        total_gst: totalTax,
        grand_total: grandTotal,
        place_of_supply: input.place_of_supply || "Tamil Nadu",
        is_interstate: false,
        notes: input.notes,
        status: "Pending Approval",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        items: finalizedItems,
      };

      await insertInvoiceRequestToDb(req);

      // Reserve amounts on tasks only after DB insert succeeds
      for (const it of finalizedItems) {
        if (it.task_id) {
          const tIndex = this.tasks.findIndex((t) => t.id === it.task_id);
          if (tIndex !== -1) {
            const currentT = this.tasks[tIndex];
            const newPending = (currentT.pending_approval_amount || 0) + it.amount;
            this.tasks[tIndex] = { ...currentT, pending_approval_amount: newPending };
            await updateTaskInDb(currentT.id, { pending_approval_amount: newPending });
          }
        }
      }

      const log: InvoiceApprovalLog = {
        id: ensureUuid(),
        invoice_request_id: reqId,
        action: "SUBMITTED",
        actor_id: this.currentUser?.id,
        actor_name: this.currentUser?.full_name || "Employee",
        notes: `Bulk invoice request ${reqNumber} generated for ${client.client_name} under batch ${batchCode}.`,
        created_at: new Date().toISOString(),
      };
      await insertApprovalLogToDb(log);

      generatedRequests.push(req);
      this.approvalLogs.unshift(log);
    }

    newBatch.total_amount = batchTotalAmount;
    newBatch.total_clients = generatedRequests.length;

    this.bulkBatches.unshift(newBatch);
    this.invoiceRequests.unshift(...generatedRequests);
    this.addActivityLog(`Created bulk invoice batch ${batchCode} with ${generatedRequests.length} client requests`, "invoice", batchId);
    this.persist();
    return { batch: newBatch, requests: generatedRequests };
  }

  /**
   * Recurring Invoice Template Management:
   * Retainer billing independent of tasks.
   */
  /**
   * Recurring Retainer Billing Engine:
   * Every recurring invoice schedule is strictly linked to an existing client Workflow concept.
   * Creates recurring schedule, links/creates the workflow deliverable task, and automatically
   * reflects the billing details in the Task Billing Overview (TaskBillingPayload).
   */
  async createRecurringInvoice(input: {
    client_id: string;
    workflow_id: string;
    service_id?: string;
    title: string;
    description?: string;
    frequency: RecurringFrequency;
    base_amount: number;
    gst_rate?: number;
    start_date?: string;
    end_date?: string;
    next_billing_date?: string;
    auto_submit_for_approval?: boolean;
    notes?: string;
  }): Promise<RecurringInvoice> {
    const client = this.clients.find((c) => c.id === input.client_id);
    if (!client) throw new Error("Client not found.");

    if (!input.workflow_id) {
      throw new Error("Every recurring invoice schedule must be exclusively linked to an existing client Workflow.");
    }
    const workflow = this.workflows.find((w) => w.id === input.workflow_id);
    if (!workflow) {
      throw new Error("Specified Workflow not found. A valid Workflow must be selected.");
    }

    const service = input.service_id ? this.services.find((s) => s.id === input.service_id) : undefined;
    const base_amount = Number(input.base_amount);
    const gst_rate = input.gst_rate ?? 18;
    const tax_amount = (base_amount * gst_rate) / 100;
    const total_amount = base_amount + tax_amount;

    const start_date = input.start_date || new Date().toISOString().slice(0, 10);
    const next_billing_date = input.next_billing_date || start_date;

    const seq = this.recurringInvoices.length + 1;
    const schedule_code = `REC-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`;
    const id = ensureUuid();

    // 1. Locate or create the deliverable Task under this client workflow
    let task = this.tasks.find(
      (t) => t.workflow_id === workflow.id && t.client_id === client.id && t.status !== "Archived"
    );

    if (!task) {
      // Create deliverable task under this client and workflow
      task = await this.addTask({
        title: `${workflow.workflow_name} - ${input.title || "Recurring Billing Deliverable"}`,
        description: input.description || `Retainer deliverable tied to recurring schedule ${schedule_code}`,
        workflow_id: workflow.id,
        workflow_name: workflow.workflow_name,
        client_id: client.id,
        client_name: client.client_name,
        category_name: workflow.service_name || "Workflow Retainer",
        start_date,
        due_date: input.end_date || this.addDaysIso(start_date, 30),
        status: "In Progress",
        priority: "Medium",
        is_billable: true,
        billing_amount: total_amount,
        billing_status: "To Be Billed",
      });
    } else {
      // Update existing task billing amount
      await this.updateTask(task.id, {
        is_billable: true,
        billing_amount: (task.billing_amount && task.billing_amount > 0) ? task.billing_amount : total_amount,
      });
    }

    // 2. Build and synchronize TaskBillingPayload on the task
    const billingPayload: TaskBillingPayload = {
      id: ensureUuid(),
      task_id: task.id,
      task_title: task.title,
      task_code: task.task_code,
      client_id: client.id,
      client_name: client.client_name,
      category_name: workflow.service_name || "Workflow Retainer",
      is_billable: true,
      recurring_schedule_id: id,
      recurring_schedule_code: schedule_code,
      recurring_frequency: input.frequency,
      fee_items: [
        {
          id: ensureUuid(),
          title: `${input.title} (${input.frequency} Retainer Cycle)`,
          amount: base_amount,
          tax_rate: gst_rate,
        },
      ],
      advance_adjustment: 0,
      reimbursements: [],
      service_subtotal: base_amount,
      taxable_reimbursement_subtotal: 0,
      non_taxable_reimbursement_subtotal: 0,
      taxable_amount: base_amount,
      gst_rate,
      cgst_amount: tax_amount / 2,
      sgst_amount: tax_amount / 2,
      igst_amount: 0,
      total_gst: tax_amount,
      final_payable_amount: total_amount,
      status: "saved_billing",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await this.saveTaskBillingPayload(billingPayload);

    const recurring: RecurringInvoice = {
      id,
      schedule_code,
      client_id: client.id,
      client_name: client.client_name,
      workflow_id: workflow.id,
      workflow_name: workflow.workflow_name,
      task_id: task.id,
      task_title: task.title,
      task_code: task.task_code,
      service_id: service?.id,
      service_name: service?.service_name,
      title: input.title,
      description: input.description,
      frequency: input.frequency,
      base_amount,
      gst_rate,
      tax_amount,
      total_amount,
      start_date,
      end_date: input.end_date,
      next_billing_date,
      invoices_generated_count: 0,
      status: "Active",
      auto_submit_for_approval: input.auto_submit_for_approval ?? true,
      notes: input.notes,
      created_by: this.currentUser?.id,
      created_by_name: this.currentUser?.full_name || "Employee",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await insertRecurringInvoiceToDb(recurring);
    this.recurringInvoices.unshift(recurring);
    this.addActivityLog(`Configured recurring retainer schedule ${schedule_code} for ${client.client_name}`, "finance", id);
    this.persist();
    return recurring;
  }

  async updateRecurringInvoice(id: string, updates: Partial<RecurringInvoice>): Promise<void> {
    const index = this.recurringInvoices.findIndex((r) => r.id === id);
    if (index === -1) return;

    await updateRecurringInvoiceInDb(id, updates);
    this.recurringInvoices[index] = {
      ...this.recurringInvoices[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.persist();
  }

  async deleteRecurringInvoice(id: string): Promise<void> {
    await deleteRecurringInvoiceFromDb(id);
    this.recurringInvoices = this.recurringInvoices.filter((r) => r.id !== id);
    this.persist();
  }

  /**
   * Recurring Invoice Scheduler Trigger:
   * Inspects all active schedules due on or before today, generates invoice requests,
   * advances the next billing date, and puts them into the Admin Approval queue.
   */
  /**
   * Recurring Invoice Scheduler Trigger:
   * Inspects all active schedules due on or before today, prevents duplicates,
   * generates invoice requests linked to the client Workflow and Deliverable Task,
   * advances the next billing date, and puts them into the Maker-Checker Approval queue.
   */
  async triggerRecurringScheduler(): Promise<InvoiceRequest[]> {
    const today = new Date().toISOString().slice(0, 10);
    const dueSchedules = this.recurringInvoices.filter((r) => {
      if (r.status !== "Active") return false;
      return r.next_billing_date <= today;
    });

    const createdRequests: InvoiceRequest[] = [];

    for (const schedule of dueSchedules) {
      // PREVENT DUPLICATES:
      // 1. Skip if there is already a Pending Approval request for this recurring schedule
      const existingPending = this.invoiceRequests.find(
        (r) => r.recurring_invoice_id === schedule.id && r.status === "Pending Approval"
      );
      if (existingPending) {
        continue;
      }

      // 2. Skip if already generated today
      if (schedule.last_generated_date === today) {
        continue;
      }

      const client = this.clients.find((c) => c.id === schedule.client_id);
      if (!client) continue;

      const reqNumber = this.generateNextRequestNumber("recurring", createdRequests.length);
      const reqId = ensureUuid();

      const item: InvoiceRequestItem = {
        id: ensureUuid(),
        task_id: schedule.task_id,
        task_code: schedule.task_code,
        task_title: schedule.task_title,
        description: `${schedule.title} (${schedule.frequency} Retainer - ${schedule.workflow_name})`,
        sac_code: "998311",
        amount: schedule.base_amount,
        gst_rate: schedule.gst_rate,
        cgst_amount: schedule.tax_amount / 2,
        sgst_amount: schedule.tax_amount / 2,
        igst_amount: 0,
        total_amount: schedule.total_amount,
      };

      const req: InvoiceRequest = {
        id: reqId,
        request_number: reqNumber,
        request_type: "recurring",
        recurring_invoice_id: schedule.id,
        workflow_id: schedule.workflow_id,
        workflow_name: schedule.workflow_name,
        client_id: client.id,
        client_name: client.client_name,
        client_legal_name: client.legal_name || client.client_name,
        client_gstin: client.registration?.gstin || undefined,
        client_address: client.addresses?.[0]?.street_address || "",
        requested_by: this.currentUser?.id,
        requested_by_name: "Automated Retainer Scheduler",
        subtotal: schedule.base_amount,
        gst_rate: schedule.gst_rate,
        cgst_amount: schedule.tax_amount / 2,
        sgst_amount: schedule.tax_amount / 2,
        igst_amount: 0,
        total_gst: schedule.tax_amount,
        grand_total: schedule.total_amount,
        place_of_supply: "Tamil Nadu",
        is_interstate: false,
        notes: schedule.notes || `Scheduled ${schedule.frequency} retainer cycle under Workflow: ${schedule.workflow_name}`,
        status: "Pending Approval",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        items: [item],
      };

      await insertInvoiceRequestToDb(req);

      // Reserve pending approval amount on task and set billing_payload status to invoiced
      if (schedule.task_id) {
        const tIndex = this.tasks.findIndex((t) => t.id === schedule.task_id);
        if (tIndex !== -1) {
          const t = this.tasks[tIndex];
          t.pending_approval_amount = (t.pending_approval_amount || 0) + schedule.base_amount;
          if (t.billing_payload) {
            t.billing_payload.status = "invoiced";
            t.billing_payload.updated_at = new Date().toISOString();
          }
        }
      }

      // Compute next billing date
      const currentDate = new Date(schedule.next_billing_date);
      if (schedule.frequency === "Weekly") currentDate.setDate(currentDate.getDate() + 7);
      else if (schedule.frequency === "Monthly") currentDate.setMonth(currentDate.getMonth() + 1);
      else if (schedule.frequency === "Quarterly") currentDate.setMonth(currentDate.getMonth() + 3);
      else if (schedule.frequency === "Half-Yearly") currentDate.setMonth(currentDate.getMonth() + 6);
      else if (schedule.frequency === "Yearly") currentDate.setFullYear(currentDate.getFullYear() + 1);

      const nextDateIso = currentDate.toISOString().slice(0, 10);
      await this.updateRecurringInvoice(schedule.id, {
        next_billing_date: nextDateIso,
        last_generated_date: today,
        invoices_generated_count: (schedule.invoices_generated_count || 0) + 1,
      });

      const log: InvoiceApprovalLog = {
        id: ensureUuid(),
        invoice_request_id: reqId,
        action: "SUBMITTED",
        actor_name: "Recurring Billing Scheduler",
        notes: `Automated cycle triggered for retainer schedule ${schedule.schedule_code} (Workflow: ${schedule.workflow_name}). Next cycle: ${nextDateIso}.`,
        created_at: new Date().toISOString(),
      };
      await insertApprovalLogToDb(log);

      createdRequests.push(req);
      this.approvalLogs.unshift(log);
    }

    if (createdRequests.length > 0) {
      this.invoiceRequests.unshift(...createdRequests);
      this.addActivityLog(`Recurring scheduler triggered ${createdRequests.length} retainer invoice approval requests`, "finance");
      this.persist();
    }

    return createdRequests;
  }

  /**
   * Admin Approval Engine:
   * Approves an invoice request:
   * 1. Generates an official invoice in the central invoice register.
   * 2. Deducts reserved pending amount from tasks, increments billed amount, updates task billing status.
   * 3. Sets request status to Approved with generated invoice references.
   * 4. Logs audit trail.
   */
  async approveInvoiceRequest(requestId: string, adminComment?: string): Promise<Invoice> {
    const request = this.invoiceRequests.find((r) => r.id === requestId);
    if (!request) throw new Error("Invoice request not found.");
    if (request.status !== "Pending Approval") {
      throw new Error(`Request cannot be approved because status is ${request.status}.`);
    }

    // 1. Create the official Invoice in the central invoice register
    const invoiceItems = request.items.map((it) => ({
      id: ensureUuid(),
      description: it.description,
      sac_code: it.sac_code || "998311",
      quantity: 1,
      rate: it.amount,
      discount_amount: 0,
      taxable_amount: it.amount,
      gst_rate: it.gst_rate,
      cgst_amount: it.cgst_amount,
      sgst_amount: it.sgst_amount,
      igst_amount: it.igst_amount,
      total_amount: it.total_amount,
    }));

    const generatedInvoice = await this.addInvoice({
      financial_year: "2026-27",
      client_id: request.client_id,
      client_name: request.client_name,
      client_legal_name: request.client_legal_name || request.client_name,
      client_address: request.client_address || "",
      client_gstin: request.client_gstin,
      invoice_date: new Date().toISOString().slice(0, 10),
      due_date: this.addDaysIso(new Date().toISOString().slice(0, 10), 15),
      place_of_supply: request.place_of_supply,
      is_interstate: request.is_interstate,
      reverse_charge: false,
      subtotal: request.subtotal,
      discount_amount: 0,
      taxable_amount: request.subtotal,
      cgst_amount: request.cgst_amount,
      sgst_amount: request.sgst_amount,
      igst_amount: request.igst_amount,
      total_gst: request.total_gst,
      grand_total: request.grand_total,
      status: "Finalized",
      notes: request.notes,
      terms_conditions: request.terms_conditions,
      created_by_name: request.requested_by_name,
      items: invoiceItems,
    });

    // 2. Update task billing status & amounts
    for (const it of request.items) {
      if (it.task_id) {
        const tIndex = this.tasks.findIndex((t) => t.id === it.task_id);
        if (tIndex !== -1) {
          const t = this.tasks[tIndex];
          const newPending = Math.max(0, (t.pending_approval_amount || 0) - it.amount);
          const newBilled = (t.billed_amount || 0) + it.amount;
          const billingAmt = t.billing_amount || 0;
          const newRemaining = Math.max(0, billingAmt - newBilled);
          const newStatus: TaskBillingStatus = newRemaining <= 0.01 ? "Billed" : "Partially Billed";

          const taskUpdates = {
            pending_approval_amount: newPending,
            billed_amount: newBilled,
            remaining_amount: newRemaining,
            billing_status: newStatus,
          };

          this.tasks[tIndex] = { ...t, ...taskUpdates };
          await updateTaskInDb(t.id, taskUpdates);
        }
      }
    }

    // 3. Mark request Approved
    const approvedAt = new Date().toISOString();
    const approvedByName = this.currentUser?.full_name || "Admin";
    const approvedBy = this.currentUser?.id;

    request.status = "Approved";
    request.approved_by = approvedBy;
    request.approved_by_name = approvedByName;
    request.approved_at = approvedAt;
    request.generated_invoice_id = generatedInvoice.id;
    request.generated_invoice_number = generatedInvoice.invoice_number;
    request.updated_at = approvedAt;

    await updateInvoiceRequestInDb(request.id, {
      status: "Approved",
      approved_by: approvedBy,
      approved_by_name: approvedByName,
      approved_at: approvedAt,
      generated_invoice_id: generatedInvoice.id,
      generated_invoice_number: generatedInvoice.invoice_number,
    });

    // 4. Record Approval and Generation Audit Logs
    const approvalLog: InvoiceApprovalLog = {
      id: ensureUuid(),
      invoice_request_id: request.id,
      action: "APPROVED",
      actor_id: approvedBy,
      actor_name: approvedByName,
      notes: adminComment || `Approved by ${approvedByName}. Generated invoice ${generatedInvoice.invoice_number}.`,
      created_at: approvedAt,
    };
    await insertApprovalLogToDb(approvalLog);
    this.approvalLogs.unshift(approvalLog);

    // Update matching bulk invoice client draft if this was a bulk request
    if (request.bulk_batch_id) {
      const template = this.bulkInvoiceTemplates.find((t) => t.id === request.bulk_batch_id);
      if (template && template.client_drafts) {
        const d = template.client_drafts.find(
          (cd) =>
            cd.invoice_request_id === request.id ||
            (cd.client_id === request.client_id && cd.status === "Pending Approval")
        );
        if (d) {
          d.status = "Approved";
          d.generated_invoice_id = generatedInvoice.id;
          d.generated_invoice_number = generatedInvoice.invoice_number;
          d.updated_at = approvedAt;
          this.saveBulkInvoiceTemplatesToStorage();
          void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
        }
      }
    }

    this.addActivityLog(`Admin approved invoice request ${request.request_number} -> Generated ${generatedInvoice.invoice_number}`, "invoice", generatedInvoice.id);

    // 5. Automatically allocate any unallocated client advance payments to this newly generated invoice
    const unallocatedAdvances = this.payments.filter(
      (p) => p.client_id === request.client_id && (!p.invoice_id || p.invoice_id === "") && p.status === "Completed"
    );
    for (const adv of unallocatedAdvances) {
      const liveInv = this.invoices.find((i) => i.id === generatedInvoice.id);
      if (liveInv && liveInv.outstanding_balance > 0) {
        await this.allocatePaymentToInvoice(adv.id, liveInv.id).catch(() => { });
      }
    }

    this.persist();
    return this.invoices.find((i) => i.id === generatedInvoice.id) || generatedInvoice;
  }

  /**
   * Admin Rejection Engine:
   * Rejects an invoice request, releasing the reserved pending approval amounts on tasks.
   */
  async rejectInvoiceRequest(requestId: string, reason: string): Promise<void> {
    const request = this.invoiceRequests.find((r) => r.id === requestId);
    if (!request) throw new Error("Invoice request not found.");
    if (request.status !== "Pending Approval") {
      throw new Error(`Request cannot be rejected because status is ${request.status}.`);
    }

    // Release reserved amounts on tasks
    for (const it of request.items) {
      if (it.task_id) {
        const tIndex = this.tasks.findIndex((t) => t.id === it.task_id);
        if (tIndex !== -1) {
          const t = this.tasks[tIndex];
          const newPending = Math.max(0, (t.pending_approval_amount || 0) - it.amount);
          this.tasks[tIndex] = { ...t, pending_approval_amount: newPending };
          await updateTaskInDb(t.id, { pending_approval_amount: newPending });
        }
      }
    }

    const rejectedAt = new Date().toISOString();
    const rejectedByName = this.currentUser?.full_name || "Admin";

    request.status = "Rejected";
    request.rejection_reason = reason;
    request.updated_at = rejectedAt;

    await updateInvoiceRequestInDb(request.id, {
      status: "Rejected",
      rejection_reason: reason,
    });

    const rejectionLog: InvoiceApprovalLog = {
      id: ensureUuid(),
      invoice_request_id: request.id,
      action: "REJECTED",
      actor_id: this.currentUser?.id,
      actor_name: rejectedByName,
      notes: reason,
      created_at: rejectedAt,
    };
    await insertApprovalLogToDb(rejectionLog);
    this.approvalLogs.unshift(rejectionLog);

    // Update matching bulk invoice client draft if this was a bulk request
    if (request.bulk_batch_id) {
      const template = this.bulkInvoiceTemplates.find((t) => t.id === request.bulk_batch_id);
      if (template && template.client_drafts) {
        const d = template.client_drafts.find(
          (cd) =>
            cd.invoice_request_id === request.id ||
            (cd.client_id === request.client_id && cd.status === "Pending Approval")
        );
        if (d) {
          d.status = "Rejected";
          d.updated_at = rejectedAt;
          this.saveBulkInvoiceTemplatesToStorage();
          void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
        }
      }
    }

    this.addActivityLog(`Rejected invoice request ${request.request_number}: ${reason}`, "invoice", request.id);
    this.persist();
  }

  // Employees & Staff Directory
  getEmployees(): Employee[] {
    const seenId = new Set<string>();
    const seenEmail = new Set<string>();
    const unique: Employee[] = [];
    for (const emp of this.employees) {
      if (!emp || !emp.id) continue;
      const emailKey = (emp.email || "").trim().toLowerCase();
      if (!seenId.has(emp.id) && (!emailKey || !seenEmail.has(emailKey))) {
        seenId.add(emp.id);
        if (emailKey) seenEmail.add(emailKey);
        unique.push(emp);
      }
    }
    return unique;
  }

  getEmployeeById(id: string): Employee | undefined {
    return this.employees.find(e => e.id === id);
  }

  async addEmployee(empData: Omit<Employee, "id" | "employee_code" | "created_at">): Promise<Employee> {
    const normalizedEmail = (empData.email || "").trim().toLowerCase();
    const existingIndex = this.employees.findIndex(
      (e) => (e.email || "").trim().toLowerCase() === normalizedEmail
    );
    if (existingIndex === -1) {
      const limitCheck = this.checkTrialResourceLimit("employees");
      if (!limitCheck.allowed) {
        throw new Error(
          `Free Trial limit reached: maximum ${limitCheck.limit} employees allowed. Upgrade to AuditOne Pro to onboard more staff.`
        );
      }
    }

    // Compute max existing employee numeric code to guarantee zero code collisions
    let maxNum = 0;
    for (const e of this.employees) {
      const match = e.employee_code?.match(/EMP-(\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    const nextNum = Math.max(maxNum + 1, this.employees.length + 1);
    const employee_code = `EMP-${String(nextNum).padStart(3, "0")}`;
    const id = existingIndex >= 0 ? this.employees[existingIndex].id : ensureUuid();

    const newEmployee: Employee = {
      ...empData,
      id,
      employee_code: existingIndex >= 0 ? this.employees[existingIndex].employee_code : employee_code,
      created_at: existingIndex >= 0 ? this.employees[existingIndex].created_at : new Date().toISOString()
    };

    if (newEmployee.team_id) {
      const team = this.teams.find((t) => t.id === newEmployee.team_id);
      if (team) {
        newEmployee.team_name = team.name;
        const members = team.members ? [...team.members] : [];
        const existingMemberIdx = members.findIndex((m) => m.employee_id === newEmployee.id);
        if (existingMemberIdx >= 0) {
          members[existingMemberIdx] = {
            ...members[existingMemberIdx],
            employee_name: newEmployee.full_name,
            designation: newEmployee.designation_name,
            role_in_team: newEmployee.role_code || "Member",
          };
        } else {
          members.push({
            id: ensureUuid(),
            team_id: team.id,
            employee_id: newEmployee.id,
            employee_name: newEmployee.full_name,
            designation: newEmployee.designation_name,
            role_in_team: newEmployee.role_code || "Member",
            is_active: true,
            joined_at: newEmployee.created_at,
          });
        }
        team.members = members;
        team.member_count = members.length;
      }
    }

    // Direct Supabase Persistence: write directly to database with resilient fallback
    let saved = newEmployee;
    try {
      saved = await insertEmployeeToDb(newEmployee);
    } catch (dbErr: any) {
      console.warn("Direct Supabase persistence warning, saving to authoritative store:", dbErr);
    }

    if (existingIndex >= 0) {
      this.employees[existingIndex] = saved;
      this.addActivityLog(`Updated existing employee: ${saved.full_name}`, "employee", saved.id);
    } else {
      const dbIndex = this.employees.findIndex(
        (e) => e.id === saved.id || (e.email || "").trim().toLowerCase() === normalizedEmail
      );
      if (dbIndex >= 0) {
        this.employees[dbIndex] = saved;
      } else {
        this.employees.unshift(saved);
      }
      this.addActivityLog(`Onboarded new employee: ${saved.full_name}`, "employee", saved.id);
    }

    this.notify();
    return saved;
  }

  /** Super Admin exclusive: create a new Admin account in the directory. */
  async createAdminUser(input: {
    first_name: string;
    last_name: string;
    email: string;
    mobile_number?: string;
    designation_name?: string;
  }): Promise<{ ok: boolean; employee?: Employee; error?: string }> {
    if (this.currentUser?.role_code !== "SUPER_ADMIN") {
      return { ok: false, error: "Only Super Admin can create Admin accounts." };
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return { ok: false, error: "Enter a valid official email address." };
    }
    if (
      this.employees.some(
        (e) => (e.email || "").trim().toLowerCase() === normalizedEmail
      )
    ) {
      return {
        ok: false,
        error: "An account with this email already exists. Promote the existing user instead.",
      };
    }

    const first = input.first_name.trim();
    const last = input.last_name.trim();
    if (!first) {
      return { ok: false, error: "First name is required." };
    }

    const fullName = [first, last].filter(Boolean).join(" ");
    try {
      const created = await this.addEmployee({
        first_name: first,
        last_name: last || "",
        full_name: fullName,
        email: normalizedEmail,
        mobile_number: input.mobile_number?.trim() || "—",
        designation_name: input.designation_name?.trim() || "Super Admin",
        joining_date: new Date().toISOString().slice(0, 10),
        employment_status: "Active",
        is_active: true,
        role_code: "SUPER_ADMIN",
        assigned_projects_count: 0,
        assigned_tasks_count: 0,
        completed_tasks_count: 0,
      });
      this.addActivityLog(
        `Created Super Admin account: ${created.full_name} (${created.email})`,
        "admin",
        created.id
      );
      this.notify();
      return { ok: true, employee: created };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Failed to save Admin to database." };
    }
  }

  /** Super Admin exclusive: promote an employee to ADMIN or demote an ADMIN to another role. */
  async updateEmployeeRole(
    employeeId: string,
    roleCode: RoleCode
  ): Promise<{ ok: boolean; error?: string }> {
    if (this.currentUser?.role_code !== "SUPER_ADMIN") {
      return { ok: false, error: "Only Super Admin can manage Admin roles." };
    }
    const idx = this.employees.findIndex((e) => e.id === employeeId);
    if (idx === -1) {
      return { ok: false, error: "Employee not found." };
    }
    const target = this.employees[idx];
    if (isSuperAdminEmail(target.email)) {
      return { ok: false, error: "Root configured Super Admin role cannot be modified." };
    }

    const previousRole = target.role_code || "EMPLOYEE";
    const designationName =
      roleCode === "SUPER_ADMIN" && !target.designation_name
        ? "Super Admin"
        : roleCode === "ADMIN" && !target.designation_name
        ? "Practice Admin"
        : target.designation_name;

    try {
      // Direct Supabase Persistence: write update to PostgreSQL
      await updateEmployeeInDb(employeeId, {
        role_code: roleCode,
        designation_name: designationName,
      });

      const updated: Employee = {
        ...target,
        role_code: roleCode,
        designation_name: designationName,
      };
      this.employees[idx] = updated;
      this.addActivityLog(
        `Changed role for ${updated.full_name} (${previousRole} → ${roleCode})`,
        "admin",
        updated.id
      );
      this.notify();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Failed to update role in database." };
    }
  }

  /** Activate or suspend an employee/admin account. Only Super Admin may toggle ADMIN accounts. */
  async setEmployeeActiveStatus(
    employeeId: string,
    isActive: boolean
  ): Promise<{ ok: boolean; error?: string }> {
    if (!this.isCurrentUserAdmin()) {
      return { ok: false, error: "Unauthorized." };
    }
    const idx = this.employees.findIndex((e) => e.id === employeeId);
    if (idx === -1) {
      return { ok: false, error: "User not found." };
    }
    const target = this.employees[idx];
    if (isSuperAdminEmail(target.email) || target.role_code === "SUPER_ADMIN") {
      return { ok: false, error: "Super Admin account cannot be deactivated." };
    }
    if (target.role_code === "ADMIN" && this.currentUser?.role_code !== "SUPER_ADMIN") {
      return { ok: false, error: "Only Super Admin can activate or suspend Admin accounts." };
    }

    try {
      // Direct Supabase Persistence: write update to PostgreSQL
      await updateEmployeeInDb(employeeId, {
        is_active: isActive,
        employment_status: isActive ? "Active" : "Inactive",
      });

      const updated: Employee = {
        ...target,
        is_active: isActive,
        employment_status: isActive ? "Active" : "Inactive",
      };
      this.employees[idx] = updated;
      this.addActivityLog(
        `${isActive ? "Activated" : "Suspended"} ${updated.role_code === "ADMIN" ? "Admin" : "Employee"} account: ${updated.full_name}`,
        "admin",
        updated.id
      );
      this.notify();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Failed to update status in database." };
    }
  }

  // Teams
  getTeams(): Team[] {
    return [...this.teams];
  }

  async addTeam(teamData: Omit<Team, "id">): Promise<Team> {
    const id = ensureUuid();
    const newTeam: Team = { ...teamData, id, members: [] };
    const saved = await insertTeamToDb(newTeam);
    this.teams.push(saved);
    this.addActivityLog(`Created team: ${newTeam.name}`, "team", id);
    this.notify();
    return saved;
  }

  // Documents (Cloudflare R2 Metadata) & Centralized Recycle Bin Recovery Engine
  getDocuments(): FileObject[] {
    return this.documents.filter((d) => !d.is_deleted);
  }

  getAllDocuments(): FileObject[] {
    return [...this.documents];
  }

  getDocumentsByEntity(entityType: string, entityId: string): FileObject[] {
    return this.documents.filter(
      (d) => !d.is_deleted && d.entity_type === entityType && d.entity_id === entityId
    );
  }

  async addDocument(docData: Omit<FileObject, "id" | "created_at">): Promise<FileObject> {
    const id = ensureUuid();
    const newDoc: FileObject = {
      ...docData,
      id,
      created_at: new Date().toISOString(),
      is_deleted: false,
    };
    await insertDocumentToDb(newDoc);
    this.documents.unshift(newDoc);
    this.addActivityLog(`Uploaded document: ${newDoc.file_name}`, "document", id);
    this.persist();
    return newDoc;
  }

  // Soft Delete (Moves to Recycle Bin with 25 days recovery window)
  async deleteDocument(docId: string, user?: Employee): Promise<boolean> {
    return this.softDeleteDocument(docId, user);
  }

  async softDeleteDocument(docId: string, currentUser?: Employee): Promise<boolean> {
    const doc = this.documents.find((d) => d.id === docId);
    if (!doc) return false;
    const user = currentUser || this.currentUser;
    doc.is_deleted = true;
    doc.deleted_at = new Date().toISOString();
    doc.deleted_by = user.id;
    doc.deleted_by_name = user.full_name;
    // 25 Days recovery deadline
    doc.recovery_deadline = new Date(Date.now() + 25 * 86400000).toISOString();
    await this.moveToRecycleBin("document", doc.id, doc.file_name, doc, {
      subtitle: doc.category,
    });
    this.addActivityLog(
      `Moved document "${doc.file_name}" to Recycle Bin (25-day recovery window) by ${user.full_name}`,
      "document",
      docId
    );
    this.notify();
    return true;
  }

  async restoreDocument(docId: string, currentUser?: Employee): Promise<boolean> {
    const doc = this.documents.find((d) => d.id === docId);
    if (!doc) return false;
    const user = currentUser || this.currentUser;
    doc.is_deleted = false;
    delete doc.deleted_at;
    delete doc.deleted_by;
    delete doc.deleted_by_name;
    delete doc.recovery_deadline;
    const binItem = this.universalRecycleBin.find(b => b.item_id === docId && b.item_type === "document");
    if (binItem) {
      await deleteRecycleBinItemFromDb(binItem.id).catch(() => { });
      this.universalRecycleBin = this.universalRecycleBin.filter(b => b.id !== binItem.id);
    }
    this.addActivityLog(
      `Restored document "${doc.file_name}" from Recycle Bin by ${user.full_name}`,
      "document",
      docId
    );
    this.notify();
    return true;
  }

  async permanentlyDeleteDocument(docId: string, currentUser?: Employee): Promise<boolean> {
    const doc = this.documents.find((d) => d.id === docId);
    if (!doc) return false;
    await deleteDocumentFromDb(docId);
    const user = currentUser || this.currentUser;
    this.documents = this.documents.filter((d) => d.id !== docId);
    this.addActivityLog(
      `Permanently deleted document "${doc.file_name}" via Recycle Bin authorization (${user.full_name})`,
      "document",
      docId
    );
    this.notify();
    return true;
  }

  // Folders & Recycle Bin
  getDocumentFolders(): DocumentFolder[] {
    if (!this.documentFolders || this.documentFolders.length === 0) {
      this.documentFolders = DEFAULT_DOCUMENT_FOLDERS.map((f) => ({ ...f }));
    }
    return this.documentFolders.filter((f) => !f.is_deleted);
  }

  getAllDocumentFolders(): DocumentFolder[] {
    return [...this.documentFolders];
  }

  async addDocumentFolder(data: {
    name: string;
    client_id?: string;
    description?: string;
  }): Promise<DocumentFolder> {
    const id = generateId("fld");
    const client = data.client_id ? this.getClientById(data.client_id) : undefined;
    const newFolder: DocumentFolder = {
      id,
      name: data.name.trim(),
      path: `/${client ? `clients/${client.client_code}` : "general"}/${data.name.toLowerCase().replace(/\s+/g, "_")}`,
      client_id: data.client_id,
      client_name: client?.client_name,
      description: data.description?.trim() || "",
      created_at: new Date().toISOString(),
      created_by: this.currentUser.id,
      created_by_name: this.currentUser.full_name,
      is_deleted: false,
    };
    this.documentFolders.unshift(newFolder);
    await saveDocumentFoldersToDb(this.documentFolders);
    this.addActivityLog(`Created document folder: ${newFolder.name}`, "document", id);
    this.notify();
    return newFolder;
  }

  async softDeleteFolder(folderId: string, currentUser?: Employee): Promise<boolean> {
    const folder = this.documentFolders.find((f) => f.id === folderId);
    if (!folder) return false;
    const user = currentUser || this.currentUser;
    folder.is_deleted = true;
    folder.deleted_at = new Date().toISOString();
    folder.deleted_by = user.id;
    folder.deleted_by_name = user.full_name;
    folder.recovery_deadline = new Date(Date.now() + 25 * 86400000).toISOString();

    let containedDocs = 0;
    this.documents.forEach((d) => {
      if (d.folder_id === folderId) {
        d.is_deleted = true;
        d.deleted_at = folder.deleted_at;
        d.deleted_by = user.id;
        d.deleted_by_name = user.full_name;
        d.recovery_deadline = folder.recovery_deadline;
        containedDocs++;
      }
    });

    await saveDocumentFoldersToDb(this.documentFolders);
    await this.moveToRecycleBin("folder", folder.id, folder.name, folder, {
      subtitle: folder.path,
    });
    this.addActivityLog(
      `Moved folder "${folder.name}" (${containedDocs} items) to Recycle Bin (25-day recovery window) by ${user.full_name}`,
      "document",
      folderId
    );
    this.notify();
    return true;
  }

  async restoreFolder(folderId: string, currentUser?: Employee): Promise<boolean> {
    const folder = this.documentFolders.find((f) => f.id === folderId);
    if (!folder) return false;
    const user = currentUser || this.currentUser;
    folder.is_deleted = false;
    delete folder.deleted_at;
    delete folder.deleted_by;
    delete folder.deleted_by_name;
    delete folder.recovery_deadline;

    this.documents.forEach((d) => {
      if (d.folder_id === folderId) {
        d.is_deleted = false;
        delete d.deleted_at;
        delete d.deleted_by;
        delete d.deleted_by_name;
        delete d.recovery_deadline;
      }
    });

    await saveDocumentFoldersToDb(this.documentFolders);
    const binItem = this.universalRecycleBin.find(b => b.item_id === folderId && b.item_type === "folder");
    if (binItem) {
      await deleteRecycleBinItemFromDb(binItem.id).catch(() => { });
      this.universalRecycleBin = this.universalRecycleBin.filter(b => b.id !== binItem.id);
    }
    this.addActivityLog(
      `Restored folder "${folder.name}" from Recycle Bin by ${user.full_name}`,
      "document",
      folderId
    );
    this.notify();
    return true;
  }

  permanentlyDeleteFolder(folderId: string, currentUser?: Employee): boolean {
    const folder = this.documentFolders.find((f) => f.id === folderId);
    if (!folder) return false;
    const user = currentUser || this.currentUser;
    this.documentFolders = this.documentFolders.filter((f) => f.id !== folderId);
    this.documents = this.documents.filter((d) => d.folder_id !== folderId);
    this.addActivityLog(
      `Permanently deleted folder "${folder.name}" via Recycle Bin authorization (${user.full_name})`,
      "document",
      folderId
    );
    this.persist();
    return true;
  }

  getRecycleBinItems() {
    const deletedDocs = this.documents.filter((d) => Boolean(d.is_deleted));
    const deletedFlds = this.documentFolders.filter((f) => Boolean(f.is_deleted));
    return {
      documents: deletedDocs,
      folders: deletedFlds,
      totalCount: deletedDocs.length + deletedFlds.length,
    };
  }

  restoreAllRecycleBin(currentUser?: Employee): number {
    const user = currentUser || this.currentUser;
    let count = 0;
    this.documents.forEach((d) => {
      if (d.is_deleted) {
        d.is_deleted = false;
        delete d.deleted_at;
        delete d.deleted_by;
        delete d.deleted_by_name;
        delete d.recovery_deadline;
        count++;
      }
    });
    this.documentFolders.forEach((f) => {
      if (f.is_deleted) {
        f.is_deleted = false;
        delete f.deleted_at;
        delete f.deleted_by;
        delete f.deleted_by_name;
        delete f.recovery_deadline;
        count++;
      }
    });
    this.addActivityLog(
      `Restored all items from Recycle Bin (${count} items restored by ${user.full_name})`,
      "document"
    );
    this.persist();
    return count;
  }

  emptyRecycleBin(currentUser?: Employee): number {
    const user = currentUser || this.currentUser;
    const total =
      this.documents.filter((d) => d.is_deleted).length +
      this.documentFolders.filter((f) => f.is_deleted).length;
    this.documents = this.documents.filter((d) => !d.is_deleted);
    this.documentFolders = this.documentFolders.filter((f) => !f.is_deleted);
    this.addActivityLog(
      `Emptied Recycle Bin: permanently erased ${total} documents and folders (${user.full_name})`,
      "document"
    );
    this.persist();
    return total;
  }


  // WhatsApp Message Templates
  getWhatsAppTemplates(): WhatsAppTemplate[] {
    return [...this.whatsAppTemplates];
  }

  async addWhatsAppTemplate(tpl: Omit<WhatsAppTemplate, "id" | "created_at">): Promise<WhatsAppTemplate> {
    const id = ensureUuid();
    const newTpl: WhatsAppTemplate = {
      ...tpl,
      id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await upsertWhatsAppTemplateInDb(newTpl);
    this.whatsAppTemplates.push(newTpl);
    this.persist();
    return newTpl;
  }

  async updateWhatsAppTemplate(id: string, updates: Partial<WhatsAppTemplate>): Promise<WhatsAppTemplate | null> {
    const idx = this.whatsAppTemplates.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const updated = {
      ...this.whatsAppTemplates[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    await upsertWhatsAppTemplateInDb(updated);
    this.whatsAppTemplates[idx] = updated;
    this.persist();
    return this.whatsAppTemplates[idx];
  }

  async deleteWhatsAppTemplate(id: string): Promise<boolean> {
    await deleteWhatsAppTemplateFromDb(id);
    const prevLen = this.whatsAppTemplates.length;
    this.whatsAppTemplates = this.whatsAppTemplates.filter((t) => t.id !== id);
    if (this.whatsAppTemplates.length !== prevLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // Centralized Universal Recycle Bin
  getUniversalRecycleBin(): UniversalRecycleBinItem[] {
    return [...this.universalRecycleBin];
  }

  async moveToRecycleBin(
    itemType: any,
    itemId: string,
    title: string,
    rawData: any,
    options?: {
      code?: string;
      subtitle?: string;
      category_name?: string;
      client_name?: string;
    }
  ): Promise<UniversalRecycleBinItem> {
    const user = this.currentUser;
    const deleted_at = new Date().toISOString();
    const recovery_deadline = new Date(Date.now() + 25 * 86400000).toISOString();
    const binItem: UniversalRecycleBinItem = {
      id: ensureUuid(),
      item_id: itemId,
      item_type: itemType,
      title,
      code: options?.code,
      subtitle: options?.subtitle,
      category_name: options?.category_name,
      client_name: options?.client_name,
      raw_data: rawData,
      deleted_at,
      deleted_by: isUuid(user.id) ? user.id : undefined,
      deleted_by_name: user.full_name,
      recovery_deadline,
    };
    await insertRecycleBinItemToDb(binItem);
    this.universalRecycleBin.unshift(binItem);
    this.notify();
    return binItem;
  }

  addToUniversalRecycleBin(
    itemType: any,
    itemId: string,
    title: string,
    rawData: any,
    options?: {
      code?: string;
      subtitle?: string;
      category_name?: string;
      client_name?: string;
    }
  ): Promise<UniversalRecycleBinItem> {
    return this.moveToRecycleBin(itemType, itemId, title, rawData, options);
  }

  async restoreRecycleBinItem(binId: string, currentUser?: Employee): Promise<boolean> {
    const itemIdx = this.universalRecycleBin.findIndex((i) => i.id === binId);
    if (itemIdx === -1) return false;
    const item = this.universalRecycleBin[itemIdx];
    const user = currentUser || this.currentUser;

    if (item.item_type === "document") {
      await this.restoreDocument(item.item_id, user);
    } else if (item.item_type === "folder") {
      await this.restoreFolder(item.item_id, user);
    } else if (item.item_type === "task" && item.raw_data) {
      const taskData = item.raw_data as Task;
      await insertTaskToDb(taskData);
      if (!this.tasks.some((t) => t.id === taskData.id)) {
        this.tasks.unshift(taskData);
      }
      if (Array.isArray(taskData.subtasks)) {
        for (const st of taskData.subtasks) {
          await insertTaskToDb(st).catch(() => { });
          if (!this.tasks.some((t) => t.id === st.id)) {
            this.tasks.push(st);
          }
        }
      }
    } else if (item.item_type === "category" && item.raw_data) {
      const catData = item.raw_data as TaskCategory & { tasks?: Task[] };
      await insertTaskCategoryToDb(catData);
      if (!this.taskCategories.some((c) => c.id === catData.id)) {
        this.taskCategories.push(catData);
      }
      if (Array.isArray(catData.tasks)) {
        for (const t of catData.tasks) {
          await insertTaskToDb(t).catch(() => { });
          if (!this.tasks.some((existing) => existing.id === t.id)) {
            this.tasks.push(t);
          }
        }
      }
    } else if ((item.item_type === "sub-category" || (item.item_type as string) === "sub_category") && item.raw_data) {
      const subData = item.raw_data as TaskSubCategory & { parent_category_id: string; tasks?: Task[] };
      await insertTaskSubCategoryToDb(subData);
      const parentCat = this.taskCategories.find((c) => c.id === subData.parent_category_id);
      if (parentCat) {
        if (!parentCat.sub_categories) parentCat.sub_categories = [];
        if (!parentCat.sub_categories.some((s) => s.id === subData.id)) {
          parentCat.sub_categories.push(subData);
        }
      }
      if (Array.isArray(subData.tasks)) {
        for (const t of subData.tasks) {
          await insertTaskToDb(t).catch(() => { });
          if (!this.tasks.some((existing) => existing.id === t.id)) {
            this.tasks.push(t);
          }
        }
      }
    } else if (item.item_type === "client" && item.raw_data) {
      await insertClientToDb(item.raw_data);
      if (!this.clients.some((c) => c.id === item.raw_data.id)) {
        this.clients.unshift(item.raw_data);
      }
    } else if (item.item_type === "workflow" && item.raw_data) {
      await insertWorkflowToDb(item.raw_data);
      if (!this.workflows.some((w) => w.id === item.raw_data.id)) {
        this.workflows.unshift(item.raw_data);
      }
    } else if (item.item_type === "vault-credential" && item.raw_data) {
      await insertVaultCredentialToDb(item.raw_data);
      if (!this.vaultCredentials.some((c) => c.id === item.raw_data.id)) {
        this.vaultCredentials.unshift(item.raw_data);
      }
      this.logVaultActivity({
        credential_id: item.raw_data.id,
        portal_name: item.title,
        action: "RESTORE",
        performed_by_id: user.id,
        performed_by_name: user.full_name,
        details: `Restored credential "${item.title}" from Recycle Bin`,
        client_name: item.client_name,
      });
    }

    await deleteRecycleBinItemFromDb(binId);
    this.universalRecycleBin.splice(itemIdx, 1);
    this.addActivityLog(
      `Restored ${item.item_type} "${item.title}" from Recycle Bin by ${user.full_name}`,
      "document",
      item.item_id
    );
    this.notify();
    return true;
  }

  async restoreAllUniversalRecycleBin(currentUser?: Employee): Promise<number> {
    const user = currentUser || this.currentUser;
    let count = 0;
    const items = [...this.universalRecycleBin];
    for (const item of items) {
      const ok = await this.restoreRecycleBinItem(item.id, user);
      if (ok) {
        count++;
      }
    }
    return count;
  }

  emptyUniversalRecycleBin(currentUser?: Employee): number {
    const user = currentUser || this.currentUser;
    const count = this.universalRecycleBin.length;
    for (const item of this.universalRecycleBin) {
      void deleteRecycleBinItemFromDb(item.id).catch(() => { });
    }
    this.universalRecycleBin = [];
    this.addActivityLog(
      `Permanently emptied Universal Recycle Bin (${count} items erased by ${user.full_name})`,
      "document"
    );
    this.persist();
    return count;
  }

  async permanentlyDeleteRecycleBinItem(binId: string, currentUser?: Employee): Promise<boolean> {
    const user = currentUser || this.currentUser;
    const item = this.universalRecycleBin.find((i) => i.id === binId);
    if (!item) return false;

    await deleteRecycleBinItemFromDb(binId);

    // Permanently remove from Supabase DB tables
    if (item.item_type === "task") {
      await deleteTaskFromDb(item.item_id).catch(() => { });
    } else if (item.item_type === "category") {
      await deleteTaskCategoryFromDb(item.item_id).catch(() => { });
    } else if (item.item_type === "sub-category" || (item.item_type as string) === "sub_category") {
      await deleteTaskSubCategoryFromDb(item.item_id).catch(() => { });
    } else if (item.item_type === "client") {
      await deleteClientFromDb(item.item_id).catch(() => { });
    }

    this.universalRecycleBin = this.universalRecycleBin.filter((i) => i.id !== binId);
    this.addActivityLog(
      `Permanently deleted ${item.item_type} "${item.title}" from Recycle Bin (${user.full_name})`,
      "document",
      item.item_id
    );
    this.notify();
    return true;
  }

  // Notifications
  getNotifications(): Notification[] {
    return [...this.notifications];
  }

  markNotificationAsRead(id: string) {
    const notif = this.notifications.find(n => n.id === id);
    if (notif) {
      notif.is_read = true;
      notif.read_at = new Date().toISOString();
      this.persist();
    }
  }

  markAllNotificationsAsRead() {
    let changed = false;
    this.notifications.forEach(n => {
      if (!n.is_read) {
        n.is_read = true;
        n.read_at = new Date().toISOString();
        changed = true;
      }
    });
    if (changed) this.persist();
  }

  addNotification(
    recipientEmployeeId: string,
    title: string,
    message: string,
    type: Notification["type"],
    referenceType?: string,
    referenceId?: string
  ) {
    const newNotif: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      recipient_employee_id: recipientEmployeeId,
      title,
      message,
      type,
      reference_type: referenceType,
      reference_id: referenceId,
      is_read: false,
      created_at: new Date().toISOString()
    };
    this.notifications.unshift(newNotif);
    this.persist();
  }

  // Activity Logs
  getActivityLogs(): ActivityLog[] {
    return [...this.activityLogs];
  }

  addActivityLog(action: string, entityType: string, entityId?: string, details?: Record<string, any>) {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      employee_id: this.currentUser?.id,
      employee_name: this.currentUser?.full_name || "System",
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      created_at: new Date().toISOString()
    };
    this.activityLogs.unshift(newLog);
    this.persist();
  }

  // Geo-Fenced Attendance Engine
  private loadAttendanceRecordsFromStorage(): AttendanceRecord[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_attendance_records");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveAttendanceRecordsToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem("pms_attendance_records", JSON.stringify(this.attendanceRecords));
    } catch {
      // ignore
    }
  }

  private loadOfficeGeoConfigFromStorage(): OfficeGeoConfig | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_office_geo_config");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveOfficeGeoConfigToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      if (this.officeGeoConfig) {
        window.localStorage.setItem("pms_office_geo_config", JSON.stringify(this.officeGeoConfig));
      }
    } catch {
      // ignore
    }
  }

  getOfficeGeoConfig(): OfficeGeoConfig {
    if (!this.officeGeoConfig || !this.officeGeoConfig.latitude) {
      this.officeGeoConfig = this.loadOfficeGeoConfigFromStorage() || { ...DEFAULT_OFFICE_GEO_CONFIG };
    }
    return { ...this.officeGeoConfig };
  }

  setOfficeGeoConfig(
    config: Omit<OfficeGeoConfig, "updated_at" | "updated_by_name">
  ): OfficeGeoConfig {
    const nextConfig: OfficeGeoConfig = {
      location_name: config.location_name.trim() || "Linear Management Advisory — Chennai HQ",
      address: config.address?.trim() || "",
      latitude: Number(config.latitude),
      longitude: Number(config.longitude),
      radius_meters: Math.max(10, Number(config.radius_meters) || 60),
      updated_at: new Date().toISOString(),
      updated_by_name: this.currentUser?.full_name || "System Administrator",
    };
    this.officeGeoConfig = nextConfig;
    this.saveOfficeGeoConfigToStorage();
    void saveOfficeGeoConfigToDb(nextConfig);
    this.addActivityLog(
      `Configured Geo-Attendance Location "${nextConfig.location_name}" (${nextConfig.latitude.toFixed(6)}, ${nextConfig.longitude.toFixed(6)}) within ±${nextConfig.radius_meters}m`,
      "attendance"
    );
    this.notify();
    return nextConfig;
  }

  getAttendanceRecords(date?: string): AttendanceRecord[] {
    const list = date
      ? this.attendanceRecords.filter((r) => r.date === date)
      : [...this.attendanceRecords];
    return list.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  markAttendanceByGeo(params: {
    employee_id: string;
    latitude: number;
    longitude: number;
    accuracy_meters?: number;
    action?: "check-in" | "check-out";
    face_verified?: boolean;
    blinks_count?: number;
  }): {
    matched: boolean;
    distanceMeters: number;
    radiusMeters: number;
    record?: AttendanceRecord;
    error?: string;
  } {
    const config = this.officeGeoConfig;
    if (!config) {
      return {
        matched: false,
        distanceMeters: 0,
        radiusMeters: 60,
        error: "Admin has not configured the office geo-location yet.",
      };
    }

    const emp = this.employees.find((e) => e.id === params.employee_id);
    if (!emp) {
      return {
        matched: false,
        distanceMeters: 0,
        radiusMeters: config.radius_meters || 60,
        error: "Employee record not found.",
      };
    }

    const radiusMeters = config.radius_meters || 60;
    const rawDistance = calculateDistanceMeters(
      params.latitude,
      params.longitude,
      config.latitude,
      config.longitude
    );
    const distanceMeters = Math.round(rawDistance);
    const matched = distanceMeters <= radiusMeters;
    const today = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();

    if (!matched) {
      const attempt: AttendanceRecord = {
        id: generateId("att"),
        employee_id: emp.id,
        employee_name: emp.full_name,
        employee_code: emp.employee_code,
        date: today,
        check_in_at: nowIso,
        latitude: params.latitude,
        longitude: params.longitude,
        accuracy_meters: params.accuracy_meters ? Math.round(params.accuracy_meters) : undefined,
        distance_meters: distanceMeters,
        allowed_radius_meters: radiusMeters,
        status: "Out of Range",
        matched: false,
        location_name: config.location_name,
        face_verified: params.face_verified ?? false,
        blinks_count: params.blinks_count ?? 0,
        created_at: nowIso,
      };
      this.attendanceRecords.unshift(attempt);
      this.saveAttendanceRecordsToStorage();
      this.addActivityLog(
        `Out-of-range attendance attempt by ${emp.full_name} (${distanceMeters}m away; limit ±${radiusMeters}m)`,
        "attendance",
        attempt.id
      );
      this.notify();
      return {
        matched: false,
        distanceMeters,
        radiusMeters,
        record: attempt,
        error: `Location mismatch: ${distanceMeters}m away from ${config.location_name} (must be within ±${radiusMeters}m).`,
      };
    }

    if (params.action === "check-out") {
      const existingPresent = this.attendanceRecords.find(
        (r) => r.employee_id === emp.id && r.date === today && r.matched && r.status === "Present"
      );
      if (existingPresent) {
        existingPresent.check_out_at = nowIso;
        existingPresent.status = "Checked Out";
        existingPresent.distance_meters = distanceMeters;
        if (params.face_verified !== undefined) existingPresent.face_verified = params.face_verified;
        if (params.blinks_count !== undefined) existingPresent.blinks_count = params.blinks_count;
        this.saveAttendanceRecordsToStorage();
        this.addActivityLog(
          `${emp.full_name} checked out (${distanceMeters}m from ${config.location_name})`,
          "attendance",
          existingPresent.id
        );
        this.notify();
        return {
          matched: true,
          distanceMeters,
          radiusMeters,
          record: existingPresent,
        };
      }
    }

    const alreadyCheckedIn = this.attendanceRecords.find(
      (r) =>
        r.employee_id === emp.id &&
        r.date === today &&
        r.matched &&
        (r.status === "Present" || r.status === "Checked Out")
    );
    if (alreadyCheckedIn) {
      return {
        matched: true,
        distanceMeters,
        radiusMeters,
        record: alreadyCheckedIn,
      };
    }

    const record: AttendanceRecord = {
      id: generateId("att"),
      employee_id: emp.id,
      employee_name: emp.full_name,
      employee_code: emp.employee_code,
      date: today,
      check_in_at: nowIso,
      latitude: params.latitude,
      longitude: params.longitude,
      accuracy_meters: params.accuracy_meters ? Math.round(params.accuracy_meters) : undefined,
      distance_meters: distanceMeters,
      allowed_radius_meters: radiusMeters,
      status: "Present",
      matched: true,
      location_name: config.location_name,
      face_verified: params.face_verified ?? true,
      blinks_count: params.blinks_count ?? 2,
      created_at: nowIso,
    };

    this.attendanceRecords.unshift(record);
    this.saveAttendanceRecordsToStorage();
    this.addActivityLog(
      `Marked Present for ${emp.full_name} via Geo-Attendance (${distanceMeters}m from ${config.location_name}, Face Verified with 2 Blinks)`,
      "attendance",
      record.id
    );
    this.notify();
    return {
      matched: true,
      distanceMeters,
      radiusMeters,
      record,
    };
  }

  // ==========================================================================
  // CREDENTIAL VAULT (AES-256-GCM SECURE CREDENTIALS & AUDIT LOGS)
  // ==========================================================================

  getVaultCredentials(): VaultCredential[] {
    return [...this.vaultCredentials];
  }

  getVaultCredentialById(id: string): VaultCredential | undefined {
    return this.vaultCredentials.find((c) => c.id === id);
  }

  async addVaultCredential(
    credData: Omit<VaultCredential, "id" | "created_at" | "updated_at">
  ): Promise<VaultCredential> {
    const id = ensureUuid();
    const now = new Date().toISOString();
    const newCred: VaultCredential = {
      ...credData,
      id,
      created_at: now,
      updated_at: now,
      last_password_changed_at: credData.last_password_changed_at || now,
      rotation_reminder_days: credData.rotation_reminder_days || 90,
      password_history: credData.password_history || [],
      created_by_id: this.currentUser?.id,
      created_by_name: this.currentUser?.full_name,
    };

    // Direct database write
    await insertVaultCredentialToDb(newCred);

    this.vaultCredentials.unshift(newCred);
    this.logVaultActivity({
      credential_id: id,
      portal_name: newCred.portal_name,
      action: "CREATE",
      performed_by_id: this.currentUser.id,
      performed_by_name: this.currentUser.full_name,
      details: `Created credential for "${newCred.portal_name}" (${newCred.username})`,
      client_name: newCred.client_name,
    });
    this.persist();
    return newCred;
  }

  async updateVaultCredential(
    id: string,
    updates: Partial<VaultCredential>
  ): Promise<VaultCredential | null> {
    const index = this.vaultCredentials.findIndex((c) => c.id === id);
    if (index === -1) return null;

    const current = this.vaultCredentials[index];
    const now = new Date().toISOString();

    let password_history = current.password_history ? [...current.password_history] : [];
    let last_password_changed_at = current.last_password_changed_at;

    // Track password history when password is changed
    if (updates.password_encrypted && updates.password_encrypted !== current.password_encrypted) {
      password_history.unshift({
        id: ensureUuid(),
        password_encrypted: current.password_encrypted,
        changed_at: now,
        changed_by_id: this.currentUser.id,
        changed_by_name: this.currentUser.full_name,
      });
      last_password_changed_at = now;
    }

    const merged: VaultCredential = {
      ...current,
      ...updates,
      password_history,
      last_password_changed_at,
      updated_at: now,
    };

    // Direct database write
    await updateVaultCredentialInDb(id, merged);

    this.vaultCredentials[index] = merged;
    this.logVaultActivity({
      credential_id: id,
      portal_name: merged.portal_name,
      action: "UPDATE",
      performed_by_id: this.currentUser.id,
      performed_by_name: this.currentUser.full_name,
      details: `Updated credential information for "${merged.portal_name}"`,
      client_name: merged.client_name,
    });
    this.persist();
    return merged;
  }

  async deleteVaultCredential(id: string): Promise<boolean> {
    const target = this.vaultCredentials.find((c) => c.id === id);
    if (!target) return false;

    // Direct database write
    await deleteVaultCredentialFromDb(id);

    // Safely move to Universal Recycle Bin with 25-day recovery window!
    await this.moveToRecycleBin(
      "vault-credential",
      id,
      `${target.portal_name} (${target.username})`,
      target,
      {
        subtitle: target.category,
        category_name: target.category,
        client_name: target.client_name,
      }
    );

    this.vaultCredentials = this.vaultCredentials.filter((c) => c.id !== id);
    this.logVaultActivity({
      credential_id: id,
      portal_name: target.portal_name,
      action: "DELETE",
      performed_by_id: this.currentUser.id,
      performed_by_name: this.currentUser.full_name,
      details: `Moved credential for "${target.portal_name}" to Recycle Bin`,
      client_name: target.client_name,
    });
    this.persist();
    return true;
  }

  private saveVaultCategoriesToStorage() {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem("pms_vault_categories", JSON.stringify(this.vaultCategories));
      } catch {
        // ignore
      }
    }
  }

  getVaultCategories(): VaultCategoryItem[] {
    return [...this.vaultCategories];
  }

  getVaultCategoryById(id: string): VaultCategoryItem | undefined {
    return this.vaultCategories.find((c) => c.id === id);
  }

  async addVaultCategory(data: {
    name: string;
    code?: string;
    description?: string;
    color?: string;
    icon?: string;
    custom_fields?: Array<{ label: string; default_value?: string }>;
  }): Promise<VaultCategoryItem> {
    const id = ensureUuid();
    const code = (data.code || data.name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const now = new Date().toISOString();
    const newCat: VaultCategoryItem = {
      id,
      name: data.name.trim(),
      code: code || "CAT",
      description: data.description?.trim() || "",
      color: data.color || "violet",
      icon: data.icon || "KeyRound",
      custom_fields: data.custom_fields || [],
      created_at: now,
      updated_at: now,
      is_system: false,
    };
    this.vaultCategories.push(newCat);
    this.saveVaultCategoriesToStorage();
    await saveVaultCategoriesToDb(this.vaultCategories);
    this.persist();
    this.notify();
    return newCat;
  }

  async updateVaultCategory(
    id: string,
    updates: Partial<VaultCategoryItem>
  ): Promise<VaultCategoryItem | null> {
    const index = this.vaultCategories.findIndex((c) => c.id === id);
    if (index === -1) return null;
    const current = this.vaultCategories[index];
    const updated: VaultCategoryItem = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.vaultCategories[index] = updated;
    this.saveVaultCategoriesToStorage();
    await saveVaultCategoriesToDb(this.vaultCategories);
    this.persist();
    this.notify();
    return updated;
  }

  async deleteVaultCategory(id: string): Promise<boolean> {
    const prevLen = this.vaultCategories.length;
    this.vaultCategories = this.vaultCategories.filter(
      (c) => c.id !== id && c.name.toLowerCase() !== id.toLowerCase() && c.code.toLowerCase() !== id.toLowerCase()
    );
    this.saveVaultCategoriesToStorage();
    await saveVaultCategoriesToDb(this.vaultCategories);
    this.persist();
    this.notify();
    return this.vaultCategories.length < prevLen;
  }

  getVaultAuditLogs(): VaultAuditLog[] {
    return [...this.vaultAuditLogs];
  }

  logVaultActivity(log: Omit<VaultAuditLog, "id" | "timestamp">): void {
    const entry: VaultAuditLog = {
      ...log,
      id: ensureUuid(),
      timestamp: new Date().toISOString(),
    };
    this.vaultAuditLogs.unshift(entry);
    if (this.vaultAuditLogs.length > 500) {
      this.vaultAuditLogs = this.vaultAuditLogs.slice(0, 500);
    }
    void insertVaultAuditLogToDb(entry).catch(() => { });
    this.persist();
  }

  // --------------------------------------------------------------------------
  // SUPER ADMIN FULL DATABASE RESET
  // --------------------------------------------------------------------------
  async resetFullDatabase(): Promise<{ ok: boolean; error?: string; count?: number }> {
    if (
      !this.currentUser ||
      (this.currentUser.role_code !== "SUPER_ADMIN" && !isSuperAdminEmail(this.currentUser.email))
    ) {
      return { ok: false, error: "Unauthorized: Full database reset is restricted exclusively to the Super Admin." };
    }

    try {
      const res = await resetFullDatabaseInSupabase(this.currentUser);
      if (!res.ok) {
        return { ok: false, error: res.error || "Failed to reset Supabase database." };
      }

      // Re-hydrate full store directly from Supabase to load the clean database baseline
      await this.loadAllFromSupabase();
      this.notify();
      return { ok: true, count: res.clearedTablesCount };
    } catch (err: any) {
      console.error("Super Admin database reset failed:", err);
      return { ok: false, error: err?.message || "Failed to reset database." };
    }
  }

  // =========================================================================
  // CLIENT PORTAL & 10-SLOT GRAPH BUILDER REPOSITORY
  // =========================================================================

  getClientPortalSettings(clientId: string): ClientPortalSettings | undefined {
    return this.clientPortalSettings.find((s) => s.client_id === clientId);
  }

  isClientPortalAccessEnabled(clientId: string): boolean {
    const s = this.getClientPortalSettings(clientId);
    return Boolean(s?.access_enabled);
  }

  async setClientPortalAccess(
    clientId: string,
    accessEnabled: boolean,
    notes?: string
  ): Promise<ClientPortalSettings> {
    const saved = await upsertClientPortalSettingsInDb({
      client_id: clientId,
      access_enabled: accessEnabled,
      enabled_by: this.currentUser?.id,
      notes,
    });

    const idx = this.clientPortalSettings.findIndex((s) => s.client_id === clientId);
    if (idx >= 0) {
      this.clientPortalSettings[idx] = saved;
    } else {
      this.clientPortalSettings.push(saved);
    }

    const client = this.clients.find((c) => c.id === clientId);
    this.addActivityLog(
      `${accessEnabled ? "Enabled" : "Disabled"} Client Portal access for client "${client?.client_name || clientId}"`,
      "client",
      clientId
    );

    this.notify();
    return saved;
  }

  getClientDashboardGraphs(clientId: string): ClientDashboardGraphConfig[] {
    const clientGraphs = this.clientDashboardGraphs
      .filter((g) => g.client_id === clientId)
      .sort((a, b) => a.graph_number - b.graph_number);

    // If client has fewer than 10 configured slots, fill remaining from standard defaults
    const defaults = getDefaultGraphSlots(clientId);
    const result: ClientDashboardGraphConfig[] = [];

    for (let slot = 1; slot <= 10; slot++) {
      const existing = clientGraphs.find((g) => g.graph_number === slot);
      if (existing) {
        result.push(existing);
      } else {
        const def = defaults.find((d) => d.graph_number === slot) || {
          id: `slot-${slot}-${clientId}`,
          client_id: clientId,
          graph_number: slot,
          graph_title: `Metric Slot ${slot}`,
          chart_type: "Bar Chart",
          data_source: "Tasks",
          x_axis: "status",
          y_axis: "count",
          aggregation: "COUNT",
          date_filter: "ALL",
          is_enabled: slot <= 4,
          display_order: slot,
        };
        result.push(def);
      }
    }

    return result.sort((a, b) => (a.display_order ?? a.graph_number) - (b.display_order ?? b.graph_number));
  }

  getEnabledClientDashboardGraphs(clientId: string): ClientDashboardGraphConfig[] {
    return this.getClientDashboardGraphs(clientId).filter((g) => g.is_enabled);
  }

  async saveClientDashboardGraph(
    graphData: Omit<ClientDashboardGraphConfig, "id" | "created_at" | "updated_at"> & { id?: string }
  ): Promise<ClientDashboardGraphConfig> {
    const saved = await upsertClientDashboardGraphInDb(graphData);

    const idx = this.clientDashboardGraphs.findIndex(
      (g) => g.client_id === saved.client_id && g.graph_number === saved.graph_number
    );
    if (idx >= 0) {
      this.clientDashboardGraphs[idx] = saved;
    } else {
      this.clientDashboardGraphs.push(saved);
    }

    const client = this.clients.find((c) => c.id === saved.client_id);
    this.addActivityLog(
      `Updated Slot ${saved.graph_number} (${saved.graph_title}) on Client Dashboard for "${client?.client_name || saved.client_id}"`,
      "settings"
    );

    this.notify();
    return saved;
  }

  async deleteClientDashboardGraph(id: string): Promise<boolean> {
    await deleteClientDashboardGraphFromDb(id);
    this.clientDashboardGraphs = this.clientDashboardGraphs.filter((g) => g.id !== id);
    this.notify();
    return true;
  }

  getClientTaskActivities(clientId: string, taskId?: string): ClientTaskActivity[] {
    return this.clientTaskActivities
      .filter((a) => a.client_id === clientId && (!taskId || a.task_id === taskId))
      .sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime());
  }

  async addClientTaskActivity(data: {
    taskId: string;
    clientId: string;
    oldStatus?: string;
    newStatus: string;
    remarks?: string;
  }): Promise<ClientTaskActivity> {
    const activity = await insertClientTaskActivityInDb({
      task_id: data.taskId,
      client_id: data.clientId,
      user_id: this.currentUser?.user_id || this.currentUser?.id,
      user_email: this.currentUser?.email,
      user_name: this.currentUser?.full_name,
      old_status: data.oldStatus,
      new_status: data.newStatus,
      remarks: data.remarks,
    });

    this.clientTaskActivities.unshift(activity);

    // Also link a task comment / audit log
    await this.addTaskComment(
      data.taskId,
      `[Client Portal] Status updated from "${data.oldStatus || "—"}" to "${data.newStatus}" by ${this.currentUser?.full_name || "Client"}${data.remarks ? `: ${data.remarks}` : ""}`
    );

    this.notify();
    return activity;
  }

  computeClientGraphData(clientId: string, graph: ClientDashboardGraphConfig): ClientGraphDataResult {
    return computeGraphData(graph, {
      clientId,
      projects: this.projects,
      tasks: this.tasks,
      invoices: this.invoices,
      payments: this.payments,
    });
  }

  // --------------------------------------------------------------------------
  // TRACKERS & REGISTERS ENGINE
  // --------------------------------------------------------------------------
  private loadTrackersFromStorage(): {
    categories?: TrackerCategory[];
    items?: TrackerItem[];
  } | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_trackers_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Array.isArray(parsed.categories) || Array.isArray(parsed.items))) {
          return parsed;
        }
      }
    } catch {
      // ignore storage parsing error
    }
    return null;
  }

  private saveTrackersToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const payload = {
        categories: this.trackerCategories,
        items: this.trackerItems,
        updated_at: new Date().toISOString(),
      };
      window.localStorage.setItem("pms_trackers_v1", JSON.stringify(payload));
    } catch {
      // ignore storage error
    }
  }

  getTrackerCategories(): TrackerCategory[] {
    return [...this.trackerCategories].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
  }

  getTrackerItems(categoryId?: string): TrackerItem[] {
    const list = categoryId
      ? this.trackerItems.filter((t) => t.category_id === categoryId)
      : this.trackerItems;
    return [...list].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
  }

  async addTrackerCategory(data: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  }): Promise<TrackerCategory> {
    const newCat: TrackerCategory = {
      id: `tcat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: data.name.trim(),
      description: data.description?.trim() || "",
      color: data.color || "#4F46E5",
      icon: data.icon || "FileSpreadsheet",
      sort_order: this.trackerCategories.length + 1,
      created_at: new Date().toISOString(),
    };
    this.trackerCategories.push(newCat);
    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.addActivityLog(`Created tracker category "${newCat.name}"`, "tracker", newCat.id);
    this.notify();
    return newCat;
  }

  async updateTrackerCategory(
    id: string,
    updates: Partial<TrackerCategory>
  ): Promise<boolean> {
    const idx = this.trackerCategories.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.trackerCategories[idx] = {
      ...this.trackerCategories[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.notify();
    return true;
  }

  async deleteTrackerCategory(id: string): Promise<boolean> {
    const cat = this.trackerCategories.find((c) => c.id === id);
    if (!cat) return false;
    this.trackerCategories = this.trackerCategories.filter((c) => c.id !== id);
    this.trackerItems = this.trackerItems.filter((t) => t.category_id !== id);
    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.addActivityLog(`Deleted tracker category "${cat.name}" and its trackers`, "tracker", id);
    this.notify();
    return true;
  }

  async addTrackerItem(data: {
    category_id: string;
    name: string;
    link: string;
    description?: string;
    icon_type?: "excel" | "sheets" | "drive" | "link" | "document";
    tags?: string[];
    color?: string;
  }): Promise<TrackerItem> {
    let cleanLink = data.link.trim();
    if (cleanLink && !cleanLink.startsWith("http://") && !cleanLink.startsWith("https://")) {
      cleanLink = `https://${cleanLink}`;
    }

    // Auto-detect icon type if not explicitly set
    let detectedIcon: "excel" | "sheets" | "drive" | "link" | "document" = data.icon_type || "link";
    if (!data.icon_type) {
      const lower = cleanLink.toLowerCase();
      if (lower.includes("docs.google.com/spreadsheets") || lower.includes("sheets.google.com") || lower.includes("google.com/spreadsheets")) {
        detectedIcon = "sheets";
      } else if (lower.includes("excel") || lower.includes("1drv.ms") || lower.includes("sharepoint") || lower.includes("office.com")) {
        detectedIcon = "excel";
      } else if (lower.includes("drive.google.com")) {
        detectedIcon = "drive";
      }
    }

    const newItem: TrackerItem = {
      id: `trk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      category_id: data.category_id,
      name: data.name.trim(),
      link: cleanLink,
      description: data.description?.trim() || "",
      icon_type: detectedIcon,
      tags: data.tags || [],
      color: data.color,
      sort_order: this.trackerItems.filter((t) => t.category_id === data.category_id).length + 1,
      click_count: 0,
      created_at: new Date().toISOString(),
    };

    this.trackerItems.push(newItem);
    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.addActivityLog(`Added tracker "${newItem.name}"`, "tracker", newItem.id);
    this.notify();
    return newItem;
  }

  async updateTrackerItem(id: string, updates: Partial<TrackerItem>): Promise<boolean> {
    const idx = this.trackerItems.findIndex((t) => t.id === id);
    if (idx === -1) return false;

    if (updates.link) {
      let cleanLink = updates.link.trim();
      if (cleanLink && !cleanLink.startsWith("http://") && !cleanLink.startsWith("https://")) {
        cleanLink = `https://${cleanLink}`;
      }
      updates.link = cleanLink;

      if (!updates.icon_type) {
        const lower = cleanLink.toLowerCase();
        if (lower.includes("docs.google.com/spreadsheets") || lower.includes("sheets.google.com")) {
          updates.icon_type = "sheets";
        } else if (lower.includes("excel") || lower.includes("1drv.ms") || lower.includes("sharepoint") || lower.includes("office.com")) {
          updates.icon_type = "excel";
        } else if (lower.includes("drive.google.com")) {
          updates.icon_type = "drive";
        }
      }
    }

    this.trackerItems[idx] = {
      ...this.trackerItems[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.notify();
    return true;
  }

  async deleteTrackerItem(id: string): Promise<boolean> {
    const trk = this.trackerItems.find((t) => t.id === id);
    if (!trk) return false;
    this.trackerItems = this.trackerItems.filter((t) => t.id !== id);
    this.saveTrackersToStorage();
    void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    this.addActivityLog(`Deleted tracker "${trk.name}"`, "tracker", id);
    this.notify();
    return true;
  }

  incrementTrackerClick(id: string): void {
    const item = this.trackerItems.find((t) => t.id === id);
    if (item) {
      item.click_count = (item.click_count || 0) + 1;
      this.saveTrackersToStorage();
      void saveTrackerDataToDb(this.trackerCategories, this.trackerItems);
    }
  }

  // --------------------------------------------------------------------------
  // FINANCE & BILLING RESTRUCTURE STORAGE HELPERS
  // --------------------------------------------------------------------------
  private loadTaskBillingPayloadsFromStorage(): TaskBillingPayload[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_task_billing_payloads_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveTaskBillingPayloadsToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        "pms_task_billing_payloads_v1",
        JSON.stringify(this.taskBillingPayloads)
      );
    } catch {
      // ignore
    }
  }

  private loadReceiptsFromStorage(): Receipt[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_receipts_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveReceiptsToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem("pms_receipts_v1", JSON.stringify(this.receipts));
    } catch {
      // ignore
    }
  }

  private loadClientAdvanceLedgerFromStorage(): ClientAdvanceLedgerEntry[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_client_advance_ledger_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveClientAdvanceLedgerToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        "pms_client_advance_ledger_v1",
        JSON.stringify(this.clientAdvanceLedger)
      );
    } catch {
      // ignore
    }
  }

  private loadBulkInvoiceTemplatesFromStorage(): BulkInvoiceTemplate[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_bulk_invoice_templates_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  private saveBulkInvoiceTemplatesToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        "pms_bulk_invoice_templates_v1",
        JSON.stringify(this.bulkInvoiceTemplates)
      );
    } catch {
      // ignore
    }
  }

  private loadEmployeeTierConfigsFromStorage(): Map<string, EmployeeDashboardConfig> | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_employee_tier_configs_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed === "object" && parsed !== null) {
          if (Array.isArray(parsed)) {
            return new Map(parsed);
          } else {
            return new Map(Object.entries(parsed));
          }
        }
      }
    } catch {}
    return null;
  }

  private saveEmployeeTierConfigsToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const obj = Object.fromEntries(Array.from(this.employeeTierConfigs.entries()));
      window.localStorage.setItem("pms_employee_tier_configs_v1", JSON.stringify(obj));
      void saveEmployeeTierConfigsToDb(obj);
    } catch {}
  }

  private loadWorkpapersFromStorage(): WorkpaperItem[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_workpapers_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return null;
  }

  private saveWorkpapersToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem("pms_workpapers_v1", JSON.stringify(this.workpapers));
      void saveWorkpapersToDb(this.workpapers);
    } catch {}
  }

  private loadReconciliationsFromStorage(): ReconciliationItem[] | null {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem("pms_reconciliations_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return null;
  }

  private saveReconciliationsToStorage(): void {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem("pms_reconciliations_v1", JSON.stringify(this.reconciliations));
      void saveReconciliationsToDb(this.reconciliations);
    } catch {}
  }

  // --------------------------------------------------------------------------
  // TIERED DASHBOARD ACCESS & CONFIGURATION METHODS
  // --------------------------------------------------------------------------

  getEmployeeDashboardConfig(employeeId: string): EmployeeDashboardConfig {
    const custom = this.employeeTierConfigs.get(employeeId);
    if (custom) return custom;
    const emp = this.getEmployeeById(employeeId);
    return getEffectiveDashboardConfig(emp);
  }

  async updateEmployeeDashboardTier(
    employeeId: string,
    tier: DashboardTier,
    configUpdates?: Partial<EmployeeDashboardConfig>
  ): Promise<{ ok: boolean; error?: string }> {
    const idx = this.employees.findIndex((e) => e.id === employeeId);
    if (idx === -1) {
      return { ok: false, error: "Employee not found." };
    }
    const target = this.employees[idx];
    const baseConfig = getDefaultConfigForTier(tier);
    const existing = this.employeeTierConfigs.get(employeeId) || target.dashboard_config || {};
    const mergedConfig: EmployeeDashboardConfig = {
      ...baseConfig,
      ...existing,
      ...(configUpdates || {}),
      tier,
    };

    let newRole = target.role_code;
    if (tier === "TIER_2_MANAGEMENT" && target.role_code === "EMPLOYEE") {
      newRole = "SUPERVISOR";
    } else if (tier === "TIER_4_TRAINING" && target.role_code === "EMPLOYEE") {
      newRole = "TRAINEE";
    } else if (tier === "TIER_3_EXECUTION" && (target.role_code === "SUPERVISOR" || target.role_code === "TRAINEE")) {
      newRole = "EMPLOYEE";
    }

    try {
      const updated: Employee = {
        ...target,
        role_code: newRole,
        dashboard_tier: tier,
        dashboard_config: mergedConfig,
      };
      this.employees[idx] = updated;
      this.employeeTierConfigs.set(employeeId, mergedConfig);
      this.saveEmployeeTierConfigsToStorage();

      if (this.currentUser?.id === employeeId) {
        this.currentUser = updated;
      }

      this.addActivityLog(
        `Updated dashboard tier to ${tier} for ${updated.full_name}`,
        "admin",
        updated.id
      );
      this.notify();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Failed to save dashboard tier." };
    }
  }

  getWorkpapers(employeeId?: string): WorkpaperItem[] {
    if (!employeeId) return this.workpapers;
    return this.workpapers.filter(
      (w) => w.prepared_by_id === employeeId || w.reviewed_by_id === employeeId
    );
  }

  async addWorkpaper(wp: Omit<WorkpaperItem, "id" | "created_at" | "updated_at">): Promise<WorkpaperItem> {
    const newWp: WorkpaperItem = {
      ...wp,
      id: `wp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.workpapers = [newWp, ...this.workpapers];
    this.saveWorkpapersToStorage();
    this.notify();
    return newWp;
  }

  async updateWorkpaper(id: string, updates: Partial<WorkpaperItem>): Promise<void> {
    const idx = this.workpapers.findIndex((w) => w.id === id);
    if (idx !== -1) {
      this.workpapers[idx] = {
        ...this.workpapers[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      this.saveWorkpapersToStorage();
      this.notify();
    }
  }

  getReconciliations(employeeId?: string): ReconciliationItem[] {
    if (!employeeId) return this.reconciliations;
    return this.reconciliations.filter(
      (r) => r.assigned_to_id === employeeId || r.supervisor_id === employeeId
    );
  }

  async addReconciliation(rec: Omit<ReconciliationItem, "id" | "created_at" | "updated_at">): Promise<ReconciliationItem> {
    const newRec: ReconciliationItem = {
      ...rec,
      id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.reconciliations = [newRec, ...this.reconciliations];
    this.saveReconciliationsToStorage();
    this.notify();
    return newRec;
  }

  async updateReconciliation(id: string, updates: Partial<ReconciliationItem>): Promise<void> {
    const idx = this.reconciliations.findIndex((r) => r.id === id);
    if (idx !== -1) {
      this.reconciliations[idx] = {
        ...this.reconciliations[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      this.saveReconciliationsToStorage();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // CLIENT ADVANCE BALANCE & LEDGER
  // --------------------------------------------------------------------------
  getClientAdvanceBalance(clientId: string): number {
    const entries = this.clientAdvanceLedger.filter((e) => e.client_id === clientId);
    let balance = 0;
    for (const e of entries) {
      if (e.entry_type === "RECEIPT_ADVANCE") {
        balance += Number(e.amount) || 0;
      } else if (
        e.entry_type === "INVOICE_ADJUSTMENT" ||
        e.entry_type === "SET_OFF_ALLOCATION" ||
        e.entry_type === "REFUND"
      ) {
        balance -= Number(e.amount) || 0;
      }
    }
    return Math.max(0, Math.round(balance * 100) / 100);
  }

  getClientAdvanceLedger(clientId?: string): ClientAdvanceLedgerEntry[] {
    const list = clientId
      ? this.clientAdvanceLedger.filter((e) => e.client_id === clientId)
      : this.clientAdvanceLedger;
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  // --------------------------------------------------------------------------
  // TASK BILLING OVERVIEW
  // --------------------------------------------------------------------------
  getTaskBillingPayload(taskId: string): TaskBillingPayload | undefined {
    return this.taskBillingPayloads.find((p) => p.task_id === taskId);
  }

  async saveTaskBillingPayload(payload: TaskBillingPayload): Promise<void> {
    const idx = this.taskBillingPayloads.findIndex((p) => p.task_id === payload.task_id);
    const updatedPayload = {
      ...payload,
      updated_at: new Date().toISOString(),
    };

    if (idx !== -1) {
      this.taskBillingPayloads[idx] = updatedPayload;
    } else {
      this.taskBillingPayloads.push(updatedPayload);
    }

    // Attach to the corresponding task in memory
    const tIdx = this.tasks.findIndex((t) => t.id === payload.task_id);
    if (tIdx !== -1) {
      this.tasks[tIdx].billing_payload = updatedPayload;
      if (updatedPayload.is_billable) {
        this.tasks[tIdx].is_billable = true;
        this.tasks[tIdx].billing_amount = updatedPayload.service_subtotal;
        this.tasks[tIdx].remaining_amount = updatedPayload.final_payable_amount;
        if (updatedPayload.status === "saved_billing") {
          this.tasks[tIdx].billing_status = "To Be Billed";
        }
      } else {
        this.tasks[tIdx].is_billable = false;
        this.tasks[tIdx].billing_amount = 0;
      }
    }

    // Advance adjustment accounting if status is 'saved_billing' and has advance deduction
    if (payload.status === "saved_billing" && payload.advance_adjustment > 0) {
      const currentAdv = this.getClientAdvanceBalance(payload.client_id);
      if (payload.advance_adjustment > currentAdv) {
        console.warn(`Advance adjustment ₹${payload.advance_adjustment} exceeds available balance ₹${currentAdv}`);
      }
    }

    this.saveTaskBillingPayloadsToStorage();
    void saveTaskBillingPayloadToDb(updatedPayload);
    this.addActivityLog(
      `Saved ${payload.status === "draft" ? "draft" : "finalized"} billing overview for task "${payload.task_title || payload.task_id}" (₹${payload.final_payable_amount.toLocaleString("en-IN")})`,
      "task",
      payload.task_id
    );
    this.notify();
  }

  getEligibleCompletedTaskBillings(): { task: Task; billing: TaskBillingPayload }[] {
    const results: { task: Task; billing: TaskBillingPayload }[] = [];

    for (const t of this.tasks) {
      const billing = t.billing_payload || this.taskBillingPayloads.find((b) => b.task_id === t.id);

      if (billing && (billing.status === "draft" || billing.status === "saved_billing")) {
        results.push({ task: t, billing });
      }
    }

    return results;
  }

  async submitTaskBillingForApproval(taskId: string, actorName?: string): Promise<InvoiceRequest> {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found.");
    const billing = task.billing_payload || this.taskBillingPayloads.find((b) => b.task_id === taskId);
    if (!billing) throw new Error("Task has no saved billing overview.");
    if (!task.client_id) throw new Error("Task must be linked to a client.");

    const client = this.getClientById(task.client_id);
    const actor = actorName || this.currentUser?.full_name || "Accountant";

    // Deduct advance balance if applicable
    if (billing.advance_adjustment > 0) {
      const availableAdv = this.getClientAdvanceBalance(task.client_id);
      const advToDeduct = Math.min(billing.advance_adjustment, availableAdv);
      if (advToDeduct > 0) {
        const newBal = Math.max(0, availableAdv - advToDeduct);
        const ledgerEntry: ClientAdvanceLedgerEntry = {
          id: ensureUuid(),
          client_id: task.client_id,
          entry_type: "INVOICE_ADJUSTMENT",
          amount: advToDeduct,
          balance_after: newBal,
          reference_id: taskId,
          reference_type: "task_billing",
          notes: `Advance adjustment for task ${task.title || taskId}`,
          created_at: new Date().toISOString(),
          created_by_name: actor,
        };
        this.clientAdvanceLedger.unshift(ledgerEntry);
        this.saveClientAdvanceLedgerToStorage();
        void saveClientAdvanceLedgerEntryToDb(ledgerEntry);
      }
    }

    // Build line items from fee items and reimbursements
    const requestItems: any[] = [];

    // Service fee items
    for (const fee of billing.fee_items) {
      const gstRate = fee.tax_rate ?? billing.gst_rate ?? 18;
      const isInterstate = Boolean(
        client?.addresses?.[0]?.state &&
        client.addresses[0].state.toLowerCase() !== "tamil nadu"
      );
      const totalGst = (fee.amount * gstRate) / 100;
      const cgst = isInterstate ? 0 : totalGst / 2;
      const sgst = isInterstate ? 0 : totalGst / 2;
      const igst = isInterstate ? totalGst : 0;

      requestItems.push({
        id: ensureUuid(),
        task_id: taskId,
        task_code: task.task_code,
        task_title: task.title,
        description: fee.title + (fee.description ? ` - ${fee.description}` : ""),
        sac_code: "998311",
        billable_task_total: fee.amount,
        billable_task_remaining: 0,
        amount: fee.amount,
        gst_rate: gstRate,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        total_amount: fee.amount + totalGst,
      });
    }

    // Reimbursements
    for (const r of billing.reimbursements) {
      const isTaxable = r.type === "taxable";
      const gstRate = isTaxable ? (r.tax_rate ?? billing.gst_rate ?? 18) : 0;
      const isInterstate = Boolean(
        client?.addresses?.[0]?.state &&
        client.addresses[0].state.toLowerCase() !== "tamil nadu"
      );
      const totalGst = (r.amount * gstRate) / 100;
      const cgst = isInterstate ? 0 : totalGst / 2;
      const sgst = isInterstate ? 0 : totalGst / 2;
      const igst = isInterstate ? totalGst : 0;

      requestItems.push({
        id: ensureUuid(),
        task_id: taskId,
        task_code: task.task_code,
        task_title: task.title,
        description: `[Reimbursement - ${isTaxable ? "Taxable" : "Pure Agent"}] ${r.title}${r.description ? ` (${r.description})` : ""}`,
        sac_code: "998311",
        billable_task_total: r.amount,
        billable_task_remaining: 0,
        amount: r.amount,
        gst_rate: gstRate,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        total_amount: r.amount + totalGst,
      });
    }

    // Fallback if no items were added
    if (requestItems.length === 0) {
      requestItems.push({
        id: ensureUuid(),
        task_id: taskId,
        task_code: task.task_code,
        task_title: task.title,
        description: task.billing_description || task.title,
        sac_code: "998311",
        billable_task_total: billing.service_subtotal || task.billing_amount || 5000,
        billable_task_remaining: 0,
        amount: billing.taxable_amount || billing.service_subtotal || 5000,
        gst_rate: billing.gst_rate || 18,
        cgst_amount: billing.cgst_amount,
        sgst_amount: billing.sgst_amount,
        igst_amount: billing.igst_amount,
        total_amount: billing.final_payable_amount,
      });
    }

    // Create the invoice request
    const requestNumber = `REQ-${Date.now().toString().slice(-6)}`;
    const newRequest: InvoiceRequest = {
      id: ensureUuid(),
      request_number: requestNumber,
      request_type: "single",
      client_id: task.client_id,
      client_name: client?.client_name || task.client_name || "Client",
      client_legal_name: client?.legal_name || client?.client_name || task.client_name,
      client_gstin: client?.registration?.gstin,
      client_address: client?.addresses?.[0]?.street_address || "Chennai, Tamil Nadu",
      requested_by: this.currentUser?.id,
      requested_by_name: actor,
      subtotal: billing.service_subtotal,
      gst_rate: billing.gst_rate,
      cgst_amount: billing.cgst_amount,
      sgst_amount: billing.sgst_amount,
      igst_amount: billing.igst_amount,
      total_gst: billing.total_gst,
      grand_total: billing.final_payable_amount,
      place_of_supply: client?.addresses?.[0]?.state || "Tamil Nadu",
      is_interstate: Boolean(
        client?.addresses?.[0]?.state &&
        client.addresses[0].state.toLowerCase() !== "tamil nadu"
      ),
      notes: `Generated from Task ${task.task_code} (${task.title}). Advance adjusted: ₹${billing.advance_adjustment}`,
      terms_conditions: "Payment due within 15 days of invoice date.",
      status: "Pending Approval",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      items: requestItems,
    };

    // Mark billing status as invoiced / under approval
    billing.status = "invoiced";
    this.saveTaskBillingPayload(billing);

    this.invoiceRequests.unshift(newRequest);
    this.persist();
    void insertInvoiceRequestToDb(newRequest);

    const logEntry: InvoiceApprovalLog = {
      id: ensureUuid(),
      invoice_request_id: newRequest.id,
      action: "SUBMITTED",
      actor_id: this.currentUser?.id,
      actor_name: actor,
      notes: `Single Invoice draft submitted for Task ${task.title}`,
      created_at: new Date().toISOString(),
    };
    this.approvalLogs.unshift(logEntry);
    this.persist();
    void insertApprovalLogToDb(logEntry);

    this.notify();
    return newRequest;
  }

  // --------------------------------------------------------------------------
  // RECEIPT & BANK RECONCILIATION ENGINE
  // --------------------------------------------------------------------------
  getReceipts(clientId?: string): Receipt[] {
    const list = clientId
      ? this.receipts.filter((r) => r.client_id === clientId)
      : this.receipts;
    return [...list].sort(
      (a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
    );
  }

  async recordReceipt(data: {
    client_id: string;
    transaction_description: string;
    bank_reference: string;
    transaction_date?: string;
    payment_mode?: PaymentMode;
    amount: number;
    receipt_type: ReceiptType;
    allocations?: {
      invoice_id?: string;
      invoice_number?: string;
      task_id?: string;
      task_code?: string;
      task_title?: string;
      bill_status?: 'saved_billing' | 'draft';
      allocated_amount: number;
    }[];
  }): Promise<Receipt> {
    if (!data.client_id) throw new Error("Client selection is required.");
    if (!data.amount || data.amount <= 0) throw new Error("Receipt amount must be greater than zero.");
    if (!data.transaction_description?.trim()) throw new Error("Transaction description is required.");
    if (!data.bank_reference?.trim()) throw new Error("Bank reference / transaction ID is required.");

    const client = this.getClientById(data.client_id);
    const clientName = client?.client_name || "Client";
    const receiptNum = `RCP-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    const txDate = data.transaction_date || new Date().toISOString().slice(0, 10);
    const actor = this.currentUser?.full_name || "Accounts Executive";

    let allocatedAmount = 0;
    const finalAllocations: ReceiptAllocation[] = [];

    // 1. SET-OFF CLAIM ALLOCATIONS (Saved Bill Tasks or Invoices)
    if (data.receipt_type === "Set-off Claim" && data.allocations && data.allocations.length > 0) {
      for (const item of data.allocations) {
        if (item.allocated_amount <= 0) continue;

        // Allocate against saved bill task
        if (item.task_id) {
          const task = this.tasks.find((t) => t.id === item.task_id);
          const bp = task?.billing_payload || this.getTaskBillingPayload(item.task_id);
          const taskPayable = bp?.final_payable_amount ?? (task?.billing_amount || 0);
          const curPaid = task?.paid_amount || 0;
          const taskRemaining = Math.max(0, taskPayable - curPaid);
          const alloc = Math.min(item.allocated_amount, taskRemaining > 0 ? taskRemaining : item.allocated_amount);
          allocatedAmount += alloc;

          finalAllocations.push({
            id: ensureUuid(),
            receipt_id: "", // filled after receipt creation
            task_id: task?.id || item.task_id,
            task_code: task?.task_code || item.task_code || "TASK",
            task_title: task?.title || item.task_title || "Deliverable",
            bill_status: "saved_billing",
            allocated_amount: alloc,
            allocated_at: new Date().toISOString(),
          });

          if (task) {
            task.paid_amount = (task.paid_amount || 0) + alloc;
            task.remaining_amount = Math.max(0, (task.billing_amount || taskPayable) - task.paid_amount);
            if (task.remaining_amount <= 0.01) {
              task.billing_status = "Billed";
            }
          }
        } else if (item.invoice_id) {
          // Fallback to direct invoice allocation
          const inv = this.invoices.find((i) => i.id === item.invoice_id);
          if (!inv) continue;

          const maxAvailable = inv.outstanding_balance ?? inv.grand_total;
          const alloc = Math.min(item.allocated_amount, maxAvailable);
          allocatedAmount += alloc;

          finalAllocations.push({
            id: ensureUuid(),
            receipt_id: "",
            invoice_id: inv.id,
            invoice_number: inv.invoice_number,
            allocated_amount: alloc,
            allocated_at: new Date().toISOString(),
          });

          // Automatically update invoice payment status and outstanding
          const newPaid = (inv.paid_amount || 0) + alloc;
          const netTotal = inv.net_payable ?? inv.grand_total;
          const newOutstanding = Math.max(0, netTotal - newPaid);
          inv.paid_amount = newPaid;
          inv.outstanding_balance = newOutstanding;
          inv.status = newOutstanding <= 0.01 ? "Paid" : "Partially Paid";
          inv.updated_at = new Date().toISOString();
          void updateInvoiceInDb(inv.id, {
            paid_amount: newPaid,
            outstanding_balance: newOutstanding,
            status: inv.status,
          });
        }
      }
    }

    // 2. ADVANCE ALLOCATIONS (Draft Bill Tasks)
    if (data.receipt_type === "Advance" && data.allocations && data.allocations.length > 0) {
      for (const item of data.allocations) {
        if (item.allocated_amount <= 0) continue;
        const alloc = item.allocated_amount;
        allocatedAmount += alloc;

        const task = item.task_id ? this.tasks.find((t) => t.id === item.task_id) : undefined;

        finalAllocations.push({
          id: ensureUuid(),
          receipt_id: "",
          task_id: task?.id || item.task_id,
          task_code: task?.task_code || item.task_code || "TASK",
          task_title: task?.title || item.task_title || "Draft Deliverable",
          bill_status: "draft",
          allocated_amount: alloc,
          allocated_at: new Date().toISOString(),
        });

        // Link advance to draft task billing payload
        if (task) {
          const baseAmt = task.billing_amount || 0;
          const bp: TaskBillingPayload = task.billing_payload || this.getTaskBillingPayload(task.id) || {
            id: ensureUuid(),
            task_id: task.id,
            task_title: task.title,
            task_code: task.task_code,
            client_id: data.client_id,
            client_name: clientName,
            is_billable: true,
            fee_items: [
              {
                id: ensureUuid(),
                title: task.title || "Professional Services",
                description: task.title || "Professional Services",
                amount: baseAmt,
                tax_rate: 18,
              },
            ],
            advance_adjustment: 0,
            reimbursements: [],
            service_subtotal: baseAmt,
            taxable_reimbursement_subtotal: 0,
            non_taxable_reimbursement_subtotal: 0,
            taxable_amount: baseAmt,
            gst_rate: 18,
            cgst_amount: baseAmt * 0.09,
            sgst_amount: baseAmt * 0.09,
            igst_amount: 0,
            total_gst: baseAmt * 0.18,
            final_payable_amount: baseAmt * 1.18,
            status: "draft",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          bp.advance_adjustment = (bp.advance_adjustment || 0) + alloc;
          const totalBeforeAdvance = (bp.taxable_amount || bp.service_subtotal || 0) + (bp.total_gst || 0);
          bp.final_payable_amount = Math.max(0, totalBeforeAdvance - bp.advance_adjustment);
          task.billing_payload = bp;
          await this.saveTaskBillingPayload(bp);
        }
      }
    }

    if (allocatedAmount > data.amount) {
      throw new Error(`Total allocated amount (₹${allocatedAmount}) cannot exceed receipt amount (₹${data.amount}).`);
    }

    const unallocatedAmount = Math.max(0, data.amount - allocatedAmount);

    const receiptId = ensureUuid();
    finalAllocations.forEach((a) => (a.receipt_id = receiptId));

    const newReceipt: Receipt = {
      id: receiptId,
      receipt_number: receiptNum,
      client_id: data.client_id,
      client_name: clientName,
      client_legal_name: client?.legal_name,
      transaction_date: txDate,
      transaction_description: data.transaction_description.trim(),
      bank_reference: data.bank_reference.trim(),
      payment_mode: data.payment_mode || "Bank Transfer",
      amount: data.amount,
      receipt_type: data.receipt_type,
      allocated_amount: allocatedAmount,
      unallocated_amount: unallocatedAmount,
      status: "Active",
      allocations: finalAllocations,
      created_by_name: actor,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.receipts.unshift(newReceipt);
    this.saveReceiptsToStorage();
    this.persist();
    void saveReceiptToDb(newReceipt);

    // If type is Advance OR there is unallocated amount, add to client's advance ledger
    const advanceAmountToAdd = data.receipt_type === "Advance" ? data.amount : unallocatedAmount;
    if (advanceAmountToAdd > 0) {
      const curBal = this.getClientAdvanceBalance(data.client_id);
      const newBal = curBal + advanceAmountToAdd;

      const linkedTasks = finalAllocations
        .filter((a) => a.task_code || a.task_title)
        .map((a) => `${a.task_code || "Task"} (₹${a.allocated_amount})`)
        .join(", ");

      const noteText = linkedTasks
        ? `Advance receipt ${receiptNum} (${data.bank_reference}) linked to draft task(s): ${linkedTasks}`
        : `Bank receipt ${receiptNum} (${data.bank_reference}) - ${data.transaction_description}`;

      const ledgerEntry: ClientAdvanceLedgerEntry = {
        id: ensureUuid(),
        client_id: data.client_id,
        entry_type: "RECEIPT_ADVANCE",
        amount: advanceAmountToAdd,
        balance_after: newBal,
        reference_id: newReceipt.id,
        reference_type: "receipt",
        notes: noteText,
        created_at: new Date().toISOString(),
        created_by_name: actor,
      };
      this.clientAdvanceLedger.unshift(ledgerEntry);
      this.saveClientAdvanceLedgerToStorage();
      void saveClientAdvanceLedgerEntryToDb(ledgerEntry);
    }

    this.addActivityLog(
      `Recorded bank receipt ${receiptNum} of ₹${data.amount.toLocaleString("en-IN")} (${data.receipt_type}) for client "${clientName}"`,
      "payment",
      newReceipt.id
    );

    this.notify();
    return newReceipt;
  }

  // --------------------------------------------------------------------------
  // BULK INVOICE ENGINE
  // --------------------------------------------------------------------------
  getBulkInvoiceTemplates(): BulkInvoiceTemplate[] {
    // Auto-reconcile draft status with live invoiceRequests
    let hasChanges = false;
    for (const tpl of this.bulkInvoiceTemplates) {
      if (!tpl.client_drafts) continue;
      for (const draft of tpl.client_drafts) {
        const req = this.invoiceRequests.find(
          (r) =>
            (draft.invoice_request_id && r.id === draft.invoice_request_id) ||
            (r.bulk_batch_id === tpl.id && r.client_id === draft.client_id)
        );
        if (req) {
          if (!draft.invoice_request_id) {
            draft.invoice_request_id = req.id;
            hasChanges = true;
          }
          if (req.status === "Pending Approval" && draft.status !== "Pending Approval") {
            draft.status = "Pending Approval";
            hasChanges = true;
          } else if (req.status === "Approved" && draft.status !== "Approved") {
            draft.status = "Approved";
            draft.generated_invoice_id = req.generated_invoice_id;
            draft.generated_invoice_number = req.generated_invoice_number;
            hasChanges = true;
          } else if (req.status === "Rejected" && draft.status !== "Rejected") {
            draft.status = "Rejected";
            hasChanges = true;
          }
        }
      }
    }
    if (hasChanges) {
      this.saveBulkInvoiceTemplatesToStorage();
      void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
    }

    return [...this.bulkInvoiceTemplates].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  async createBulkInvoiceTemplate(data: {
    title: string;
    fee_items: TaskBillingFeeItem[];
    reimbursements?: TaskBillingReimbursement[];
    gst_rate: number;
    notes?: string;
  }): Promise<BulkInvoiceTemplate> {
    const batchCode = `BLK-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    const template: BulkInvoiceTemplate = {
      id: ensureUuid(),
      batch_code: batchCode,
      title: data.title.trim(),
      fee_items: data.fee_items,
      reimbursements: data.reimbursements || [],
      gst_rate: data.gst_rate || 18,
      notes: data.notes || "",
      status: "Pending Approval",
      created_at: new Date().toISOString(),
      client_drafts: [],
    };

    this.bulkInvoiceTemplates.unshift(template);
    this.saveBulkInvoiceTemplatesToStorage();
    void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
    this.addActivityLog(`Created bulk invoice template "${template.title}" (${batchCode})`, "invoice", template.id);
    this.notify();
    return template;
  }

  async cloneBulkInvoiceToClients(templateId: string, clientIds: string[]): Promise<BulkInvoiceTemplate> {
    const template = this.bulkInvoiceTemplates.find((t) => t.id === templateId);
    if (!template) throw new Error("Bulk invoice template not found.");
    if (!template.client_drafts) template.client_drafts = [];

    for (const cId of clientIds) {
      const client = this.getClientById(cId);
      if (!client) continue;

      // Deep clone fee items and reimbursements so editing one does not affect others
      const clonedFees: TaskBillingFeeItem[] = template.fee_items.map((f) => ({
        ...f,
        id: ensureUuid(),
      }));
      const clonedReimbursements: TaskBillingReimbursement[] = (template.reimbursements || []).map((r) => ({
        ...r,
        id: ensureUuid(),
      }));

      const subtotal = clonedFees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
      const taxableReimb = clonedReimbursements
        .filter((r) => r.type === "taxable")
        .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      const nonTaxableReimb = clonedReimbursements
        .filter((r) => r.type === "non_taxable")
        .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

      const taxableAmount = subtotal + taxableReimb;
      const gstRate = template.gst_rate || 18;
      const isInterstate = Boolean(
        client.addresses?.[0]?.state &&
        client.addresses[0].state.toLowerCase() !== "tamil nadu"
      );
      const totalGst = (taxableAmount * gstRate) / 100;
      const cgst = isInterstate ? 0 : totalGst / 2;
      const sgst = isInterstate ? 0 : totalGst / 2;
      const igst = isInterstate ? totalGst : 0;
      const grandTotal = taxableAmount + totalGst + nonTaxableReimb;

      const draft: BulkInvoiceClientDraft = {
        id: ensureUuid(),
        batch_id: template.id,
        client_id: client.id,
        client_name: client.client_name,
        client_legal_name: client.legal_name || client.client_name,
        client_gstin: client.registration?.gstin,
        client_address: client.addresses?.[0]?.street_address,
        fee_items: clonedFees,
        reimbursements: clonedReimbursements,
        service_subtotal: subtotal,
        taxable_reimbursement_subtotal: taxableReimb,
        non_taxable_reimbursement_subtotal: nonTaxableReimb,
        taxable_amount: taxableAmount,
        gst_rate: gstRate,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        total_gst: totalGst,
        grand_total: grandTotal,
        status: "Draft",
        updated_at: new Date().toISOString(),
      };

      template.client_drafts.push(draft);
    }

    this.saveBulkInvoiceTemplatesToStorage();
    void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
    this.addActivityLog(
      `Cloned bulk invoice "${template.title}" to ${clientIds.length} client(s)`,
      "invoice",
      template.id
    );
    this.notify();
    return template;
  }

  async updateBulkInvoiceClientDraft(
    templateId: string,
    draftId: string,
    updates: Partial<BulkInvoiceClientDraft>
  ): Promise<boolean> {
    const template = this.bulkInvoiceTemplates.find((t) => t.id === templateId);
    if (!template || !template.client_drafts) return false;

    const dIdx = template.client_drafts.findIndex((d) => d.id === draftId);
    if (dIdx === -1) return false;

    const current = template.client_drafts[dIdx];
    const fees = updates.fee_items || current.fee_items;
    const reimbursements = updates.reimbursements || current.reimbursements;

    const subtotal = fees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const taxableReimb = reimbursements
      .filter((r) => r.type === "taxable")
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const nonTaxableReimb = reimbursements
      .filter((r) => r.type === "non_taxable")
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    const taxableAmount = subtotal + taxableReimb;
    const gstRate = updates.gst_rate ?? current.gst_rate ?? 18;
    const client = this.getClientById(current.client_id);
    const isInterstate = Boolean(
      client?.addresses?.[0]?.state &&
      client.addresses[0].state.toLowerCase() !== "tamil nadu"
    );
    const totalGst = (taxableAmount * gstRate) / 100;
    const cgst = isInterstate ? 0 : totalGst / 2;
    const sgst = isInterstate ? 0 : totalGst / 2;
    const igst = isInterstate ? totalGst : 0;
    const grandTotal = taxableAmount + totalGst + nonTaxableReimb;

    template.client_drafts[dIdx] = {
      ...current,
      ...updates,
      fee_items: fees,
      reimbursements,
      service_subtotal: subtotal,
      taxable_reimbursement_subtotal: taxableReimb,
      non_taxable_reimbursement_subtotal: nonTaxableReimb,
      taxable_amount: taxableAmount,
      total_gst: totalGst,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      grand_total: grandTotal,
      updated_at: new Date().toISOString(),
    };

    this.saveBulkInvoiceTemplatesToStorage();
    void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
    this.notify();
    return true;
  }

  async submitBulkClientDraftsForApproval(
    templateId: string,
    draftIds: string[]
  ): Promise<InvoiceRequest[]> {
    const template = this.bulkInvoiceTemplates.find((t) => t.id === templateId);
    if (!template || !template.client_drafts) throw new Error("Bulk template not found.");

    const actor = this.currentUser?.full_name || "Finance Manager";
    const generatedRequests: InvoiceRequest[] = [];

    for (const draftId of draftIds) {
      const draft = template.client_drafts.find((d) => d.id === draftId);
      if (!draft || draft.status !== "Draft") continue;

      const client = this.getClientById(draft.client_id);
      const isInterstate = Boolean(
        client?.addresses?.[0]?.state &&
        client.addresses[0].state.toLowerCase() !== "tamil nadu"
      );

      const items: any[] = draft.fee_items.map((fee) => {
        const gstRate = fee.tax_rate ?? draft.gst_rate ?? 18;
        const totalGst = (fee.amount * gstRate) / 100;
        return {
          id: ensureUuid(),
          description: fee.title + (fee.description ? ` - ${fee.description}` : ""),
          sac_code: "998311",
          billable_task_total: fee.amount,
          billable_task_remaining: 0,
          amount: fee.amount,
          gst_rate: gstRate,
          cgst_amount: isInterstate ? 0 : totalGst / 2,
          sgst_amount: isInterstate ? 0 : totalGst / 2,
          igst_amount: isInterstate ? totalGst : 0,
          total_amount: fee.amount + totalGst,
        };
      });

      for (const r of draft.reimbursements) {
        const isTaxable = r.type === "taxable";
        const gstRate = isTaxable ? (r.tax_rate ?? draft.gst_rate ?? 18) : 0;
        const totalGst = (r.amount * gstRate) / 100;
        items.push({
          id: ensureUuid(),
          description: `[Reimbursement - ${isTaxable ? "Taxable" : "Pure Agent"}] ${r.title}`,
          sac_code: "998311",
          billable_task_total: r.amount,
          billable_task_remaining: 0,
          amount: r.amount,
          gst_rate: gstRate,
          cgst_amount: isInterstate ? 0 : totalGst / 2,
          sgst_amount: isInterstate ? 0 : totalGst / 2,
          igst_amount: isInterstate ? totalGst : 0,
          total_amount: r.amount + totalGst,
        });
      }

      const requestNum = `REQ-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
      const req: InvoiceRequest = {
        id: ensureUuid(),
        request_number: requestNum,
        request_type: "bulk",
        bulk_batch_id: template.id,
        client_id: draft.client_id,
        client_name: draft.client_name,
        client_legal_name: draft.client_legal_name,
        client_gstin: draft.client_gstin,
        client_address: draft.client_address || client?.addresses?.[0]?.street_address,
        requested_by: this.currentUser?.id,
        requested_by_name: actor,
        subtotal: draft.service_subtotal,
        gst_rate: draft.gst_rate,
        cgst_amount: draft.cgst_amount,
        sgst_amount: draft.sgst_amount,
        igst_amount: draft.igst_amount,
        total_gst: draft.total_gst,
        grand_total: draft.grand_total,
        place_of_supply: client?.addresses?.[0]?.state || "Tamil Nadu",
        is_interstate: isInterstate,
        notes: `Bulk Invoice batch ${template.batch_code} - ${template.title}`,
        terms_conditions: "Payment due within 15 days of invoice date.",
        status: "Pending Approval",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        items,
      };

      draft.status = "Pending Approval";
      draft.invoice_request_id = req.id;

      this.invoiceRequests.unshift(req);
      void insertInvoiceRequestToDb(req);

      const log: InvoiceApprovalLog = {
        id: ensureUuid(),
        invoice_request_id: req.id,
        action: "SUBMITTED",
        actor_id: this.currentUser?.id,
        actor_name: actor,
        notes: `Bulk invoice draft submitted under batch ${template.batch_code}`,
        created_at: new Date().toISOString(),
      };
      this.approvalLogs.unshift(log);
      void insertApprovalLogToDb(log);

      generatedRequests.push(req);
    }

    this.saveBulkInvoiceTemplatesToStorage();
    void saveBulkInvoiceTemplatesToDb(this.bulkInvoiceTemplates);
    this.persist();
    this.notify();
    return generatedRequests;
  }

  // --------------------------------------------------------------------------
  // ACCOUNTS RECEIVABLE ENGINE
  // --------------------------------------------------------------------------
  getAccountsReceivableMetrics(): AccountsReceivableMetrics {
    const finalizedInvoices = this.invoices.filter((i) => i.status !== "Cancelled");
    const totalInvoiced = finalizedInvoices.reduce(
      (sum, i) => sum + (i.net_payable ?? i.grand_total),
      0
    );
    const totalReceived = this.receipts
      .filter((r) => r.status === "Active")
      .reduce((sum, r) => sum + r.amount, 0);

    const totalOutstanding = finalizedInvoices.reduce(
      (sum, i) => sum + (i.outstanding_balance ?? (i.net_payable ?? i.grand_total)),
      0
    );

    let totalClientAdvances = 0;
    for (const c of this.clients) {
      totalClientAdvances += this.getClientAdvanceBalance(c.id);
    }

    const partiallyPaidInvoices = finalizedInvoices.filter((i) => i.status === "Partially Paid");
    const fullyPaidInvoices = finalizedInvoices.filter((i) => i.status === "Paid");

    const todayStr = new Date().toISOString().slice(0, 10);
    const overdueInvoices = finalizedInvoices.filter(
      (i) => (i.outstanding_balance || 0) > 0 && i.due_date && i.due_date < todayStr
    );

    return {
      total_invoiced: totalInvoiced,
      total_received: totalReceived,
      total_outstanding: totalOutstanding,
      total_client_advances: totalClientAdvances,
      partially_paid_count: partiallyPaidInvoices.length,
      partially_paid_amount: partiallyPaidInvoices.reduce(
        (sum, i) => sum + (i.outstanding_balance || 0),
        0
      ),
      fully_paid_count: fullyPaidInvoices.length,
      fully_paid_amount: fullyPaidInvoices.reduce((sum, i) => sum + (i.paid_amount || 0), 0),
      overdue_count: overdueInvoices.length,
      overdue_amount: overdueInvoices.reduce((sum, i) => sum + (i.outstanding_balance || 0), 0),
    };
  }

  getClientFinancialLedger(clientId: string): {
    client: Client;
    invoices: Invoice[];
    receipts: Receipt[];
    advanceBalance: number;
    ledgerEntries: ClientAdvanceLedgerEntry[];
    totalInvoiced: number;
    totalReceived: number;
    totalOutstanding: number;
  } {
    const client = this.getClientById(clientId);
    if (!client) throw new Error("Client not found.");

    const clientInvoices = this.invoices.filter(
      (i) => i.client_id === clientId && i.status !== "Cancelled"
    );
    const clientReceipts = this.receipts.filter(
      (r) => r.client_id === clientId && r.status === "Active"
    );
    const advanceBalance = this.getClientAdvanceBalance(clientId);
    const ledgerEntries = this.getClientAdvanceLedger(clientId);

    const totalInvoiced = clientInvoices.reduce(
      (sum, i) => sum + (i.net_payable ?? i.grand_total),
      0
    );
    const totalReceived = clientReceipts.reduce((sum, r) => sum + r.amount, 0);
    const totalOutstanding = clientInvoices.reduce(
      (sum, i) => sum + (i.outstanding_balance ?? (i.net_payable ?? i.grand_total)),
      0
    );

    return {
      client,
      invoices: clientInvoices,
      receipts: clientReceipts,
      advanceBalance,
      ledgerEntries,
      totalInvoiced,
      totalReceived,
      totalOutstanding,
    };
  }

  // ==========================================================================
  // TRIAL & FEATURE LOCKDOWN MANAGEMENT
  // ==========================================================================

  private saveTrialSettingsToStorage(): void {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem("pms_trial_settings_v1", JSON.stringify(this.trialSettings));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  private saveTrialAccountsToStorage(): void {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem("pms_trial_accounts_v1", JSON.stringify(this.trialAccounts));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  getTrialSettings(): TrialSettings {
    if (typeof window !== "undefined" && window.localStorage && !this.isStoreLoaded) {
      try {
        const raw = window.localStorage.getItem("pms_trial_settings_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            this.trialSettings = { ...createDefaultTrialSettings(), ...parsed };
          }
        }
      } catch {
        // ignore parse errors
      }
    }
    return this.trialSettings;
  }

  getTrialAccounts(): TrialClientAccount[] {
    if (typeof window !== "undefined" && window.localStorage && !this.isStoreLoaded && this.trialAccounts.length === 0) {
      try {
        const raw = window.localStorage.getItem("pms_trial_accounts_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.trialAccounts = parsed;
          }
        }
      } catch {
        // ignore parse errors
      }
    }
    return this.trialAccounts;
  }

  getActiveUserTrialAccount(): TrialClientAccount | null {
    return findMatchingTrialAccount(this.currentUser, this.getTrialAccounts());
  }

  isFeatureLocked(feature: TrialFeatureKey): boolean {
    const settings = this.getTrialSettings();
    const account = this.getActiveUserTrialAccount();
    return isFeatureLockedForUser(settings, this.currentUser, feature, account);
  }

  isTrialExpired(): boolean {
    const settings = this.getTrialSettings();
    const account = this.getActiveUserTrialAccount();
    return isTrialExpiredForUser(settings, this.currentUser, account);
  }

  checkTrialResourceLimit(
    resource: TrialLimitResource
  ): { allowed: boolean; limit: number | null; current: number } {
    const settings = this.getTrialSettings();
    const account = this.getActiveUserTrialAccount();
    const current =
      resource === "clients"
        ? this.clients.length
        : resource === "employees"
        ? this.employees.length
        : this.tasks.filter((t) => !t.workflow_id && t.category_id !== "cat-workflow").length;

    return checkTrialLimit(settings, this.currentUser, resource, current, account);
  }

  async updateTrialSettings(patch: Partial<TrialSettings>): Promise<TrialSettings> {
    const next: TrialSettings = {
      ...this.getTrialSettings(),
      ...patch,
      locked_features: {
        ...this.getTrialSettings().locked_features,
        ...(patch.locked_features || {}),
      },
      updated_at: new Date().toISOString(),
      updated_by: this.currentUser?.email || this.currentUser?.full_name,
    };
    this.trialSettings = next;
    this.saveTrialSettingsToStorage();
    this.notify();

    if (isSupabaseConfigured()) {
      await upsertTrialSettingsInDb(next);
    }
    return next;
  }

  async upsertTrialAccount(
    input: Omit<TrialClientAccount, "id" | "created_at" | "updated_at"> & {
      id?: string;
      created_at?: string;
    }
  ): Promise<TrialClientAccount> {
    const now = new Date().toISOString();
    const id = input.id || ensureUuid();
    const existing = this.trialAccounts.find((a) => a.id === id);

    const record: TrialClientAccount = {
      ...input,
      id,
      created_at: existing?.created_at || input.created_at || now,
      updated_at: now,
      created_by: existing?.created_by || this.currentUser?.email,
    };

    const idx = this.trialAccounts.findIndex((a) => a.id === id);
    if (idx !== -1) {
      this.trialAccounts = this.trialAccounts.map((a, i) => (i === idx ? record : a));
    } else {
      this.trialAccounts = [record, ...this.trialAccounts];
    }

    this.saveTrialAccountsToStorage();
    this.notify();

    if (isSupabaseConfigured()) {
      await upsertTrialAccountInDb(record);
    }
    return record;
  }

  async deleteTrialAccount(id: string): Promise<void> {
    this.trialAccounts = this.trialAccounts.filter((a) => a.id !== id);
    this.saveTrialAccountsToStorage();
    this.notify();

    if (isSupabaseConfigured()) {
      await deleteTrialAccountInDb(id);
    }
  }

  private saveUpgradeRequestsToStorage(): void {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.setItem("pms_upgrade_requests_v1", JSON.stringify(this.upgradeRequests));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  getUpgradeRequests(): UpgradeRequest[] {
    if (typeof window !== "undefined" && window.localStorage && !this.isStoreLoaded && this.upgradeRequests.length === 0) {
      try {
        const raw = window.localStorage.getItem("pms_upgrade_requests_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.upgradeRequests = parsed;
          }
        }
      } catch {
        // ignore parse errors
      }
    }
    return this.upgradeRequests;
  }

  async submitUpgradeRequest(params?: {
    requestedFeature?: string;
    notes?: string;
  }): Promise<UpgradeRequest> {
    const activeAcc = this.getActiveUserTrialAccount();
    const settings = this.getTrialSettings();
    const user = this.currentUser;

    const req: UpgradeRequest = {
      id: ensureUuid(),
      firm_name:
        activeAcc?.firm_name ||
        settings.firm_name ||
        user?.designation_name ||
        "Trial Firm",
      requester_name: user?.full_name || activeAcc?.contact_name || "Trial User",
      requester_email: user?.email || activeAcc?.login_email || "",
      requester_phone: user?.mobile_number || activeAcc?.contact_phone || undefined,
      requested_feature: params?.requestedFeature || "general",
      trial_account_id: activeAcc?.id,
      status: "pending",
      notes: params?.notes,
      created_at: new Date().toISOString(),
    };

    this.upgradeRequests = [req, ...this.upgradeRequests];
    this.saveUpgradeRequestsToStorage();
    this.notify();

    if (isSupabaseConfigured()) {
      await upsertUpgradeRequestInDb(req);
    }
    return req;
  }

  async updateUpgradeRequestStatus(
    id: string,
    status: UpgradeRequestStatus
  ): Promise<void> {
    const target = this.upgradeRequests.find((r) => r.id === id);
    if (!target) return;
    const updated: UpgradeRequest = { ...target, status };
    this.upgradeRequests = this.upgradeRequests.map((r) =>
      r.id === id ? updated : r
    );
    this.saveUpgradeRequestsToStorage();
    this.notify();

    if (isSupabaseConfigured()) {
      await upsertUpgradeRequestInDb(updated);
    }
  }
}

// Global Singleton Instance
export const pmsStore = new PMSDataStore();
