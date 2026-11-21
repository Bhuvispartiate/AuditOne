import React, { useState, useEffect, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Sliders,
  Eye,
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  Save,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  FileText,
  CheckSquare,
  Receipt,
  Layers,
  Calendar,
  Sparkles,
  Download,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  X,
  CreditCard,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import {
  ClientChartType,
  ClientDashboardGraphConfig,
  ClientGraphAggregation,
  ClientGraphDataSource,
  ClientGraphDateFilter,
} from "@/types";
import {
  DATA_SOURCE_FIELDS,
  CHART_TYPES,
  AGGREGATIONS,
  DATE_FILTERS,
  validateGraphConfig,
} from "@/lib/client-portal/graph-engine";
import { ClientGraphRenderer } from "@/components/client-portal/client-graph-renderer";
import { toast } from "sonner";
import { generateClientInvoicePDF } from "@/lib/client-portal/invoice-pdf";

export default function AdminClientConfigPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const [, setTick] = useState(0);

  const [activeTab, setActiveTab] = useState<"graphs" | "details" | "tasks" | "invoices">("graphs");
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const client = pmsStore.getClientById(clientId || "");
  const allProjects = pmsStore.getProjects().filter((p) => p.client_id === clientId);
  const allTasks = pmsStore.getTasks().filter((t) => t.client_id === clientId);
  const allInvoices = pmsStore.getInvoices().filter((i) => i.client_id === clientId && i.status !== "Cancelled");
  const allPayments = pmsStore.getPayments().filter((p) => p.client_id === clientId);

  // Load the 10 graph slots for this client
  const rawGraphSlots = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getClientDashboardGraphs(clientId);
  }, [clientId, pmsStore]);

  // Working state for the 10 slots
  const [slotsState, setSlotsState] = useState<ClientDashboardGraphConfig[]>([]);

  useEffect(() => {
    if (rawGraphSlots.length > 0) {
      setSlotsState(JSON.parse(JSON.stringify(rawGraphSlots)));
    }
  }, [rawGraphSlots]);

  if (!client) {
    return (
      <div className="py-16 text-center space-y-3">
        <Building2 className="h-10 w-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-800">Client Profile Not Found</h2>
        <p className="text-xs text-slate-500">The client record you requested does not exist or has been removed.</p>
        <Link to="/admin/client-directory">
          <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold mt-2">
            &larr; Back to Client Directory
          </Button>
        </Link>
      </div>
    );
  }

  const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(client.id);

  const currentSlotConfig = slotsState.find((s) => s.graph_number === selectedSlot) || slotsState[0];

  const updateCurrentSlot = (patch: Partial<ClientDashboardGraphConfig>) => {
    setSlotsState((prev) =>
      prev.map((s) => (s.graph_number === selectedSlot ? { ...s, ...patch } : s))
    );
  };

  const handleSaveCurrentSlot = async () => {
    if (!currentSlotConfig || !clientId) return;
    const validation = validateGraphConfig(currentSlotConfig);
    if (!validation.valid) {
      toast.error(validation.errors[0] || "Invalid graph configuration.");
      return;
    }

    setIsSaving(true);
    try {
      await pmsStore.saveClientDashboardGraph({
        ...currentSlotConfig,
        client_id: clientId,
      });
      toast.success(`Slot ${currentSlotConfig.graph_number} (${currentSlotConfig.graph_title}) saved!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to save graph slot.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAllSlots = async () => {
    if (!clientId) return;
    setIsSaving(true);
    try {
      for (const slot of slotsState) {
        await pmsStore.saveClientDashboardGraph({
          ...slot,
          client_id: clientId,
        });
      }
      toast.success("All 10 dashboard graph slots successfully updated!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save graph configurations.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePortalAccess = async () => {
    try {
      const next = !isPortalEnabled;
      await pmsStore.setClientPortalAccess(client.id, next);
      if (next) {
        toast.success(`Portal access ENABLED for ${client.client_name}`);
      } else {
        toast.info(`Portal access DISABLED for ${client.client_name}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update portal access.");
    }
  };

  // Compute live preview for the currently selected slot
  const currentSlotPreview = useMemo(() => {
    if (!currentSlotConfig || !clientId) return null;
    return pmsStore.computeClientGraphData(clientId, currentSlotConfig);
  }, [currentSlotConfig, clientId, allProjects, allTasks, allInvoices, allPayments]);

  // Compute previews for all enabled slots for the full dashboard preview
  const allEnabledSlotsPreview = useMemo(() => {
    if (!clientId) return [];
    return slotsState
      .filter((s) => s.is_enabled)
      .sort((a, b) => (a.display_order ?? a.graph_number) - (b.display_order ?? b.graph_number))
      .map((slot) => pmsStore.computeClientGraphData(clientId, slot));
  }, [slotsState, clientId, allProjects, allTasks, allInvoices, allPayments]);

  // Quick PDF download handler
  const handleDownloadInvoicePDF = (inv: any) => {
    try {
      generateClientInvoicePDF(inv, client);
      toast.success(`Invoice ${inv.invoice_number} downloaded.`);
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + err.message);
    }
  };

  const dataSourceOptions = currentSlotConfig?.data_source
    ? DATA_SOURCE_FIELDS[currentSlotConfig.data_source]
    : DATA_SOURCE_FIELDS.Tasks;

  return (
    <div className="space-y-6 pb-20">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link to="/admin/client-directory" className="hover:text-blue-700 flex items-center gap-1 font-bold">
              <ArrowLeft className="h-3 w-3" /> Client Directory
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="font-mono text-slate-700 font-bold">{client.client_code}</span>
          </div>

          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {client.client_name}
            </h1>
            <Badge
              variant="outline"
              className={`text-xs font-bold ${
                isPortalEnabled
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              {isPortalEnabled ? "Portal Access Active" : "Portal Access Disabled"}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Legal Entity: <span className="font-bold text-slate-700">{client.legal_name}</span> &bull; Constitution: {client.constitution}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Portal Access Toggle Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTogglePortalAccess}
            className={`rounded-xl text-xs font-bold gap-1.5 shadow-xs ${
              isPortalEnabled
                ? "border-amber-300 text-amber-800 bg-amber-50/50 hover:bg-amber-100/60"
                : "border-blue-300 text-blue-800 bg-blue-50 hover:bg-blue-100"
            }`}
          >
            {isPortalEnabled ? <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> : <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />}
            <span>{isPortalEnabled ? "Revoke Portal Access" : "Enable Portal Access"}</span>
          </Button>

          {/* Preview Client Dashboard Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewModalOpen(true)}
            className="rounded-xl border-slate-300 text-xs font-bold text-slate-800 gap-1.5 shadow-xs bg-white hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5 text-blue-700" />
            <span>Preview Client Dashboard ({allEnabledSlotsPreview.length})</span>
          </Button>

          <Link to={`/clients/${client.id}`}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-300 text-xs font-bold text-slate-700 gap-1.5 shadow-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Client 360°</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("graphs")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold rounded-xl transition-all ${
            activeTab === "graphs"
              ? "bg-[#3B44C4] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Dashboard Configuration (10 Slots)</span>
          <Badge className="ml-1 text-[10px] bg-white/20 text-white font-mono px-1.5 py-0 border-0">
            {slotsState.filter((s) => s.is_enabled).length} Enabled
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold rounded-xl transition-all ${
            activeTab === "details"
              ? "bg-[#3B44C4] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Client Details</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold rounded-xl transition-all ${
            activeTab === "tasks"
              ? "bg-[#3B44C4] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>Tasks ({allTasks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("invoices")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold rounded-xl transition-all ${
            activeTab === "invoices"
              ? "bg-[#3B44C4] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Invoices ({allInvoices.length})</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: 10-SLOT DASHBOARD GRAPH BUILDER                                   */}
      {/* ========================================================================= */}
      {activeTab === "graphs" && currentSlotConfig && (
        <div className="space-y-6">
          {/* Slot Selector Strip (1 to 10) */}
          <div className="space-y-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Select Graph Slot (1–10)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure exactly 10 distinct analytical widgets. Enable or disable each slot independently.
                </p>
              </div>

              <Button
                size="sm"
                onClick={handleSaveAllSlots}
                disabled={isSaving}
                className="bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl gap-1.5 shadow-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save All 10 Slots</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 pt-2">
              {slotsState.map((slot) => {
                const isSelected = slot.graph_number === selectedSlot;
                return (
                  <button
                    key={slot.graph_number}
                    type="button"
                    onClick={() => setSelectedSlot(slot.graph_number)}
                    className={`flex flex-col p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-[#3B44C4] bg-blue-50/50 ring-2 ring-[#3B44C4]/20"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-extrabold text-slate-800">
                        #{slot.graph_number}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          slot.is_enabled ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                        title={slot.is_enabled ? "Enabled" : "Disabled"}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-900 truncate mt-1">
                      {slot.graph_title || `Slot ${slot.graph_number}`}
                    </span>
                    <span className="text-[9px] text-slate-400 truncate">
                      {slot.chart_type}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Slot Configuration Editor & Live Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Configuration Controls (7 Cols) */}
            <div className="lg:col-span-7 bg-white rounded-[24px] border border-slate-200 p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-bold flex items-center justify-center">
                      #{currentSlotConfig.graph_number}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Configure Slot #{currentSlotConfig.graph_number}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure axes, aggregation, chart styling, and data filters.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-700">Enabled:</label>
                  <button
                    type="button"
                    onClick={() => updateCurrentSlot({ is_enabled: !currentSlotConfig.is_enabled })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      currentSlotConfig.is_enabled ? "bg-emerald-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        currentSlotConfig.is_enabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Graph Title */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">Graph Title *</label>
                  <Input
                    value={currentSlotConfig.graph_title}
                    onChange={(e) => updateCurrentSlot({ graph_title: e.target.value })}
                    placeholder="e.g. Task Status Breakdown"
                    className="h-9 text-xs rounded-xl border-slate-300"
                  />
                </div>

                {/* Chart Type (10 Types Supported) */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chart Type *</label>
                  <select
                    value={currentSlotConfig.chart_type}
                    onChange={(e) => updateCurrentSlot({ chart_type: e.target.value as ClientChartType })}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    {CHART_TYPES.map((ct) => (
                      <option key={ct.type} value={ct.type}>
                        {ct.type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Data Source */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Data Source *</label>
                  <select
                    value={currentSlotConfig.data_source}
                    onChange={(e) => {
                      const newSource = e.target.value as ClientGraphDataSource;
                      const fields = DATA_SOURCE_FIELDS[newSource];
                      updateCurrentSlot({
                        data_source: newSource,
                        x_axis: fields.xAxes[0]?.value || "status",
                        y_axis: fields.yAxes[0]?.value || "count",
                      });
                    }}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    <option value="Tasks">Tasks</option>
                    <option value="Projects">Projects</option>
                    <option value="Invoices">Invoices</option>
                    <option value="Payments">Payments</option>
                  </select>
                </div>

                {/* X-Axis Field */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">X-Axis (Category / Group By) *</label>
                  <select
                    value={currentSlotConfig.x_axis}
                    onChange={(e) => updateCurrentSlot({ x_axis: e.target.value })}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    {dataSourceOptions.xAxes.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Y-Axis Field */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Y-Axis (Metric Field) *</label>
                  <select
                    value={currentSlotConfig.y_axis}
                    onChange={(e) => updateCurrentSlot({ y_axis: e.target.value })}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    {dataSourceOptions.yAxes.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Aggregation Function */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Aggregation Method *</label>
                  <select
                    value={currentSlotConfig.aggregation}
                    onChange={(e) => updateCurrentSlot({ aggregation: e.target.value as ClientGraphAggregation })}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    {AGGREGATIONS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label} — {a.formula}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date Filter */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Date Range Filter</label>
                  <select
                    value={currentSlotConfig.date_filter}
                    onChange={(e) => updateCurrentSlot({ date_filter: e.target.value as ClientGraphDateFilter })}
                    className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800"
                  >
                    {DATE_FILTERS.map((df) => (
                      <option key={df.value} value={df.value}>
                        {df.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Display Order */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Display Order</label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={currentSlotConfig.display_order ?? currentSlotConfig.graph_number}
                    onChange={(e) => updateCurrentSlot({ display_order: Number(e.target.value) || 1 })}
                    className="h-9 text-xs rounded-xl border-slate-300"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Slot #{currentSlotConfig.graph_number} updates persist immediately to the client dashboard.
                </span>
                <Button
                  size="sm"
                  onClick={handleSaveCurrentSlot}
                  disabled={isSaving}
                  className="bg-[#3B44C4] hover:bg-[#2F37A3] text-white text-xs font-bold rounded-xl gap-1.5 shadow-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Slot #{currentSlotConfig.graph_number}</span>
                </Button>
              </div>
            </div>

            {/* Right Column: Live Data Preview for this Slot (5 Cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  <span>Live Data Preview</span>
                </span>
                <Badge
                  variant="outline"
                  className={
                    currentSlotConfig.is_enabled
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]"
                      : "bg-slate-100 text-slate-500 border-slate-200 text-[10px]"
                  }
                >
                  {currentSlotConfig.is_enabled ? "Visible on Client Dashboard" : "Hidden from Client"}
                </Badge>
              </div>

              {currentSlotPreview ? (
                <ClientGraphRenderer graphResult={currentSlotPreview} height={300} />
              ) : (
                <div className="h-64 rounded-2xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400">
                  Configuring chart...
                </div>
              )}

              <Card className="rounded-2xl border-slate-200 p-4 bg-slate-50/60 text-xs space-y-1.5">
                <h5 className="font-extrabold text-slate-800">Preview Diagnostics:</h5>
                <p className="text-[11px] text-slate-600">
                  Data source: <span className="font-bold text-slate-800">{currentSlotConfig.data_source}</span> ({currentSlotPreview?.totalRecords || 0} scoped records for this client).
                </p>
                <p className="text-[11px] text-slate-600">
                  Aggregation: <span className="font-bold text-slate-800">{currentSlotConfig.aggregation}</span> on <span className="font-bold text-slate-800">{currentSlotConfig.y_axis}</span> grouped by <span className="font-bold text-slate-800">{currentSlotConfig.x_axis}</span>.
                </p>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CLIENT DETAILS OVERVIEW                                            */}
      {/* ========================================================================= */}
      {activeTab === "details" && (
        <div className="bg-white rounded-[24px] border border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Client Entity & Registration Overview
              </h3>
              <p className="text-xs text-slate-500">
                Direct view of the client's legal entity, compliance registrations, and contacts.
              </p>
            </div>
            <Link to={`/clients/${client.id}`}>
              <Button size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" /> Full Client 360° Profile
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Legal Company Name</span>
              <p className="font-extrabold text-slate-900 text-sm">{client.legal_name}</p>
              <span className="text-[11px] text-slate-500">{client.client_name} ({client.client_code})</span>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Constitution & Category</span>
              <p className="font-extrabold text-slate-900">{client.constitution}</p>
              <span className="text-[11px] text-slate-500">{client.category || "General Business"}</span>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Compliance Registrations</span>
              <p className="font-mono font-bold text-slate-900">PAN: {client.registration?.pan || "—"}</p>
              <p className="font-mono text-slate-600">GSTIN: {client.registration?.gstin || "Unregistered"}</p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Primary Contact Person</span>
              <p className="font-extrabold text-slate-900">
                {(client.contacts?.[0] || client.contact)?.contact_person || "—"}
              </p>
              <p className="text-slate-600">{(client.contacts?.[0] || client.contact)?.email || "—"}</p>
              <p className="font-mono text-slate-600">{(client.contacts?.[0] || client.contact)?.mobile_number || "—"}</p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Registered Address</span>
              <p className="text-slate-700 leading-relaxed">
                {client.addresses?.[0]
                  ? `${client.addresses[0].street_address}, ${client.addresses[0].city}, ${client.addresses[0].state} - ${client.addresses[0].pin_code}`
                  : "No address on file"}
              </p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Relationship Manager</span>
              <p className="font-extrabold text-slate-900">{client.relationship_manager_name || "Unassigned"}</p>
              <span className="text-[11px] text-emerald-700 font-bold">Status: {client.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: CLIENT TASKS                                                       */}
      {/* ========================================================================= */}
      {activeTab === "tasks" && (
        <div className="bg-white rounded-[24px] border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Client Associated Tasks ({allTasks.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Deliverable tasks assigned to {client.client_name}'s contracted projects.
              </p>
            </div>
            <Link to="/tasks">
              <Button size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                Task Management &rarr;
              </Button>
            </Link>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-4">Task Code</th>
                <th className="py-2.5 px-4">Deliverable Title</th>
                <th className="py-2.5 px-4">Project</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Assignee</th>
                <th className="py-2.5 px-4 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No tasks currently created for this client.
                  </td>
                </tr>
              ) : (
                allTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{t.task_code}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{t.title}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.project_name || "—"}</td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          pmsStore.isCompletedStatus(t.status)
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : t.status === "In Progress"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {t.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-700">{t.priority}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.assigned_employee_name || "—"}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-600">{t.due_date || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CLIENT INVOICES                                                    */}
      {/* ========================================================================= */}
      {activeTab === "invoices" && (
        <div className="bg-white rounded-[24px] border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Client Invoice Register ({allInvoices.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Invoices, payment allocations, and tax summaries for {client.client_name}.
              </p>
            </div>
            <Link to={`/finance?tab=single-invoice&clientId=${client.id}`}>
              <Button size="sm" className="bg-[#3B44C4] hover:bg-[#2F37A3] text-white rounded-xl text-xs font-bold gap-1">
                <Plus className="h-3.5 w-3.5" />
                <span>Create Invoice</span>
              </Button>
            </Link>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-4">Invoice #</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Due Date</th>
                <th className="py-2.5 px-4 text-right">Taxable (₹)</th>
                <th className="py-2.5 px-4 text-right">Total GST (₹)</th>
                <th className="py-2.5 px-4 text-right">Grand Total (₹)</th>
                <th className="py-2.5 px-4 text-right">Outstanding (₹)</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No invoices recorded for this client.
                  </td>
                </tr>
              ) : (
                allInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{inv.invoice_number}</td>
                    <td className="py-2.5 px-4 text-slate-600">{inv.invoice_date}</td>
                    <td className="py-2.5 px-4 text-slate-600">{inv.due_date}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-700">
                      ₹{inv.taxable_amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                      ₹{inv.total_gst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{inv.grand_total.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-blue-700">
                      ₹{(inv.outstanding_balance || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          inv.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inv.status === "Partially Paid"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownloadInvoicePDF(inv)}
                        className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-blue-700"
                        title="Download Tax Invoice PDF"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DASHBOARD PREVIEW MODAL                                                   */}
      {/* ========================================================================= */}
      <Dialog open={isPreviewModalOpen} onOpenChange={setIsPreviewModalOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto rounded-[28px] p-6 bg-slate-50/90 border-slate-200">
          <DialogHeader className="border-b border-slate-200 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Eye className="h-4 w-4 text-blue-700" />
                  <span>Client Dashboard Preview — {client.client_name}</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  This preview renders the client's view with all currently enabled graph slots ({allEnabledSlotsPreview.length} active).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {allEnabledSlotsPreview.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <BarChart3 className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="font-extrabold text-slate-700 text-sm">No Graph Slots Currently Enabled</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Toggle "Enabled" on any of the 10 graph slots above to display analytical metrics on this client's portal.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
              {allEnabledSlotsPreview.map((result, idx) => (
                <ClientGraphRenderer key={idx} graphResult={result} height={280} />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
