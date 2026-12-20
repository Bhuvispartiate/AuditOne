import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Eye,
  Download,
  Send,
  CheckCircle2,
  FileText,
  Mail,
  MessageSquare,
  Globe,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import { whatsappClient } from "@/lib/whatsapp-client";
import {
  BusinessPulseHistoryItem,
  BusinessPulseReportData,
  ClientActionRow,
  DeliverableRow,
  ServiceStatusRow,
  generateBusinessPulsePdf,
  loadBusinessPulseHistory,
  saveBusinessPulseHistory,
} from "@/lib/business-pulse-report";
import { toast } from "sonner";

const makeId = () => Math.random().toString(36).slice(2, 10);

export function BusinessPulseReportSlide() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);

  const clients = pmsStore.getClients();
  const currentUser = pmsStore.getCurrentUser();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || "");
  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );
  const primaryContact = useMemo(() => {
    if (!selectedClient) return undefined;
    const contacts = (selectedClient as { contacts?: Array<{ is_primary?: boolean; email?: string; mobile_number?: string; contact_person?: string }> }).contacts || [];
    return contacts.find((c) => c.is_primary) || contacts[0];
  }, [selectedClient]);

  // 1. Reporting Overview
  const [periodFrom, setPeriodFrom] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
  );
  const [periodTo, setPeriodTo] = useState(todayStr);
  const [overallProgress, setOverallProgress] = useState("75%");
  const [overallStatus, setOverallStatus] =
    useState<BusinessPulseReportData["overallStatus"]>("On Track");

  // 3. Service Status
  const [services, setServices] = useState<ServiceStatusRow[]>([
    { id: makeId(), description: "Statutory Audit & Compliance Review", progress: "80%", remarks: "Fieldwork in progress" },
  ]);

  // 4. Client Action Required
  const [clientActions, setClientActions] = useState<ClientActionRow[]>([
    { id: makeId(), item: "Share signed bank confirmation letters", priority: "High", dueDateRemarks: "Due within 5 business days" },
  ]);

  // 5. Key Observations
  const [keyObservations, setKeyObservations] = useState(
    "All core compliance timelines are tracking on schedule. Minor pending confirmations are flagged under Client Action Required."
  );

  // 6. Deliverables Status
  const [deliverables, setDeliverables] = useState<DeliverableRow[]>([
    { id: makeId(), deliverable: "Draft Audit Observation Memo", status: "In Progress" },
  ]);

  // 7. Report Footer
  const [reportBy, setReportBy] = useState(currentUser?.full_name || "Admin");
  const [reportDate, setReportDate] = useState(todayStr);

  // Preview & Distribution state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [publishToDashboard, setPublishToDashboard] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);
  const [sendWhatsApp, setSendWhatsApp] = useState(false);
  const [isDistributing, setIsDistributing] = useState(false);
  const [history, setHistory] = useState<BusinessPulseHistoryItem[]>(() =>
    loadBusinessPulseHistory()
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const buildReportData = (): BusinessPulseReportData => ({
    id: `BPR-${Date.now()}`,
    periodFrom,
    periodTo,
    overallProgress,
    overallStatus,
    clientId: selectedClient?.id || "",
    clientCode: selectedClient?.client_code || selectedClient?.id || "—",
    entityName: selectedClient?.legal_name || selectedClient?.client_name || "Selected Client",
    managerName: selectedClient?.relationship_manager_name || "Managing Partner",
    services,
    clientActions,
    keyObservations,
    deliverables,
    reportBy,
    reportDate,
  });

  const handlePreview = () => {
    const doc = generateBusinessPulsePdf(buildReportData());
    const blob = doc.output("blob");
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
  };

  const handleDownloadPdf = () => {
    const data = buildReportData();
    const doc = generateBusinessPulsePdf(data);
    const safeName = data.entityName.replace(/[^a-z0-9]/gi, "_").toLowerCase();
    doc.save(`business_pulse_${safeName}_${data.periodTo}.pdf`);
    toast.success("Business Pulse PDF downloaded");
  };

  const handleConfirmDistribute = async () => {
    setIsDistributing(true);
    const data = buildReportData();
    let emailSentTo: string | undefined;
    let whatsappSentTo: string | undefined;

    try {
      // Save PDF locally as well
      const doc = generateBusinessPulsePdf(data);
      const safeName = data.entityName.replace(/[^a-z0-9]/gi, "_").toLowerCase();
      doc.save(`business_pulse_${safeName}_${data.periodTo}.pdf`);

      if (sendEmail && primaryContact?.email) {
        const subject = encodeURIComponent(
          `Business Pulse Report (${data.periodFrom} to ${data.periodTo}) - ${data.entityName}`
        );
        const body = encodeURIComponent(
          `Dear ${primaryContact.contact_person || data.entityName},\n\nPlease find attached the Business Pulse Report for ${data.periodFrom} to ${data.periodTo}.\nOverall Status: ${data.overallStatus} (${data.overallProgress})\n\nRegards,\n${data.reportBy}`
        );
        window.open(`mailto:${primaryContact.email}?subject=${subject}&body=${body}`, "_blank");
        emailSentTo = primaryContact.email;
      }

      if (sendWhatsApp && primaryContact?.mobile_number) {
        await whatsappClient.sendMessage({
          phone: primaryContact.mobile_number,
          message: `*Business Pulse Report*\nEntity: ${data.entityName}\nPeriod: ${data.periodFrom} to ${data.periodTo}\nStatus: ${data.overallStatus} (${data.overallProgress})\nPrepared by: ${data.reportBy}`,
          reference_id: data.id,
        });
        whatsappSentTo = primaryContact.mobile_number;
      }

      const item: BusinessPulseHistoryItem = {
        id: data.id,
        clientId: data.clientId,
        entityName: data.entityName,
        periodFrom: data.periodFrom,
        periodTo: data.periodTo,
        overallStatus: data.overallStatus,
        overallProgress: data.overallProgress,
        reportBy: data.reportBy,
        reportDate: data.reportDate,
        createdAt: new Date().toISOString(),
        publishedToDashboard: publishToDashboard,
        emailSentTo,
        whatsappSentTo,
        data,
      };

      const nextHistory = [item, ...history];
      setHistory(nextHistory);
      saveBusinessPulseHistory(nextHistory);
      setIsConfirmOpen(false);
      toast.success("Business Pulse Report generated and distributed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Distribution failed");
    } finally {
      setIsDistributing(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827]">
            Business Pulse Report Generator
          </h2>
          <p className="text-xs sm:text-sm text-[#6b7280] mt-0.5">
            Generate, preview, and distribute executive Business Pulse statements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handlePreview} className="gap-1.5 rounded-xl">
            <Eye className="h-4 w-4" />
            Preview PDF
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleDownloadPdf} className="gap-1.5 rounded-xl">
            <Download className="h-4 w-4" />
            Save PDF
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setIsConfirmOpen(true)}
            className="gap-1.5 rounded-xl bg-[#0d1a2b] hover:bg-[#16283f] text-white"
          >
            <Send className="h-4 w-4" />
            Publish &amp; Send
          </Button>
        </div>
      </div>

      {/* 1. Reporting Overview & 2. Client Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="rounded-2xl border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-[#0d1a2b]">1. Reporting Overview</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Period From</label>
              <Input type="date" value={periodFrom} onChange={(e) => setPeriodFrom(e.target.value)} className="mt-1 h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Period To</label>
              <Input type="date" value={periodTo} onChange={(e) => setPeriodTo(e.target.value)} className="mt-1 h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Overall Progress</label>
              <Input value={overallProgress} onChange={(e) => setOverallProgress(e.target.value)} placeholder="e.g. 75%" className="mt-1 h-9 rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Status</label>
              <select
                value={overallStatus}
                onChange={(e) => setOverallStatus(e.target.value as BusinessPulseReportData["overallStatus"])}
                className="mt-1 w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
              >
                <option value="On Track">On Track</option>
                <option value="At Risk">At Risk</option>
                <option value="Delayed">Delayed</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-[#0d1a2b]">2. Client Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Entity Name</label>
              <select
                value={selectedClient?.id || ""}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="mt-1 w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.legal_name || c.client_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Client ID</label>
              <Input value={selectedClient?.client_code || selectedClient?.id || "—"} readOnly className="mt-1 h-9 rounded-xl bg-slate-50" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Manager (Auto-populated)</label>
              <Input value={selectedClient?.relationship_manager_name || "Managing Partner"} readOnly className="mt-1 h-9 rounded-xl bg-slate-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Service Status */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-[#0d1a2b]">3. Service Status</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setServices([...services, { id: makeId(), description: "", progress: "", remarks: "" }])}
            className="h-8 rounded-xl gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {services.map((row, idx) => (
            <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <Input
                className="sm:col-span-5 h-9 rounded-xl text-xs"
                placeholder="Service Description"
                value={row.description}
                onChange={(e) => {
                  const next = [...services];
                  next[idx] = { ...row, description: e.target.value };
                  setServices(next);
                }}
              />
              <Input
                className="sm:col-span-2 h-9 rounded-xl text-xs"
                placeholder="Progress (e.g. 80%)"
                value={row.progress}
                onChange={(e) => {
                  const next = [...services];
                  next[idx] = { ...row, progress: e.target.value };
                  setServices(next);
                }}
              />
              <Input
                className="sm:col-span-4 h-9 rounded-xl text-xs"
                placeholder="Remarks"
                value={row.remarks}
                onChange={(e) => {
                  const next = [...services];
                  next[idx] = { ...row, remarks: e.target.value };
                  setServices(next);
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setServices(services.filter((s) => s.id !== row.id))}
                className="sm:col-span-1 h-9 text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 4. Client Action Required */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-[#0d1a2b]">4. Client Action Required</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setClientActions([...clientActions, { id: makeId(), item: "", priority: "Medium", dueDateRemarks: "" }])}
            className="h-8 rounded-xl gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {clientActions.map((row, idx) => (
            <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <Input
                className="sm:col-span-5 h-9 rounded-xl text-xs"
                placeholder="Action Item"
                value={row.item}
                onChange={(e) => {
                  const next = [...clientActions];
                  next[idx] = { ...row, item: e.target.value };
                  setClientActions(next);
                }}
              />
              <select
                value={row.priority}
                onChange={(e) => {
                  const next = [...clientActions];
                  next[idx] = { ...row, priority: e.target.value as ClientActionRow["priority"] };
                  setClientActions(next);
                }}
                className="sm:col-span-2 h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <Input
                className="sm:col-span-4 h-9 rounded-xl text-xs"
                placeholder="Due Date / Remarks"
                value={row.dueDateRemarks}
                onChange={(e) => {
                  const next = [...clientActions];
                  next[idx] = { ...row, dueDateRemarks: e.target.value };
                  setClientActions(next);
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setClientActions(clientActions.filter((a) => a.id !== row.id))}
                className="sm:col-span-1 h-9 text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 5. Key Observations & 6. Deliverables Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="rounded-2xl border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-[#0d1a2b]">5. Key Observations</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              rows={5}
              value={keyObservations}
              onChange={(e) => setKeyObservations(e.target.value)}
              placeholder="Enter executive observations, risks, or highlights..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0d1a2b]/20"
            />
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-[#0d1a2b]">6. Deliverables Status</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeliverables([...deliverables, { id: makeId(), deliverable: "", status: "Pending" }])}
              className="h-8 rounded-xl gap-1 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Row
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {deliverables.map((row, idx) => (
              <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                <Input
                  className="col-span-7 h-9 rounded-xl text-xs"
                  placeholder="Deliverable"
                  value={row.deliverable}
                  onChange={(e) => {
                    const next = [...deliverables];
                    next[idx] = { ...row, deliverable: e.target.value };
                    setDeliverables(next);
                  }}
                />
                <select
                  value={row.status}
                  onChange={(e) => {
                    const next = [...deliverables];
                    next[idx] = { ...row, status: e.target.value as DeliverableRow["status"] };
                    setDeliverables(next);
                  }}
                  className="col-span-4 h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold"
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Pending">Pending</option>
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeliverables(deliverables.filter((d) => d.id !== row.id))}
                  className="col-span-1 h-9 text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 7. Report Footer */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-[#0d1a2b]">7. Report Footer</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Report By</label>
            <Input value={reportBy} onChange={(e) => setReportBy(e.target.value)} className="mt-1 h-9 rounded-xl" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Date</label>
            <Input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="mt-1 h-9 rounded-xl" />
          </div>
        </CardContent>
      </Card>

      {/* Report & Distribution History */}
      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-[#0d1a2b] flex items-center gap-2">
            <History className="h-4 w-4 text-[#b8955a]" />
            Report &amp; Distribution History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No Business Pulse reports generated yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-left">
                    <th className="py-2 pr-3">Entity</th>
                    <th className="py-2 pr-3">Period</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Distribution</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{item.entityName}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{item.periodFrom} – {item.periodTo}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="outline" className="text-[10px]">{item.overallStatus} ({item.overallProgress})</Badge>
                      </td>
                      <td className="py-2.5 pr-3 space-x-1">
                        {item.publishedToDashboard && <Badge variant="success" className="text-[10px]">Dashboard</Badge>}
                        {item.emailSentTo && <Badge variant="outline" className="text-[10px]">Email</Badge>}
                        {item.whatsappSentTo && <Badge variant="outline" className="text-[10px]">WhatsApp</Badge>}
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const doc = generateBusinessPulsePdf(item.data);
                            doc.save(`business_pulse_${item.id}.pdf`);
                          }}
                          className="h-7 px-2 text-xs gap-1"
                        >
                          <FileText className="h-3.5 w-3.5" /> PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* PDF Preview Modal */}
      <Dialog open={Boolean(previewUrl)} onOpenChange={(open) => !open && setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Business Pulse PDF Preview</DialogTitle>
            <DialogDescription>
              Reproduced from the Business Pulse statement design.
            </DialogDescription>
          </DialogHeader>
          {previewUrl && (
            <iframe src={previewUrl} title="Business Pulse Preview" className="w-full flex-1 rounded-xl border border-slate-200" />
          )}
        </DialogContent>
      </Dialog>

      {/* Admin Confirmation Dialog before Publishing & Sending */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Publish &amp; Distribution</DialogTitle>
            <DialogDescription>
              Review distribution channels for <strong>{selectedClient?.legal_name || "this client"}</strong> before sending.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={publishToDashboard} onChange={(e) => setPublishToDashboard(e.target.checked)} />
              <Globe className="h-4 w-4 text-slate-600" />
              <span className="font-semibold">Publish to Client Dashboard</span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
              <Mail className="h-4 w-4 text-slate-600" />
              <span className="font-semibold">Send via Email ({primaryContact?.email || "No email"})</span>
            </label>
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={sendWhatsApp} onChange={(e) => setSendWhatsApp(e.target.checked)} />
              <MessageSquare className="h-4 w-4 text-slate-600" />
              <span className="font-semibold">Send via WhatsApp ({primaryContact?.mobile_number || "No mobile"})</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDistributing}
              onClick={handleConfirmDistribute}
              className="bg-[#0d1a2b] hover:bg-[#16283f] text-white gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isDistributing ? "Sending..." : "Confirm & Send"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
