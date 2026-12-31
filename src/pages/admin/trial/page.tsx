import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Lock,
  Unlock,
  Clock,
  Users,
  Plus,
  Search,
  Copy,
  CheckCircle2,
  Ban,
  Sparkles,
  Trash2,
  Calendar,
  Building2,
  Mail,
  Phone,
  Sliders,
  RefreshCw,
  ArrowUpRight,
  KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ManagementScreenNav } from "@/components/management/management-screen-nav";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdmin } from "@/lib/access";
import {
  DEFAULT_LOCKED_FEATURES,
  TRIAL_FEATURE_CATALOG,
  getTrialDaysRemaining,
} from "@/lib/subscription";
import {
  TrialAccountStatus,
  TrialClientAccount,
  TrialFeatureKey,
  TrialFeatureLocks,
} from "@/types";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

function addDaysToIso(days: number, baseIso?: string): string {
  const base = baseIso ? new Date(baseIso).getTime() : Date.now();
  const validBase = Number.isNaN(base) ? Date.now() : Math.max(base, Date.now());
  return new Date(validBase + days * 24 * 60 * 60 * 1000).toISOString();
}

export default function AdminTrialManagementPage() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);

  const currentUser = pmsStore.getCurrentUser();
  const canManage = isSuperAdmin(currentUser);

  const storeSettings = pmsStore.getTrialSettings();
  const trialAccounts = pmsStore.getTrialAccounts();
  const upgradeRequests = pmsStore.getUpgradeRequests();
  const pendingUpgradeRequests = upgradeRequests.filter(
    (r) => r.status === "pending"
  );

  // Draft state for Instance Trial Settings
  const [isTrialEnabled, setIsTrialEnabled] = useState(storeSettings.is_trial_enabled);
  const [planName, setPlanName] = useState(storeSettings.plan_name);
  const [firmName, setFirmName] = useState(storeSettings.firm_name || "");
  const [contactEmail, setContactEmail] = useState(storeSettings.contact_email);
  const [contactPhone, setContactPhone] = useState(storeSettings.contact_phone || "");
  const [expiresAtDate, setExpiresAtDate] = useState(
    (storeSettings.trial_expires_at || "").slice(0, 10)
  );
  const [lockedFeatures, setLockedFeatures] = useState<TrialFeatureLocks>({
    ...DEFAULT_LOCKED_FEATURES,
    ...storeSettings.locked_features,
  });
  const [maxClients, setMaxClients] = useState<string>(
    String(storeSettings.max_clients ?? 10)
  );
  const [maxEmployees, setMaxEmployees] = useState<string>(
    String(storeSettings.max_employees ?? 5)
  );
  const [maxTasks, setMaxTasks] = useState<string>(
    String(storeSettings.max_tasks ?? 25)
  );
  const [syncToAccounts, setSyncToAccounts] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync draft when store hydrates
  useEffect(() => {
    setIsTrialEnabled(storeSettings.is_trial_enabled);
    setPlanName(storeSettings.plan_name);
    setFirmName(storeSettings.firm_name || "");
    setContactEmail(storeSettings.contact_email);
    setContactPhone(storeSettings.contact_phone || "");
    setExpiresAtDate((storeSettings.trial_expires_at || "").slice(0, 10));
    setLockedFeatures({
      ...DEFAULT_LOCKED_FEATURES,
      ...storeSettings.locked_features,
    });
    setMaxClients(String(storeSettings.max_clients ?? 0));
    setMaxEmployees(String(storeSettings.max_employees ?? 0));
    setMaxTasks(String(storeSettings.max_tasks ?? 0));
  }, [storeSettings]);

  // Client Trial Accounts state
  const [activeTab, setActiveTab] = useState<"instance" | "accounts" | "requests">("instance");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TrialAccountStatus>("ALL");
  const [isProvisionOpen, setIsProvisionOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TrialClientAccount | null>(null);

  // Provision / Edit form state
  const [accFirmName, setAccFirmName] = useState("");
  const [accContactName, setAccContactName] = useState("");
  const [accContactEmail, setAccContactEmail] = useState("");
  const [accContactPhone, setAccContactPhone] = useState("");
  const [accLoginEmail, setAccLoginEmail] = useState("");
  const [accDurationDays, setAccDurationDays] = useState("14");
  const [accMaxClients, setAccMaxClients] = useState("10");
  const [accMaxEmployees, setAccMaxEmployees] = useState("5");
  const [accMaxTasks, setAccMaxTasks] = useState("25");
  const [accLocks, setAccLocks] = useState<TrialFeatureLocks>({
    ...DEFAULT_LOCKED_FEATURES,
  });
  const [accNotes, setAccNotes] = useState("");
  const [accCreateLogin, setAccCreateLogin] = useState(true);
  const [savingAccount, setSavingAccount] = useState(false);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trialAccounts.filter((acc) => {
      if (statusFilter !== "ALL" && acc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        acc.firm_name.toLowerCase().includes(q) ||
        acc.contact_name.toLowerCase().includes(q) ||
        acc.contact_email.toLowerCase().includes(q) ||
        acc.login_email.toLowerCase().includes(q)
      );
    });
  }, [trialAccounts, search, statusFilter]);

  if (!canManage) {
    return (
      <div className="max-w-2xl mx-auto py-16">
        <Card className="rounded-[24px] border-[1.5px] border-rose-200 bg-rose-50/40">
          <CardContent className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-[#111827]">
              Super Admin Access Required
            </h2>
            <p className="text-xs text-[#6b7280] max-w-md mx-auto">
              Trial &amp; License Management is restricted exclusively to the Super Admin so trial clients and practice admins cannot unlock Pro modules themselves.
            </p>
            <Link to="/dashboard">
              <Button
                size="sm"
                className="mt-2 rounded-2xl bg-neutral-900 hover:bg-black text-white font-bold"
              >
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const lockedCount = Object.values(lockedFeatures).filter(Boolean).length;
  const daysRemaining = getTrialDaysRemaining(
    expiresAtDate ? new Date(`${expiresAtDate}T23:59:59`).toISOString() : storeSettings.trial_expires_at
  );
  const activeAccountsCount = trialAccounts.filter((a) => a.status === "active").length;
  const convertedCount = trialAccounts.filter((a) => a.status === "converted").length;

  const parseLimit = (val: string): number | null => {
    const n = Number.parseInt(val, 10);
    if (Number.isNaN(n) || n <= 0) return null;
    return n;
  };

  const handleSaveInstanceSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const expIso = expiresAtDate
        ? new Date(`${expiresAtDate}T23:59:59`).toISOString()
        : storeSettings.trial_expires_at;

      const finalFirm = firmName.trim() || "Trial Practice";
      const finalEmail = contactEmail.trim() || "support@auditone.com";
      const parsedClients = parseLimit(maxClients);
      const parsedEmployees = parseLimit(maxEmployees);
      const parsedTasks = parseLimit(maxTasks);

      await pmsStore.updateTrialSettings({
        is_trial_enabled: isTrialEnabled,
        plan_name: planName.trim() || "Free Trial Version",
        firm_name: finalFirm,
        contact_email: finalEmail,
        contact_phone: contactPhone.trim(),
        trial_expires_at: expIso,
        locked_features: lockedFeatures,
        max_clients: parsedClients,
        max_employees: parsedEmployees,
        max_tasks: parsedTasks,
      });

      if (syncToAccounts && finalEmail && finalEmail.toLowerCase() !== "support@auditone.com") {
        const existingAcc = pmsStore
          .getTrialAccounts()
          .find(
            (a) => a.login_email.trim().toLowerCase() === finalEmail.toLowerCase()
          );
        await pmsStore.upsertTrialAccount({
          id: existingAcc?.id,
          firm_name: finalFirm,
          contact_name: existingAcc?.contact_name || finalFirm,
          contact_email: finalEmail,
          contact_phone: contactPhone.trim() || existingAcc?.contact_phone,
          login_email: finalEmail.toLowerCase(),
          employee_id: existingAcc?.employee_id,
          status: isTrialEnabled
            ? new Date(expIso).getTime() <= Date.now()
              ? "expired"
              : "active"
            : "converted",
          trial_started_at:
            existingAcc?.trial_started_at || storeSettings.trial_started_at,
          trial_expires_at: expIso,
          locked_features: lockedFeatures,
          max_clients: parsedClients,
          max_employees: parsedEmployees,
          max_tasks: parsedTasks,
          notes: existingAcc?.notes || "Synced from Instance Trial Settings",
        });
      }
      toast.success("Trial configuration & feature locks saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save trial settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleQuickExpiry = (days: number) => {
    const target =
      days <= 0
        ? new Date(Date.now() - 24 * 60 * 60 * 1000)
        : new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    setExpiresAtDate(target.toISOString().slice(0, 10));
  };

  const openProvisionModal = () => {
    setEditingAccount(null);
    setAccFirmName("");
    setAccContactName("");
    setAccContactEmail("");
    setAccContactPhone("");
    setAccLoginEmail("");
    setAccDurationDays("14");
    setAccMaxClients("10");
    setAccMaxEmployees("5");
    setAccMaxTasks("25");
    setAccLocks({ ...DEFAULT_LOCKED_FEATURES });
    setAccNotes("");
    setAccCreateLogin(true);
    setIsProvisionOpen(true);
  };

  const openEditAccountModal = (acc: TrialClientAccount) => {
    setEditingAccount(acc);
    setAccFirmName(acc.firm_name);
    setAccContactName(acc.contact_name);
    setAccContactEmail(acc.contact_email);
    setAccContactPhone(acc.contact_phone || "");
    setAccLoginEmail(acc.login_email);
    setAccDurationDays(String(Math.max(1, getTrialDaysRemaining(acc.trial_expires_at) || 14)));
    setAccMaxClients(String(acc.max_clients ?? 0));
    setAccMaxEmployees(String(acc.max_employees ?? 0));
    setAccMaxTasks(String(acc.max_tasks ?? 0));
    setAccLocks({ ...DEFAULT_LOCKED_FEATURES, ...acc.locked_features });
    setAccNotes(acc.notes || "");
    setAccCreateLogin(false);
    setIsProvisionOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accFirmName.trim() || !accContactName.trim() || !accLoginEmail.trim()) {
      toast.error("Firm Name, Contact Name, and Login Email are required.");
      return;
    }

    setSavingAccount(true);
    try {
      const days = Math.max(1, Number.parseInt(accDurationDays, 10) || 14);
      let linkedEmployeeId = editingAccount?.employee_id;

      // Optionally provision a practice Admin user in Employees so the trial client can sign in
      if (!editingAccount && accCreateLogin) {
        const existingEmp = pmsStore
          .getEmployees()
          .find(
            (emp) =>
              emp.email.trim().toLowerCase() === accLoginEmail.trim().toLowerCase()
          );

        if (existingEmp) {
          linkedEmployeeId = existingEmp.id;
        } else {
          const nameParts = accContactName.trim().split(/\s+/);
          const firstName = nameParts[0] || "Trial";
          const lastName = nameParts.slice(1).join(" ") || "Admin";
          try {
            const createdEmp = await pmsStore.addEmployee({
              first_name: firstName,
              last_name: lastName,
              full_name: accContactName.trim(),
              email: accLoginEmail.trim().toLowerCase(),
              mobile_number: accContactPhone.trim() || "+91 90000 00000",
              designation_id: "desig-admin",
              designation_name: `${accFirmName.trim()} (Trial Admin)`,
              joining_date: new Date().toISOString().slice(0, 10),
              employment_status: "Active",
              is_active: true,
              role_code: "ADMIN",
              assigned_projects_count: 0,
              assigned_tasks_count: 0,
              completed_tasks_count: 0,
            });
            linkedEmployeeId = createdEmp.id;
          } catch (empErr: any) {
            console.warn("Auto-create employee for trial login skipped:", empErr);
            toast.warning(
              empErr?.message ||
                "Trial account saved, but auto-creating the employee login failed."
            );
          }
        }
      }

      const expiresAt = editingAccount
        ? editingAccount.trial_expires_at
        : addDaysToIso(days);

      await pmsStore.upsertTrialAccount({
        id: editingAccount?.id,
        firm_name: accFirmName.trim(),
        contact_name: accContactName.trim(),
        contact_email: (accContactEmail || accLoginEmail).trim(),
        contact_phone: accContactPhone.trim() || undefined,
        login_email: accLoginEmail.trim().toLowerCase(),
        employee_id: linkedEmployeeId,
        status: editingAccount?.status || "active",
        trial_started_at: editingAccount?.trial_started_at || new Date().toISOString(),
        trial_expires_at: expiresAt,
        locked_features: accLocks,
        max_clients: parseLimit(accMaxClients),
        max_employees: parseLimit(accMaxEmployees),
        max_tasks: parseLimit(accMaxTasks),
        notes: accNotes.trim() || undefined,
      });

      toast.success(
        editingAccount
          ? `Updated trial account for ${accFirmName.trim()}`
          : `Trial account provisioned for ${accFirmName.trim()}!`
      );
      setIsProvisionOpen(false);
      setActiveTab("accounts");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save trial account.");
    } finally {
      setSavingAccount(false);
    }
  };

  const handleExtendAccount = async (acc: TrialClientAccount, days: number) => {
    const nextExpires = addDaysToIso(days, acc.trial_expires_at);
    await pmsStore.upsertTrialAccount({
      ...acc,
      status: "active",
      trial_expires_at: nextExpires,
    });
    toast.success(`Extended ${acc.firm_name} trial by +${days} days.`);
  };

  const handleUpdateAccountStatus = async (
    acc: TrialClientAccount,
    status: TrialAccountStatus
  ) => {
    await pmsStore.upsertTrialAccount({
      ...acc,
      status,
    });
    toast.success(`${acc.firm_name} marked as ${status.toUpperCase()}.`);
  };

  const handleCopyInvite = (acc: TrialClientAccount) => {
    const loginUrl = `${window.location.origin}/login`;
    const daysLeft = getTrialDaysRemaining(acc.trial_expires_at);
    const lockedNames = TRIAL_FEATURE_CATALOG.filter(
      (f) => acc.locked_features?.[f.key]
    )
      .map((f) => f.label)
      .join(", ");

    const msg = [
      `AuditOne Free Trial Access — ${acc.firm_name}`,
      `Login URL: ${loginUrl}`,
      `Login Email: ${acc.login_email}`,
      `Trial Expires: ${formatDate(acc.trial_expires_at)} (${daysLeft} days remaining)`,
      `Limits: ${acc.max_clients ?? "Unlimited"} Clients / ${acc.max_employees ?? "Unlimited"} Staff / ${acc.max_tasks ?? "Unlimited"} Tasks`,
      `Locked Pro Modules: ${lockedNames || "None"}`,
    ].join("\n");

    navigator.clipboard.writeText(msg);
    toast.success("Trial invite details copied to clipboard!");
  };

  return (
    <div className="space-y-6 pb-10">
      <ManagementScreenNav />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
              Trial &amp; License Management
            </h1>
            <Badge className="bg-[#1E1E56] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              Super Admin
            </Badge>
          </div>
          <p className="text-xs text-[#6b7280] mt-1">
            Control which modules are locked in the Free Trial version, set usage caps, and provision or extend client trial accounts.
          </p>
        </div>

        <Button
          type="button"
          onClick={openProvisionModal}
          className="h-10 px-4 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-2 shadow-xs cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[#2DD4BF]" />
          <span>Give Trial to Client</span>
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl border-[#E5E6F0] shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider">
                Instance Mode
              </p>
              <p className="text-lg font-extrabold text-[#111827] mt-1">
                {isTrialEnabled ? "Trial Active" : "Pro Unlocked"}
              </p>
            </div>
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                isTrialEnabled
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {isTrialEnabled ? (
                <Lock className="h-5 w-5" />
              ) : (
                <Unlock className="h-5 w-5" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#E5E6F0] shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider">
                Locked Modules
              </p>
              <p className="text-lg font-extrabold text-[#111827] mt-1">
                {lockedCount} / {TRIAL_FEATURE_CATALOG.length} Locked
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#5575D9]/15 text-[#5575D9] flex items-center justify-center">
              <Sliders className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#E5E6F0] shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider">
                Trial Countdown
              </p>
              <p className="text-lg font-extrabold text-[#111827] mt-1">
                {daysRemaining} {daysRemaining === 1 ? "Day" : "Days"} Left
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#16A6A1]/15 text-[#16A6A1] flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[#E5E6F0] shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider">
                Client Trials
              </p>
              <p className="text-lg font-extrabold text-[#111827] mt-1">
                {activeAccountsCount} Active · {convertedCount} Pro
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-[#1E1E56]/10 text-[#1E1E56] flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "instance" | "accounts" | "requests")}
        className="space-y-5"
      >
        <TabsList className="bg-slate-100 p-1 rounded-2xl border border-slate-200 h-auto">
          <TabsTrigger
            value="instance"
            className="rounded-xl text-xs font-bold px-4 py-2 text-slate-700 hover:text-slate-900 data-[state=active]:bg-indigo-950 data-[state=active]:text-white cursor-pointer"
          >
            Instance Trial &amp; Feature Locks
          </TabsTrigger>
          <TabsTrigger
            value="accounts"
            className="rounded-xl text-xs font-bold px-4 py-2 text-slate-700 hover:text-slate-900 data-[state=active]:bg-indigo-950 data-[state=active]:text-white cursor-pointer"
          >
            Client Trial Accounts ({trialAccounts.length})
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="rounded-xl text-xs font-bold px-4 py-2 text-slate-700 hover:text-slate-900 data-[state=active]:bg-indigo-950 data-[state=active]:text-white cursor-pointer inline-flex items-center gap-2"
          >
            <span>Pro Upgrade Requests</span>
            {pendingUpgradeRequests.length > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 text-[#111827] px-1.5 text-[10px] font-black">
                {pendingUpgradeRequests.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: INSTANCE TRIAL & FEATURE LOCKS */}
        <TabsContent value="instance">
          <form onSubmit={handleSaveInstanceSettings} className="space-y-6">
            <Card className="rounded-2xl border-[#E5E6F0]">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-extrabold text-[#111827]">
                      Global Trial Mode &amp; Expiry
                    </CardTitle>
                    <CardDescription className="text-xs">
                      When enabled, non-Super Admin users are restricted by the feature locks and record limits below.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl">
                    <span className="text-xs font-bold text-[#252538]">
                      Trial Mode {isTrialEnabled ? "ON" : "OFF"}
                    </span>
                    <Switch
                      checked={isTrialEnabled}
                      onCheckedChange={setIsTrialEnabled}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Plan / Edition Label</Label>
                  <Input
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="Free Trial Version"
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Trial Client / Firm Name</Label>
                  <Input
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    placeholder="ABC & Associates"
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Upgrade Support Email</Label>
                  <Input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="support@auditone.com"
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Support Phone (Optional)</Label>
                  <Input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="rounded-xl h-9 text-xs"
                  />
                </div>

                <div className="md:col-span-2 lg:col-span-4 pt-2 border-t border-slate-100 flex flex-wrap items-end gap-3">
                  <div className="space-y-1.5 min-w-[200px]">
                    <Label className="text-xs font-bold">Trial Expiry Date</Label>
                    <Input
                      type="date"
                      value={expiresAtDate}
                      onChange={(e) => setExpiresAtDate(e.target.value)}
                      className="rounded-xl h-9 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickExpiry(7)}
                      className="rounded-xl text-xs font-bold"
                    >
                      +7 Days
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickExpiry(14)}
                      className="rounded-xl text-xs font-bold"
                    >
                      +14 Days
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickExpiry(30)}
                      className="rounded-xl text-xs font-bold"
                    >
                      +30 Days
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickExpiry(0)}
                      className="rounded-xl text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      Expire Now
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Per-Module Feature Locks */}
            <Card className="rounded-2xl border-[#E5E6F0]">
              <CardHeader className="pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-extrabold text-[#111827]">
                      Blocked Pages &amp; Feature Locks
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Toggle ON to block a module with the AuditOne Pro lockdown screen during Trial Mode.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLockedFeatures({ ...DEFAULT_LOCKED_FEATURES })}
                      className="rounded-xl text-xs font-bold"
                    >
                      Reset to Default 6
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setLockedFeatures(
                          Object.fromEntries(
                            TRIAL_FEATURE_CATALOG.map((f) => [f.key, false])
                          ) as TrialFeatureLocks
                        )
                      }
                      className="rounded-xl text-xs font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    >
                      Unlock All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setLockedFeatures(
                          Object.fromEntries(
                            TRIAL_FEATURE_CATALOG.map((f) => [f.key, true])
                          ) as TrialFeatureLocks
                        )
                      }
                      className="rounded-xl text-xs font-bold text-amber-700 border-amber-200 hover:bg-amber-50"
                    >
                      Lock All
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {TRIAL_FEATURE_CATALOG.map((feat) => {
                  const isLocked = Boolean(lockedFeatures[feat.key]);
                  return (
                    <div
                      key={feat.key}
                      className={`rounded-xl border p-3.5 transition-all ${
                        isLocked
                          ? "border-amber-200 bg-amber-50/40"
                          : "border-emerald-200 bg-emerald-50/30"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-[#111827]">
                            {feat.label}
                          </div>
                          <div className="text-[10px] font-mono text-[#6b7280] mt-0.5">
                            {feat.route}
                          </div>
                        </div>
                        <Switch
                          checked={isLocked}
                          onCheckedChange={(checked) =>
                            setLockedFeatures((prev) => ({
                              ...prev,
                              [feat.key]: checked,
                            }))
                          }
                        />
                      </div>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {isLocked ? (
                          <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold">
                            <Lock className="h-2.5 w-2.5 mr-1" />
                            Locked in Trial
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                            <Unlock className="h-2.5 w-2.5 mr-1" />
                            Accessible
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Configurable Record Limits */}
            <Card className="rounded-2xl border-[#E5E6F0]">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-extrabold text-[#111827]">
                  Trial Record &amp; Usage Limits
                </CardTitle>
                <CardDescription className="text-xs">
                  Set maximum records allowed in Trial Mode (enter 0 for unlimited).
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Max Clients (Current: {pmsStore.getClients().length})
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={maxClients}
                    onChange={(e) => setMaxClients(e.target.value)}
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Max Employees (Current: {pmsStore.getEmployees().length})
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={maxEmployees}
                    onChange={(e) => setMaxEmployees(e.target.value)}
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    Max Tasks (Current:{" "}
                    {
                      pmsStore
                        .getTasks()
                        .filter((t) => !t.workflow_id && t.category_id !== "cat-workflow")
                        .length
                    }
                    )
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={maxTasks}
                    onChange={(e) => setMaxTasks(e.target.value)}
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#252538] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToAccounts}
                  onChange={(e) => setSyncToAccounts(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#1E1E56]"
                />
                <span>Also add/update this firm in Client Trial Accounts</span>
              </label>

              <Button
                type="submit"
                disabled={savingSettings}
                className="h-10 px-6 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-2 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" />
                <span>{savingSettings ? "Saving..." : "Save Trial Settings"}</span>
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* TAB 2: CLIENT TRIAL ACCOUNTS */}
        <TabsContent value="accounts" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search firm, contact, or login email..."
                className="pl-9 rounded-xl h-9 text-xs bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "active", "expired", "suspended", "converted"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                      statusFilter === st
                        ? "bg-[#272769] text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {st === "ALL" ? "All" : st}
                  </button>
                )
              )}
            </div>
          </div>

          {filteredAccounts.length === 0 ? (
            <Card className="rounded-2xl border-dashed border-2 border-slate-200 bg-white">
              <CardContent className="p-10 text-center space-y-3">
                <Building2 className="h-10 w-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-extrabold text-[#111827]">
                  No Client Trial Accounts Yet
                </h3>
                <p className="text-xs text-[#6b7280] max-w-md mx-auto">
                  Click &ldquo;Give Trial to Client&rdquo; to provision a trial workspace login with custom expiry dates, locked modules, and record limits.
                </p>
                <Button
                  type="button"
                  onClick={openProvisionModal}
                  size="sm"
                  className="rounded-xl bg-[#1E1E56] text-white text-xs font-bold gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Provision First Trial Client</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredAccounts.map((acc) => {
                const daysLeft = getTrialDaysRemaining(acc.trial_expires_at);
                const accLockedCount = Object.values(acc.locked_features || {}).filter(
                  Boolean
                ).length;

                return (
                  <Card
                    key={acc.id}
                    className="rounded-2xl border-[#E5E6F0] bg-white shadow-2xs"
                  >
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-[#111827]">
                              {acc.firm_name}
                            </h3>
                            <Badge
                              className={`text-[10px] font-bold uppercase ${
                                acc.status === "converted"
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                  : acc.status === "suspended" || acc.status === "expired"
                                  ? "bg-rose-100 text-rose-800 border-rose-200"
                                  : "bg-amber-100 text-amber-800 border-amber-200"
                              }`}
                            >
                              {acc.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#6b7280] mt-0.5">
                            Contact: <strong className="text-[#252538]">{acc.contact_name}</strong> ({acc.login_email})
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyInvite(acc)}
                          className="rounded-xl text-[11px] font-bold gap-1 shrink-0"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy Invite</span>
                        </Button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">
                            Expires
                          </span>
                          <span className="font-bold text-[#111827]">
                            {acc.status === "converted"
                              ? "Never (Pro)"
                              : `${daysLeft}d left`}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">
                            Locked Modules
                          </span>
                          <span className="font-bold text-[#111827]">
                            {acc.status === "converted"
                              ? "0 Locked"
                              : `${accLockedCount} Locked`}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">
                            Limits (C/E/T)
                          </span>
                          <span className="font-bold text-[#111827]">
                            {acc.max_clients ?? "∞"} / {acc.max_employees ?? "∞"} /{" "}
                            {acc.max_tasks ?? "∞"}
                          </span>
                        </div>
                      </div>

                      {acc.notes && (
                        <p className="text-[11px] text-[#6b7280] italic">
                          {acc.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleExtendAccount(acc, 7)}
                          className="rounded-xl text-[11px] font-bold"
                        >
                          +7d Extend
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditAccountModal(acc)}
                          className="rounded-xl text-[11px] font-bold"
                        >
                          Edit Locks
                        </Button>
                        {acc.status !== "converted" && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              handleUpdateAccountStatus(acc, "converted")
                            }
                            className="rounded-xl bg-[#16A6A1] hover:bg-[#13908B] text-white text-[11px] font-bold gap-1"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>Upgrade to Pro</span>
                          </Button>
                        )}
                        {acc.status === "active" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleUpdateAccountStatus(acc, "suspended")
                            }
                            className="rounded-xl text-[11px] font-bold text-rose-600 border-rose-200 hover:bg-rose-50"
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleUpdateAccountStatus(acc, "active")
                            }
                            className="rounded-xl text-[11px] font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Reactivate
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => pmsStore.deleteTrialAccount(acc.id)}
                          className="ml-auto rounded-xl text-[11px] font-bold text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: PRO UPGRADE REQUESTS */}
        <TabsContent value="requests" className="space-y-4">
          {upgradeRequests.length === 0 ? (
            <Card className="rounded-2xl border-dashed border-2 border-slate-200 bg-white">
              <CardContent className="p-10 text-center space-y-2">
                <Sparkles className="h-10 w-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-extrabold text-[#111827]">
                  No Pro Upgrade Requests Yet
                </h3>
                <p className="text-xs text-[#6b7280] max-w-md mx-auto">
                  When a trial client clicks &ldquo;Buy AuditOne Pro&rdquo; on any locked module or banner, their request will appear here immediately.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {upgradeRequests.map((req) => (
                <Card
                  key={req.id}
                  className={`rounded-2xl bg-white shadow-2xs ${
                    req.status === "pending"
                      ? "border-amber-300 bg-amber-50/20"
                      : "border-[#E5E6F0]"
                  }`}
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-extrabold text-[#111827]">
                            {req.firm_name}
                          </h3>
                          <Badge
                            className={`text-[10px] font-bold uppercase ${
                              req.status === "approved"
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : req.status === "dismissed"
                                ? "bg-slate-100 text-slate-600 border-slate-200"
                                : "bg-amber-100 text-amber-800 border-amber-200"
                            }`}
                          >
                            {req.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#6b7280] mt-0.5">
                          <strong className="text-[#252538]">{req.requester_name}</strong> ({req.requester_email})
                          {req.requester_phone ? ` • ${req.requester_phone}` : ""}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        {formatDate(req.created_at)}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-xs text-[#252538]">
                      Clicked <strong>Buy AuditOne Pro</strong> from:{" "}
                      <Badge variant="outline" className="ml-1 text-[10px] font-bold uppercase">
                        {req.requested_feature || "general"}
                      </Badge>
                    </div>

                    {req.status === "pending" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                        <Button
                          type="button"
                          size="sm"
                          onClick={async () => {
                            const matched = trialAccounts.find(
                              (a) =>
                                a.id === req.trial_account_id ||
                                a.login_email.trim().toLowerCase() ===
                                  req.requester_email.trim().toLowerCase()
                            );
                            if (matched) {
                              await pmsStore.upsertTrialAccount({
                                ...matched,
                                status: "converted",
                              });
                            }
                            await pmsStore.updateUpgradeRequestStatus(
                              req.id,
                              "approved"
                            );
                            toast.success(
                              `${req.firm_name} upgraded to AuditOne Pro!`
                            );
                          }}
                          className="rounded-xl bg-[#16A6A1] hover:bg-[#13908B] text-white text-[11px] font-bold gap-1 cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Approve &amp; Upgrade to Pro</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            pmsStore.updateUpgradeRequestStatus(
                              req.id,
                              "dismissed"
                            )
                          }
                          className="rounded-xl text-[11px] font-bold text-slate-600 cursor-pointer"
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Provision / Edit Trial Client Modal */}
      <Dialog open={isProvisionOpen} onOpenChange={setIsProvisionOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold text-[#111827]">
              {editingAccount
                ? `Edit Trial Account — ${editingAccount.firm_name}`
                : "Give Free Trial to Client"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure the client&apos;s trial duration, locked Pro modules, and record limits.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAccount} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Client Firm Name *</Label>
                <Input
                  required
                  value={accFirmName}
                  onChange={(e) => setAccFirmName(e.target.value)}
                  placeholder="Sharma & Co. Chartered Accountants"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Contact Person *</Label>
                <Input
                  required
                  value={accContactName}
                  onChange={(e) => setAccContactName(e.target.value)}
                  placeholder="CA Rahul Sharma"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Login Email *</Label>
                <Input
                  required
                  type="email"
                  value={accLoginEmail}
                  onChange={(e) => setAccLoginEmail(e.target.value)}
                  placeholder="rahul@sharmaca.in"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Contact Phone</Label>
                <Input
                  value={accContactPhone}
                  onChange={(e) => setAccContactPhone(e.target.value)}
                  placeholder="+91 98111 22334"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              {!editingAccount && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Trial Duration (Days)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={accDurationDays}
                    onChange={(e) => setAccDurationDays(e.target.value)}
                    className="rounded-xl h-9 text-xs"
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label className="text-xs font-bold">Contact Email</Label>
                <Input
                  type="email"
                  value={accContactEmail}
                  onChange={(e) => setAccContactEmail(e.target.value)}
                  placeholder="Same as login email if blank"
                  className="rounded-xl h-9 text-xs"
                />
              </div>
            </div>

            {!editingAccount && (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-bold text-[#111827]">
                    Auto-Create Staff/Admin Record for Login
                  </div>
                  <div className="text-[11px] text-[#6b7280]">
                    Adds this email as an active Admin in Employees so they can sign in immediately.
                  </div>
                </div>
                <Switch
                  checked={accCreateLogin}
                  onCheckedChange={setAccCreateLogin}
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Max Clients</Label>
                <Input
                  type="number"
                  min={0}
                  value={accMaxClients}
                  onChange={(e) => setAccMaxClients(e.target.value)}
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Max Employees</Label>
                <Input
                  type="number"
                  min={0}
                  value={accMaxEmployees}
                  onChange={(e) => setAccMaxEmployees(e.target.value)}
                  className="rounded-xl h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Max Tasks</Label>
                <Input
                  type="number"
                  min={0}
                  value={accMaxTasks}
                  onChange={(e) => setAccMaxTasks(e.target.value)}
                  className="rounded-xl h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-bold">
                  Locked Modules for This Client (All Pages)
                </Label>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAccLocks({ ...DEFAULT_LOCKED_FEATURES })}
                    className="h-7 px-2.5 rounded-lg text-[11px] font-bold"
                  >
                    Default 6
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAccLocks(
                        Object.fromEntries(
                          TRIAL_FEATURE_CATALOG.map((f) => [f.key, false])
                        ) as TrialFeatureLocks
                      )
                    }
                    className="h-7 px-2.5 rounded-lg text-[11px] font-bold text-emerald-700 border-emerald-200"
                  >
                    Unlock All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAccLocks(
                        Object.fromEntries(
                          TRIAL_FEATURE_CATALOG.map((f) => [f.key, true])
                        ) as TrialFeatureLocks
                      )
                    }
                    className="h-7 px-2.5 rounded-lg text-[11px] font-bold text-amber-700 border-amber-200"
                  >
                    Lock All
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TRIAL_FEATURE_CATALOG.map((feat) => (
                  <div
                    key={feat.key}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-2.5 py-2"
                  >
                    <span className="text-[11px] font-bold text-[#252538] truncate">
                      {feat.label}
                    </span>
                    <Switch
                      checked={Boolean(accLocks[feat.key])}
                      onCheckedChange={(checked) =>
                        setAccLocks((prev) => ({ ...prev, [feat.key]: checked }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Internal Notes</Label>
              <Textarea
                value={accNotes}
                onChange={(e) => setAccNotes(e.target.value)}
                placeholder="Demo notes, pricing quoted, follow-up date..."
                className="rounded-xl text-xs min-h-[64px]"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsProvisionOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingAccount}
                className="rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>
                  {savingAccount
                    ? "Saving..."
                    : editingAccount
                    ? "Save Changes"
                    : "Provision Trial Client"}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
