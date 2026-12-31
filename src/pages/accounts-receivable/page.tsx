import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { buildPrivateBankStatementHtml } from "@/lib/client-portal/statement-html";
import {
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Search,
  Filter,
  Eye,
  Building2,
  Calendar,
  Receipt,
  FileSpreadsheet,
  Download,
  Printer,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  CreditCard,
  History,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { FeatureLockdown } from "@/components/subscription/feature-lockdown";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Invoice, Receipt as ReceiptType, Client } from "@/types";
import { WhatsAppChatDialog } from "@/components/whatsapp/whatsapp-chat-dialog";
import { toast } from "sonner";

export default function AccountsReceivablePage() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);
  if (pmsStore.isFeatureLocked("billing")) {
    return <FeatureLockdown feature="billing" />;
  }
  return <AccountsReceivablePageInner />;
}

function AccountsReceivablePageInner() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<
    "overview" | "client-wise" | "invoice-wise" | "advances" | "history" | "overdue"
  >("overview");
  const [search, setSearch] = useState("");
  const [onlyWithBalance, setOnlyWithBalance] = useState(false);
  const [stmtDateFrom, setStmtDateFrom] = useState("");
  const [stmtDateTo, setStmtDateTo] = useState("");
  const [, setTick] = useState(0);

  // Client Account Statement URL param state (persists across refresh)
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClientId = searchParams.get("clientId");
  const setSelectedClientId = (id: string | null) => {
    if (id) {
      setSearchParams({ clientId: id });
    } else {
      setSearchParams({});
    }
  };

  // WhatsApp reminder modal
  const [whatsAppModal, setWhatsAppModal] = useState<{
    open: boolean;
    client?: Client;
    invoice?: Invoice;
  }>({ open: false });

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const metrics = pmsStore.getAccountsReceivableMetrics();
  const clients = pmsStore.getClients();
  const invoices = pmsStore.getInvoices();
  const receipts = pmsStore.getReceipts();

  // Aging summary for Overview tab
  const aging = useMemo(() => {
    const now = new Date();
    const brackets = {
      current: 0, // 0-30 days
      thirtyToSixty: 0, // 31-60 days
      sixtyToNinety: 0, // 61-90 days
      ninetyPlus: 0, // 90+ days
    };

    const unpaidInvoices = invoices.filter(
      (i) => i.status !== "Cancelled" && i.status !== "Draft" && (i.outstanding_balance || 0) > 0
    );

    for (const inv of unpaidInvoices) {
      const due = new Date(inv.due_date || inv.invoice_date);
      const diffDays = Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
      const bal = inv.outstanding_balance || 0;

      if (diffDays <= 30) {
        brackets.current += bal;
      } else if (diffDays <= 60) {
        brackets.thirtyToSixty += bal;
      } else if (diffDays <= 90) {
        brackets.sixtyToNinety += bal;
      } else {
        brackets.ninetyPlus += bal;
      }
    }

    return brackets;
  }, [invoices]);

  // Client-wise outstanding calculation
  const clientOutstandingList = useMemo(() => {
    return clients
      .map((c) => {
        const clientInvoices = invoices.filter(
          (i) => i.client_id === c.id && i.status !== "Cancelled" && i.status !== "Draft"
        );
        const totalBilled = clientInvoices.reduce((s, i) => s + (i.net_payable ?? i.grand_total), 0);
        const totalPaid = clientInvoices.reduce((s, i) => s + (i.paid_amount || 0), 0);
        const outstanding = clientInvoices.reduce((s, i) => s + (i.outstanding_balance || 0), 0);
        const advanceBal = pmsStore.getClientAdvanceBalance(c.id);

        return {
          client: c,
          totalBilled,
          totalPaid,
          outstanding,
          advanceBal,
          invoicesCount: clientInvoices.length,
        };
      })
      .filter((row) => {
        const q = search.toLowerCase();
        const matchesSearch =
          (row.client.client_name || "").toLowerCase().includes(q) ||
          (row.client.legal_name || "").toLowerCase().includes(q) ||
          (row.client.client_code || "").toLowerCase().includes(q);
        return matchesSearch;
      });
  }, [clients, invoices, search]);

  // Invoice-wise outstanding
  const unpaidInvoices = useMemo(() => {
    return invoices
      .filter((i) => i.status !== "Cancelled" && i.status !== "Draft" && (i.outstanding_balance || 0) > 0)
      .filter((i) => {
        const q = search.toLowerCase();
        return (
          i.invoice_number.toLowerCase().includes(q) ||
          i.client_legal_name.toLowerCase().includes(q) ||
          (i.client_name && i.client_name.toLowerCase().includes(q))
        );
      });
  }, [invoices, search]);

  // Overdue Invoices
  const overdueInvoices = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return invoices
      .filter(
        (i) =>
          i.status !== "Cancelled" &&
          i.status !== "Draft" &&
          (i.outstanding_balance || 0) > 0 &&
          (i.status === "Overdue" || (i.due_date && i.due_date < today))
      )
      .filter((i) => {
        const q = search.toLowerCase();
        return (
          i.invoice_number.toLowerCase().includes(q) ||
          i.client_legal_name.toLowerCase().includes(q) ||
          (i.client_name && i.client_name.toLowerCase().includes(q))
        );
      });
  }, [invoices, search]);

  // Advance balances list
  const advanceList = useMemo(() => {
    return clients
      .map((c) => {
        const advanceBal = pmsStore.getClientAdvanceBalance(c.id);
        const ledger = pmsStore.getClientAdvanceLedger(c.id);
        const totalCredited = ledger
          .filter((l) => l.entry_type === "RECEIPT_ADVANCE")
          .reduce((s, l) => s + l.amount, 0);
        const totalDebited = ledger
          .filter((l) => l.entry_type !== "RECEIPT_ADVANCE")
          .reduce((s, l) => s + l.amount, 0);

        return {
          client: c,
          advanceBal,
          totalCredited,
          totalDebited,
          ledgerCount: ledger.length,
        };
      })
      .filter((row) => row.advanceBal > 0 || row.totalCredited > 0)
      .filter((row) => {
        const q = search.toLowerCase();
        return (
          (row.client.client_name || "").toLowerCase().includes(q) ||
          (row.client.legal_name || "").toLowerCase().includes(q) ||
          (row.client.client_code || "").toLowerCase().includes(q)
        );
      });
  }, [clients, search]);

  // Client Financial Overview data
  const selectedClientLedger = useMemo(() => {
    if (!selectedClientId) return null;
    return pmsStore.getClientFinancialLedger(selectedClientId);
  }, [selectedClientId]);

  if (selectedClientId) {
    const selectedClient = pmsStore.getClientById(selectedClientId);
    const clientInvoices = pmsStore
      .getInvoices()
      .filter((inv) => inv.client_id === selectedClientId);
    const clientPayments = pmsStore
      .getPayments()
      .filter((p) => p.client_id === selectedClientId);
    const clientReceipts = pmsStore
      .getReceipts()
      .filter((r) => r.client_id === selectedClientId);

    type ArStatementRow = {
      id: string;
      date: string;
      transaction: string;
      title: string;
      description: string;
      amount: number;
      payment: number;
      targetRoute: string;
    };

    const stRows: ArStatementRow[] = [];
    clientInvoices.forEach((inv) => {
      const firstItem = inv.items?.[0];
      stRows.push({
        id: `inv-${inv.id}`,
        date: inv.invoice_date || inv.created_at?.slice(0, 10) || "",
        transaction: "Invoice",
        title: firstItem?.description || inv.invoice_number || "Invoice",
        description: inv.notes || firstItem?.description || "",
        amount: Number((inv as any).total_amount ?? (inv as any).grand_total ?? 0),
        payment: 0,
        targetRoute: `/invoices/${inv.id}`,
      });
    });
    clientPayments.forEach((pay) => {
      stRows.push({
        id: `pay-${pay.id}`,
        date: pay.payment_date || pay.created_at?.slice(0, 10) || "",
        transaction: "Payment Received",
        title: (pay as any).reference_number || pay.payment_mode || "Payment",
        description: (pay as any).notes || `Payment via ${pay.payment_mode}`,
        amount: 0,
        payment: Number((pay as any).amount_received ?? (pay as any).amount ?? 0),
        targetRoute: "/receipts",
      });
      if (Number((pay as any).tds_deducted) > 0) {
        stRows.push({
          id: `tds-${pay.id}`,
          date: pay.payment_date || pay.created_at?.slice(0, 10) || "",
          transaction: "Tax Withheld",
          title: (pay as any).reference_number || "TDS Deducted",
          description: `TDS withheld on ${(pay as any).reference_number || "payment"}`,
          amount: 0,
          payment: Number((pay as any).tds_deducted) || 0,
          targetRoute: "/receipts",
        });
      }
    });
    clientReceipts.forEach((rec) => {
      stRows.push({
        id: `rec-${rec.id}`,
        date: (rec as any).receipt_date || rec.created_at?.slice(0, 10) || "",
        transaction: "Payment Received",
        title: rec.receipt_number || "Receipt",
        description: (rec as any).notes || `${rec.payment_mode || "Receipt"} (${rec.status})`,
        amount: 0,
        payment: Number((rec as any).total_amount ?? (rec as any).amount ?? 0),
        targetRoute: "/receipts",
      });
    });
    stRows.sort((a, b) => (a.date || "").localeCompare(b.date || ""));

    let outBal = 0;
    let recBal = 0;
    const computedRows = stRows.map((r) => {
      outBal = Math.round((outBal + r.amount - r.payment + Number.EPSILON) * 100) / 100;
      recBal = Math.round((recBal + r.payment + Number.EPSILON) * 100) / 100;
      return { ...r, outstanding: outBal, received: recBal };
    });

    const filteredRows = computedRows.filter((r) => {
      const d = (r.date || "").slice(0, 10);
      if (stmtDateFrom && d && d < stmtDateFrom) return false;
      if (stmtDateTo && d && d > stmtDateTo) return false;
      return true;
    });

    return (
      <div className="space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedClientId(null)}
            className="rounded-xl border-slate-300 text-xs font-bold self-start"
          >
            ← Back to Accounts Receivable
          </Button>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <Input
              type="date"
              value={stmtDateFrom}
              onChange={(e) => setStmtDateFrom(e.target.value)}
              aria-label="Statement from date"
              className="h-9 w-[150px] shrink-0 rounded-xl border-slate-300 text-xs bg-white"
            />
            <span className="text-xs text-slate-400 shrink-0">to</span>
            <Input
              type="date"
              value={stmtDateTo}
              onChange={(e) => setStmtDateTo(e.target.value)}
              aria-label="Statement to date"
              className="h-9 w-[150px] shrink-0 rounded-xl border-slate-300 text-xs bg-white"
            />
            {(stmtDateFrom || stmtDateTo) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStmtDateFrom("");
                  setStmtDateTo("");
                }}
                className="rounded-xl border-slate-300 text-xs font-bold"
              >
                Clear
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const clientName = selectedClient?.client_name || selectedClient?.legal_name || "Client";
                const clientCode = selectedClient?.client_code || "N/A";
                const statementDate = formatDate(new Date().toISOString().slice(0, 10));
                const addrObj = (selectedClient as any)?.address;
                const formattedAddress =
                  typeof addrObj === "string"
                    ? addrObj
                    : addrObj
                    ? [addrObj.line1, addrObj.line2, addrObj.city, addrObj.state, addrObj.pincode]
                        .filter(Boolean)
                        .join(", ")
                    : (selectedClient as any)?.registered_address || "";
                const htmlContent = buildPrivateBankStatementHtml({
                  clientName,
                  clientCode,
                  legalName: selectedClient?.legal_name || clientName,
                  constitution: selectedClient?.constitution || "",
                  industry:
                    (selectedClient as any)?.industry ||
                    (selectedClient as any)?.nature_of_income ||
                    "",
                  email:
                    (selectedClient as any)?.contact?.email ||
                    (selectedClient as any)?.email ||
                    "",
                  phone:
                    (selectedClient as any)?.contact?.phone ||
                    (selectedClient as any)?.contact?.mobile ||
                    (selectedClient as any)?.phone ||
                    (selectedClient as any)?.mobile ||
                    "",
                  clientAddress: formattedAddress,
                  pan: selectedClient?.registration?.pan || (selectedClient as any)?.pan_number || "",
                  gstin: selectedClient?.registration?.gstin || (selectedClient as any)?.gstin || "Unregistered",
                  relationshipManager: selectedClient?.relationship_manager_name || "",
                  statementDate,
                  statementNumber: `STMT-${clientCode}-${new Date().toISOString().slice(0, 7)}`,
                  openingBalance: 0,
                  transactions: filteredRows.map((r) => ({
                    id: r.id,
                    date: formatDate(r.date),
                    transaction: r.transaction,
                    title: r.title,
                    description: r.description,
                    amount: r.amount,
                    payment: r.payment,
                  })),
                  subscribedServices: pmsStore
                    .getEngagementsByClientId(selectedClientId)
                    .map((eng) => ({
                      name: eng.service_name || "Service",
                      status: eng.status || "Active",
                      fee: Number(eng.agreed_fee || 0),
                    })),
                  taskStatusSummary: Object.entries(
                    pmsStore
                      .getTasks()
                      .filter((t) => t.client_id === selectedClientId)
                      .reduce<Record<string, number>>((acc, t) => {
                        const st = t.status || "Open";
                        acc[st] = (acc[st] || 0) + 1;
                        return acc;
                      }, {})
                  ).map(([status, count]) => ({ status, count })),
                });
                const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${selectedClient?.client_code || "client"}-account-statement.html`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                toast.success(`Downloaded print-ready statement for ${clientName}.`);
              }}
              className="rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Statement</span>
            </Button>
          </div>
        </div>

        {/* Formal Bank Statement Header */}
        <Card className="rounded-2xl border border-slate-300 bg-white shadow-xs overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Client Account Statement
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                {selectedClient?.client_name || "Client"}
              </h1>
              <p className="text-xs text-slate-300">
                Account Code: {selectedClient?.client_code || "—"} • Click any row to open its Invoice or Receipt
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-slate-300">
              <p>Statement Date: {formatDate(new Date().toISOString().slice(0, 10))}</p>
              <p>Currency: INR (₹)</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/70 text-xs">
            <div className="p-4">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Opening Balance</span>
              <span className="text-sm font-extrabold text-slate-900">₹0.00</span>
            </div>
            <div className="p-4">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Invoiced (Amount)</span>
              <span className="text-sm font-extrabold text-slate-900">
                {formatCurrency(computedRows.reduce((s, r) => s + r.amount, 0))}
              </span>
            </div>
            <div className="p-4">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Received Balance</span>
              <span className="text-sm font-extrabold text-emerald-700">{formatCurrency(recBal)}</span>
            </div>
            <div className="p-4">
              <span className="text-[10px] font-bold uppercase text-rose-700 block">Outstanding Balance</span>
              <span className="text-sm font-extrabold text-rose-700">{formatCurrency(outBal)}</span>
            </div>
          </div>
        </Card>

        <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Transaction</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Payment</th>
                  <th className="py-3 px-4 text-right">Outstanding Balance</th>
                  <th className="py-3 px-4 text-right">Received Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50/50 text-slate-500">
                  <td className="py-3 px-4">{selectedClient?.created_at?.slice(0, 10) || "—"}</td>
                  <td className="py-3 px-4 font-semibold">Opening Balance</td>
                  <td className="py-3 px-4">Opening Balance</td>
                  <td className="py-3 px-4">Opening balance for {selectedClient?.client_name}</td>
                  <td className="py-3 px-4 text-right">₹0.00</td>
                  <td className="py-3 px-4 text-right">₹0.00</td>
                  <td className="py-3 px-4 text-right font-bold">₹0.00</td>
                  <td className="py-3 px-4 text-right font-bold">₹0.00</td>
                </tr>
                {filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate(row.targetRoute)}
                    className="hover:bg-indigo-50/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">{formatDate(row.date)}</td>
                    <td className="py-3 px-4">
                      <Badge variant="outline" className="text-[10px]">
                        {row.transaction}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#272769] hover:underline">
                      {row.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{row.description}</td>
                    <td className="py-3 px-4 text-right font-semibold">
                      {row.amount > 0 ? formatCurrency(row.amount) : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                      {row.payment > 0 ? formatCurrency(row.payment) : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(row.outstanding)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">
                      {formatCurrency(row.received)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const filteredClients = clientOutstandingList.filter((row) => {
    if (onlyWithBalance && row.outstanding <= 0) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const name = (row.client.client_name || row.client.legal_name || "").toLowerCase();
      const code = (row.client.client_code || "").toLowerCase();
      if (!name.includes(q) && !code.includes(q)) return false;
    }
    return true;
  });

  const openInvoices = invoices.filter((i) => i.outstanding_balance > 0);
  const recoveryPct =
    metrics.total_invoiced > 0 ? (metrics.total_received / metrics.total_invoiced) * 100 : 0;
  const nowMs = Date.now();
  const agingBuckets = openInvoices.reduce(
    (acc, inv) => {
      const refDate = inv.due_date || inv.invoice_date;
      const days = refDate ? Math.max(0, Math.floor((nowMs - new Date(refDate).getTime()) / 86400000)) : 0;
      const bal = Number(inv.outstanding_balance || 0);
      if (days <= 30) acc.b0_30 += bal;
      else if (days <= 60) acc.b31_60 += bal;
      else if (days <= 90) acc.b61_90 += bal;
      else acc.b90Plus += bal;
      return acc;
    },
    { b0_30: 0, b31_60: 0, b61_90: 0, b90Plus: 0 }
  );
  const agingTotal =
    agingBuckets.b0_30 + agingBuckets.b31_60 + agingBuckets.b61_90 + agingBuckets.b90Plus || 1;
  const advanceClients = clientOutstandingList.filter((r) => r.advanceBal > 0);

  return (
    <div className="max-w-[1080px] mx-auto space-y-7 pb-16">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Accounts receivable
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          See what you have billed, what has been paid and who still owes you.
        </p>
      </div>

      {/* Section: RECEIVABLES OVERVIEW */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
            Receivables Overview
          </span>
          <div className="h-px flex-1 bg-[#E6E4F0]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Dark Navy Hero Card: Total Outstanding */}
          <div className="lg:col-span-5 bento-card-navy flex flex-col justify-between gap-5">
            <div>
              <span className="bento-label text-[#F5C13A] block">Total Outstanding</span>
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-2 tabular-nums">
                <span className="text-xl font-semibold text-amber-300 mr-0.5">₹</span>
                {metrics.total_outstanding.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
            <div>
              <span className="bento-label text-indigo-200 block">Collection Recovery</span>
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden my-2">
                <div
                  className="h-full rounded-full bg-[#F5C13A] transition-all"
                  style={{ width: `${Math.min(100, recoveryPct).toFixed(1)}%` }}
                />
              </div>
              <span className="text-xs text-indigo-100/90 tabular-nums">
                {recoveryPct.toFixed(1)}% of {formatCurrency(metrics.total_invoiced)} collected
              </span>
            </div>
          </div>

          {/* 3-Column Bento Grid */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bento-card">
              <span className="bento-label text-indigo-700 block">Total Invoiced</span>
              <span className="bento-value text-[#14104A] block tabular-nums">
                {formatCurrency(metrics.total_invoiced)}
              </span>
            </div>
            <div className="bento-card">
              <span className="bento-label text-indigo-700 block">Total Received</span>
              <span className="bento-value text-emerald-700 block tabular-nums">
                {formatCurrency(metrics.total_received)}
              </span>
            </div>
            <div className="bento-card-lavender">
              <span className="bento-label text-[#2B2A8F] block">Client Advances</span>
              <span className="bento-value text-[#14104A] block tabular-nums">
                {formatCurrency(metrics.total_client_advances)}
              </span>
            </div>
            <div className={metrics.overdue_count > 0 ? "bento-card-amber" : "bento-card"}>
              <span
                className={`bento-label block ${
                  metrics.overdue_count > 0 ? "text-[#7A3B00]" : "text-indigo-700"
                }`}
              >
                Overdue Invoices
              </span>
              <span
                className={`bento-value block tabular-nums ${
                  metrics.overdue_count > 0 ? "text-[#7A3B00]" : "text-[#14104A]"
                }`}
              >
                {metrics.overdue_count}
              </span>
            </div>
            <div className="bento-card">
              <span className="bento-label text-indigo-700 block">Partially Paid</span>
              <span className="bento-value text-[#14104A] block tabular-nums">
                {metrics.partially_paid_count}
              </span>
            </div>
            <div className="bento-card-lavender">
              <span className="bento-label text-[#2B2A8F] block">Fully Paid</span>
              <span className="bento-value text-[#14104A] block tabular-nums">
                {metrics.fully_paid_count}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Clients */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Clients</h2>
            <p className="text-xs text-slate-500">
              {filteredClients.length} of {clientOutstandingList.length} clients • Click any client to open statement
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients"
              className="h-9 w-full sm:w-56 rounded-xl border-slate-200 text-xs bg-white"
            />
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                aria-pressed={!onlyWithBalance}
                onClick={() => setOnlyWithBalance(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  !onlyWithBalance ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                All
              </button>
              <button
                type="button"
                aria-pressed={onlyWithBalance}
                onClick={() => setOnlyWithBalance(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  onlyWithBalance ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                With balance
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="py-3 px-4 text-left">Client</th>
                  <th className="py-3 px-4 text-right">Received</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      No clients match your search.
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((row) => {
                    const name = row.client.client_name || row.client.legal_name || "Client";
                    const initials = name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase();
                    const unpaid = row.outstanding > 0;
                    return (
                      <tr
                        key={row.client.id}
                        onClick={() => setSelectedClientId(row.client.id)}
                        className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-xs">{name}</div>
                              <div className="text-[11px] text-slate-500">{row.client.client_code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-500 tabular-nums">
                          {formatCurrency(row.totalPaid)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right text-xs tabular-nums ${
                            unpaid ? "text-rose-600 font-bold" : "text-slate-500"
                          }`}
                        >
                          {formatCurrency(row.outstanding)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {unpaid ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold">
                              Unpaid
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">Settled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* WhatsApp Dialog */}
      {whatsAppModal.open && whatsAppModal.client && (
        <WhatsAppChatDialog
          open={whatsAppModal.open}
          onOpenChange={(open) => !open && setWhatsAppModal({ open: false })}
          contextType="client"
          client={whatsAppModal.client}
          customInitialMessage={`Dear ${whatsAppModal.client.client_name}, this is a gentle reminder regarding invoice #${whatsAppModal.invoice?.invoice_number || ""
            } for ₹${(whatsAppModal.invoice?.outstanding_balance || 0).toLocaleString(
              "en-IN"
            )} which is currently overdue. Kindly arrange payment at your earliest convenience.`}
        />
      )}
    </div>
  );
}
