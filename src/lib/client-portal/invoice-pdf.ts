import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Invoice, Client } from "@/types";

export function generateClientInvoicePDF(invoice: Invoice, client?: Client | null) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Company Brand Header
  doc.setFillColor(25, 25, 111); // Navy #19196F
  doc.rect(0, 0, 210, 36, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("LINEAR AUDIT & PRACTICE OS", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(220, 225, 250);
  doc.text("Tax Invoice & Milestone Statement", 14, 25);
  doc.text("Audit, Assurance, Direct Tax, GST & Advisory Services", 14, 30);

  // Right-aligned Invoice Header Details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("TAX INVOICE", 196, 18, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`# ${invoice.invoice_number}`, 196, 25, { align: "right" });
  doc.text(`Status: ${invoice.status.toUpperCase()}`, 196, 30, { align: "right" });

  // Bill To / Invoice Details Section
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Billed To (Client):", 14, 46);
  doc.text("Invoice Particulars:", 120, 46);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  const clientName = client?.legal_name || client?.client_name || invoice.client_legal_name || "Client";
  const gstin = client?.registration?.gstin || invoice.client_gstin || "N/A";
  const pan = client?.registration?.pan || invoice.client_pan || "N/A";
  const address = client?.addresses?.[0]?.street_address || invoice.client_address || "Corporate Office";
  const cityState = client?.addresses?.[0]
    ? `${client.addresses[0].city || ""} ${client.addresses[0].state || ""} ${client.addresses[0].pin_code || ""}`.trim()
    : "";

  doc.text(clientName, 14, 52);
  doc.text(`Address: ${address}`, 14, 57);
  if (cityState) doc.text(cityState, 14, 62);
  doc.text(`GSTIN: ${gstin}`, 14, 67);
  doc.text(`PAN: ${pan}`, 14, 72);

  doc.text(`Invoice Date: ${invoice.invoice_date || invoice.created_at?.slice(0, 10) || "N/A"}`, 120, 52);
  doc.text(`Due Date: ${invoice.due_date || "Upon Receipt"}`, 120, 57);
  doc.text(`Client Code: ${client?.client_code || "N/A"}`, 120, 62);
  doc.text(`Payment Mode: Bank Transfer / NEFT / RTGS`, 120, 67);

  // Line Items Table
  const tableRows = (invoice.items || []).map((item, idx) => [
    idx + 1,
    item.description || item.sub_description || "Professional Services",
    item.sac_code || "998311",
    item.quantity || 1,
    `INR ${(item.rate || 0).toLocaleString("en-IN")}`,
    `INR ${(item.taxable_amount || item.total_amount || 0).toLocaleString("en-IN")}`,
    `${item.gst_rate || 18}%`,
    `INR ${(item.total_amount || 0).toLocaleString("en-IN")}`,
  ]);

  if (tableRows.length === 0) {
    tableRows.push([
      1,
      invoice.notes || "Audit & Compliance Retainer",
      "998311",
      1,
      `INR ${(invoice.taxable_amount || invoice.subtotal || 0).toLocaleString("en-IN")}`,
      `INR ${(invoice.taxable_amount || invoice.subtotal || 0).toLocaleString("en-IN")}`,
      "18%",
      `INR ${(invoice.grand_total || 0).toLocaleString("en-IN")}`,
    ]);
  }

  autoTable(doc, {
    startY: 78,
    head: [["#", "Particulars / Description", "SAC", "Qty", "Rate", "Taxable", "GST", "Total Amount"]],
    body: tableRows,
    theme: "striped",
    headStyles: {
      fillColor: [25, 25, 111],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: "bold",
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 65 },
      2: { cellWidth: 18, halign: "center" },
      3: { cellWidth: 12, halign: "center" },
      4: { cellWidth: 22, halign: "right" },
      5: { cellWidth: 22, halign: "right" },
      6: { cellWidth: 15, halign: "center" },
      7: { cellWidth: 26, halign: "right" },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 140;

  // Financial Breakdown Box (Right Aligned)
  const taxable = invoice.taxable_amount || invoice.subtotal || 0;
  const cgst = invoice.cgst_amount || 0;
  const sgst = invoice.sgst_amount || 0;
  const igst = invoice.igst_amount || 0;
  const grandTotal = invoice.grand_total || 0;
  const paid = invoice.paid_amount || 0;
  const balance = invoice.outstanding_balance ?? Math.max(0, grandTotal - paid);

  doc.setFillColor(248, 250, 252);
  doc.rect(120, finalY + 6, 76, 52, "F");
  doc.setDrawColor(226, 232, 240);
  doc.rect(120, finalY + 6, 76, 52, "S");

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);

  doc.text("Taxable Value:", 124, finalY + 13);
  doc.text(`INR ${taxable.toLocaleString("en-IN")}`, 192, finalY + 13, { align: "right" });

  if (cgst > 0 || sgst > 0) {
    doc.text("CGST (9%):", 124, finalY + 19);
    doc.text(`INR ${cgst.toLocaleString("en-IN")}`, 192, finalY + 19, { align: "right" });
    doc.text("SGST (9%):", 124, finalY + 25);
    doc.text(`INR ${sgst.toLocaleString("en-IN")}`, 192, finalY + 25, { align: "right" });
  } else if (igst > 0) {
    doc.text("IGST (18%):", 124, finalY + 19);
    doc.text(`INR ${igst.toLocaleString("en-IN")}`, 192, finalY + 19, { align: "right" });
  }

  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("Grand Total:", 124, finalY + 33);
  doc.text(`INR ${grandTotal.toLocaleString("en-IN")}`, 192, finalY + 33, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(16, 185, 129);
  doc.text("Amount Received:", 124, finalY + 41);
  doc.text(`INR ${paid.toLocaleString("en-IN")}`, 192, finalY + 41, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(balance > 0 ? 220 : 16, balance > 0 ? 38 : 185, balance > 0 ? 38 : 129);
  doc.text("Net Balance Due:", 124, finalY + 49);
  doc.text(`INR ${balance.toLocaleString("en-IN")}`, 192, finalY + 49, { align: "right" });

  // Bank Account & Payment Instructions
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("Payment Instructions & Bank Details", 14, finalY + 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text("Bank Name: HDFC Bank Ltd.", 14, finalY + 19);
  doc.text("Account Name: Linear Audit & Advisory Practice", 14, finalY + 24);
  doc.text("Account No: 50200088992211", 14, finalY + 29);
  doc.text("IFSC Code: HDFC0001234", 14, finalY + 34);
  doc.text("Branch: Nariman Point, Mumbai", 14, finalY + 39);

  // Footer
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("This is a computer-generated tax invoice issued via Linear Audit PMS Client Portal.", 14, 285);
  doc.text(`Generated on ${new Date().toLocaleString("en-IN")}`, 196, 285, { align: "right" });

  doc.save(`${invoice.invoice_number ? invoice.invoice_number.replace(/\//g, "-") : "Tax-Invoice"}.pdf`);
}
