import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { SplashScreen } from "@/components/ui/splash-screen";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isSuperAdmin } from "@/lib/access";
import { createClient } from "@/lib/supabase/client";

import LoginPage from "@/pages/login/page";
import AuthCallbackPage from "@/pages/auth/callback/page";
import DashboardPage from "@/pages/dashboard/page";
import EmployeeDashboardPage from "@/pages/employee/dashboard/page";
import EmployeeTasksPage from "@/pages/employee/tasks/page";
import EmployeeProjectsPage from "@/pages/employee/projects/page";
import EmployeeClientsPage from "@/pages/employee/clients/page";
import EmployeeSelfProfilePage from "@/pages/employee/profile/page";
import NewClientPage from "@/pages/clients/new/page";
import Client360ProfilePage from "@/pages/clients/[id]/page";
import Audit360Page from "@/pages/audit360/page";
import AdministrationPage from "@/pages/administration/page";
import ProjectsPage from "@/pages/projects/page";
import ProjectDetailPage from "@/pages/projects/[id]/page";
import FinancePage from "@/pages/finance/page";
import NewEmployeePage from "@/pages/employees/new/page";
import EmployeeProfilePage from "@/pages/employees/[id]/page";
import AttendancePage from "@/pages/attendance/page";
import DocumentsPage from "@/pages/documents/page";
import WhatsAppPage from "@/pages/whatsapp/page";
import VaultPage from "@/pages/vault/page";
import ReportsPage from "@/pages/reports/page";
import SettingsPage from "@/pages/settings/page";
import NotificationsPage from "@/pages/notifications/page";

function isAllowedForEmployee(pathname: string, currentUserId?: string): boolean {
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/auth/callback" ||
    pathname === "/dashboard" ||
    pathname === "/my-tasks" ||
    pathname === "/my-projects" ||
    pathname === "/my-clients" ||
    pathname === "/my-profile" ||
    pathname === "/notifications" ||
    pathname === "/settings" ||
    pathname === "/audit360" ||
    pathname.startsWith("/audit360") ||
    pathname === "/services" ||
    pathname === "/tasks" ||
    pathname === "/attendance" ||
    pathname === "/documents" ||
    pathname === "/recycle-bin" ||
    pathname === "/whatsapp" ||
    pathname === "/vault"
  ) {
    return true;
  }
  if (pathname === "/clients" || (pathname.startsWith("/clients/") && pathname !== "/clients/new")) {
    return true;
  }
  if (pathname === "/projects" || (pathname.startsWith("/projects/") && pathname !== "/projects/new")) {
    return true;
  }
  if (currentUserId && pathname === `/employees/${currentUserId}`) {
    return true;
  }
  return false;
}

function RoleBasedDashboard() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);
  const currentUser = pmsStore.getCurrentUser();
  return isEmployeeRestricted(currentUser) ? <EmployeeDashboardPage /> : <DashboardPage />;
}

function RoleBasedProjects() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);
  const currentUser = pmsStore.getCurrentUser();
  return isEmployeeRestricted(currentUser) ? <EmployeeProjectsPage /> : <ProjectsPage />;
}

function RoleBasedEmployeeProfile() {
  const { id } = useParams();
  const currentUser = pmsStore.getCurrentUser();
  if (isEmployeeRestricted(currentUser)) {
    if (id === currentUser?.id) {
      return <EmployeeSelfProfilePage />;
    }
    return <Navigate to="/my-profile" replace />;
  }
  return <EmployeeProfilePage />;
}

function hasOAuthCallbackParams(search: string, hash: string): boolean {
  return (
    search.includes("code=") ||
    search.includes("error=") ||
    hash.includes("access_token=") ||
    hash.includes("error=")
  );
}

function EmployeeRouteGuard({ children }: { children: React.ReactNode }) {
  const { pathname, search, hash } = useLocation();
  const [, setTick] = useState(0);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  // During splash screen OR while waiting for auth & database prerequisites,
  // hold route evaluation completely. NEVER flash /login while waiting for auth!
  if (pmsStore.isSplashActive() || !pmsStore.isReady()) {
    return null;
  }

  const isAuthRoute =
    pathname === "/login" ||
    pathname.startsWith("/auth") ||
    (pathname === "/" && hasOAuthCallbackParams(search, hash));
  const isAuthenticated = pmsStore.isAuthenticated();

  if (!isAuthenticated && !isAuthRoute) {
    return <Navigate to="/dashboard" replace />;
  }

  const currentUser = pmsStore.getCurrentUser();

  if (isAuthenticated && pathname === "/login") {
    if (isSuperAdmin(currentUser)) {
      return <Navigate to="/administration?tab=admins" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  if (
    isAuthenticated &&
    isEmployeeRestricted(currentUser) &&
    !isAllowedForEmployee(pathname, currentUser?.id)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  if (
    isAuthenticated &&
    pathname.startsWith("/admins") &&
    !isSuperAdmin(currentUser)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function SupabaseAuthListener() {
  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function initAuthAndData() {
      try {
        // 1. Fetch current auth session from Supabase
        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) {
          console.warn("Supabase auth session fetch warning:", sessionErr);
        }

        const email = sessionData?.session?.user?.email;

        // 2. Fetch authoritative database state from Supabase
        await pmsStore.loadAllFromSupabase();

        // 3. If session user exists, authenticate them in pmsStore; otherwise bypass login for now
        if (email) {
          const fullName =
            (sessionData.session?.user?.user_metadata?.full_name as string | undefined) ||
            (sessionData.session?.user?.user_metadata?.name as string | undefined);
          pmsStore.signInWithEmail(email, fullName);
        } else {
          pmsStore.signInWithEmail("admin@auditone.local", "Admin");
        }
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        if (active) {
          pmsStore.setAuthResolved(true);
        }
      }
    }

    void initAuthAndData();

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && session?.user?.email) {
        await pmsStore.loadAllFromSupabase();
        const fullName =
          (session.user.user_metadata?.full_name as string | undefined) ||
          (session.user.user_metadata?.name as string | undefined);
        pmsStore.signInWithEmail(session.user.email, fullName);
        pmsStore.setAuthResolved(true);
      } else if (event === "SIGNED_OUT") {
        pmsStore.signOut();
        pmsStore.setAuthResolved(true);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return null;
}

function RootRedirect() {
  const { search, hash } = useLocation();
  const [, setTick] = useState(0);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  // Hold redirection until splash screen is done AND app prerequisites (Auth API & DB) are ready!
  if (pmsStore.isSplashActive() || !pmsStore.isReady()) {
    return null;
  }

  if (hasOAuthCallbackParams(search, hash)) {
    return <AuthCallbackPage />;
  }
  if (pmsStore.isAuthenticated()) {
    if (isSuperAdmin(pmsStore.getCurrentUser())) {
      return <Navigate to="/administration?tab=admins" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  const [splashMounted, setSplashMounted] = useState(true);
  const [, setTick] = useState(0);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const handleSplashComplete = () => {
    pmsStore.setSplashActive(false);
    setTimeout(() => {
      setSplashMounted(false);
    }, 750);
  };

  const isAppReady = pmsStore.isReady();

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      {splashMounted && (
        <SplashScreen
          isReady={isAppReady}
          onComplete={handleSplashComplete}
        />
      )}
      <SupabaseAuthListener />
      <AppShell>
        <EmployeeRouteGuard>
          <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/dashboard" element={<RoleBasedDashboard />} />

          {/* Dedicated Employee Workspace Routes */}
          <Route path="/my-tasks" element={<EmployeeTasksPage />} />
          <Route path="/my-projects" element={<EmployeeProjectsPage />} />
          <Route path="/my-clients" element={<EmployeeClientsPage />} />
          <Route path="/my-profile" element={<EmployeeSelfProfilePage />} />

          <Route path="/audit360" element={<Audit360Page />} />
          <Route path="/clients" element={<Navigate to="/audit360?tab=clients" replace />} />
          <Route path="/clients/new" element={<NewClientPage />} />
          <Route path="/clients/:id" element={<Client360ProfilePage />} />

          <Route path="/services" element={<Navigate to="/audit360?tab=services" replace />} />

          <Route path="/projects" element={<RoleBasedProjects />} />
          <Route path="/projects/new" element={<Navigate to="/audit360?tab=clients" replace />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />

          <Route path="/tasks" element={<Navigate to="/audit360?tab=tasks" replace />} />
          <Route path="/workflows" element={<Navigate to="/dashboard" replace />} />
          <Route path="/workflows/*" element={<Navigate to="/dashboard" replace />} />
          <Route path="/finance" element={<FinancePage />} />

          <Route path="/invoices" element={<Navigate to="/finance" replace />} />
          <Route path="/invoices/new" element={<Navigate to="/finance" replace />} />
          <Route path="/invoices/:id" element={<Navigate to="/finance" replace />} />

          <Route path="/administration" element={<AdministrationPage />} />
          <Route path="/employees" element={<Navigate to="/administration?tab=employees" replace />} />
          <Route path="/employees/new" element={<NewEmployeePage />} />
          <Route path="/employees/:id" element={<RoleBasedEmployeeProfile />} />
          <Route path="/admins" element={<Navigate to="/administration?tab=admins" replace />} />
          <Route path="/attendance" element={<AttendancePage />} />

          <Route path="/teams" element={<Navigate to="/administration?tab=employees" replace />} />
          <Route path="/vault" element={<VaultPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/recycle-bin" element={<Navigate to="/documents?tab=recycle-bin" replace />} />
          <Route path="/whatsapp" element={<WhatsAppPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </EmployeeRouteGuard>
      </AppShell>
    </BrowserRouter>
  );
}

