import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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
import { formatCurrency, formatDate } from "@/lib/utils";
import { Invoice, Receipt as ReceiptType, Client } from "@/types";
import { WhatsAppChatDialog } from "@/components/whatsapp/whatsapp-chat-dialog";
import { toast } from "sonner";

export default function AccountsReceivablePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<
    "overview" | "client-wise" | "invoice-wise" | "advances" | "history" | "overdue"
  >("overview");
  const [search, setSearch] = useState("");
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
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="rounded-xl border-slate-300 text-xs font-bold gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Statement</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                const esc = (val: string) =>
                  String(val)
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;");
                const clientName = selectedClient?.client_name || selectedClient?.legal_name || "Client";
                const clientCode = selectedClient?.client_code || "N/A";
                const openingDate = selectedClient?.created_at?.slice(0, 10) || "-";
                const statementDate = formatDate(new Date().toISOString().slice(0, 10));
                const rowsHtml = [
                  `<tr>
                    <td>${esc(openingDate)}</td>
                    <td><span class="badge badge-neutral">Opening Balance</span></td>
                    <td class="title-cell">Opening Balance</td>
                    <td class="desc-cell">Opening balance for ${esc(clientName)}</td>
                    <td class="num">${esc(formatCurrency(0))}</td>
                    <td class="num">${esc(formatCurrency(0))}</td>
                    <td class="num bold">${esc(formatCurrency(0))}</td>
                    <td class="num bold">${esc(formatCurrency(0))}</td>
                  </tr>`,
                  ...computedRows.map(
                    (r) => `<tr>
                    <td>${esc(formatDate(r.date))}</td>
                    <td><span class="badge ${r.payment > 0 ? "badge-green" : "badge-blue"}">${esc(r.transaction)}</span></td>
                    <td class="title-cell">${esc(r.title)}</td>
                    <td class="desc-cell">${esc(r.description)}</td>
                    <td class="num">${r.amount > 0 ? esc(formatCurrency(r.amount)) : "—"}</td>
                    <td class="num green">${r.payment > 0 ? esc(formatCurrency(r.payment)) : "—"}</td>
                    <td class="num bold">${esc(formatCurrency(r.outstanding))}</td>
                    <td class="num bold green">${esc(formatCurrency(r.received))}</td>
                  </tr>`
                  ),
                ].join("\n");

                const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Client Account Statement - ${esc(clientName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #ffffff; color: #0f172a; line-height: 1.5; }
    .container { max-width: 1000px; margin: 0 auto; background: #ffffff; padding: 40px 40px 56px 40px; }
    .header { padding: 0 0 24px 0; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .eyebrow { font-size: 12px; font-weight: 600; color: #927022; margin-bottom: 6px; }
    .client-name { font-family: Georgia, "Times New Roman", serif !important; font-size: 30px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em; line-height: 1.15; }
    .meta { font-size: 12px; color: #64748b; margin-top: 8px; }
    .header-right { text-align: right; font-size: 12px; color: #64748b; line-height: 1.7; }
    .header-right strong { color: #0f172a; font-weight: 600; }
    .summary { display: grid; grid-template-columns: 1.3fr 1fr 1fr 1fr; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; background: #ffffff; margin-bottom: 8px; }
    .summary-item { padding: 20px 20px; border-right: 1px solid #f1f5f9; }
    .summary-item:first-child { padding-left: 4px; }
    .summary-item:last-child { border-right: none; }
    .summary-label { font-size: 11px; font-weight: 500; color: #64748b; margin-bottom: 6px; }
    .summary-value { font-family: Georgia, "Times New Roman", serif !important; font-size: 20px; font-weight: 700; color: #0f172a; }
    .summary-value.hero { font-size: 28px; color: #b91c1c; }
    .summary-value.green { color: #059669; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead { background: #ffffff; border-bottom: 1px solid #e2e8f0; }
    th { padding: 14px 12px; text-align: left; font-size: 11px; font-weight: 500; color: #64748b; white-space: nowrap; }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    td { padding: 16px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; color: #334155; }
    .title-cell { font-weight: 700; color: #0f172a; max-width: 180px; }
    .desc-cell { color: #64748b; max-width: 240px; }
    .bold { font-weight: 700; color: #0f172a; }
    .green { color: #059669; }
    .badge { display: inline-block; padding: 0; font-size: 12px; font-weight: 500; color: #334155; background: transparent; white-space: nowrap; }
    .badge-neutral { background: transparent; color: #475569; }
    .badge-green { background: transparent; color: #059669; }
    .badge-blue { background: transparent; color: #334155; }
    .footer { padding: 20px 4px 0 4px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    .footer strong { color: #0f172a; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="eyebrow">Client account statement</div>
        <div class="client-name">${esc(clientName)}</div>
        <div class="meta">Account code ${esc(clientCode)}</div>
      </div>
      <div class="header-right">
        <div>Statement date <strong>${esc(statementDate)}</strong></div>
        <div>Currency <strong>INR (₹)</strong></div>
      </div>
    </div>
    <div class="summary">
      <div class="summary-item">
        <div class="summary-label">Outstanding balance</div>
        <div class="summary-value hero">${esc(formatCurrency(outBal))}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">Opening balance</div>
        <div class="summary-value">${esc(formatCurrency(0))}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">Total invoiced</div>
        <div class="summary-value">${esc(formatCurrency(computedRows.reduce((s, r) => s + r.amount, 0)))}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">Received</div>
        <div class="summary-value green">${esc(formatCurrency(recBal))}</div>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Transaction</th>
            <th>Title</th>
            <th>Description</th>
            <th class="num">Amount</th>
            <th class="num">Payment</th>
            <th class="num">Outstanding Balance</th>
            <th class="num">Received Balance</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
    <div class="footer">
      <span>Generated on ${esc(statementDate)}</span>
      <span>Linear Audit • Practice OS</span>
    </div>
  </div>
</body>
</html>`;

                try {
                  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
                    import("html2canvas"),
                    import("jspdf"),
                  ]);
                  const container = document.createElement("div");
                  container.style.position = "fixed";
                  container.style.left = "-9999px";
                  container.style.top = "0";
                  container.style.width = "1000px";
                  container.style.background = "#ffffff";
                  container.innerHTML = htmlContent;
                  document.body.appendChild(container);
                  await new Promise((r) => setTimeout(r, 80));
                  const canvas = await html2canvas(container, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                  });
                  document.body.removeChild(container);

                  const imgData = canvas.toDataURL("image/png");
                  const pdf = new jsPDF("p", "mm", "a4");
                  const pageWidth = pdf.internal.pageSize.getWidth();
                  const pageHeight = pdf.internal.pageSize.getHeight();
                  const imgWidth = pageWidth;
                  const imgHeight = (canvas.height * imgWidth) / canvas.width;
                  let heightLeft = imgHeight;
                  let position = 0;

                  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
                  heightLeft -= pageHeight;
                  while (heightLeft > 0) {
                    position = heightLeft - imgHeight;
                    pdf.addPage();
                    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
                    heightLeft -= pageHeight;
                  }

                  pdf.save(`${selectedClient?.client_code || "client"}-account-statement.pdf`);
                  toast.success(`Downloaded PDF statement for ${clientName}.`);
                } catch (err) {
                  console.error(err);
                  toast.error("Failed to generate PDF statement.");
                }
              }}
              className="rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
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
                {computedRows.map((row) => (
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

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E3E2F5] text-[#272769] uppercase tracking-wider">
              Billing Hub
            </span>
            <span className="text-xs text-slate-400 font-bold">•</span>
            <span className="text-xs font-bold text-slate-500">Aging &amp; Receivables Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111827] mt-1">
            Accounts Receivable
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
            Complete financial visibility: monitor billings, collections, outstanding balances, client advances, and aging ledgers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/receipts">
            <Button variant="outline" size="sm" className="rounded-xl border-slate-300 font-bold text-xs gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-slate-600" />
              <span>Record Receipt</span>
            </Button>
          </Link>
          <Link to="/invoices/single">
            <Button size="sm" className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white font-bold text-xs shadow-xs">
              Single Invoices
            </Button>
          </Link>
        </div>
      </div>

      {/* SECTION 9A: TOP 7 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <Card className="rounded-[18px] border border-slate-200 bg-white shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Invoiced</span>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {formatCurrency(metrics.total_invoiced)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-emerald-200 bg-emerald-50/40 shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Received</span>
            <div className="text-base font-black text-emerald-900 mt-0.5">
              {formatCurrency(metrics.total_received)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-rose-200 bg-rose-50/40 shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-rose-800 uppercase block">Total Outstanding</span>
            <div className="text-base font-black text-rose-900 mt-0.5">
              {formatCurrency(metrics.total_outstanding)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-indigo-200 bg-indigo-50/40 shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-[#272769] uppercase block">Client Advances</span>
            <div className="text-base font-black text-[#272769] mt-0.5">
              {formatCurrency(metrics.total_client_advances)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-blue-200 bg-blue-50/40 shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-blue-800 uppercase block">Partially Paid</span>
            <div className="text-base font-black text-blue-900 mt-0.5">{metrics.partially_paid_count}</div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-slate-200 bg-white shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Fully Paid</span>
            <div className="text-base font-black text-slate-900 mt-0.5">{metrics.fully_paid_count}</div>
          </CardContent>
        </Card>

        <Card className="rounded-[18px] border border-amber-200 bg-amber-50/40 shadow-2xs">
          <CardContent className="p-3.5">
            <span className="text-[10px] font-bold text-amber-800 uppercase block">Overdue Invoices</span>
            <div className="text-base font-black text-amber-900 mt-0.5">{metrics.overdue_count}</div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION 9B: 6 TABS SWITCHER */}
      <div className="w-full overflow-x-auto pb-1 scrollbar-none">
        <div className="inline-flex items-center gap-1.5 p-1.5 bg-[#E3E2F5]/60 rounded-full border border-[#E6E4F0] text-xs font-bold">
          {[
            { id: "overview", label: "Overview", icon: TrendingUp },
            { id: "client-wise", label: "Client-wise Outstanding", icon: Building2 },
            { id: "invoice-wise", label: "Invoice-wise Outstanding", icon: Receipt, count: unpaidInvoices.length },
            { id: "advances", label: "Advance Balances", icon: CreditCard, count: advanceList.length },
            { id: "history", label: "Payment & Receipt History", icon: History },
            {
              id: "overdue",
              label: "Overdue Invoices",
              icon: AlertCircle,
              count: overdueInvoices.length,
              variant: overdueInvoices.length > 0 ? "destructive" : "secondary",
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all whitespace-nowrap shrink-0 text-xs ${isActive
                  ? "bg-[#272769] text-white shadow-xs font-black"
                  : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#E3E2F5] font-semibold"
                  }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-white" : "text-[#55557A]"}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${isActive
                      ? "bg-white/20 text-white"
                      : tab.variant === "destructive"
                        ? "bg-rose-200 text-rose-900"
                        : "bg-[#E3E2F5] text-[#272769]"
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar */}
      {activeTab !== "overview" && (
        <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
          <CardContent className="p-3 flex items-center">
            <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
            <Input
              type="search"
              placeholder="Filter by client name, code, invoice number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 border-none shadow-none text-xs focus-visible:ring-0 p-0"
            />
          </CardContent>
        </Card>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Aging Matrix */}
          <Card className="rounded-[24px] border border-slate-200 bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Accounts Receivable Aging Matrix</h3>
                <p className="text-xs text-slate-500">
                  Breakdown of outstanding dues by maturity from invoice due dates.
                </p>
              </div>
              <Badge variant="outline" className="text-xs font-bold">
                Total Overdue: {formatCurrency(aging.current + aging.thirtyToSixty + aging.sixtyToNinety + aging.ninetyPlus)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-1">
                <span className="text-xs font-black text-emerald-800 uppercase block">0 - 30 Days</span>
                <div className="text-xl font-black text-emerald-950">{formatCurrency(aging.current)}</div>
                <p className="text-[10px] text-emerald-700">Current dues in healthy cycle</p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-1">
                <span className="text-xs font-black text-amber-800 uppercase block">31 - 60 Days</span>
                <div className="text-xl font-black text-amber-950">{formatCurrency(aging.thirtyToSixty)}</div>
                <p className="text-[10px] text-amber-700">Gentle reminder follow-ups</p>
              </div>

              <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200 space-y-1">
                <span className="text-xs font-black text-orange-800 uppercase block">61 - 90 Days</span>
                <div className="text-xl font-black text-orange-950">{formatCurrency(aging.sixtyToNinety)}</div>
                <p className="text-[10px] text-orange-700">Escalation required</p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200 space-y-1">
                <span className="text-xs font-black text-rose-800 uppercase block">90+ Days</span>
                <div className="text-xl font-black text-rose-950">{formatCurrency(aging.ninetyPlus)}</div>
                <p className="text-[10px] text-rose-700">Critical recovery action</p>
              </div>
            </div>

            {/* Recovery Rate Bar */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Collection Recovery Rate:</span>
                <span className="font-black text-emerald-700">
                  {metrics.total_invoiced > 0
                    ? ((metrics.total_received / metrics.total_invoiced) * 100).toFixed(1)
                    : 100}
                  %
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${metrics.total_invoiced > 0
                      ? Math.min(100, (metrics.total_received / metrics.total_invoiced) * 100)
                      : 100
                      }%`,
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Clickable Client List in Overview */}
          <Card className="p-6 rounded-[24px] border border-slate-200 bg-white shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Clients</h3>
                <p className="text-xs text-slate-500">Click any client to open their full statement.</p>
              </div>
              <Badge variant="secondary" className="text-xs font-bold">
                {clientOutstandingList.length} Clients
              </Badge>
            </div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {clientOutstandingList.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No clients found.</p>
              ) : (
                clientOutstandingList.map((row) => (
                  <button
                    key={row.client.id}
                    type="button"
                    onClick={() => setSelectedClientId(row.client.id)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-indigo-50/50 transition-colors"
                  >
                    <div>
                      <p className="text-xs font-black text-slate-900">
                        {row.client.client_name || row.client.legal_name}
                      </p>
                      <p className="text-[10px] text-slate-400">{row.client.client_code}</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-slate-600 font-semibold">
                        Received: {formatCurrency(row.totalPaid)}
                      </span>
                      <span className="font-extrabold text-rose-700">
                        Outstanding: {formatCurrency(row.outstanding)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: CLIENT-WISE OUTSTANDING */}
      {activeTab === "client-wise" && (
        <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4 text-center">Invoices</th>
                  <th className="py-3 px-4 text-right">Total Billed (₹)</th>
                  <th className="py-3 px-4 text-right">Total Collected (₹)</th>
                  <th className="py-3 px-4 text-right">Net Outstanding (₹)</th>
                  <th className="py-3 px-4 text-right">Available Advance (₹)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientOutstandingList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No client balances found.
                    </td>
                  </tr>
                ) : (
                  clientOutstandingList.map((row) => (
                    <tr key={row.client.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedClientId(row.client.id)}
                          className="text-left font-black text-slate-900 hover:text-[#272769] hover:underline"
                        >
                          {row.client.client_name || row.client.legal_name}
                        </button>
                        <p className="text-[10px] text-slate-400">{row.client.client_code}</p>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">{row.invoicesCount}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-700">
                        {formatCurrency(row.totalBilled)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        {formatCurrency(row.totalPaid)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-rose-700">
                        {formatCurrency(row.outstanding)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-[#272769]">
                        {formatCurrency(row.advanceBal)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedClientId(row.client.id)}
                          className="h-7 px-2.5 rounded-lg border-slate-200 text-xs font-bold gap-1"
                        >
                          <Eye className="h-3 w-3 text-slate-600" />
                          <span>Ledger</span>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: INVOICE-WISE OUTSTANDING */}
      {activeTab === "invoice-wise" && (
        <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Total Payable (₹)</th>
                  <th className="py-3 px-4 text-right">Paid (₹)</th>
                  <th className="py-3 px-4 text-right">Remaining Balance (₹)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unpaidInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      All invoices have been fully paid.
                    </td>
                  </tr>
                ) : (
                  unpaidInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoice_number}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">{inv.client_legal_name}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{formatDate(inv.due_date)}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${inv.status === "Overdue"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-blue-50 text-blue-800 border-blue-200"
                            }`}
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                        {formatCurrency(inv.net_payable ?? inv.grand_total)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">
                        {formatCurrency(inv.paid_amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-rose-700">
                        {formatCurrency(inv.outstanding_balance)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link to={`/invoices/${inv.id}`}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 rounded-lg border-slate-200 text-xs font-bold gap-1"
                          >
                            <Printer className="h-3 w-3 text-slate-600" />
                            <span>PDF</span>
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ADVANCE BALANCES */}
      {activeTab === "advances" && (
        <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4 text-right">Total Advance Credited (₹)</th>
                  <th className="py-3 px-4 text-right">Total Adjusted Against Invoices (₹)</th>
                  <th className="py-3 px-4 text-right">Available Advance Balance (₹)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {advanceList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No client advances recorded yet.
                    </td>
                  </tr>
                ) : (
                  advanceList.map((row) => (
                    <tr key={row.client.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {row.client.client_name || row.client.legal_name}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                        {formatCurrency(row.totalCredited)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-700">
                        -{formatCurrency(row.totalDebited)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-[#272769]">
                        {formatCurrency(row.advanceBal)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedClientId(row.client.id)}
                          className="h-7 px-2.5 rounded-lg border-slate-200 text-xs font-bold gap-1"
                        >
                          <Eye className="h-3 w-3 text-slate-600" />
                          <span>Ledger</span>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: PAYMENT & RECEIPT HISTORY */}
      {activeTab === "history" && (
        <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Bank Ref</th>
                  <th className="py-3 px-4 text-center">Type</th>
                  <th className="py-3 px-4 text-right">Total Received (₹)</th>
                  <th className="py-3 px-4 text-right">Allocated (₹)</th>
                  <th className="py-3 px-4 text-right">Unallocated (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receipts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No receipt history found.
                    </td>
                  </tr>
                ) : (
                  receipts.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.receipt_number}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">{r.client_name}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{formatDate(r.transaction_date)}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{r.bank_reference}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${r.receipt_type === "Advance"
                            ? "bg-indigo-50 text-[#272769] border-indigo-200"
                            : "bg-emerald-50 text-emerald-800 border-emerald-200"
                            }`}
                        >
                          {r.receipt_type}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-slate-900">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">
                        {formatCurrency(r.allocated_amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500">
                        {formatCurrency(r.unallocated_amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: OVERDUE INVOICES */}
      {activeTab === "overdue" && (
        <div className="space-y-3">
          {overdueInvoices.length === 0 ? (
            <Card className="rounded-[24px] border border-slate-200">
              <CardContent className="py-16 text-center space-y-2">
                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-600" />
                <p className="text-sm font-black text-slate-900">No Overdue Invoices</p>
                <p className="text-xs text-slate-500">All customer accounts are current with zero overdue balances.</p>
              </CardContent>
            </Card>
          ) : (
            overdueInvoices.map((inv) => {
              const client = clients.find((c) => c.id === inv.client_id);

              return (
                <Card
                  key={inv.id}
                  className="rounded-[20px] border border-rose-200 bg-rose-50/20 hover:bg-rose-50/40 transition-colors shadow-2xs"
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                          {inv.invoice_number}
                        </span>
                        <h4 className="text-sm font-black text-slate-900">{inv.client_legal_name}</h4>
                        <Badge variant="outline" className="text-[10px] font-black bg-rose-100 text-rose-800 border-rose-300">
                          Overdue
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        Due Date: <span className="font-bold text-rose-700">{formatDate(inv.due_date)}</span> • Total Billed:{" "}
                        {formatCurrency(inv.net_payable ?? inv.grand_total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Outstanding</span>
                        <span className="text-sm font-black text-rose-700">
                          {formatCurrency(inv.outstanding_balance)}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        onClick={() =>
                          setWhatsAppModal({
                            open: true,
                            client,
                            invoice: inv,
                          })
                        }
                        className="h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1 shadow-2xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>WhatsApp Reminder</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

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
