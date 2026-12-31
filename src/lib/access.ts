import {
  Client,
  Employee,
  FileObject,
  Project,
  ServiceEngagement,
  Task,
  WorkflowProjectTaskTemplate,
  WorkflowSubtaskTemplate,
  WorkflowTemplate,
  DashboardTier,
  EmployeeDashboardConfig,
} from "@/types";
import { isSuperAdminEmail } from "@/lib/supabase/client";

export function getDefaultConfigForTier(tier: DashboardTier): EmployeeDashboardConfig {
  switch (tier) {
    case "TIER_1_ADMIN":
      return {
        tier: "TIER_1_ADMIN",
        show_kpi_cards: true,
        show_workload_chart: true,
        show_deliverable_assignment: true,
        show_review_approvals: true,
        show_workpapers_hub: true,
        show_filings_calendar: true,
        show_reconciliation_hub: true,
        show_training_checklist: true,
        show_team_overview: true,
        show_quick_actions: true,
        show_activity_stream: true,
        can_view_client_contact_details: true,
        can_view_client_fees_billing: true,
        can_assign_deliverables: true,
        can_approve_deliverables: true,
        can_export_reports: true,
        can_access_vault: true,
        can_view_vault: true,
        can_edit_vault: true,
        can_edit_clients: true,
        can_edit_tasks: true,
        can_edit_services: true,
        can_edit_invoices: true,
        can_edit_documents: true,
        can_manage_workpapers: true,
        can_vouch_reconciliations: true,
        scope_all_team_work: true,
      };
    case "TIER_2_MANAGEMENT":
      return {
        tier: "TIER_2_MANAGEMENT",
        show_kpi_cards: true,
        show_workload_chart: true,
        show_deliverable_assignment: true,
        show_review_approvals: true,
        show_workpapers_hub: true,
        show_filings_calendar: true,
        show_reconciliation_hub: false,
        show_training_checklist: false,
        show_team_overview: true,
        show_quick_actions: true,
        show_activity_stream: true,
        can_view_client_contact_details: true,
        can_view_client_fees_billing: false,
        can_assign_deliverables: true,
        can_approve_deliverables: true,
        can_export_reports: true,
        can_access_vault: true,
        can_view_vault: true,
        can_edit_vault: true,
        can_edit_clients: true,
        can_edit_tasks: true,
        can_edit_services: false,
        can_edit_invoices: false,
        can_edit_documents: true,
        can_manage_workpapers: true,
        can_vouch_reconciliations: false,
        scope_all_team_work: true,
      };
    case "TIER_3_EXECUTION":
      return {
        tier: "TIER_3_EXECUTION",
        show_kpi_cards: true,
        show_workload_chart: false,
        show_deliverable_assignment: false,
        show_review_approvals: false,
        show_workpapers_hub: true,
        show_filings_calendar: true,
        show_reconciliation_hub: false,
        show_training_checklist: false,
        show_team_overview: false,
        show_quick_actions: true,
        show_activity_stream: true,
        can_view_client_contact_details: false,
        can_view_client_fees_billing: false,
        can_assign_deliverables: false,
        can_approve_deliverables: false,
        can_export_reports: false,
        can_access_vault: false,
        can_view_vault: false,
        can_edit_vault: false,
        can_edit_clients: false,
        can_edit_tasks: true,
        can_edit_services: false,
        can_edit_invoices: false,
        can_edit_documents: true,
        can_manage_workpapers: true,
        can_vouch_reconciliations: false,
        scope_all_team_work: false,
      };
    case "TIER_4_TRAINING":
      return {
        tier: "TIER_4_TRAINING",
        show_kpi_cards: true,
        show_workload_chart: false,
        show_deliverable_assignment: false,
        show_review_approvals: false,
        show_workpapers_hub: true,
        show_filings_calendar: false,
        show_reconciliation_hub: true,
        show_training_checklist: true,
        show_team_overview: false,
        show_quick_actions: false,
        show_activity_stream: true,
        can_view_client_contact_details: false,
        can_view_client_fees_billing: false,
        can_assign_deliverables: false,
        can_approve_deliverables: false,
        can_export_reports: false,
        can_access_vault: false,
        can_view_vault: false,
        can_edit_vault: false,
        can_edit_clients: false,
        can_edit_tasks: false,
        can_edit_services: false,
        can_edit_invoices: false,
        can_edit_documents: false,
        can_manage_workpapers: true,
        can_vouch_reconciliations: true,
        scope_all_team_work: false,
      };
  }
}

export function getEffectiveEmployeeTier(user?: Employee | null): DashboardTier {
  if (!user) return "TIER_3_EXECUTION";
  if (user.dashboard_tier) return user.dashboard_tier;
  if (user.dashboard_config?.tier) return user.dashboard_config.tier;
  if (isAdminUser(user)) return "TIER_1_ADMIN";
  const role = user.role_code;
  if (role === "SUPERVISOR" || (role as string) === "MANAGER" || (role as string) === "PARTNER") {
    return "TIER_2_MANAGEMENT";
  }
  if (role === "TRAINEE") {
    return "TIER_4_TRAINING";
  }
  return "TIER_3_EXECUTION";
}

export function getEffectiveDashboardConfig(user?: Employee | null): EmployeeDashboardConfig {
  const tier = getEffectiveEmployeeTier(user);
  const defaults = getDefaultConfigForTier(tier);
  if (!user?.dashboard_config) return defaults;
  return {
    ...defaults,
    ...user.dashboard_config,
    tier,
  };
}

const RESTRICTED_EMPLOYEE_DOC_CATEGORIES = new Set(["Invoice", "Payment Receipt", "Bank"]);

export function isSuperAdmin(user?: Employee | null): boolean {
  if (!user) return false;
  return user.role_code === "SUPER_ADMIN" || isSuperAdminEmail(user.email);
}

export function isAdminUser(user?: Employee | null): boolean {
  if (!user) return false;
  const role = user.role_code;
  return (
    role === "SUPER_ADMIN" ||
    role === "ADMIN" ||
    role === "DIRECTOR" ||
    role === "HEAD" ||
    isSuperAdminEmail(user.email)
  );
}

export function isClientUser(user?: Employee | null): boolean {
  if (!user) return false;
  return user.role_code === "CLIENT";
}

export function isEmployeeRestricted(user?: Employee | null): boolean {
  return !isAdminUser(user) && !isClientUser(user);
}

// Granular Admin-Decided Permissions Helpers
export function canAccessAttendance(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  if (!user) return false;
  const config = getEffectiveDashboardConfig(user);
  return config.can_access_attendance !== false;
}

export function canEmployeeAccessVault(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_view_vault ?? config.can_access_vault);
}

export function canEmployeeEditVault(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_vault);
}

export function canEmployeeEditClients(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_clients);
}

export function canEmployeeViewTasks(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  if (!user) return false;
  const config = getEffectiveDashboardConfig(user);
  return config.can_view_tasks !== false;
}

export function canEmployeeEditTasks(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  if (!canEmployeeViewTasks(user)) return false;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_tasks);
}

export function canEmployeeAccessSidebarSection(
  user: Employee | null | undefined,
  href: string
): boolean {
  if (isAdminUser(user)) return true;
  if (!user) return false;
  const config = getEffectiveDashboardConfig(user);
  if (href === "/recycle-bin") return false;
  if (href === "/tasks") return config.can_view_tasks !== false;
  if (href === "/workflows") return config.can_access_workflows !== false;
  if (href === "/trackers") return config.can_access_trackers !== false;
  if (href === "/documents") return config.can_access_documents !== false;
  if (href === "/attendance") {
    return config.can_access_administration !== false && config.can_access_attendance !== false;
  }
  return true;
}

export function canEmployeeEditServices(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_services);
}

export function canEmployeeEditInvoices(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_invoices);
}

export function canEmployeeEditDocuments(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_edit_documents);
}

export function canEmployeeViewClientContacts(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_view_client_contact_details);
}

export function canEmployeeViewClientFees(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_view_client_fees_billing);
}

export function canEmployeeAssignDeliverables(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_assign_deliverables);
}

export function canEmployeeApproveDeliverables(user?: Employee | null): boolean {
  if (isAdminUser(user)) return true;
  const config = getEffectiveDashboardConfig(user);
  return Boolean(config.can_approve_deliverables);
}

export function isTaskAssignedToEmployee(task: Task, employeeId: string): boolean {
  if (!employeeId) return false;
  if (task.assigned_employee_id === employeeId) return true;
  if (task.assigned_employee_ids && task.assigned_employee_ids.includes(employeeId)) return true;
  if (task.assigned_employees && task.assigned_employees.some((e) => e.id === employeeId)) return true;
  if (task.subtasks && task.subtasks.length > 0) {
    return task.subtasks.some((sub) => isTaskAssignedToEmployee(sub, employeeId));
  }
  return false;
}

export function collectTaskIds(tasks: Task[]): Set<string> {
  const ids = new Set<string>();
  const walk = (list: Task[]) => {
    for (const t of list) {
      ids.add(t.id);
      if (t.subtasks && t.subtasks.length > 0) {
        walk(t.subtasks);
      }
    }
  };
  walk(tasks);
  return ids;
}

export function isProjectAssignedToEmployee(
  project: Project,
  employeeId: string,
  allTasks: Task[]
): boolean {
  if (!employeeId) return false;
  if (project.project_manager_id === employeeId) return true;
  if (allTasks.some((t) => t.project_id === project.id && isTaskAssignedToEmployee(t, employeeId))) {
    return true;
  }
  if ((project.tasks || []).some((t) => isTaskAssignedToEmployee(t, employeeId))) {
    return true;
  }
  return false;
}

export function isClientAssignedToEmployee(
  client: Client,
  employeeId: string,
  projects: Project[] = [],
  allTasks: Task[] = [],
  engagements: ServiceEngagement[] = []
): boolean {
  if (!employeeId) return false;
  if (client.relationship_manager_id === employeeId) return true;
  if (engagements.some((e) => e.client_id === client.id && e.relationship_manager_id === employeeId)) {
    return true;
  }
  if (allTasks.some((t) => t.client_id === client.id && isTaskAssignedToEmployee(t, employeeId))) {
    return true;
  }
  return false;
}

function isWorkflowTemplateSubtaskAssigned(
  sub: WorkflowSubtaskTemplate,
  employeeId: string
): boolean {
  return sub.assigned_employee_id === employeeId;
}

function isWorkflowTemplateTaskAssigned(
  tplTask: WorkflowProjectTaskTemplate,
  employeeId: string
): boolean {
  if (tplTask.assigned_employee_id === employeeId) return true;
  return (tplTask.subtasks || []).some((sub) => isWorkflowTemplateSubtaskAssigned(sub, employeeId));
}

export function isWorkflowAssignedToEmployee(
  workflow: WorkflowTemplate,
  employeeId: string,
  projects: Project[] = [],
  allTasks: Task[] = [],
  engagements: ServiceEngagement[] = []
): boolean {
  if (!employeeId) return false;
  if ((workflow.template_tasks || []).some((tt) => isWorkflowTemplateTaskAssigned(tt, employeeId))) {
    return true;
  }
  if (
    (workflow.milestones || []).some((m) =>
      (m.stages || []).some((s) =>
        (s.sub_stages || []).some((ss) =>
          (ss.tasks || []).some((tt) => isWorkflowTemplateTaskAssigned(tt, employeeId))
        )
      )
    )
  ) {
    return true;
  }

  const wfServiceLower = (workflow.service_name || "").trim().toLowerCase();
  if (
    wfServiceLower &&
    allTasks.some(
      (t) =>
        isTaskAssignedToEmployee(t, employeeId) &&
        (t.service_name || "").trim().toLowerCase() === wfServiceLower
    )
  ) {
    return true;
  }

  return engagements.some((eng) => {
    const matchesUser = eng.relationship_manager_id === employeeId;
    if (!matchesUser) return false;
    if (workflow.service_id && eng.service_id === workflow.service_id) return true;
    return (
      Boolean(wfServiceLower) &&
      (eng.service_name || "").trim().toLowerCase() === wfServiceLower
    );
  });
}

export function isDocumentVisibleToEmployee(
  doc: FileObject,
  employeeId: string,
  assignedClientIds: Set<string>,
  assignedProjectIds: Set<string>,
  assignedTaskIds: Set<string>
): boolean {
  if (!employeeId) return false;
  if (RESTRICTED_EMPLOYEE_DOC_CATEGORIES.has(doc.category)) {
    return doc.uploaded_by === employeeId;
  }
  if (doc.uploaded_by === employeeId) return true;
  if (doc.entity_type === "task") {
    return Boolean(doc.entity_id && assignedTaskIds.has(doc.entity_id));
  }
  if (doc.entity_type === "project") {
    return Boolean(doc.entity_id && assignedProjectIds.has(doc.entity_id));
  }
  if (doc.entity_type === "client") {
    return Boolean(doc.entity_id && assignedClientIds.has(doc.entity_id));
  }
  if (doc.entity_type === "employee") return doc.entity_id === employeeId;
  return false;
}

export async function verifyUserAuthorization(email: string): Promise<{
  authorized: boolean;
  roleCode?: string;
  isClient?: boolean;
  clientId?: string;
  clientPortalEnabled?: boolean;
  reason?: string;
  employeeRecord?: any;
  clientRecord?: any;
}> {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized) {
    return { authorized: false, reason: "No email address provided." };
  }

  // 1. Super Admin is always authorized
  if (isSuperAdminEmail(normalized)) {
    return { authorized: true, roleCode: "SUPER_ADMIN" };
  }

  // Dynamically import client to prevent circular dependencies
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();

  // 2. Query ONLY the employees table for this single email
  try {
    const { data: emp, error: empErr } = await supabase
      .from("employees")
      .select("id, employee_code, first_name, last_name, full_name, email, mobile_number, joining_date, employment_status, is_active, role_code, department_id, designation_id, designation_name")
      .ilike("email", normalized)
      .maybeSingle();

    if (emp && !empErr) {
      if (emp.is_active === false || emp.employment_status === "Terminated") {
        return { authorized: false, reason: "Your employee account has been deactivated. Contact your administrator." };
      }
      return { authorized: true, roleCode: emp.role_code || "EMPLOYEE", employeeRecord: emp };
    }
  } catch (err) {
    console.warn("verifyUserAuthorization employee check error:", err);
  }

  // 2b. Check trial_accounts table for provisioned trial client emails
  try {
    const { data: trialRows, error: trialErr } = await supabase
      .from("trial_accounts")
      .select("*")
      .or(`login_email.ilike.${normalized},contact_email.ilike.${normalized}`)
      .limit(1);

    const trialAcc = Array.isArray(trialRows) && trialRows.length > 0 ? trialRows[0] : null;
    if (trialAcc && !trialErr) {
      if (trialAcc.status === "suspended") {
        return {
          authorized: false,
          reason: "Your trial account has been suspended. Contact your administrator.",
        };
      }
      const nameParts = String(trialAcc.contact_name || "Trial User").trim().split(/\s+/);
      return {
        authorized: true,
        roleCode: "ADMIN",
        employeeRecord: {
          id: trialAcc.employee_id || trialAcc.id,
          employee_code: "TRIAL-01",
          first_name: nameParts[0] || "Trial",
          last_name: nameParts.slice(1).join(" ") || "Admin",
          full_name: trialAcc.contact_name || trialAcc.firm_name,
          email: trialAcc.login_email || normalized,
          mobile_number: trialAcc.contact_phone || "",
          designation_id: "desig-admin",
          designation_name: `${trialAcc.firm_name} (Trial Admin)`,
          joining_date: (trialAcc.created_at || new Date().toISOString()).slice(0, 10),
          employment_status: "Active",
          is_active: true,
          role_code: "ADMIN",
          assigned_projects_count: 0,
          assigned_tasks_count: 0,
          completed_tasks_count: 0,
          created_at: trialAcc.created_at || new Date().toISOString(),
        },
      };
    }
  } catch (err) {
    console.warn("verifyUserAuthorization trial_accounts check error:", err);
  }

  // 3. Query ONLY the client_contacts table for this single email
  try {
    const { data: contacts, error: contactErr } = await supabase
      .from("client_contacts")
      .select("id, contact_person, email, mobile_number, designation, is_primary, client_id, clients(id, client_name, client_code, created_at)")
      .ilike("email", normalized)
      .limit(1);

    const contact = Array.isArray(contacts) && contacts.length > 0 ? contacts[0] : null;

    if (contact && !contactErr && contact.client_id) {
      const { data: portalSettings } = await supabase
        .from("client_portal_settings")
        .select("access_enabled")
        .eq("client_id", contact.client_id)
        .limit(1);

      const portalSetting = Array.isArray(portalSettings) && portalSettings.length > 0 ? portalSettings[0] : null;
      const isEnabled = portalSetting ? Boolean(portalSetting.access_enabled) : false;
      if (!isEnabled) {
        return {
          authorized: false,
          isClient: true,
          clientId: contact.client_id,
          clientPortalEnabled: false,
          reason: "Client Portal access is currently disabled for your organization.",
        };
      }

      return {
        authorized: true,
        isClient: true,
        clientId: contact.client_id,
        clientPortalEnabled: true,
        roleCode: "CLIENT",
        clientRecord: contact,
      };
    }
  } catch (err) {
    console.warn("verifyUserAuthorization client check error:", err);
  }

  return {
    authorized: false,
    reason: `Access Denied: The account "${email}" is not registered with this firm.`,
  };
}
