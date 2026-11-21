import React, { useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  AlertCircle,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { generateClientInvoicePDF } from "@/lib/client-portal/invoice-pdf";
import { toast } from "sonner";

export function ClientInvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  const invoice = useMemo(() => {
    if (!id) return null;
    return pmsStore.getInvoiceById(id);
  }, [id]);

  // Security Verification: Client must only view their own invoice
  if (!invoice || invoice.client_id !== clientId) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Invoice Not Found or Unauthorized</h2>
        <p className="text-xs text-slate-500">
          You do not have authorization to view this invoice record, or it does not exist.
        </p>
        <Button
          variant="outline"
          onClick={() => navigate("/client/invoices")}
          className="text-xs rounded-xl"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Return to Invoices
        </Button>
      </div>
    );
  }

  const taxable = invoice.taxable_amount || invoice.subtotal || 0;
  const cgst = invoice.cgst_amount || 0;
  const sgst = invoice.sgst_amount || 0;
  const igst = invoice.igst_amount || 0;
  const grandTotal = invoice.grand_total || 0;
  const paid = invoice.paid_amount || 0;
  const balance = invoice.outstanding_balance ?? Math.max(0, grandTotal - paid);

  const handleDownload = () => {
    try {
      generateClientInvoicePDF(invoice, client);
      toast.success(`Tax invoice ${invoice.invoice_number} downloaded.`);
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + err.message);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-4xl mx-auto">
      {/* Action Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <Link to="/client/invoices">
          <Button variant="ghost" size="sm" className="text-xs rounded-xl text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to All Invoices
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={handleDownload}
            className="text-xs rounded-xl bg-[#19196F] hover:bg-[#24248E] text-white shadow-xs"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Tax Invoice Sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-6 md:p-10 space-y-8">
        {/* Invoice Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#19196F] text-white flex items-center justify-center font-bold text-xs">
                LA
              </div>
              <h2 className="text-lg font-extrabold text-[#19196F] tracking-tight">LINEAR AUDIT PRACTICE OS</h2>
            </div>
            <p className="text-xs text-slate-500">Chartered Accountants & Advisory Practice</p>
            <p className="text-[11px] text-slate-400">GSTIN: 27AABCL1234F1Z5 &bull; PAN: AABCL1234F</p>
          </div>

          <div className="text-left md:text-right space-y-1">
            <Badge className="bg-[#19196F] text-white text-xs px-2.5 py-0.5 font-bold uppercase tracking-wider">
              TAX INVOICE
            </Badge>
            <h3 className="text-lg font-mono font-bold text-slate-900 mt-1">{invoice.invoice_number}</h3>
            <p className="text-xs text-slate-500">
              Date: <span className="font-medium text-slate-700">{invoice.invoice_date || invoice.created_at?.slice(0, 10)}</span>
            </p>
            <p className="text-xs text-slate-500">
              Due Date: <span className="font-medium text-slate-700">{invoice.due_date || "Upon Receipt"}</span>
            </p>
            <div className="pt-1">
              <Badge
                className={`text-[10px] font-bold ${
                  invoice.status === "Paid"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : invoice.status === "Partially Paid"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {invoice.status}
              </Badge>
            </div>
          </div>
        </div>

        {/* Billed To / Client Particulars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block">Billed To:</span>
            <h4 className="font-extrabold text-slate-900 text-sm">
              {client?.legal_name || client?.client_name || invoice.client_legal_name}
            </h4>
            <p className="text-slate-600">
              {client?.addresses?.[0]?.street_address || invoice.client_address || "Corporate Office"}
              {client?.addresses?.[0]?.city ? `, ${client.addresses[0].city}` : ""}
              {client?.addresses?.[0]?.state ? `, ${client.addresses[0].state}` : ""}
            </p>
            <p className="text-slate-500 font-mono text-[11px] pt-1">
              GSTIN: <span className="font-semibold text-slate-800">{client?.registration?.gstin || invoice.client_gstin || "N/A"}</span>
              &nbsp;&bull;&nbsp;
              PAN: <span className="font-semibold text-slate-800">{client?.registration?.pan || invoice.client_pan || "N/A"}</span>
            </p>
          </div>

          <div className="space-y-1.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block">Engagement Reference:</span>
            <h4 className="font-extrabold text-slate-900 text-sm">
              {invoice.notes || "Statutory Audit & Tax Compliance"}
            </h4>
            <p className="text-slate-600">Client Code: <span className="font-mono font-bold">{client?.client_code}</span></p>
            <p className="text-slate-500 text-[11px]">Payment Terms: Strictly due within 15 days of invoice issue.</p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#19196F] text-white uppercase text-[10px] font-semibold tracking-wider">
                <th className="py-2.5 px-4 w-10 text-center">#</th>
                <th className="py-2.5 px-4">Particulars / Service Description</th>
                <th className="py-2.5 px-4 text-center">SAC</th>
                <th className="py-2.5 px-4 text-center">Qty</th>
                <th className="py-2.5 px-4 text-right">Rate</th>
                <th className="py-2.5 px-4 text-right">Taxable</th>
                <th className="py-2.5 px-4 text-center">GST</th>
                <th className="py-2.5 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(invoice.items && invoice.items.length > 0) ? (
                invoice.items.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {item.description || item.sub_description || "Professional Services"}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-500">{item.sac_code || "998311"}</td>
                    <td className="py-3 px-4 text-center text-slate-600">{item.quantity || 1}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      ₹{(item.rate || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700">
                      ₹{(item.taxable_amount || item.total_amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-600">{item.gst_rate || 18}%</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{(item.total_amount || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-3 px-4 text-center font-bold text-slate-500">1</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {invoice.notes || "Audit, Assurance & Retainer Services"}
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-slate-500">998311</td>
                  <td className="py-3 px-4 text-center text-slate-600">1</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600">
                    ₹{taxable.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    ₹{taxable.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-slate-600">18%</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Section: Bank Details & Total Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Bank Wire Information */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-[#19196F]" />
              Remittance Bank Details
            </span>
            <div className="text-slate-600 space-y-1 font-mono text-[11px] pt-1">
              <p>Bank: <span className="font-bold text-slate-800">HDFC Bank Ltd.</span></p>
              <p>A/C Name: <span className="font-bold text-slate-800">Linear Audit & Practice OS</span></p>
              <p>A/C No: <span className="font-bold text-slate-800">50200088992211</span></p>
              <p>IFSC: <span className="font-bold text-slate-800">HDFC0001234</span></p>
              <p>Branch: <span className="text-slate-700">Nariman Point, Mumbai</span></p>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between py-1 text-slate-600 border-b border-slate-200">
              <span>Taxable Value</span>
              <span className="font-mono">₹{taxable.toLocaleString("en-IN")}</span>
            </div>

            {cgst > 0 || sgst > 0 ? (
              <>
                <div className="flex justify-between py-1 text-slate-600">
                  <span>CGST (9%)</span>
                  <span className="font-mono">₹{cgst.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-600 border-b border-slate-200">
                  <span>SGST (9%)</span>
                  <span className="font-mono">₹{sgst.toLocaleString("en-IN")}</span>
                </div>
              </>
            ) : igst > 0 ? (
              <div className="flex justify-between py-1 text-slate-600 border-b border-slate-200">
                <span>IGST (18%)</span>
                <span className="font-mono">₹{igst.toLocaleString("en-IN")}</span>
              </div>
            ) : null}

            <div className="flex justify-between py-1.5 font-bold text-sm text-slate-900 border-b border-slate-200">
              <span>Grand Total</span>
              <span className="font-mono">₹{grandTotal.toLocaleString("en-IN")}</span>
            </div>

            <div className="flex justify-between py-1 text-emerald-600 font-semibold">
              <span>Amount Received</span>
              <span className="font-mono">₹{paid.toLocaleString("en-IN")}</span>
            </div>

            <div className="flex justify-between py-1.5 font-extrabold text-base border-t border-slate-200 pt-2">
              <span className={balance > 0 ? "text-rose-600" : "text-emerald-600"}>Net Balance Due</span>
              <span className={`font-mono ${balance > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                ₹{balance.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
