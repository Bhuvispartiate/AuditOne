import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  Search,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  CreditCard,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { Invoice } from "@/types";
import { generateClientInvoicePDF } from "@/lib/client-portal/invoice-pdf";
import { toast } from "sonner";

export function ClientInvoicesPage() {
  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");

  // Invoices for this client
  const invoices = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getInvoices().filter((inv) => inv.client_id === clientId);
  }, [clientId]);

  // KPI calculations
  const totalBilled = invoices.reduce((acc, inv) => acc + (inv.grand_total || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + (inv.paid_amount || 0), 0);
  const totalOutstanding = Math.max(0, totalBilled - totalPaid);
  const paidCount = invoices.filter((inv) => inv.status === "Paid").length;

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const matchesSearch =
        inv.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.notes && inv.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchesStatus = true;
      if (selectedStatusFilter === "PAID") {
        matchesStatus = inv.status === "Paid";
      } else if (selectedStatusFilter === "PENDING") {
        matchesStatus = inv.status !== "Paid";
      } else if (selectedStatusFilter !== "ALL") {
        matchesStatus = inv.status === selectedStatusFilter;
      }

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchQuery, selectedStatusFilter]);

  const handleDownloadPDF = (inv: Invoice) => {
    try {
      generateClientInvoicePDF(inv, client);
      toast.success(`Tax invoice ${inv.invoice_number} downloaded.`);
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + err.message);
    }
  };

  if (!client) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">No Client Association</h2>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Invoices & Statements</h1>
            <Badge className="bg-[#19196F] text-white text-xs">{invoices.length} Invoices</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Access statutory tax invoices, track payment status, and download PDF receipts.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Billed</p>
              <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                ₹{totalBilled.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Receipt className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Paid</p>
              <h3 className="text-xl font-extrabold text-emerald-600 mt-0.5">
                ₹{totalPaid.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Outstanding Balance</p>
              <h3 className="text-xl font-extrabold text-rose-600 mt-0.5">
                ₹{totalOutstanding.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Settlement Ratio</p>
              <h3 className="text-xl font-extrabold text-slate-800 mt-0.5">
                {invoices.length > 0 ? Math.round((paidCount / invoices.length) * 100) : 100}%
              </h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <CreditCard className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search invoice number or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs rounded-xl border-slate-200"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {[
            { id: "ALL", label: "All Invoices" },
            { id: "PAID", label: "Paid" },
            { id: "PENDING", label: "Pending" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatusFilter(tab.id)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors shrink-0 ${
                selectedStatusFilter === tab.id
                  ? "bg-[#19196F] text-white font-bold"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Particulars</th>
                <th className="py-3 px-4 text-right">Taxable</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Receipt className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    No invoices match the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const taxable = inv.taxable_amount || inv.subtotal || 0;
                  const total = inv.grand_total || 0;
                  const paid = inv.paid_amount || 0;
                  const balance = inv.outstanding_balance ?? Math.max(0, total - paid);

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {inv.invoice_number}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {inv.invoice_date || inv.created_at?.slice(0, 10) || "N/A"}
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                        {inv.notes || "Professional Services & Retainer"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        ₹{taxable.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ₹{total.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-600 font-semibold">
                        ₹{paid.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        <span className={balance > 0 ? "text-rose-600" : "text-slate-400"}>
                          ₹{balance.toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          className={`text-[10px] font-semibold ${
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
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <Link to={`/client/invoices/${inv.id}`}>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs px-2 rounded-lg text-blue-700 hover:bg-blue-50"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            View
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadPDF(inv)}
                          className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-blue-700 border-slate-200"
                          title="Download Tax Invoice PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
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
  );
}
