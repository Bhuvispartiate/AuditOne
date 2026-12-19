export type ClientPortalModuleKey =
  | "details"
  | "work_status"
  | "invoicing"
  | "reports"
  | "notifications";

export type ClientPortalModuleLevel = "hidden" | "view" | "interact";

export type ClientPortalModulesConfig = Record<
  ClientPortalModuleKey,
  ClientPortalModuleLevel
>;

export interface ClientPortalModuleMeta {
  key: ClientPortalModuleKey;
  label: string;
  href: string;
  description: string;
  supportsInteract: boolean;
  defaultLevel: ClientPortalModuleLevel;
}

export const CLIENT_PORTAL_MODULES: ClientPortalModuleMeta[] = [
  {
    key: "details",
    label: "Details",
    href: "/client/details",
    description: "Company profile, contract dates, and uploaded documents",
    supportsInteract: true,
    defaultLevel: "view",
  },
  {
    key: "work_status",
    label: "Work Status",
    href: "/client/tasks",
    description: "Active deliverables, progress %, milestones, and activity log",
    supportsInteract: false,
    defaultLevel: "view",
  },
  {
    key: "invoicing",
    label: "Invoicing",
    href: "/client/invoices",
    description: "Invoices raised, due dates, payment history, and PDF downloads",
    supportsInteract: true,
    defaultLevel: "view",
  },
  {
    key: "reports",
    label: "Reports",
    href: "/client/reports",
    description: "Weekly/monthly reports, billing trend chart, and PDF/Excel exports",
    supportsInteract: false,
    defaultLevel: "view",
  },
  {
    key: "notifications",
    label: "Notifications",
    href: "/client/notifications",
    description: "Alerts, messages, unread counts, and notification preferences",
    supportsInteract: true,
    defaultLevel: "interact",
  },
];

export const DEFAULT_PORTAL_MODULES: ClientPortalModulesConfig = {
  details: "view",
  work_status: "view",
  invoicing: "view",
  reports: "view",
  notifications: "interact",
};

const STORAGE_PREFIX = "pms_client_portal_modules_v1_";

export function getClientPortalModules(clientId: string): ClientPortalModulesConfig {
  if (typeof window === "undefined" || !clientId) {
    return { ...DEFAULT_PORTAL_MODULES };
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${clientId}`);
    if (!raw) return { ...DEFAULT_PORTAL_MODULES };
    const parsed = JSON.parse(raw) as Partial<ClientPortalModulesConfig>;
    return {
      details: parsed.details ?? DEFAULT_PORTAL_MODULES.details,
      work_status: parsed.work_status ?? DEFAULT_PORTAL_MODULES.work_status,
      invoicing: parsed.invoicing ?? DEFAULT_PORTAL_MODULES.invoicing,
      reports: parsed.reports ?? DEFAULT_PORTAL_MODULES.reports,
      notifications: parsed.notifications ?? DEFAULT_PORTAL_MODULES.notifications,
    };
  } catch {
    return { ...DEFAULT_PORTAL_MODULES };
  }
}

export function setClientPortalModules(
  clientId: string,
  config: ClientPortalModulesConfig
): ClientPortalModulesConfig {
  if (typeof window !== "undefined" && clientId) {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${clientId}`, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }
  return config;
}

export function countEnabledPortalModules(config: ClientPortalModulesConfig): number {
  return Object.values(config).filter((level) => level !== "hidden").length;
}
