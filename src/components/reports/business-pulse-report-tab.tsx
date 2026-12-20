import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { pmsStore } from "@/lib/data/store";
import { whatsappClient } from "@/lib/whatsapp-client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Trash2,
  Eye,
  Download,
  Send,
  Mail,
  MessageSquare,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

interface ServiceRow {
  id: string;
  description: string;
  progress: string;
  remarks: string;
}

interface ActionRow {
  id: string;
  item: string;
  priority: "High" | "Medium" | "Low";
  dueOrRemarks: string;
}

interface DeliverableRow {
  id: string;
  deliverable: string;
  status: string;
}

export interface PublishedBusinessPulseReport {
  id: string;
  clientId: string;
  clientCode: string;
  entityName: string;
  periodFrom: string;
  periodTo: string;
  overallProgress: string;
  status: string;
  manager: string;
  reportBy: string;
  reportDate: string;
  createdAt: string;
  channels: string[];
}

const STORAGE_KEY = "pms_business_pulse_reports";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function BusinessPulseReportTab() {
  const [clients, setClients] = useState(() => pmsStore.getClients());
  const [employees, setEmployees] = useState(() => pmsStore.getEmployees());
  const currentUser = pmsStore.getCurrentUser();

  useEffect(() => {
    return pmsStore.subscribe(() => {
      setClients(pmsStore.getClients());
      setEmployees(pmsStore.getEmployees());
    });
  }, []);

  // 2. Client Information
  const [selectedClientId, setSelectedClientId] = useState<string>(() => clients[0]?.id || "");
  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  const autoManager = useMemo(() => {
    if (!selectedClient?.relationship_manager_id) return "Assigned Partner";
    const emp = employees.find((e) => e.id === selectedClient.relationship_manager_id);
    return emp?.full_name || "Assigned Partner";
  }, [selectedClient, employees]);

  // 1. Reporting Overview (no hardcoded defaults)
  const [periodFrom, setPeriodFrom] = useState("");
  const [periodTo, setPeriodTo] = useState("");
  const [overallProgress, setOverallProgress] = useState("");
  const [overallStatus, setOverallStatus] = useState("On Track");

  // 3. Service Status
  const [serviceRows, setServiceRows] = useState<ServiceRow[]>([]);

  // 4. Client Action Required
  const [actionRows, setActionRows] = useState<ActionRow[]>([]);

  // 5. Key Observations
  const [keyObservations, setKeyObservations] = useState("");

  // 6. Deliverables Status
  const [deliverableRows, setDeliverableRows] = useState<DeliverableRow[]>([]);

  // 7. Report Footer
  const [reportBy, setReportBy] = useState(currentUser?.full_name || "");
  const [reportDate, setReportDate] = useState("");

  // Section-wise pop-up state
  const [activeSection, setActiveSection] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | null>(null);

  // PDF Preview & Confirmation Dialogs
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<"dashboard" | "email" | "whatsapp" | null>(null);
  const [sending, setSending] = useState(false);

  // Report & Distribution History
  const [history, setHistory] = useState<PublishedBusinessPulseReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveHistory = (next: PublishedBusinessPulseReport[]) => {
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  // Build PDF matching the existing Linear Audit Statement design
  const buildPdfDoc = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Top Navy Header Bar
    doc.setFillColor(20, 16, 74); // #14104A
    doc.rect(0, 0, pageWidth, 82, "F");

    // Gold Accent Line
    doc.setFillColor(245, 193, 58); // #F5C13A
    doc.rect(40, 22, 28, 3, "F");

    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text("Business Pulse Report", 40, 44);

    doc.setFontSize(9);
    doc.setTextColor(199, 210, 254);
    doc.text("LINEAR AUDIT PRACTICE OS  •  CLIENT ENGAGEMENT STATEMENT", 40, 62);

    // 1. Reporting Overview & 2. Client Information
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 79);
    doc.text(`Entity Name: ${selectedClient?.client_name || "—"}`, 40, 108);
    doc.text(`Client ID: ${selectedClient?.client_code || "—"}`, 320, 108);

    doc.setFontSize(9);
    doc.setTextColor(85, 85, 122);
    doc.text(`Manager: ${autoManager}`, 40, 124);
    doc.text(`Reporting Period: ${periodFrom} to ${periodTo}`, 320, 124);
    doc.text(`Overall Progress: ${overallProgress}   |   Status: ${overallStatus}`, 40, 140);

    let currentY = 160;

    // 3. Service Status Table
    doc.setFontSize(10);
    doc.setTextColor(20, 16, 74);
    doc.text("3. SERVICE STATUS", 40, currentY);
    autoTable(doc, {
      startY: currentY + 8,
      head: [["Service Description", "Progress", "Remarks"]],
      body: serviceRows.map((r) => [r.description || "—", r.progress || "—", r.remarks || "—"]),
      styles: { fontSize: 8.5, cellPadding: 6 },
      headStyles: { fillColor: [28, 27, 102], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [246, 245, 251] },
      margin: { left: 40, right: 40 },
    });
    currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

    // 4. Client Action Required Table
    doc.setFontSize(10);
    doc.setTextColor(20, 16, 74);
    doc.text("4. CLIENT ACTION REQUIRED", 40, currentY);
    autoTable(doc, {
      startY: currentY + 8,
      head: [["Action Item", "Priority", "Due Date / Remarks"]],
      body: actionRows.map((r) => [r.item || "—", r.priority, r.dueOrRemarks || "—"]),
      styles: { fontSize: 8.5, cellPadding: 6 },
      headStyles: { fillColor: [28, 27, 102], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [246, 245, 251] },
      margin: { left: 40, right: 40 },
    });
    currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

    // 5. Key Observations
    if (currentY > 700) {
      doc.addPage();
      currentY = 48;
    }
    doc.setFontSize(10);
    doc.setTextColor(20, 16, 74);
    doc.text("5. KEY OBSERVATIONS", 40, currentY);
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    const obsLines = doc.splitTextToSize(keyObservations || "No observations recorded.", pageWidth - 80);
    doc.text(obsLines, 40, currentY + 14);
    currentY += 18 + obsLines.length * 12;

    // 6. Deliverables Status Table
    doc.setFontSize(10);
    doc.setTextColor(20, 16, 74);
    doc.text("6. DELIVERABLES STATUS", 40, currentY);
    autoTable(doc, {
      startY: currentY + 8,
      head: [["Deliverable", "Status"]],
      body: deliverableRows.map((r) => [r.deliverable || "—", r.status || "—"]),
      styles: { fontSize: 8.5, cellPadding: 6 },
      headStyles: { fillColor: [28, 27, 102], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [246, 245, 251] },
      margin: { left: 40, right: 40 },
    });

    // 7. Report Footer on every page
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setDrawColor(230, 228, 240);
      doc.line(40, pageHeight - 42, pageWidth - 40, pageHeight - 42);
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(`Report By: ${reportBy}   |   Date: ${reportDate}`, 40, pageHeight - 26);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - 85, pageHeight - 26);
    }

    return doc;
  };

  const handlePreviewPdf = () => {
    const doc = buildPdfDoc();
    const blobUrl = doc.output("bloburl") as unknown as string;
    setPreviewUrl(blobUrl);
  };

  const handleDownloadPdf = () => {
    const doc = buildPdfDoc();
    const fileName = `${selectedClient?.client_code || "client"}-business-pulse-${periodTo}.pdf`;
    doc.save(fileName);
    toast.success(`Saved ${fileName}`);
  };

  const recordDistribution = (channel: string) => {
    if (!selectedClient) return;
    const entry: PublishedBusinessPulseReport = {
      id: uid(),
      clientId: selectedClient.id,
      clientCode: selectedClient.client_code,
      entityName: selectedClient.client_name,
      periodFrom,
      periodTo,
      overallProgress,
      status: overallStatus,
      manager: autoManager,
      reportBy,
      reportDate,
      createdAt: new Date().toISOString(),
      channels: [channel],
    };
    saveHistory([entry, ...history]);
  };

  const handleConfirmSend = async () => {
    if (!selectedClient || !confirmAction) return;
    setSending(true);
    try {
      if (confirmAction === "dashboard") {
        recordDistribution("Client Dashboard");
        toast.success(`Business Pulse Report published to ${selectedClient.client_name}'s dashboard.`);
      } else if (confirmAction === "email") {
        const clientEmail =
          (selectedClient as unknown as { primary_email?: string; email?: string })?.primary_email ||
          (selectedClient as unknown as { email?: string })?.email ||
          "";
        const subject = encodeURIComponent(`Business Pulse Report (${periodFrom} to ${periodTo}) - ${selectedClient.client_name}`);
        const body = encodeURIComponent(
          `Dear ${selectedClient.client_name},\n\nPlease find your Business Pulse Report summary for ${periodFrom} to ${periodTo}.\nOverall Progress: ${overallProgress} (${overallStatus})\n\nRegards,\n${reportBy}`
        );
        window.open(`mailto:${clientEmail}?subject=${subject}&body=${body}`, "_blank");
        recordDistribution("Email");
        toast.success(`Email draft opened for ${clientEmail || selectedClient.client_name}.`);
      } else if (confirmAction === "whatsapp") {
        const phone =
          (selectedClient as unknown as { primary_phone?: string; phone?: string })?.primary_phone ||
          (selectedClient as unknown as { phone?: string })?.phone ||
          "";
        if (!phone) {
          toast.error("No phone number found for this client.");
        } else {
          await whatsappClient.sendMessage({
            phone,
            message: `*Business Pulse Report*\nEntity: ${selectedClient.client_name}\nPeriod: ${periodFrom} to ${periodTo}\nProgress: ${overallProgress} (${overallStatus})\nReport By: ${reportBy}`,
          });
          recordDistribution("WhatsApp");
          toast.success(`Business Pulse Report sent via WhatsApp to ${selectedClient.client_name}.`);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to distribute report.");
    } finally {
      setSending(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#14104A]">Business Pulse Report Generator</h2>
          <p className="text-xs text-slate-500">
            Generate, preview, and distribute client Business Pulse statements using the Linear Audit design.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setActiveSection(1)} className="rounded-full bg-[#14104A] hover:bg-[#1E1968] text-white gap-1.5 text-xs font-bold">
            <Plus className="h-3.5 w-3.5" />
            Create Business Pulse Report
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handlePreviewPdf} className="rounded-full gap-1.5 text-xs font-bold">
            <Eye className="h-3.5 w-3.5" />
            Preview PDF
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleDownloadPdf} className="rounded-full gap-1.5 text-xs font-bold">
            <Download className="h-3.5 w-3.5" />
            Generate &amp; Save PDF
          </Button>
        </div>
      </div>

      {/* Section-Wise Pop-up Dialog (New Client Onboarding Wizard Style) */}
      <Dialog open={activeSection !== null} onOpenChange={(open) => !open && setActiveSection(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden rounded-[24px] border border-[#E6E4F0] gap-0">
          {/* Dark Navy Wizard Header */}
          <div
            className="p-6 text-white space-y-5"
            style={{ background: "linear-gradient(135deg, #14104A 0%, #27177A 100%)" }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-extrabold tracking-tight text-white">
                      Business Pulse Report Wizard
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-white">
                      Step {activeSection} of 7
                    </span>
                  </div>
                  <p className="text-xs text-[#C7D2FE] mt-0.5">
                    {activeSection === 1 && "Reporting Overview — Period, Progress & Status"}
                    {activeSection === 2 && "Client Information — Entity, ID & Manager"}
                    {activeSection === 3 && "Service Status — Descriptions, Progress & Remarks"}
                    {activeSection === 4 && "Client Action Required — Items, Priority & Due Dates"}
                    {activeSection === 5 && "Key Observations — Notes & Executive Summary"}
                    {activeSection === 6 && "Deliverables Status — Deliverables & Completion"}
                    {activeSection === 7 && "Report Footer — Author & Report Date"}
                  </p>
                </div>
              </div>
            </div>

            {/* 7-Step Wizard Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {[
                { id: 1 as const, title: "Overview", sub: "Period & Status" },
                { id: 2 as const, title: "Client", sub: "Entity & Manager" },
                { id: 3 as const, title: "Services", sub: "Service Rows" },
                { id: 4 as const, title: "Actions", sub: "Client Items" },
                { id: 5 as const, title: "Observations", sub: "Key Notes" },
                { id: 6 as const, title: "Deliverables", sub: "Status List" },
                { id: 7 as const, title: "Footer", sub: "Author & Date" },
              ].map((step) => {
                const isActive = activeSection === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveSection(step.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                      isActive
                        ? "bg-white text-[#14104A] shadow-md"
                        : "bg-white/10 text-white/85 hover:bg-white/15"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                        isActive ? "bg-[#14104A] text-white" : "bg-white/15 text-white"
                      }`}
                    >
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold truncate">{step.title}</div>
                      <div className={`text-[9px] truncate ${isActive ? "text-slate-500" : "text-[#C7D2FE]"}`}>
                        {step.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* White Form Body */}
          <div className="p-6 sm:p-7 bg-white max-h-[55vh] overflow-y-auto">

          {activeSection === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Period From</label>
                <Input type="date" value={periodFrom} onChange={(e) => setPeriodFrom(e.target.value)} className="mt-1 h-9 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Period To</label>
                <Input type="date" value={periodTo} onChange={(e) => setPeriodTo(e.target.value)} className="mt-1 h-9 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Overall Progress</label>
                <Input value={overallProgress} onChange={(e) => setOverallProgress(e.target.value)} placeholder="e.g. 75%" className="mt-1 h-9 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Status</label>
                <select
                  value={overallStatus}
                  onChange={(e) => setOverallStatus(e.target.value)}
                  className="mt-1 w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#14104A]"
                >
                  <option value="On Track">On Track</option>
                  <option value="Attention Required">Attention Required</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          )}

          {activeSection === 2 && (
            <div className="space-y-3 py-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Select Client (Entity Name)</label>
                <select
                  value={selectedClient?.id || ""}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="mt-1 w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#14104A]"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.client_name} ({c.client_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Client ID</label>
                  <Input value={selectedClient?.client_code || ""} readOnly className="mt-1 h-9 rounded-xl text-xs bg-slate-50" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Manager</label>
                  <Input value={autoManager} readOnly className="mt-1 h-9 rounded-xl text-xs bg-slate-50" />
                </div>
              </div>
            </div>
          )}

          {activeSection === 3 && (
            <div className="space-y-3 py-2">
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setServiceRows([...serviceRows, { id: uid(), description: "", progress: "", remarks: "" }])}
                  className="h-7 rounded-full text-[11px] font-bold gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              {serviceRows.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">No service rows added yet. Click &quot;Add Row&quot; to begin.</p>
              )}
              {serviceRows.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <Input
                    placeholder="Service Description"
                    value={row.description}
                    onChange={(e) => {
                      const next = [...serviceRows];
                      next[idx] = { ...row, description: e.target.value };
                      setServiceRows(next);
                    }}
                    className="sm:col-span-5 h-9 rounded-xl text-xs"
                  />
                  <Input
                    placeholder="Progress"
                    value={row.progress}
                    onChange={(e) => {
                      const next = [...serviceRows];
                      next[idx] = { ...row, progress: e.target.value };
                      setServiceRows(next);
                    }}
                    className="sm:col-span-2 h-9 rounded-xl text-xs"
                  />
                  <Input
                    placeholder="Remarks"
                    value={row.remarks}
                    onChange={(e) => {
                      const next = [...serviceRows];
                      next[idx] = { ...row, remarks: e.target.value };
                      setServiceRows(next);
                    }}
                    className="sm:col-span-4 h-9 rounded-xl text-xs"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setServiceRows(serviceRows.filter((r) => r.id !== row.id))}
                    className="sm:col-span-1 h-9 w-9 text-rose-500 hover:bg-rose-50 rounded-xl"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {activeSection === 4 && (
            <div className="space-y-3 py-2">
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActionRows([...actionRows, { id: uid(), item: "", priority: "Medium", dueOrRemarks: "" }])}
                  className="h-7 rounded-full text-[11px] font-bold gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              {actionRows.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">No action items added yet. Click &quot;Add Row&quot; to begin.</p>
              )}
              {actionRows.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <Input
                    placeholder="Action Item"
                    value={row.item}
                    onChange={(e) => {
                      const next = [...actionRows];
                      next[idx] = { ...row, item: e.target.value };
                      setActionRows(next);
                    }}
                    className="sm:col-span-5 h-9 rounded-xl text-xs"
                  />
                  <select
                    value={row.priority}
                    onChange={(e) => {
                      const next = [...actionRows];
                      next[idx] = { ...row, priority: e.target.value as ActionRow["priority"] };
                      setActionRows(next);
                    }}
                    className="sm:col-span-2 h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#14104A]"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <Input
                    placeholder="Due Date / Remarks"
                    value={row.dueOrRemarks}
                    onChange={(e) => {
                      const next = [...actionRows];
                      next[idx] = { ...row, dueOrRemarks: e.target.value };
                      setActionRows(next);
                    }}
                    className="sm:col-span-4 h-9 rounded-xl text-xs"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setActionRows(actionRows.filter((r) => r.id !== row.id))}
                    className="sm:col-span-1 h-9 w-9 text-rose-500 hover:bg-rose-50 rounded-xl"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {activeSection === 5 && (
            <div className="py-2">
              <textarea
                rows={6}
                value={keyObservations}
                onChange={(e) => setKeyObservations(e.target.value)}
                placeholder="Enter key observations, audit notes, or executive summary..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs text-[#14104A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}

          {activeSection === 6 && (
            <div className="space-y-3 py-2">
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDeliverableRows([...deliverableRows, { id: uid(), deliverable: "", status: "In Progress" }])}
                  className="h-7 rounded-full text-[11px] font-bold gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              {deliverableRows.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">No deliverables added yet. Click &quot;Add Row&quot; to begin.</p>
              )}
              {deliverableRows.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <Input
                    placeholder="Deliverable"
                    value={row.deliverable}
                    onChange={(e) => {
                      const next = [...deliverableRows];
                      next[idx] = { ...row, deliverable: e.target.value };
                      setDeliverableRows(next);
                    }}
                    className="sm:col-span-7 h-9 rounded-xl text-xs"
                  />
                  <select
                    value={row.status}
                    onChange={(e) => {
                      const next = [...deliverableRows];
                      next[idx] = { ...row, status: e.target.value };
                      setDeliverableRows(next);
                    }}
                    className="sm:col-span-4 h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#14104A]"
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Pending">Pending</option>
                  </select>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setDeliverableRows(deliverableRows.filter((r) => r.id !== row.id))}
                    className="sm:col-span-1 h-9 w-9 text-rose-500 hover:bg-rose-50 rounded-xl"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {activeSection === 7 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Report By</label>
                <Input value={reportBy} onChange={(e) => setReportBy(e.target.value)} placeholder="Enter author name" className="mt-1 h-9 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Date</label>
                <Input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="mt-1 h-9 rounded-xl text-xs" />
              </div>
            </div>
          )}

          </div>

          {/* Wizard Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                activeSection && activeSection > 1
                  ? setActiveSection((activeSection - 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7)
                  : setActiveSection(null)
              }
              className="rounded-full text-xs font-bold px-5"
            >
              {activeSection && activeSection > 1 ? "← Previous" : "Cancel"}
            </Button>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-400">
                Step {activeSection} of 7
              </span>
              {activeSection && activeSection < 7 ? (
                <Button
                  type="button"
                  onClick={() => setActiveSection((activeSection + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7)}
                  className="rounded-full bg-[#14104A] hover:bg-[#1E1968] text-white text-xs font-bold px-5"
                >
                  Next →
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => setActiveSection(null)}
                  className="rounded-full bg-[#14104A] hover:bg-[#1E1968] text-white text-xs font-bold px-5"
                >
                  Finish
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report & Distribution History */}
      <Card className="rounded-[24px] border-[#E6E4F0]">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-700" />
            <span className="text-xs font-extrabold text-[#14104A]">Report &amp; Distribution History</span>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No Business Pulse reports published yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-4">Client</th>
                    <th className="py-2 pr-4">Period</th>
                    <th className="py-2 pr-4">Progress</th>
                    <th className="py-2 pr-4">Channel</th>
                    <th className="py-2">Published</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-4 font-bold text-[#14104A]">{item.entityName}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{item.periodFrom} → {item.periodTo}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="outline" className="text-[10px] font-bold">{item.overallProgress} • {item.status}</Badge>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {item.channels.join(", ")}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-400">{new Date(item.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* PDF Preview Modal */}
      <Dialog open={!!previewUrl} onOpenChange={(open) => !open && setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Business Pulse Report — PDF Preview</DialogTitle>
            <DialogDescription>
              {selectedClient?.client_name} ({periodFrom} to {periodTo})
            </DialogDescription>
          </DialogHeader>
          {previewUrl && (
            <iframe src={previewUrl} title="Business Pulse PDF Preview" className="w-full flex-1 rounded-xl border border-slate-200" />
          )}
        </DialogContent>
      </Dialog>

      {/* Admin Confirmation Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Report Distribution</DialogTitle>
            <DialogDescription>
              Are you sure you want to{" "}
              {confirmAction === "dashboard"
                ? `publish this Business Pulse Report to ${selectedClient?.client_name}'s dashboard`
                : confirmAction === "email"
                  ? `send this Business Pulse Report via Email to ${selectedClient?.client_name}`
                  : `send this Business Pulse Report via WhatsApp to ${selectedClient?.client_name}`}
              ?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmAction(null)} disabled={sending}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmSend}
              disabled={sending}
              className="bg-[#14104A] hover:bg-[#1E1968] text-white"
            >
              {sending ? "Sending..." : "Confirm & Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
