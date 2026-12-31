import {
  Employee,
  TrialClientAccount,
  TrialFeatureKey,
  TrialFeatureLocks,
  TrialSettings,
} from "@/types";
import { isSuperAdmin } from "@/lib/access";

export const DEFAULT_LOCKED_FEATURES: TrialFeatureLocks = {
  dashboard: false,
  clients: false,
  vault: true,
  tasks: false,
  services: false,
  workflows: false,
  billing: false,
  employees: false,
  attendance: false,
  trackers: true,
  documents: true,
  reports: true,
  recycle_bin: false,
  whatsapp: true,
  settings: true,
};

export function createDefaultTrialSettings(): TrialSettings {
  const now = new Date();
  const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  return {
    id: "default",
    is_trial_enabled: true,
    plan_name: "Free Trial Version",
    firm_name: "Trial Practice",
    contact_email: "support@auditone.com",
    contact_phone: "",
    trial_started_at: now.toISOString(),
    trial_expires_at: expires.toISOString(),
    locked_features: { ...DEFAULT_LOCKED_FEATURES },
    max_clients: 10,
    max_employees: 5,
    max_tasks: 25,
    updated_at: now.toISOString(),
  };
}

export interface TrialFeatureMeta {
  key: TrialFeatureKey;
  label: string;
  route: string;
  title: string;
  subtitle: string;
  description: string;
  perks: string[];
}

export const TRIAL_FEATURE_CATALOG: TrialFeatureMeta[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    route: "/dashboard",
    title: "Executive Dashboard is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Firm-wide KPI analytics, revenue pulse, compliance calendars, and live activity streams are available in AuditOne Pro.",
    perks: [
      "Real-Time Firm KPI & Revenue Cards",
      "Compliance & Statutory Filing Calendar",
      "Team Workload & Deliverable Overview",
      "Live Practice Activity Stream",
    ],
  },
  {
    key: "clients",
    label: "Clients & Directory",
    route: "/clients",
    title: "Client 360° & Directory is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Full Client 360° profiles, entity registrations, contact management, and Client Portal directory controls are available in AuditOne Pro.",
    perks: [
      "Unlimited Client 360° Profiles",
      "GSTIN, PAN, TAN & MCA Registries",
      "Client Portal Access Controls",
      "Bulk Excel Client Import",
    ],
  },
  {
    key: "tasks",
    label: "Tasks",
    route: "/tasks",
    title: "Task Management is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Task assignment, due-date tracking, subtask trees, and billable task workflows are available in AuditOne Pro.",
    perks: [
      "Task & Subtask Hierarchy Management",
      "Staff Assignment & Due-Date Alerts",
      "Task Comments & Audit Trail",
      "Direct Task-to-Invoice Billing",
    ],
  },
  {
    key: "services",
    label: "Services",
    route: "/services",
    title: "Service Catalog is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Standardized CA/Audit service templates, SAC codes, and recurring engagement configurations are available in AuditOne Pro.",
    perks: [
      "Pre-Configured Statutory Service Catalog",
      "SAC Codes & Default Fee Structures",
      "Client Engagement Mapping",
      "Automated Workflow Triggers",
    ],
  },
  {
    key: "workflows",
    label: "Workflows",
    route: "/workflows",
    title: "Workflow Automation is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Multi-stage audit Kanban boards, milestone approvals, and automated task cascades are available in AuditOne Pro.",
    perks: [
      "Multi-Stage Kanban Workflow Boards",
      "Milestone & Stage Sign-off Approvals",
      "Automated Task & Subtask Cascades",
      "Standardized Audit Checklists",
    ],
  },
  {
    key: "employees",
    label: "Employees / Mgmt",
    route: "/employees",
    title: "Team & Employee Management is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Staff onboarding, role-based access tiers, department assignments, and team management are available in AuditOne Pro.",
    perks: [
      "Staff & Articled Trainee Onboarding",
      "Tier-Based Dashboard Permissions",
      "Department & Supervisor Mapping",
      "Staff Workload & Performance Tracking",
    ],
  },
  {
    key: "recycle_bin",
    label: "Recycle Bin",
    route: "/recycle-bin",
    title: "Recycle Bin & Recovery is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "25-day soft-delete recovery for clients, tasks, documents, folders, and vault items is available in AuditOne Pro.",
    perks: [
      "25-Day Universal Item Recovery",
      "1-Click Restore for Docs & Tasks",
      "Audit Trail of Deleted Items",
      "Permanent Purge Controls",
    ],
  },
  {
    key: "trackers",
    label: "Tracker Hub",
    route: "/trackers",
    title: "Tracker Hub is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Centralized compliance trackers, custom Google Sheets / Excel / Drive link hubs, and pinned practice registers are available in AuditOne Pro.",
    perks: [
      "Unlimited Compliance & Filing Trackers",
      "Custom Categories & Pinned Quick Links",
      "Team-Wide Shared Sheet & Drive Hubs",
      "Usage Analytics & Click Tracking",
    ],
  },
  {
    key: "vault",
    label: "Credential Vault",
    route: "/vault",
    title: "Credential Vault is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "AES-encrypted client portal credentials (GST, Income Tax, MCA, TRACES), password history, and access audit logs are available in AuditOne Pro.",
    perks: [
      "AES-256 Zero-Knowledge Credential Encryption",
      "Client-Wise Portal Password Repository",
      "Full Password Version History & Audit Logs",
      "Role-Based Staff Vault Access Controls",
    ],
  },
  {
    key: "reports",
    label: "Reports & Analytics",
    route: "/reports",
    title: "Reports & Financial Analytics is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Automated GST registers, Business Pulse executive reports, client receivables ledgers, and 1-click Excel/CSV exports are available in AuditOne Pro.",
    perks: [
      "GST Financial Registers (CGST / SGST / IGST)",
      "Business Pulse Partner Executive Reports",
      "1-Click Auditor-Ready Excel & CSV Exports",
      "Practice Compliance & Performance Metrics",
    ],
  },
  {
    key: "documents",
    label: "Documents & Cloud Vault",
    route: "/documents",
    title: "Document Vault & Storing is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Cloud document uploads, private encrypted vault storage, custom folder hierarchies, and audit workpaper archives are available in AuditOne Pro.",
    perks: [
      "Unlimited Cloudflare R2 Cloud Storage",
      "Smart Client & Financial Year Folders",
      "Audit Workpaper & Deliverable Attachments",
      "25-Day Recycle Recovery & Audit Trail",
    ],
  },
  {
    key: "whatsapp",
    label: "WhatsApp Engine",
    route: "/settings",
    title: "WhatsApp Automation Engine is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Direct automated WhatsApp messaging, statutory filing reminders, QR session pairing, and 1-click client dispatches are available in AuditOne Pro.",
    perks: [
      "Automated Statutory Reminders (GST/TDS/ITR)",
      "Official WhatsApp Business Session Pairing",
      "Dynamic Merge Variables ({client_name}, {due_date})",
      "Real-Time Delivery & Dispatch Audit Ledger",
    ],
  },
  {
    key: "settings",
    label: "System Settings",
    route: "/settings",
    title: "System & Organization Settings is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "Custom task status workflows, organization cloud credentials, role permission matrices, and WhatsApp engine configuration are available in AuditOne Pro.",
    perks: [
      "Custom Task Statuses & Color Workflows",
      "Cloudflare R2 & Organization Configuration",
      "Role-Based Access Control Matrix",
      "Automated WhatsApp Engine Controls",
    ],
  },
  {
    key: "attendance",
    label: "Attendance & Geofencing",
    route: "/attendance",
    title: "Attendance & Geofencing is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "GPS-verified staff punch-ins, branch radius verification, face-liveness checks, and automated shift timesheets are available in AuditOne Pro.",
    perks: [
      "GPS Geofenced Branch Punch-in Verification",
      "Automated Staff Daily Shift Timesheets",
      "Real-Time Team Availability Status Board",
      "Monthly Payroll Attendance Registers",
    ],
  },
  {
    key: "billing",
    label: "Billing Hub & Invoices",
    route: "/invoices",
    title: "Billing Hub & Invoicing is Locked",
    subtitle: "AuditOne Pro Exclusive Feature",
    description:
      "GST invoice generation, recurring billing schedules, bulk invoice batches, receipts, and accounts receivable tracking are available in AuditOne Pro.",
    perks: [
      "GST-Compliant Single & Bulk Invoicing",
      "Automated Recurring Billing Schedules",
      "Payment Receipts & Advance Ledger",
      "Accounts Receivable Aging Analytics",
    ],
  },
];

export function getFeatureMeta(key: TrialFeatureKey): TrialFeatureMeta {
  return (
    TRIAL_FEATURE_CATALOG.find((f) => f.key === key) || TRIAL_FEATURE_CATALOG[0]
  );
}

/**
 * Find a matching TrialClientAccount for the currently logged-in user (by login_email or employee_id).
 */
export function findMatchingTrialAccount(
  user: Employee | null | undefined,
  accounts: TrialClientAccount[]
): TrialClientAccount | null {
  if (!user) return null;
  const email = (user.email || "").trim().toLowerCase();
  return (
    accounts.find(
      (acc) =>
        (acc.employee_id && acc.employee_id === user.id) ||
        (email && acc.login_email.trim().toLowerCase() === email)
    ) || null
  );
}

/**
 * Returns true if the given feature is locked for the current user under active trial rules.
 * Super Admin always bypasses trial locks.
 */
export function isFeatureLockedForUser(
  settings: TrialSettings,
  user: Employee | null | undefined,
  feature: TrialFeatureKey,
  accountOverride?: TrialClientAccount | null
): boolean {
  if (isSuperAdmin(user)) return false;

  if (accountOverride) {
    if (accountOverride.status === "converted") return false;
    return Boolean(accountOverride.locked_features?.[feature]);
  }

  if (!settings.is_trial_enabled) return false;
  return Boolean(settings.locked_features?.[feature]);
}

/**
 * Returns true if the trial has expired or been suspended for the current user.
 * Super Admin always bypasses trial expiry.
 */
export function isTrialExpiredForUser(
  settings: TrialSettings,
  user: Employee | null | undefined,
  accountOverride?: TrialClientAccount | null
): boolean {
  if (isSuperAdmin(user)) return false;

  if (accountOverride) {
    if (accountOverride.status === "converted") return false;
    if (accountOverride.status === "suspended" || accountOverride.status === "expired") {
      return true;
    }
    if (!accountOverride.trial_expires_at) return false;
    return new Date(accountOverride.trial_expires_at).getTime() <= Date.now();
  }

  if (!settings.is_trial_enabled) return false;
  if (!settings.trial_expires_at) return false;
  return new Date(settings.trial_expires_at).getTime() <= Date.now();
}

export function getTrialDaysRemaining(expiresAt?: string | null): number {
  if (!expiresAt) return 0;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export type TrialLimitResource = "clients" | "employees" | "tasks";

export function checkTrialLimit(
  settings: TrialSettings,
  user: Employee | null | undefined,
  resource: TrialLimitResource,
  currentCount: number,
  accountOverride?: TrialClientAccount | null
): { allowed: boolean; limit: number | null; current: number } {
  if (isSuperAdmin(user)) {
    return { allowed: true, limit: null, current: currentCount };
  }

  if (accountOverride && accountOverride.status === "converted") {
    return { allowed: true, limit: null, current: currentCount };
  }

  if (!accountOverride && !settings.is_trial_enabled) {
    return { allowed: true, limit: null, current: currentCount };
  }

  const source = accountOverride || settings;
  const limit =
    resource === "clients"
      ? source.max_clients
      : resource === "employees"
      ? source.max_employees
      : source.max_tasks;

  if (!limit || limit <= 0) {
    return { allowed: true, limit: null, current: currentCount };
  }

  return {
    allowed: currentCount < limit,
    limit,
    current: currentCount,
  };
}
