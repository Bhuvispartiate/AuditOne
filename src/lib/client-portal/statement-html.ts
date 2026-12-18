export interface StatementTransactionInput {
  id: string;
  date: string;
  transaction: string;
  title: string;
  description: string;
  amount: number; // Debit / Invoiced
  payment: number; // Credit / Received
}

export interface ClientStatementHtmlParams {
  firmName?: string;
  clientName: string;
  clientCode: string;
  clientAddress?: string;
  legalName?: string;
  constitution?: string;
  industry?: string;
  email?: string;
  phone?: string;
  pan?: string;
  gstin?: string;
  relationshipManager?: string;
  statementDate: string;
  statementNumber: string;
  openingBalance?: number;
  transactions: StatementTransactionInput[];
  subscribedServices?: Array<{ name: string; status: string; fee?: number }>;
  taskStatusSummary?: Array<{ status: string; count: number }>;
}

function esc(val: string): string {
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtINR(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function buildPrivateBankStatementHtml(params: ClientStatementHtmlParams): string {
  const firmName = params.firmName || "Linear Audit • Practice OS";
  const openingBalance = params.openingBalance ?? 0;
  const rowsPerPage = 18;

  // Compute running balance & totals
  let running = openingBalance;
  let runningReceived = 0;
  let totalDebits = 0;
  let totalCredits = 0;

  const computed = params.transactions.map((t) => {
    totalDebits = Math.round((totalDebits + t.amount + Number.EPSILON) * 100) / 100;
    totalCredits = Math.round((totalCredits + t.payment + Number.EPSILON) * 100) / 100;
    running = Math.round((running + t.amount - t.payment + Number.EPSILON) * 100) / 100;
    runningReceived = Math.round((runningReceived + t.payment + Number.EPSILON) * 100) / 100;
    return { ...t, balance: running, receivedBalance: runningReceived };
  });

  const closingBalance = running;

  // Build SVG line chart points
  const chartValues = [openingBalance, ...computed.map((c) => c.balance)];
  const minVal = Math.min(...chartValues, 0);
  const maxVal = Math.max(...chartValues, 1);
  const span = maxVal - minVal || 1;
  const chartW = 640;
  const chartH = 140;
  const padX = 16;
  const padY = 16;
  const points = chartValues
    .map((v, idx) => {
      const x =
        chartValues.length === 1
          ? chartW / 2
          : padX + (idx / (chartValues.length - 1)) * (chartW - padX * 2);
      const y = padY + (1 - (v - minVal) / span) * (chartH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  // Chunk transactions into pages
  const chunks: Array<typeof computed> = [];
  if (computed.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < computed.length; i += rowsPerPage) {
      chunks.push(computed.slice(i, i + rowsPerPage));
    }
  }

  const totalPages = 2 + chunks.length + 1; // Cover + Summary + Ledger pages + Notices

  // Brass security pattern SVG (exact guilloché rosette from Aurelian template)
  const ellipses = [
    `<defs><ellipse id="e" rx="270" ry="90"/><ellipse id="f" rx="200" ry="60" stroke="#d9bf8f"/></defs>`,
    `<g>`,
    ...Array.from({ length: 30 }, (_, i) => `<use href="#e" transform="rotate(${i * 6})"/>`),
    ...Array.from({ length: 30 }, (_, i) => `<use href="#f" transform="rotate(${i * 6})"/>`),
    `</g>`,
  ].join("");

  const ledgerPagesHtml = chunks
    .map((chunk, pageIdx) => {
      const pageNum = 3 + pageIdx;
      const isFirst = pageIdx === 0;
      const isLast = pageIdx === chunks.length - 1;
      const broughtForward = isFirst
        ? openingBalance
        : chunks[pageIdx - 1][chunks[pageIdx - 1].length - 1]?.balance ?? openingBalance;
      const broughtForwardRec = isFirst
        ? 0
        : chunks[pageIdx - 1][chunks[pageIdx - 1].length - 1]?.receivedBalance ?? 0;
      const carriedForward =
        chunk.length > 0 ? chunk[chunk.length - 1].balance : broughtForward;
      const carriedForwardRec =
        chunk.length > 0 ? chunk[chunk.length - 1].receivedBalance : broughtForwardRec;

      const startRow = isFirst
        ? `<tr class="alt"><td>—</td><td>Opening Balance</td><td class="bold">Opening Balance</td><td>Opening balance</td><td class="num">—</td><td class="num">—</td><td class="num bold">${esc(fmtINR(openingBalance))}</td><td class="num credit bold">${esc(fmtINR(0))}</td></tr>`
        : `<tr class="alt"><td>—</td><td>Brought Forward</td><td class="bold">Brought forward</td><td>Balance brought forward</td><td class="num">—</td><td class="num">—</td><td class="num bold">${esc(fmtINR(broughtForward))}</td><td class="num credit bold">${esc(fmtINR(broughtForwardRec))}</td></tr>`;

      const txRows = chunk
        .map((r, idx) => {
          const altClass = idx % 2 === 1 ? ' class="alt"' : "";
          return `<tr${altClass}>
            <td>${esc(r.date || "—")}</td>
            <td>${esc(r.transaction)}</td>
            <td class="bold">${esc(r.title)}</td>
            <td>${esc(r.description || "—")}</td>
            <td class="num debit">${r.amount > 0 ? esc(fmtINR(r.amount)) : "—"}</td>
            <td class="num credit">${r.payment > 0 ? esc(fmtINR(r.payment)) : "—"}</td>
            <td class="num bold">${esc(fmtINR(r.balance))}</td>
            <td class="num credit bold">${esc(fmtINR(r.receivedBalance))}</td>
          </tr>`;
        })
        .join("\n");

      const endRow = !isLast
        ? `<tr class="total-row"><td>—</td><td>Carried Forward</td><td class="bold">Carried forward</td><td>Balance carried forward</td><td class="num">—</td><td class="num">—</td><td class="num bold">${esc(fmtINR(carriedForward))}</td><td class="num credit bold">${esc(fmtINR(carriedForwardRec))}</td></tr>`
        : `<tr class="total-row"><td>—</td><td>Summary</td><td class="bold">Totals for the period</td><td>Total invoiced &amp; received</td><td class="num debit bold">${esc(fmtINR(totalDebits))}</td><td class="num credit bold">${esc(fmtINR(totalCredits))}</td><td class="num bold">${esc(fmtINR(closingBalance))}</td><td class="num credit bold">${esc(fmtINR(runningReceived))}</td></tr>`;

      return `
      <section class="sheet">
        <div class="running-header">
          <span>${esc(firmName)}</span>
          <span>Statement ${esc(params.statementNumber)}</span>
        </div>
        <h2 class="section-title">Transaction ledger</h2>
        <div class="table-scroll">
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
              ${startRow}
              ${txRows}
              ${endRow}
            </tbody>
          </table>
        </div>
        <div class="page-footer">
          <span>${esc(params.clientName)} (${esc(params.clientCode)})</span>
          <span>Page ${pageNum} of ${totalPages}</span>
        </div>
      </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Account Statement - ${esc(params.clientName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #e5e2dc;
      color: #14202e;
      line-height: 1.5;
      padding: 24px 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto 20px auto;
      background: #fbfaf7;
      padding: 22mm 22mm 24mm 22mm;
      position: relative;
      display: flex;
      flex-direction: column;
      page-break-after: always;
    }
    .cover {
      background: #0d1a2b;
      color: #fbfaf7;
      height: 297mm;
      overflow: hidden;
      justify-content: space-between;
    }
    .guil {
      position: absolute;
      right: -38%;
      top: -8%;
      width: 130%;
      max-width: none;
      opacity: 0.35;
      pointer-events: none;
    }
    .cover-inner { position: relative; z-index: 1; display: flex; flex-direction: column; flex: 1; justify-content: space-between; }
    .brand { font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #d9bf8f; font-weight: 600; }
    .cover-title { font-family: "Cormorant Garamond", Georgia, serif; font-size: 54px; font-weight: 600; line-height: 1.05; color: #fbfaf7; margin-top: 0; }
    .cover-period { font-size: 13px; color: #d9bf8f; margin-top: 10px; }
    .holder-block { border-top: 1px solid rgba(184, 149, 90, 0.35); padding-top: 18px; margin-top: 24px; }
    .holder-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #b8955a; }
    .holder-name { font-family: "Cormorant Garamond", Georgia, serif; font-size: 26px; font-weight: 600; margin-top: 4px; }
    .holder-addr { font-size: 12px; color: #cbd5e1; margin-top: 4px; max-width: 380px; }
    .details-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px 24px; border-top: 1px solid rgba(184, 149, 90, 0.35); padding-top: 20px; margin-bottom: 24px; }
    .detail-item label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #b8955a; }
    .detail-item span { font-size: 13px; color: #fbfaf7; font-weight: 500; }
    .running-header { display: flex; justify-content: space-between; font-size: 11px; color: #6b7480; border-bottom: 1px solid #d9d4c7; padding-bottom: 8px; margin-bottom: 18px; }
    .section-title { font-family: "Cormorant Garamond", Georgia, serif; font-size: 24px; font-weight: 600; color: #0d1a2b; margin-bottom: 14px; }
    .summary-hero { background: #0d1a2b; color: #fbfaf7; padding: 26px 28px; border-bottom: 3px solid #b8955a; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; }
    .hero-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #d9bf8f; }
    .hero-balance { font-family: "Cormorant Garamond", Georgia, serif; font-size: 38px; font-weight: 700; color: #fbfaf7; font-variant-numeric: tabular-nums; }
    .hero-metrics { display: grid; grid-template-columns: repeat(4, auto); gap: 20px; }
    .metric label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #d9bf8f; }
    .metric span { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .chart-box { border-top: 1px solid #d9d4c7; border-bottom: 1px solid #d9d4c7; padding: 18px 0; margin-bottom: 24px; }
    .chart-caption { font-size: 11px; color: #6b7480; margin-bottom: 8px; }
    .table-scroll { width: 100%; overflow-x: auto; flex: 1; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: auto; }
    thead th { text-align: left; padding: 7px 5px; font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7480; border-bottom: 1.5px solid #0d1a2b; }
    td { padding: 7px 5px; border-bottom: 1px solid #ece7dc; vertical-align: top; }
    tr.alt { background: rgba(184, 149, 90, 0.05); }
    tr.total-row td { border-top: 1.5px solid #0d1a2b; border-bottom: 1.5px solid #0d1a2b; background: rgba(184, 149, 90, 0.09); }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .debit { color: #8a2f2f; }
    .credit { color: #1f6b4f; }
    .bold { font-weight: 700; }
    .sub { font-size: 10px; color: #6b7480; margin-top: 2px; }
    .analysis-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-bottom: 24px; }
    .analysis-col h3 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 17px; color: #0d1a2b; margin-bottom: 8px; border-bottom: 1px solid #d9d4c7; padding-bottom: 4px; }
    .analysis-row { display: flex; justify-content: space-between; font-size: 11.5px; padding: 5px 0; border-bottom: 1px solid #ece7dc; }
    .analysis-row span:last-child { font-weight: 600; font-variant-numeric: tabular-nums; }
    .notice-block { border-top: 1px solid #d9d4c7; padding: 14px 0; font-size: 12px; color: #14202e; }
    .notice-block h3 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 17px; color: #0d1a2b; margin-bottom: 4px; }
    .page-footer { margin-top: auto; padding-top: 12px; border-top: 1px solid #d9d4c7; display: flex; justify-content: space-between; font-size: 10.5px; color: #6b7480; }
    .cover .page-footer { border-top-color: rgba(184, 149, 90, 0.35); color: #d9bf8f; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { margin: 0; width: 210mm; max-width: none; min-height: 297mm; }
      @page { size: A4; margin: 0; }
    }
    @media (max-width: 640px) {
      body { padding: 0; }
      .sheet { width: 100%; min-height: auto; padding: 18px 14px; margin-bottom: 12px; }
      .hero-metrics { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>
  <!-- COVER PAGE -->
  <section class="sheet cover">
    <svg class="guil" viewBox="-300 -300 600 600" fill="none" stroke="#b8955a" stroke-width=".6" aria-hidden="true">${ellipses}</svg>
    <div class="cover-inner">
      <div class="brand">${esc(firmName)}</div>
      <div>
        <h1 class="cover-title">Account<br/>Statement</h1>
        <div class="cover-period">Statement date: ${esc(params.statementDate)} • Currency: INR (₹)</div>
        <div class="holder-block">
          <div class="holder-label">Account holder</div>
          <div class="holder-name">${esc(params.clientName)}</div>
          <div class="holder-addr">${esc(params.clientAddress || "Registered client account")}</div>
        </div>
        <div class="details-grid">
          <div class="detail-item"><label>Account code</label><span>${esc(params.clientCode)}</span></div>
          <div class="detail-item"><label>PAN</label><span>${esc(params.pan || "—")}</span></div>
          <div class="detail-item"><label>GSTIN</label><span>${esc(params.gstin || "Unregistered")}</span></div>
          <div class="detail-item"><label>Statement date</label><span>${esc(params.statementDate)}</span></div>
          <div class="detail-item"><label>Relationship manager</label><span>${esc(params.relationshipManager || "Unassigned")}</span></div>
          <div class="detail-item"><label>Statement no.</label><span>${esc(params.statementNumber)}</span></div>
        </div>
        <div class="page-footer">
          <span>Confidential. Prepared for the account holder only.</span>
          <span>Page 1 of ${totalPages}</span>
        </div>
      </div>
    </div>
  </section>

  <!-- SUMMARY PAGE -->
  <section class="sheet">
    <div class="running-header">
      <span>${esc(firmName)}</span>
      <span>Statement ${esc(params.statementNumber)}</span>
    </div>
    <h2 class="section-title">Account summary</h2>
    <div class="summary-hero">
      <div>
        <div class="hero-label">Closing outstanding balance</div>
        <div class="hero-balance">${esc(fmtINR(closingBalance))}</div>
      </div>
      <div class="hero-metrics">
        <div class="metric"><label>Opening</label><span>${esc(fmtINR(openingBalance))}</span></div>
        <div class="metric"><label>Total debits</label><span>${esc(fmtINR(totalDebits))}</span></div>
        <div class="metric"><label>Total credits</label><span>${esc(fmtINR(totalCredits))}</span></div>
        <div class="metric"><label>Transactions</label><span>${computed.length}</span></div>
      </div>
    </div>
    <div class="chart-box">
      <div class="chart-caption">Running outstanding balance trend (${esc(fmtINR(minVal))} – ${esc(fmtINR(maxVal))})</div>
      <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:140px;display:block;">
        <line x1="${padX}" y1="${padY}" x2="${chartW - padX}" y2="${padY}" stroke="#ece7dc" stroke-width="1" />
        <line x1="${padX}" y1="${chartH / 2}" x2="${chartW - padX}" y2="${chartH / 2}" stroke="#ece7dc" stroke-width="1" stroke-dasharray="3 3" />
        <line x1="${padX}" y1="${chartH - padY}" x2="${chartW - padX}" y2="${chartH - padY}" stroke="#d9d4c7" stroke-width="1" />
        <polyline fill="none" stroke="#0d1a2b" stroke-width="2" points="${points}" />
      </svg>
    </div>
    <div class="analysis-grid">
      <div class="analysis-col">
        <h3>Subscribed services</h3>
        ${
          params.subscribedServices && params.subscribedServices.length > 0
            ? params.subscribedServices
                .map(
                  (s) =>
                    `<div class="analysis-row"><span>${esc(s.name)} (${esc(s.status)})</span><span>${s.fee ? esc(fmtINR(s.fee)) : "—"}</span></div>`
                )
                .join("")
            : `<div class="analysis-row"><span>No subscribed services recorded.</span><span>—</span></div>`
        }
      </div>
      <div class="analysis-col">
        <h3>Task status analysis</h3>
        ${
          params.taskStatusSummary && params.taskStatusSummary.length > 0
            ? params.taskStatusSummary
                .map(
                  (t) =>
                    `<div class="analysis-row"><span>${esc(t.status)}</span><span>${t.count}</span></div>`
                )
                .join("")
            : `<div class="analysis-row"><span>No tasks recorded.</span><span>0</span></div>`
        }
      </div>
    </div>
    <div class="analysis-grid">
      <div class="analysis-col">
        <h3>Collection &amp; billing analysis</h3>
        <div class="analysis-row"><span>Collection recovery rate</span><span>${totalDebits > 0 ? ((totalCredits / totalDebits) * 100).toFixed(1) : "0.0"}%</span></div>
        <div class="analysis-row"><span>Invoices raised</span><span>${computed.filter((c) => c.amount > 0).length}</span></div>
        <div class="analysis-row"><span>Payments received</span><span>${computed.filter((c) => c.payment > 0).length}</span></div>
        <div class="analysis-row"><span>Net outstanding balance</span><span>${esc(fmtINR(closingBalance))}</span></div>
      </div>
      <div class="analysis-col">
        <h3>Client profile &amp; onboarding details</h3>
        <div class="analysis-row"><span>Legal name</span><span>${esc(params.legalName || params.clientName)}</span></div>
        <div class="analysis-row"><span>Account code</span><span>${esc(params.clientCode)}</span></div>
        <div class="analysis-row"><span>Constitution</span><span>${esc(params.constitution || "—")}</span></div>
        <div class="analysis-row"><span>Industry</span><span>${esc(params.industry || "—")}</span></div>
        <div class="analysis-row"><span>PAN</span><span>${esc(params.pan || "—")}</span></div>
        <div class="analysis-row"><span>GSTIN</span><span>${esc(params.gstin || "Unregistered")}</span></div>
        <div class="analysis-row"><span>Email</span><span>${esc(params.email || "—")}</span></div>
        <div class="analysis-row"><span>Phone</span><span>${esc(params.phone || "—")}</span></div>
        <div class="analysis-row"><span>Address</span><span>${esc(params.clientAddress || "—")}</span></div>
        <div class="analysis-row"><span>Relationship manager</span><span>${esc(params.relationshipManager || "Unassigned")}</span></div>
      </div>
    </div>
    <div class="notice-block">
      <h3>Account reconciliation</h3>
      <p>Opening balance (${esc(fmtINR(openingBalance))}) + Total debits (${esc(fmtINR(totalDebits))}) − Total credits (${esc(fmtINR(totalCredits))}) = Closing outstanding balance (<strong>${esc(fmtINR(closingBalance))}</strong>).</p>
    </div>
    <div class="page-footer">
      <span>${esc(params.clientName)} (${esc(params.clientCode)})</span>
      <span>Page 2 of ${totalPages}</span>
    </div>
  </section>

  ${ledgerPagesHtml}

  <!-- NOTICES PAGE -->
  <section class="sheet">
    <div class="running-header">
      <span>${esc(firmName)}</span>
      <span>Statement ${esc(params.statementNumber)}</span>
    </div>
    <h2 class="section-title">Important notices</h2>
    <div class="notice-block">
      <h3>30-day dispute notice</h3>
      <p>Please review this statement carefully. Any discrepancy in invoiced amounts, receipts, or set-off entries should be reported to our accounts team within 30 days of the statement date.</p>
    </div>
    <div class="notice-block">
      <h3>Reading your statement</h3>
      <p>Debits represent invoices raised for services rendered. Credits represent payments or advances received. The running balance reflects your net outstanding payable at each entry.</p>
    </div>
    <div class="notice-block">
      <h3>Contact &amp; fraud safety</h3>
      <p>Always verify bank account details before initiating NEFT/RTGS/UPI transfers. For assistance, contact your Relationship Manager or reach our billing desk directly.</p>
    </div>
    <div class="page-footer">
      <span>${esc(firmName)} • Confidential</span>
      <span>Page ${totalPages} of ${totalPages}</span>
    </div>
  </section>
</body>
</html>`;
}
