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
} from "@/types";
import { isSuperAdminEmail } from "@/lib/supabase/client";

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
    user.id === "emp-admin-01" ||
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
  projects: Project[],
  allTasks: Task[],
  engagements: ServiceEngagement[]
): boolean {
  if (!employeeId) return false;
  if (client.relationship_manager_id === employeeId) return true;
  if (engagements.some((e) => e.client_id === client.id && e.relationship_manager_id === employeeId)) {
    return true;
  }
  return projects.some(
    (p) => p.client_id === client.id && isProjectAssignedToEmployee(p, employeeId, allTasks)
  );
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
  projects: Project[],
  allTasks: Task[],
  engagements: ServiceEngagement[]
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
  const assignedProjects = projects.filter((p) =>
    isProjectAssignedToEmployee(p, employeeId, allTasks)
  );

  if (
    wfServiceLower &&
    assignedProjects.some((p) => (p.service_name || "").trim().toLowerCase() === wfServiceLower)
  ) {
    return true;
  }

  const assignedProjectEngIds = new Set(
    assignedProjects.map((p) => p.service_engagement_id).filter(Boolean)
  );

  return engagements.some((eng) => {
    const matchesUser =
      eng.relationship_manager_id === employeeId || assignedProjectEngIds.has(eng.id);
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

  // 3. Query ONLY the client_contacts table for this single email
  try {
    const { data: contact, error: contactErr } = await supabase
      .from("client_contacts")
      .select("id, contact_person, email, mobile_number, designation, is_primary, client_id, clients(id, client_name, client_code, created_at)")
      .ilike("email", normalized)
      .maybeSingle();

    if (contact && !contactErr && contact.client_id) {
      const { data: portalSetting } = await supabase
        .from("client_portal_settings")
        .select("is_enabled")
        .eq("client_id", contact.client_id)
        .maybeSingle();

      const isEnabled = portalSetting ? portalSetting.is_enabled : false;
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
