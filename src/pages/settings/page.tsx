import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Lock,
  Save,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
  ListChecks,
  Briefcase,
  Search,
  CheckCircle2,
  Edit2,
  Tag,
  Percent,
  Layers,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import { isAdminUser } from "@/lib/access";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TaskStatusColor, Service } from "@/types";
import { getStyleForColor, TASK_STATUS_COLOR_OPTIONS } from "@/lib/task-status-styles";
import { toast } from "sonner";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomCheckbox } from "@/components/ui/custom-checkbox";
import NotificationsPage from "@/pages/notifications/page";
import { Link } from "react-router-dom";
import { User, ShieldCheck } from "lucide-react";

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab = tabParam === "statuses" ? "statuses" : "firm";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);

  const currentUser = pmsStore.getCurrentUser();
  const isAdmin = isAdminUser(currentUser);
  const taskStatuses = pmsStore.getTaskStatuses();
  const services = pmsStore.getServices();

  // Status customization state
  const [newStatusLabel, setNewStatusLabel] = useState("");
  const [newStatusColor, setNewStatusColor] = useState<TaskStatusColor>("slate");
  const [newStatusCompleted, setNewStatusCompleted] = useState(false);

  const [editingStatusId, setEditingStatusId] = useState<string | null>(null);
  const [editLabelDraft, setEditLabelDraft] = useState("");
  const [editColorDraft, setEditColorDraft] = useState<TaskStatusColor>("slate");
  const [editCompletedDraft, setEditCompletedDraft] = useState(false);

  // Firm Profile Settings
  const [firmName, setFirmName] = useState(() => pmsStore.getFirmName());
  const [firmGstin, setFirmGstin] = useState("06AABFP1234F1Z9");

  // Services Catalog State
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("ALL");
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  // Service Form State
  const [serviceCode, setServiceCode] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [defaultFee, setDefaultFee] = useState(10000);
  const [defaultGstRate, setDefaultGstRate] = useState(18);
  const [billingType, setBillingType] = useState<"One-time" | "Recurring">("Recurring");
  const [serviceStatus, setServiceStatus] = useState<"Active" | "Inactive">("Active");

  const openCreateServiceModal = () => {
    setEditingService(null);
    setServiceCode("");
    setServiceName("");
    setServiceDescription("");
    setDefaultFee(10000);
    setDefaultGstRate(18);
    setBillingType("Recurring");
    setServiceStatus("Active");
    setIsServiceModalOpen(true);
  };

  const openEditServiceModal = (srv: Service) => {
    setEditingService(srv);
    setServiceCode(srv.service_code);
    setServiceName(srv.service_name);
    setServiceDescription(srv.description || "");
    setDefaultFee(srv.default_fee);
    setDefaultGstRate(srv.default_gst_rate);
    setBillingType(srv.billing_type);
    setServiceStatus(srv.status);
    setIsServiceModalOpen(true);
  };

  const filteredServices = services.filter((s) => {
    const matchesSearch =
      s.service_name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      s.service_code.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(serviceSearch.toLowerCase());

    const matchesType = serviceTypeFilter === "ALL" || s.billing_type === serviceTypeFilter;
    return matchesSearch && matchesType;
  });

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceCode.trim() || !serviceName.trim()) {
      toast.error("Please provide both Service Code and Service Name.");
      return;
    }

    try {
      if (editingService) {
        await pmsStore.updateService(editingService.id, {
          service_code: serviceCode.toUpperCase(),
          service_name: serviceName,
          description: serviceDescription,
          default_fee: Number(defaultFee),
          default_gst_rate: Number(defaultGstRate),
          billing_type: billingType,
          status: serviceStatus,
        });
        toast.success(`Service "${serviceName}" updated in database.`);
      } else {
        await pmsStore.addService({
          service_code: serviceCode.toUpperCase(),
          service_name: serviceName,
          description: serviceDescription,
          default_fee: Number(defaultFee),
          default_gst_rate: Number(defaultGstRate),
          billing_type: billingType,
          status: serviceStatus,
        });
        toast.success(`Service "${serviceName}" added to catalog.`);
      }

      setIsServiceModalOpen(false);
      setEditingService(null);
      setServiceCode("");
      setServiceName("");
      setServiceDescription("");
    } catch (err: any) {
      toast.error(`Database error: ${err?.message || "Failed to save service."}`);
    }
  };

  const handleSaveFirmSettings = (e: React.FormEvent) => {
    e.preventDefault();
    pmsStore.setFirmName(firmName);
    toast.success("Organization profile saved successfully.");
  };

  const handleAddStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error("Only Admin can customize task statuses.");
      return;
    }
    try {
      const created = await pmsStore.addTaskStatusConfig({
        label: newStatusLabel,
        color: newStatusColor,
        isCompleted: newStatusCompleted,
      });
      if (!created) {
        toast.error("Enter a unique status name.");
        return;
      }
      setNewStatusLabel("");
      setNewStatusColor("slate");
      setNewStatusCompleted(false);
      toast.success(`Added status "${created.label}".`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to add status to database.");
    }
  };

  const startEditingStatus = (statusId: string, label: string, color: TaskStatusColor, isCompleted?: boolean) => {
    setEditingStatusId(statusId);
    setEditLabelDraft(label);
    setEditColorDraft(color);
    setEditCompletedDraft(Boolean(isCompleted));
  };

  const handleSaveEditStatus = async (statusId: string) => {
    if (!isAdmin) return;
    try {
      const updated = await pmsStore.updateTaskStatusConfig(statusId, {
        label: editLabelDraft,
        color: editColorDraft,
        isCompleted: editCompletedDraft,
      });
      if (!updated) {
        toast.error("Status name must be non-empty and unique.");
        return;
      }
      setEditingStatusId(null);
      toast.success(`Updated status "${updated.label}".`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status in database.");
    }
  };

  if (!isAdmin) {
    return (
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
              Workspace Preferences &amp; Alerts
            </h1>
            <p className="text-xs sm:text-sm text-[#55557A] mt-1">
              Review your firm membership, access level, and personal task notifications.
            </p>
          </div>
          <Link to="/my-profile">
            <Button
              size="sm"
              className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-2xl gap-1.5 font-bold text-xs cursor-pointer"
            >
              <User className="h-4 w-4" />
              <span>Open My Profile</span>
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="shadow-xs rounded-[24px] border border-[#E6E4F0] bg-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Practice Organization
                </span>
                <span className="text-base font-extrabold text-[#1E1E4F] block truncate">
                  {firmName}
                </span>
                <span className="text-xs text-[#55557A] block mt-0.5">
                  Joined {currentUser?.joining_date ? formatDate(currentUser.joining_date) : "Active"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xs rounded-[24px] border border-[#E6E4F0] bg-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#E6F8F7] text-[#0F766E] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Assigned Role &amp; Workspace Scope
                </span>
                <span className="text-base font-extrabold text-[#1E1E4F] block truncate">
                  {currentUser?.designation_name || currentUser?.role_code || "Staff Member"}
                </span>
                <span className="text-xs text-[#55557A] block mt-0.5">
                  Scoped to assigned clients, projects, tasks &amp; authorized vault logins
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <NotificationsPage />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
          Organization Settings &amp; Firm Master
        </h1>
        <p className="text-xs sm:text-sm text-[#55557A] mt-1">
          Configure firm statutory details, professional service offerings, and task lifecycle statuses.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val);
          setSearchParams({ tab: val });
        }}
        className="w-full"
      >
        <TabsList className="bg-white border border-[#E6E4F0] p-1 rounded-2xl mb-4 shadow-xs flex-wrap h-auto">
          <TabsTrigger
            value="firm"
            className="rounded-xl font-bold text-xs data-[state=active]:bg-[#1E1E56] data-[state=active]:text-white cursor-pointer"
          >
            Firm Master Setting
          </TabsTrigger>
          <TabsTrigger
            value="statuses"
            className="rounded-xl font-bold text-xs data-[state=active]:bg-[#1E1E56] data-[state=active]:text-white cursor-pointer"
          >
            Task Statuses
          </TabsTrigger>
        </TabsList>

        {/* 1. TASK STATUS CUSTOMIZATION (ADMIN ONLY EDIT) */}
        <TabsContent value="statuses" className="space-y-6">
          <Card className="shadow-xs rounded-[24px] border-[1.5px] border-[#E6E4F0] bg-white">
            <CardHeader className="pb-3 border-b border-[#E6E4F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-[#1E1E56]" />
                  <CardTitle className="text-base font-extrabold text-[#1E1E4F]">
                    Customizable Task &amp; Kanban Statuses
                  </CardTitle>
                  <Badge variant="secondary" className="rounded-full text-[10px]">
                    {taskStatuses.length} Statuses
                  </Badge>
                </div>
                <CardDescription className="text-xs mt-1 text-[#55557A]">
                  Add, rename, reorder, recolor, or remove statuses. Changes apply immediately to Kanban board headings and all task dropdowns.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  pmsStore.resetTaskStatusesToDefault();
                  toast.success("Restored default PMS task statuses.");
                }}
                className="h-8 rounded-xl text-xs font-bold gap-1.5 border-[#E6E4F0] text-[#55557A] hover:bg-[#F6F5FB]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset to Defaults
              </Button>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Existing Statuses List */}
              <div className="space-y-2.5">
                {taskStatuses.map((st, idx) => {
                  const style = getStyleForColor(st.color);
                  const isEditing = editingStatusId === st.id;
                  const isFirst = idx === 0;
                  const isLast = idx === taskStatuses.length - 1;

                  return (
                    <div
                      key={st.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl border border-[#E6E4F0] bg-white hover:border-[#1E1E56]/40 transition-colors"
                    >
                      {isEditing ? (
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                          <Input
                            value={editLabelDraft}
                            onChange={(e) => setEditLabelDraft(e.target.value)}
                            className="sm:col-span-5 h-8 text-xs font-semibold rounded-xl"
                            placeholder="Status Name"
                          />
                          <CustomDropdown
                            value={editColorDraft}
                            onChange={(val) => setEditColorDraft(val as TaskStatusColor)}
                            options={TASK_STATUS_COLOR_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                            }))}
                            triggerClassName="sm:col-span-3 h-8 rounded-xl border-[#E6E4F0] text-xs font-semibold"
                          />
                          <label className="sm:col-span-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                            <CustomCheckbox
                              checked={editCompletedDraft}
                              onCheckedChange={(checked) => setEditCompletedDraft(Boolean(checked))}
                            />
                            <span>Completed</span>
                          </label>
                          <div className="sm:col-span-2 flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSaveEditStatus(st.id)}
                              className="h-8 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1"
                            >
                              <Check className="h-3.5 w-3.5" /> Save
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingStatusId(null)}
                              className="h-8 px-2 rounded-xl text-xs text-slate-500 hover:bg-slate-100"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold text-slate-400 w-5">
                              {idx + 1}.
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${style.pillClass}`}
                            >
                              <span className={`h-2 w-2 rounded-full ${style.dotClass}`} />
                              {st.label}
                            </span>
                            {st.isCompleted && (
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold rounded-full">
                                Closes Task
                              </Badge>
                            )}
                          </div>

                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isFirst}
                                onClick={() => pmsStore.moveTaskStatusConfig(st.id, "up")}
                                className="h-7 w-7 p-0 rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-30"
                                title="Move up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isLast}
                                onClick={() => pmsStore.moveTaskStatusConfig(st.id, "down")}
                                className="h-7 w-7 p-0 rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-30"
                                title="Move down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => startEditingStatus(st.id, st.label, st.color, st.isCompleted)}
                                className="h-7 px-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 gap-1"
                              >
                                <Pencil className="h-3 w-3" /> Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  if (taskStatuses.length <= 2) {
                                    toast.error("At least 2 statuses are required.");
                                    return;
                                  }
                                  if (!window.confirm(`Delete status "${st.label}"?`)) return;
                                  const ok = await pmsStore.deleteTaskStatusConfig(st.id);
                                  if (ok) toast.success(`Deleted status "${st.label}".`);
                                }}
                                className="h-7 px-2 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Custom Status (Admin Only) */}
              {isAdmin && (
                <form
                  onSubmit={handleAddStatus}
                  className="rounded-2xl border border-dashed border-[#E6E4F0] bg-[#F6F5FB] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      New Status Name
                    </label>
                    <Input
                      placeholder="e.g. Client Approval, QC Review, On Hold..."
                      value={newStatusLabel}
                      onChange={(e) => setNewStatusLabel(e.target.value)}
                      className="h-9 rounded-xl border-[#E6E4F0] bg-white text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Column Color
                    </label>
                    <CustomDropdown
                      value={newStatusColor}
                      onChange={(val) => setNewStatusColor(val as TaskStatusColor)}
                      options={TASK_STATUS_COLOR_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                      }))}
                      triggerClassName="w-full h-9 rounded-xl border-[#E6E4F0] text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center h-9">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <CustomCheckbox
                        checked={newStatusCompleted}
                        onCheckedChange={(checked) => setNewStatusCompleted(Boolean(checked))}
                      />
                      <span>Completed</span>
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <Button
                      type="submit"
                      size="sm"
                      className="w-full h-9 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Status
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. FIRM MASTER SETTING: Profile & Services Catalog */}
        <TabsContent value="firm" className="space-y-6">
          {/* Organization Profile & Statutory Details */}
          <Card className="shadow-xs rounded-[24px] border-[1.5px] border-[#E6E4F0] bg-white">
            <CardHeader className="pb-3 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-extrabold text-[#1E1E4F] flex items-center gap-2">
                  <Building2 className="h-4.5 w-4.5 text-[#1E1E56]" />
                  <span>Organization Profile &amp; Statutory Header</span>
                </CardTitle>
                <CardDescription className="text-xs text-[#55557A] mt-0.5">
                  Legal entity name, GSTIN, and letterhead configurations for client invoices and official reports.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSaveFirmSettings} className="space-y-4 max-w-xl">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#55557A]">Firm Official Name</label>
                  <Input
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    className="rounded-xl border-[#E6E4F0]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#55557A]">Firm GSTIN</label>
                  <Input
                    value={firmGstin}
                    onChange={(e) => setFirmGstin(e.target.value)}
                    className="rounded-xl border-[#E6E4F0]"
                  />
                </div>
                <Button type="submit" className="bg-[#1E1E56] hover:bg-[#1E1E4F] text-white gap-2 mt-2 rounded-xl">
                  <Save className="h-4 w-4" /> Update Firm Details
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Firm Services Master Catalog */}
          <Card className="shadow-xs rounded-[24px] border-[1.5px] border-[#E6E4F0] bg-white">
            <CardHeader className="pb-3 border-b border-[#E6E4F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base font-extrabold text-[#1E1E4F] flex items-center gap-2">
                  <Briefcase className="h-4.5 w-4.5 text-[#1E1E56]" />
                  <span>Firm Services Master Catalog</span>
                </CardTitle>
                <CardDescription className="text-xs text-[#55557A] mt-0.5">
                  Define standardized firm deliverables, default professional billing rates, and statutory GST schedules.
                </CardDescription>
              </div>
              <Button
                type="button"
                onClick={openCreateServiceModal}
                size="sm"
                className="bg-[#1E1E56] hover:bg-[#1E1E4F] text-white gap-1.5 rounded-xl shadow-xs font-bold self-start sm:self-auto cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add New Service</span>
              </Button>
            </CardHeader>

            <CardContent className="p-6 space-y-5">
              {/* Stats Summary Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#F6F5FB] border border-[#E6E4F0] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">
                      Total Offerings
                    </span>
                    <div className="text-xl font-extrabold text-[#1E1E4F] mt-0.5">
                      {services.length} Services
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white text-[#1E1E56] shadow-xs">
                    <Briefcase className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F6F5FB] border border-[#E6E4F0] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">
                      Recurring Compliance
                    </span>
                    <div className="text-xl font-extrabold text-emerald-600 mt-0.5">
                      {services.filter((s) => s.billing_type === "Recurring").length} Services
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shadow-xs">
                    <Layers className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F6F5FB] border border-[#E6E4F0] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">
                      One-Time Advisory
                    </span>
                    <div className="text-xl font-extrabold text-amber-600 mt-0.5">
                      {services.filter((s) => s.billing_type === "One-time").length} Services
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shadow-xs">
                    <Tag className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#55557A]" />
                  <Input
                    type="search"
                    placeholder="Search by service code, title, or scope description..."
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    className="pl-10 h-10 rounded-xl border-[#E6E4F0] text-xs font-medium"
                  />
                </div>
                <CustomDropdown
                  value={serviceTypeFilter}
                  onChange={setServiceTypeFilter}
                  options={[
                    { value: "ALL", label: "All Billing Types" },
                    { value: "Recurring", label: "Recurring (Monthly / Quarterly)" },
                    { value: "One-time", label: "One-Time Engagement" },
                  ]}
                  triggerClassName="h-10 rounded-xl border-[#E6E4F0] text-xs font-semibold text-[#1E1E4F] min-w-[180px]"
                />
              </div>

              {/* Services Grid View */}
              {filteredServices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E6E4F0] p-12 text-center space-y-2">
                  <Briefcase className="h-8 w-8 mx-auto text-slate-400" />
                  <p className="text-sm font-bold text-[#1E1E4F]">No services configured</p>
                  <p className="text-xs text-[#55557A]">
                    Click &ldquo;Add New Service&rdquo; to define standard deliverables for the firm.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="group rounded-2xl border border-[#E6E4F0] bg-white p-4 shadow-2xs hover:border-[#1E1E56]/50 transition-all flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10.5px] font-bold text-[#1E1E4F] bg-[#F6F5FB] border border-[#E6E4F0] px-2 py-0.5 rounded-lg">
                              {srv.service_code}
                            </span>
                            <Badge
                              variant={srv.billing_type === "Recurring" ? "info" : "secondary"}
                              className="text-[10px] font-semibold rounded-full px-2 py-0.5"
                            >
                              {srv.billing_type}
                            </Badge>
                          </div>
                          <Badge
                            variant={srv.status === "Active" ? "success" : "secondary"}
                            className="text-[10px] rounded-full shrink-0"
                          >
                            {srv.status}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="text-sm font-extrabold text-[#1E1E4F] leading-snug">
                            {srv.service_name}
                          </h3>
                          <p className="text-xs text-[#55557A] mt-1 line-clamp-2 leading-relaxed">
                            {srv.description || "No scope description provided."}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-xl border border-[#E6E4F0] bg-[#F6F5FB] px-2.5 py-2">
                            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#55557A] block">
                              Default Fee
                            </span>
                            <span className="text-xs font-extrabold text-[#1E1E4F] mt-0.5 block">
                              {formatCurrency(srv.default_fee)}
                            </span>
                          </div>
                          <div className="rounded-xl border border-[#E6E4F0] bg-white px-2.5 py-2">
                            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#55557A] block">
                              GST Rate
                            </span>
                            <span className="font-mono text-xs font-extrabold text-[#1E1E4F] mt-0.5 block">
                              {srv.default_gst_rate}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#F6F5FB]">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openEditServiceModal(srv)}
                          className="h-7 px-2.5 rounded-lg bg-[#F6F5FB] hover:bg-[#1E1E56] text-[#1E1E4F] hover:text-white text-xs font-bold gap-1 transition-colors shadow-none cursor-pointer"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            if (!window.confirm(`Delete service "${srv.service_name}" from firm catalog?`)) return;
                            try {
                              await pmsStore.deleteService(srv.id);
                              toast.success(`Deleted service "${srv.service_name}".`);
                            } catch (err: any) {
                              toast.error(`Failed to delete service: ${err?.message || err}`);
                            }
                          }}
                          className="h-7 px-2 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold gap-1 transition-colors shadow-none cursor-pointer"
                          title="Delete Service"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Service Modal */}
      <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#1E1E4F]">
              {editingService ? "Edit Firm Service" : "Add Service to Firm Master"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#55557A]">
              Define deliverable scope, baseline fee rates, and statutory GST schedules.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveService} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1E1E4F]">Service Code</label>
                <Input
                  placeholder="e.g. SRV-FEMA-01"
                  value={serviceCode}
                  onChange={(e) => setServiceCode(e.target.value.toUpperCase())}
                  required
                  className="rounded-xl border-[#E6E4F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1E1E4F]">Billing Type</label>
                <CustomDropdown
                  value={billingType}
                  onChange={(val) => setBillingType(val as any)}
                  options={[
                    { value: "Recurring", label: "Recurring" },
                    { value: "One-time", label: "One-time" },
                  ]}
                  triggerClassName="w-full h-10 rounded-xl border-[#E6E4F0] text-xs font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1E1E4F]">Service Name</label>
              <Input
                placeholder="e.g. Statutory Audit & Financial Compliance"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                required
                className="rounded-xl border-[#E6E4F0]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1E1E4F]">Scope Description</label>
              <Textarea
                placeholder="Detailed scope of services, regulatory provisions and deliverables..."
                value={serviceDescription}
                onChange={(e) => setServiceDescription(e.target.value)}
                className="rounded-xl border-[#E6E4F0]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1E1E4F]">Default Fee (₹)</label>
                <Input
                  type="number"
                  value={defaultFee}
                  onChange={(e) => setDefaultFee(Number(e.target.value))}
                  required
                  className="rounded-xl border-[#E6E4F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1E1E4F]">GST Rate (%)</label>
                <Input
                  type="number"
                  value={defaultGstRate}
                  onChange={(e) => setDefaultGstRate(Number(e.target.value))}
                  required
                  className="rounded-xl border-[#E6E4F0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1E1E4F]">Status</label>
                <CustomDropdown
                  value={serviceStatus}
                  onChange={(val) => setServiceStatus(val as "Active" | "Inactive")}
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                  ]}
                  triggerClassName="w-full h-10 rounded-xl border-[#E6E4F0] text-xs font-medium"
                />
              </div>
            </div>

            <DialogFooter className="pt-4 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsServiceModalOpen(false)}
                className="rounded-xl border-[#E6E4F0]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#1E1E56] hover:bg-[#1E1E4F] text-white rounded-xl font-bold cursor-pointer"
              >
                {editingService ? "Update Service" : "Save Service"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
