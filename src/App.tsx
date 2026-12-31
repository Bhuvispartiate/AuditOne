import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isSuperAdmin, isClientUser, verifyUserAuthorization } from "@/lib/access";
import { createClient } from "@/lib/supabase/client";
import { SplashRevealProvider } from "@/context/SplashRevealContext";

import LoginPage from "@/pages/login/page";
import AuthCallbackPage from "@/pages/auth/callback/page";
import DashboardPage from "@/pages/dashboard/page";
import ClientsPage from "@/pages/clients/page";
import NewClientPage from "@/pages/clients/new/page";
import ClientDirectoryPage from "@/pages/clients/directory/page";
import Client360ProfilePage from "@/pages/clients/[id]/page";
import ServicesPage from "@/pages/services/page";
import TasksPage from "@/pages/tasks/page";
import WorkflowsPage from "@/pages/workflows/page";
import WorkflowKanbanPage from "@/pages/workflows/[id]/page";
import FinancePage from "@/pages/finance/page";
import InvoicesPage from "@/pages/invoices/page";
import SingleInvoicePage from "@/pages/invoices/single/page";
import BulkInvoicePage from "@/pages/invoices/bulk/page";
import RecurringInvoicePage from "@/pages/invoices/recurring/page";
import InvoiceApprovalPage from "@/pages/invoices/approval/page";
import ReceiptsPage from "@/pages/receipts/page";
import AccountsReceivablePage from "@/pages/accounts-receivable/page";
import NewInvoicePage from "@/pages/invoices/new/page";
import InvoiceDetailsPage from "@/pages/invoices/[id]/page";
import EmployeesPage from "@/pages/employees/page";
import NewEmployeePage from "@/pages/employees/new/page";
import EmployeeProfilePage from "@/pages/employees/[id]/page";
import AttendancePage from "@/pages/attendance/page";
import DocumentsPage from "@/pages/documents/page";
import VaultPage from "@/pages/vault/page";
import NotificationsPage from "@/pages/notifications/page";
import ReportsPage from "@/pages/reports/page";
import SettingsPage from "@/pages/settings/page";
import AdminsPage from "@/pages/admins/page";
import TrackersPage from "@/pages/trackers/page";

// Admin Client Portal Module Pages
import AdminClientDirectoryPage from "@/pages/admin/client-directory/page";
import AdminClientConfigPage from "@/pages/admin/client-directory/[clientId]/page";
import AdminTrialManagementPage from "@/pages/admin/trial/page";

// Client Portal Pages
import { ClientDashboardPage } from "@/pages/client/dashboard/page";
import { ClientDetailsPage } from "@/pages/client/details/page";
import { ClientTasksPage } from "@/pages/client/tasks/page";
import { ClientInvoicesPage } from "@/pages/client/invoices/page";
import { ClientInvoiceDetailPage } from "@/pages/client/invoices/[id]/page";
import ClientReportsPage from "@/pages/client/reports/page";
import ClientNotificationsPage from "@/pages/client/notifications/page";

function isAllowedForEmployee(pathname: string): boolean {
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/auth/callback" ||
    pathname === "/dashboard" ||
    pathname === "/tasks" ||
    pathname === "/attendance" ||
    pathname === "/documents" ||
    pathname === "/recycle-bin" ||
    pathname === "/vault" ||
    pathname === "/trackers" ||
    pathname === "/tracker" ||
    pathname.startsWith("/trackers/")
  ) {
    return true;
  }
  if (pathname === "/workflows" || pathname.startsWith("/workflows/")) {
    return true;
  }
  return false;
}

function hasOAuthCallbackParams(search: string, hash: string): boolean {
  return (
    search.includes("code=") ||
    search.includes("error=") ||
    hash.includes("access_token=") ||
    hash.includes("error=")
  );
}

function EmployeeRouteGuard({
  children,
  isInitializing,
}: {
  children: React.ReactNode;
  isInitializing: boolean;
}) {
  const { pathname, search, hash } = useLocation();
  const [, setTick] = useState(0);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  if (isInitializing) {
    return null;
  }

  const isAuthRoute =
    pathname === "/login" ||
    pathname.startsWith("/auth") ||
    (pathname === "/" && hasOAuthCallbackParams(search, hash));
  const isAuthenticated = pmsStore.isAuthenticated();

  if (!isAuthenticated && !isAuthRoute) {
    return <Navigate to="/login" replace />;
  }

  const currentUser = pmsStore.getCurrentUser();

  if (isAuthenticated && pathname === "/login") {
    if (isClientUser(currentUser)) {
      return <Navigate to="/client/dashboard" replace />;
    }
    if (isSuperAdmin(currentUser)) {
      return <Navigate to="/admin/trial" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  // Super Admin only accesses Trial Manager & Administrators
  if (
    isAuthenticated &&
    isSuperAdmin(currentUser) &&
    pathname !== "/admin/trial" &&
    !pathname.startsWith("/admin/trial/") &&
    !pathname.startsWith("/admins")
  ) {
    return <Navigate to="/admin/trial" replace />;
  }

  // Client role enforcement
  if (isAuthenticated && isClientUser(currentUser)) {
    if (currentUser?.client_id && !pmsStore.isClientPortalAccessEnabled(currentUser.client_id)) {
      pmsStore.signOut();
      return <Navigate to="/login" replace />;
    }
    if (pathname !== "/client" && !pathname.startsWith("/client/")) {
      return <Navigate to="/client/dashboard" replace />;
    }
  }

  // Non-client trying to access client portal routes
  if (isAuthenticated && !isClientUser(currentUser) && (pathname === "/client" || pathname.startsWith("/client/"))) {
    return <Navigate to={isEmployeeRestricted(currentUser) ? "/dashboard" : "/admin/client-directory"} replace />;
  }

  if (isAuthenticated && isEmployeeRestricted(currentUser) && !isAllowedForEmployee(pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isAuthenticated && pathname.startsWith("/admins") && !isSuperAdmin(currentUser)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function SupabaseAuthListener({ onAuthInitialized }: { onAuthInitialized: () => void }) {
  useEffect(() => {
    const supabase = createClient();

    // 1. Initial check: synchronize with Supabase Auth session if present & authorized
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      if (session?.user?.email) {
        const authCheck = await verifyUserAuthorization(session.user.email);
        if (authCheck.authorized) {
          const fullName =
            (session.user.user_metadata?.full_name as string | undefined) ||
            (session.user.user_metadata?.name as string | undefined);
          pmsStore.signInWithEmail(session.user.email, fullName, authCheck.employeeRecord, authCheck.clientRecord);
          await pmsStore.loadAllFromSupabase(true);
        } else {
          // Block unauthorized email: wipe session immediately, do NOT load data
          await supabase.auth.signOut().catch(() => { });
          pmsStore.signOut();
        }
      }
    }).catch(() => { }).finally(() => {
      onAuthInitialized();
    });

    // 2. Auth state changes
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && session?.user?.email) {
        const authCheck = await verifyUserAuthorization(session.user.email);
        if (authCheck.authorized) {
          const fullName =
            (session.user.user_metadata?.full_name as string | undefined) ||
            (session.user.user_metadata?.name as string | undefined);
          pmsStore.signInWithEmail(session.user.email, fullName, authCheck.employeeRecord, authCheck.clientRecord);
          await pmsStore.loadAllFromSupabase(true);
        } else {
          await supabase.auth.signOut().catch(() => { });
          pmsStore.signOut();
        }
      } else if (event === "SIGNED_OUT") {
        pmsStore.signOut();
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  return null;
}

function RootRedirect() {
  const { search, hash } = useLocation();
  if (hasOAuthCallbackParams(search, hash)) {
    return <AuthCallbackPage />;
  }
  if (pmsStore.isAuthenticated()) {
    const user = pmsStore.getCurrentUser();
    if (isClientUser(user)) {
      return <Navigate to="/client/dashboard" replace />;
    }
    if (isSuperAdmin(user)) {
      return <Navigate to="/admin/trial" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return <Navigate to="/login" replace />;
}

export default function App() {
  const [authInitialized, setAuthInitialized] = useState(false);
  const [storeLoaded, setStoreLoaded] = useState(() => pmsStore.isLoaded());
  const [splashSettled, setSplashSettled] = useState(false);

  useEffect(() => {
    return pmsStore.subscribe(() => {
      setStoreLoaded(pmsStore.isLoaded());
    });
  }, []);

  const isInitializing = !authInitialized || (!storeLoaded && pmsStore.isAuthenticated());

  useEffect(() => {
    if (isInitializing || splashSettled) return;

    const splashEl = document.getElementById("splash");
    const rootEl = document.getElementById("root");
    if (!splashEl) {
      rootEl?.classList.add("app-revealed");
      setSplashSettled(true);
      return;
    }

    const start = (window as unknown as { __NEXUS_SPLASH_START__?: number }).__NEXUS_SPLASH_START__ || Date.now();
    const minRemaining = 0;

    const timers: number[] = [];
    const mainTimer = window.setTimeout(() => {
      const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-splash-logo-target="true"]'));
      const visibleTarget = targets.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      const logoMark = document.getElementById("splash-logo-mark");

      if (visibleTarget && logoMark) {
        const targetRect = visibleTarget.getBoundingClientRect();
        const svgRect = logoMark.getBoundingClientRect();
        const dx = targetRect.left + targetRect.width / 2 - (svgRect.left + svgRect.width / 2);
        const dy = targetRect.top + targetRect.height / 2 - (svgRect.top + svgRect.height / 2);
        const scale = svgRect.width > 0 ? targetRect.width / svgRect.width : 1;

        visibleTarget.style.opacity = "0";
        logoMark.classList.add("splash-logo-flying");
        splashEl.classList.add("splash-morphing");

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            logoMark.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
          });
        });

        timers.push(
          window.setTimeout(() => {
            visibleTarget.style.opacity = "1";
            splashEl.classList.add("splash-reveal-bg");
            rootEl?.classList.add("app-revealed");
            setSplashSettled(true);
            window.setTimeout(() => {
              splashEl.remove();
            }, 480);
          }, 1000)
        );
      } else {
        rootEl?.classList.add("app-revealed");
        splashEl.classList.add("splash-hide");
        setSplashSettled(true);
        timers.push(
          window.setTimeout(() => {
            splashEl.remove();
          }, 480)
        );
      }
    }, minRemaining);

    return () => {
      window.clearTimeout(mainTimer);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [isInitializing, splashSettled]);

  return (
    <BrowserRouter>
      <SupabaseAuthListener onAuthInitialized={() => setAuthInitialized(true)} />
      <SplashRevealProvider revealed={splashSettled}>
        {authInitialized && (
          <AppShell>
            <EmployeeRouteGuard isInitializing={isInitializing}>
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />

                {/* Admin Client Management & Directory */}
                <Route path="/clients" element={<ClientsPage />} />
                <Route path="/clients/new" element={<NewClientPage />} />
                <Route path="/clients/directory" element={<AdminClientDirectoryPage />} />
                <Route path="/clients/:id" element={<Client360ProfilePage />} />

                {/* Admin Client Portal Configuration Routes */}
                <Route path="/admin/client-directory" element={<AdminClientDirectoryPage />} />
                <Route path="/admin/client-directory/:clientId" element={<AdminClientConfigPage />} />
                <Route path="/admin/trial" element={<AdminTrialManagementPage />} />

                {/* Client Portal Dedicated Routes */}
                <Route path="/client/dashboard" element={<ClientDashboardPage />} />
                <Route path="/client/details" element={<ClientDetailsPage />} />
                <Route path="/client/tasks" element={<ClientTasksPage />} />
                <Route path="/client/invoices" element={<ClientInvoicesPage />} />
                <Route path="/client/invoices/:id" element={<ClientInvoiceDetailPage />} />
                <Route path="/client/reports" element={<ClientReportsPage />} />
                <Route path="/client/notifications" element={<ClientNotificationsPage />} />

                <Route path="/services" element={<ServicesPage />} />

                <Route path="/projects" element={<Navigate to="/tasks" replace />} />
                <Route path="/projects/*" element={<Navigate to="/tasks" replace />} />

                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/workflows" element={<WorkflowsPage />} />
                <Route path="/workflows/:id" element={<WorkflowKanbanPage />} />

                {/* Billing Hub Module */}
                <Route path="/finance" element={<FinancePage />} />
                <Route path="/invoices" element={<InvoicesPage />} />
                <Route path="/invoices/single" element={<SingleInvoicePage />} />
                <Route path="/invoices/bulk" element={<BulkInvoicePage />} />
                <Route path="/invoices/recurring" element={<RecurringInvoicePage />} />
                <Route path="/invoices/approval" element={<InvoiceApprovalPage />} />
                <Route path="/receipts" element={<ReceiptsPage />} />
                <Route path="/accounts-receivable" element={<AccountsReceivablePage />} />

                {/* Individual Invoice Printable & Editor Routes */}
                <Route path="/invoices/sales-register" element={<InvoicesPage />} />
                <Route path="/invoices/new" element={<NewInvoicePage />} />
                <Route path="/invoices/:id" element={<InvoiceDetailsPage />} />

                <Route path="/management" element={<EmployeesPage />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/employees/new" element={<NewEmployeePage />} />
                <Route path="/employees/:id" element={<EmployeeProfilePage />} />
                <Route path="/admins" element={<AdminsPage />} />
                <Route path="/attendance" element={<AttendancePage />} />

                <Route path="/teams" element={<Navigate to="/employees" replace />} />
                <Route path="/vault" element={<VaultPage />} />
                <Route path="/trackers" element={<TrackersPage />} />
                <Route path="/tracker" element={<Navigate to="/trackers" replace />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/recycle-bin" element={<DocumentsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />

                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </EmployeeRouteGuard>
          </AppShell>
        )}
      </SplashRevealProvider>
    </BrowserRouter>
  );
}

