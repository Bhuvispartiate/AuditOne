import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface ServiceStatusRow {
  id: string;
  description: string;
  progress: string;
  remarks: string;
}

export interface ClientActionRow {
  id: string;
  item: string;
  priority: "High" | "Medium" | "Low";
  dueDateRemarks: string;
}

export interface DeliverableRow {
  id: string;
  deliverable: string;
  status: "Completed" | "In Progress" | "Pending" | "Under Review";
}

export interface BusinessPulseReportData {
  id: string;
  // 1. Reporting Overview
  periodFrom: string;
  periodTo: string;
  overallProgress: string;
  overallStatus: "On Track" | "At Risk" | "Delayed" | "Completed";
  // 2. Client Information
  clientId: string;
  clientCode: string;
  entityName: string;
  managerName: string;
  // 3. Service Status
  services: ServiceStatusRow[];
  // 4. Client Action Required
  clientActions: ClientActionRow[];
  // 5. Key Observations
  keyObservations: string;
  // 6. Deliverables Status
  deliverables: DeliverableRow[];
  // 7. Report Footer
  reportBy: string;
  reportDate: string;
}

export interface BusinessPulseHistoryItem {
  id: string;
  clientId: string;
  entityName: string;
  periodFrom: string;
  periodTo: string;
  overallStatus: string;
  overallProgress: string;
  reportBy: string;
  reportDate: string;
  createdAt: string;
  publishedToDashboard: boolean;
  emailSentTo?: string;
  whatsappSentTo?: string;
  data: BusinessPulseReportData;
}

const HISTORY_STORAGE_KEY = "auditone_business_pulse_history_v1";

export function loadBusinessPulseHistory(): BusinessPulseHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBusinessPulseHistory(items: BusinessPulseHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

// Design tokens matching the Business Pulse / Statement reference
const NAVY: [number, number, number] = [13, 26, 43]; // #0d1a2b
const BRASS: [number, number, number] = [184, 149, 90]; // #b8955a
const BRASS_LIGHT: [number, number, number] = [217, 191, 143]; // #d9bf8f
const PAPER: [number, number, number] = [251, 250, 247]; // #fbfaf7
const INK: [number, number, number] = [20, 32, 46]; // #14202e
const MUTED: [number, number, number] = [107, 116, 128]; // #6b7480
const RULE: [number, number, number] = [220, 216, 207]; // #dcd8cf
const ALT_ROW: [number, number, number] = [247, 244, 236]; // rgba(184,149,90,0.06) on paper

export function generateBusinessPulsePdf(data: BusinessPulseReportData): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  const paintPageBackground = () => {
    doc.setFillColor(...PAPER);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
  };

  const paintRunningHeader = (pageNum: number) => {
    if (pageNum === 1) return;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text("LINEAR AUDIT · BUSINESS PULSE", marginX, 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(
      `${data.entityName}  |  ${data.periodFrom} – ${data.periodTo}`,
      pageWidth - marginX,
      12,
      { align: "right" }
    );
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(marginX, 14.5, pageWidth - marginX, 14.5);
  };

  const paintFooter = (pageNum: number, totalPages: number) => {
    const y = pageHeight - 10;
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(marginX, y - 4, pageWidth - marginX, y - 4);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      `Prepared by ${data.reportBy || "Admin"}  ·  ${data.reportDate || ""}`,
      marginX,
      y
    );
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, y, {
      align: "right",
    });
  };

  paintPageBackground();

  // Top Navy Header Banner (Cover / Statement Header)
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 44, "F");
  doc.setFillColor(...BRASS);
  doc.rect(0, 44, pageWidth, 1.2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...BRASS_LIGHT);
  doc.text("LINEAR AUDIT PMS  ·  EXECUTIVE STATEMENT", marginX, 13);

  doc.setFont("times", "normal");
  doc.setFontSize(24);
  doc.setTextColor(241, 236, 225);
  doc.text("Business Pulse Report", marginX, 25);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...BRASS_LIGHT);
  doc.text(
    `Reporting Period: ${data.periodFrom || "—"} to ${data.periodTo || "—"}`,
    marginX,
    34
  );

  // Right-side status badge in header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`STATUS: ${data.overallStatus.toUpperCase()}`, pageWidth - marginX, 22, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...BRASS_LIGHT);
  doc.text(`Overall Progress: ${data.overallProgress || "0%"}`, pageWidth - marginX, 30, {
    align: "right",
  });

  let cursorY = 53;

  // Client Information Hero Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2, 2, "FD");

  const colW = contentWidth / 3;
  const drawKV = (label: string, value: string, x: number, y: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(label.toUpperCase(), x, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(value || "—", x, y + 6, { maxWidth: colW - 8 });
  };

  drawKV("Entity Name", data.entityName, marginX + 5, cursorY + 8);
  drawKV("Client ID", data.clientCode || data.clientId, marginX + 5 + colW, cursorY + 8);
  drawKV("Engagement Manager", data.managerName, marginX + 5 + colW * 2, cursorY + 8);

  cursorY += 32;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - 20) {
      doc.addPage();
      paintPageBackground();
      cursorY = 22;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(16);
    doc.setFont("times", "bold");
    doc.setFontSize(13.5);
    doc.setTextColor(...INK);
    doc.text(title, marginX, cursorY);
    doc.setDrawColor(...BRASS);
    doc.setLineWidth(0.5);
    doc.line(marginX, cursorY + 2, marginX + 32, cursorY + 2);
    cursorY += 6;
  };

  // Section 3: Service Status
  drawSectionTitle("Service Status");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 20, bottom: 18 },
    head: [["Service Description", "Progress", "Remarks"]],
    body:
      data.services.length > 0
        ? data.services.map((s) => [s.description || "—", s.progress || "—", s.remarks || "—"])
        : [["No services recorded", "—", "—"]],
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      textColor: INK,
      cellPadding: 3,
      lineColor: RULE,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PAPER,
      textColor: MUTED,
      fontStyle: "bold",
      lineColor: INK,
      lineWidth: { bottom: 0.5 },
    },
    alternateRowStyles: { fillColor: ALT_ROW },
    columnStyles: {
      0: { cellWidth: 72 },
      1: { cellWidth: 32, halign: "center" },
      2: { cellWidth: "auto" },
    },
    didDrawPage: () => {
      // Background is painted for new pages via hook below
    },
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // Section 4: Client Action Required
  drawSectionTitle("Client Action Required");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 20, bottom: 18 },
    head: [["Action Item", "Priority", "Due Date / Remarks"]],
    body:
      data.clientActions.length > 0
        ? data.clientActions.map((a) => [a.item || "—", a.priority, a.dueDateRemarks || "—"])
        : [["No pending client actions", "—", "—"]],
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      textColor: INK,
      cellPadding: 3,
      lineColor: RULE,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PAPER,
      textColor: MUTED,
      fontStyle: "bold",
      lineColor: INK,
      lineWidth: { bottom: 0.5 },
    },
    alternateRowStyles: { fillColor: ALT_ROW },
    columnStyles: {
      0: { cellWidth: 78 },
      1: { cellWidth: 26, halign: "center" },
      2: { cellWidth: "auto" },
    },
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // Section 5: Key Observations
  drawSectionTitle("Key Observations");
  const obsText = data.keyObservations?.trim() || "No additional observations for this period.";
  const obsLines = doc.splitTextToSize(obsText, contentWidth - 10) as string[];
  const obsBoxHeight = Math.max(16, obsLines.length * 4.5 + 8);
  ensureSpace(obsBoxHeight + 6);

  doc.setFillColor(246, 241, 231);
  doc.rect(marginX, cursorY, contentWidth, obsBoxHeight, "F");
  doc.setFillColor(...BRASS);
  doc.rect(marginX, cursorY, 1.4, obsBoxHeight, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.setTextColor(...INK);
  doc.text(obsLines, marginX + 5, cursorY + 6);
  cursorY += obsBoxHeight + 9;

  // Section 6: Deliverables Status
  drawSectionTitle("Deliverables Status");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 20, bottom: 18 },
    head: [["Deliverable", "Status"]],
    body:
      data.deliverables.length > 0
        ? data.deliverables.map((d) => [d.deliverable || "—", d.status])
        : [["No deliverables listed", "—"]],
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      textColor: INK,
      cellPadding: 3,
      lineColor: RULE,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PAPER,
      textColor: MUTED,
      fontStyle: "bold",
      lineColor: INK,
      lineWidth: { bottom: 0.5 },
    },
    alternateRowStyles: { fillColor: ALT_ROW },
    columnStyles: {
      0: { cellWidth: 125 },
      1: { cellWidth: "auto", halign: "center" },
    },
  });

  // Paint running headers & footers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    paintRunningHeader(i);
    paintFooter(i, totalPages);
  }

  return doc;
}
