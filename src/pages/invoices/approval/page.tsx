import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Check,
  Ban,
  FileText,
  Printer,
  Building2,
  Calendar,
  AlertCircle,
  MessageSquare,
  Sparkles,
  ArrowRight,
  User,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { InvoiceRequest } from "@/types";
import { toast } from "sonner";

export default function InvoiceApprovalPage() {
  const [statusFilter, setStatusFilter] = useState<string>("Pending Approval");
  const [search, setSearch] = useState("");
  const [, setTick] = useState(0);

  // Preview & Approval Drawer / Dialog
  const [activeRequest, setActiveRequest] = useState<InvoiceRequest | null>(null);
  const [approvalRemarks, setApprovalRemarks] = useState("");

  // Reject Dialog
  const [rejectingRequest, setRejectingRequest] = useState<InvoiceRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const requests = pmsStore.getInvoiceRequests();
  const clients = pmsStore.getClients();
  const approvalLogs = pmsStore.getApprovalLogs();
  const currentUser = pmsStore.getCurrentUser();

  const pendingCount = requests.filter((r) => r.status === "Pending Approval").length;
  const approvedCount = requests.filter((r) => r.status === "Approved").length;
  const rejectedCount = requests.filter((r) => r.status === "Rejected").length;

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "Pending Approval"
          ? req.status === "Pending Approval"
          : req.status === statusFilter;

      const clientName = (req.client_name || "").toLowerCase();
      const code = (req.request_number || "").toLowerCase();
      const title = (req.title || req.notes || "").toLowerCase();
      const q = search.toLowerCase();

      const matchesSearch = clientName.includes(q) || code.includes(q) || title.includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [requests, statusFilter, search]);

  const handleApprove = async (req: InvoiceRequest) => {
    try {
      const generatedInvoice = await pmsStore.approveInvoiceRequest(req.id, approvalRemarks || "Approved by Finance Admin.");
      toast.success(`Invoice approved! Issued as #${generatedInvoice.invoice_number}`);
      setActiveRequest(null);
      setApprovalRemarks("");
    } catch (err: any) {
      toast.error(err.message || "Failed to approve invoice request.");
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRequest) return;
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }

    try {
      await pmsStore.rejectInvoiceRequest(rejectingRequest.id, rejectionReason.trim());
      toast.success(`Request ${rejectingRequest.request_number} rejected.`);
      setRejectingRequest(null);
      setRejectionReason("");
      if (activeRequest?.id === rejectingRequest.id) {
        setActiveRequest(null);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to reject invoice request.");
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E3E2F5] text-[#272769] uppercase tracking-wider">
              Finance &amp; Billing
            </span>
            <span className="text-xs text-slate-400 font-bold">•</span>
            <span className="text-xs font-bold text-slate-500">Central Verification &amp; Authorization</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111827] mt-1">
            Invoice Approval
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
            Review single and bulk billing requests. Authorizing a request assigns an official GST invoice number and adds it to Accounts Receivable.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/accounts-receivable">
            <Button variant="outline" size="sm" className="rounded-xl border-slate-300 font-bold text-xs">
              Accounts Receivable
            </Button>
          </Link>
          <Link to="/invoices/single">
            <Button size="sm" className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white font-bold text-xs shadow-xs">
              Single Invoices
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="rounded-[20px] border border-amber-200 bg-amber-50/40 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-amber-900">Pending Review</span>
              <div className="text-2xl font-black text-amber-950 mt-1">{pendingCount}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-emerald-200 bg-emerald-50/40 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-emerald-900">Approved Invoices</span>
              <div className="text-2xl font-black text-emerald-950 mt-1">{approvedCount}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-rose-200 bg-rose-50/40 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-rose-900">Rejected Requests</span>
              <div className="text-2xl font-black text-rose-950 mt-1">{rejectedCount}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <XCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-slate-200 bg-white shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Total Requests</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{requests.length}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs & Search */}
      <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
        <CardContent className="p-3.5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search request code, client name, title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-9 rounded-xl border-slate-200 text-xs font-medium"
            />
          </div>

          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setStatusFilter("Pending Approval")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                statusFilter === "Pending Approval"
                  ? "bg-white text-amber-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("Approved")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                statusFilter === "Approved"
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Approved ({approvedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("Rejected")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                statusFilter === "Rejected"
                  ? "bg-white text-rose-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Rejected ({rejectedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                statusFilter === "ALL" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Requests Table / Cards */}
      {filteredRequests.length === 0 ? (
        <Card className="rounded-[24px] border border-slate-200">
          <CardContent className="py-16 text-center space-y-2">
            <ShieldCheck className="h-8 w-8 mx-auto text-slate-400" />
            <p className="text-sm font-black text-slate-900">No requests found</p>
            <p className="text-xs text-slate-500">
              There are no invoice requests matching "{statusFilter}".
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => (
            <Card
              key={req.id}
              className="rounded-[22px] border border-slate-200 hover:border-slate-300 bg-white transition-all shadow-2xs hover:shadow-xs"
            >
              <CardContent className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-slate-900 text-white">
                      {req.request_number}
                    </span>
                    <h3 className="text-sm font-black text-slate-900">{req.title || req.notes || req.client_name}</h3>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-black ${
                        req.status === "Pending Approval"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : req.status === "Approved"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-rose-50 text-rose-800 border-rose-200"
                      }`}
                    >
                      {req.status}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] font-bold bg-slate-50 text-slate-600">
                      {req.request_type || "Invoice Request"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {req.client_name}
                    </span>
                    <span>•</span>
                    <span>Submitted: {formatDateTime(req.created_at)}</span>
                    <span>•</span>
                    <span>By: {req.requested_by_name || "System"}</span>
                    {req.generated_invoice_number && (
                      <>
                        <span>•</span>
                        <span className="font-mono font-bold text-emerald-700">
                          Invoice: {req.generated_invoice_number}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 lg:self-center">
                  <div className="text-right">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Total Amount</span>
                    <span className="text-sm font-black text-emerald-700">
                      {formatCurrency(req.grand_total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveRequest(req)}
                      className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-600" />
                      <span>Review Details</span>
                    </Button>

                    {req.status === "Pending Approval" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(req)}
                          className="h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1 shadow-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRejectingRequest(req)}
                          className="h-8 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold gap-1"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>
                      </>
                    )}

                    {req.generated_invoice_id && (
                      <Link to={`/invoices/${req.generated_invoice_id}`}>
                        <Button
                          size="sm"
                          className="h-8 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold gap-1"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print PDF</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* DETAIL / PREVIEW MODAL */}
      {activeRequest && (
        <Dialog open={Boolean(activeRequest)} onOpenChange={(open) => !open && setActiveRequest(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] border border-slate-200 p-6 space-y-4">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded bg-slate-900 text-white">
                  {activeRequest.request_number}
                </span>
                <Badge
                  variant="outline"
                  className={`text-xs font-bold ${
                    activeRequest.status === "Approved"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : activeRequest.status === "Rejected"
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {activeRequest.status}
                </Badge>
              </div>
              <DialogTitle className="text-lg font-black text-slate-900 mt-2">
                {activeRequest.title || activeRequest.notes || activeRequest.client_name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Client: {activeRequest.client_name} • Submitted: {formatDateTime(activeRequest.created_at)}
              </DialogDescription>
            </DialogHeader>

            {/* Line Items */}
            <div className="space-y-3">
              <span className="text-xs font-black uppercase text-slate-700 tracking-wider">Line Items</span>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5 text-left">Description</th>
                      <th className="p-2.5 text-center">SAC</th>
                      <th className="p-2.5 text-right">Taxable Amount</th>
                      <th className="p-2.5 text-right">Total with GST</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeRequest.items?.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-medium">{it.description}</td>
                        <td className="p-2.5 text-center font-mono">{it.sac_code || "998311"}</td>
                        <td className="p-2.5 text-right font-mono">{formatCurrency(it.amount)}</td>
                        <td className="p-2.5 text-right font-bold font-mono">{formatCurrency(it.total_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Taxable Subtotal:</span>
                  <span className="font-bold">{formatCurrency(activeRequest.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GST:</span>
                  <span className="font-bold">{formatCurrency(activeRequest.total_gst)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-2">
                  <span>Grand Total:</span>
                  <span className="text-emerald-700">{formatCurrency(activeRequest.grand_total)}</span>
                </div>
              </div>

              {/* Remarks History */}
              {(activeRequest.admin_comment || activeRequest.rejection_reason) && (
                <div className="bg-amber-50/60 border border-amber-200 p-3 rounded-xl text-xs space-y-1">
                  <span className="font-bold text-amber-900 block">Approver / Admin Remarks:</span>
                  <p className="text-slate-700">{activeRequest.admin_comment || activeRequest.rejection_reason}</p>
                </div>
              )}
            </div>

            {/* If Pending, allow adding approval remarks and actions */}
            {activeRequest.status === "Pending Approval" && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <label className="text-xs font-bold text-slate-700">Approval Remarks (Optional)</label>
                <Input
                  placeholder="e.g. Verified deliverables and timesheet. Authorized."
                  value={approvalRemarks}
                  onChange={(e) => setApprovalRemarks(e.target.value)}
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            )}

            <DialogFooter className="gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setActiveRequest(null)}
                className="rounded-xl text-xs font-bold"
              >
                Close
              </Button>

              {activeRequest.status === "Pending Approval" && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRejectingRequest(activeRequest);
                    }}
                    className="rounded-xl border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold"
                  >
                    Reject Request
                  </Button>
                  <Button
                    onClick={() => handleApprove(activeRequest)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
                  >
                    <Check className="h-4 w-4" />
                    <span>Approve &amp; Issue Official Invoice</span>
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* REJECT MODAL */}
      {rejectingRequest && (
        <Dialog open={Boolean(rejectingRequest)} onOpenChange={(open) => !open && setRejectingRequest(null)}>
          <DialogContent className="max-w-md rounded-[24px] border border-slate-200 p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-black text-rose-700">Reject Invoice Request</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Please provide reasons for rejection. The request will return to draft for corrections.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleReject} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Rejection Remarks *</label>
                <Textarea
                  placeholder="Specify why this billing payload was returned (e.g. incorrect advance adjustment, rate mismatch)..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  required
                  className="rounded-xl text-xs border-slate-200"
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRejectingRequest(null)}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button type="submit" className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
                  Confirm Rejection
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
