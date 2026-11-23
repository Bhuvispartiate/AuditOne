# OXIS PMS – Finance & Billing Architecture & Master Roadmap

This document serves as the complete technical, functional, and structural roadmap for the restructured **Finance & Billing** module in **OXIS PMS (Linear Audit PMS)**.

---

## 1. Master Finance & Billing Mind Map (Complete Architecture)

```mermaid
flowchart LR
    %% Central Root
    ROOT(["OXIS PMS<br/><b>Finance & Billing Module</b>"]):::rootNode

    %% -------------------------------------------------------------
    %% Branch 1: Task Billing Overview
    %% -------------------------------------------------------------
    ROOT --> B_TASK["<b>1. Task Billing Overview</b><br/><i>(Inside Task Details Dialog)</i>"]:::secNode
    
    B_TASK --> T_HIER["Task Hierarchy:<br/>Client → Category → Subgroup → Task → Subtasks"]
    B_TASK --> T_TYPE["Billing Type:<br/>• Billable<br/>• Non-billable"]
    B_TASK --> T_FEES["Dynamic Fee Items:<br/>• Fee Title<br/>• Description<br/>• Amount (₹)<br/>• Tax Configuration (GST %)"]
    B_TASK --> T_ADV["Advance Adjustment:<br/>• Linked to Client Advance Ledger<br/>• Strictly capped at Available Balance<br/>• Prevents overdrafts"]
    B_TASK --> T_REIMB["Reimbursements:<br/>• Taxable (Included in GST base)<br/>• Non-Taxable Pure Agent (Excluded from GST)"]
    B_TASK --> T_CALC["Summary Calculation Engine:<br/>• Service Subtotal<br/>• Taxable Base = Fees + Taxable Reimb.<br/>• GST = CGST + SGST or IGST<br/>• Net Payable = Taxable + GST + NonTax - Advance"]
    B_TASK --> T_ACT["Actions & Gatekeeper:<br/>• Save Draft (WIP)<br/>• Save Billing (Locked)<br/>• Task Completed → Eligible for Single Invoice"]

    %% -------------------------------------------------------------
    %% Branch 2: Single Invoice Module
    %% -------------------------------------------------------------
    ROOT --> B_SINGLE["<b>2. Single Invoice</b><br/><i>(/invoices/single)</i>"]:::secNode

    B_SINGLE --> S_SOURCE["Data Source:<br/>Exclusively completed tasks with saved billing payloads"]
    B_SINGLE --> S_TAB1["<b>Tab 1: Draft Invoices</b><br/>• Displays eligible task billing payloads<br/>• Client, Task, Fee breakdown, Tax, Net amount<br/>• Full inline editing before submission<br/>• Multi-select batching checkboxes"]
    B_SINGLE --> S_ACTION["Submission Engine:<br/>'Submit Selected for Approval' → Routes to Central Approval"]
    B_SINGLE --> S_TAB2["<b>Tab 2: Saved Invoices</b><br/>• Finalized & approved invoices<br/>• Invoice Number, Date, Grand Total, Tax<br/>• Payment Status Badge (Paid / Partial / Unpaid)<br/>• PDF Download & Detailed Audit View"]

    %% -------------------------------------------------------------
    %% Branch 3: Bulk Invoice Module
    %% -------------------------------------------------------------
    ROOT --> B_BULK["<b>3. Bulk Invoice</b><br/><i>(/invoices/bulk)</i>"]:::secNode

    B_BULK --> BK_INDEP["Independence:<br/>Zero task or workflow dependency; standalone batch billing"]
    B_BULK --> BK_CREATE["+ Create Bulk Template:<br/>• Batch Code & Title<br/>• Multiple fee line items & descriptions<br/>• Configurable tax rates (18%, 12%, 5%, 0%)"]
    B_BULK --> BK_CLONE["Clone Functionality:<br/>• Queries entire Client Directory database<br/>• Live client search & multi-select<br/>• Replicates template across N clients simultaneously"]
    B_BULK --> BK_EDIT["Independent Client-Wise Drafts:<br/>• Each cloned invoice is completely isolated<br/>• Edit individual fees, discounts, or reimbursements<br/>• Modifying Client A never affects Client B"]
    B_BULK --> BK_SUBMIT["Batch Approval Submission:<br/>• 'Select All' or individual checkboxes<br/>• Submit selected batch to Central Approval queue"]

    %% -------------------------------------------------------------
    %% Branch 4: Recurring Invoice Module
    %% -------------------------------------------------------------
    ROOT --> B_REC["<b>4. Recurring Invoice</b><br/><i>(/invoices/recurring)</i>"]:::secNode

    B_REC --> R_PRESERVE["Core Principle:<br/>100% backward compatible; existing business logic preserved"]
    B_REC --> R_CONFIG["Retainer Configurations:<br/>• Client-Workflow Retainer Mapping<br/>• Frequency: Monthly, Quarterly, Semi-Annual, Annual<br/>• Start Date, Next Billing Date, End Date"]
    B_REC --> R_SCHED["Automated Engine:<br/>• Background recurring schedule triggers<br/>• Automatically generates periodic draft invoices"]

    %% -------------------------------------------------------------
    %% Branch 5: Central Invoice Approval
    %% -------------------------------------------------------------
    ROOT --> B_APP["<b>5. Central Invoice Approval</b><br/><i>(/invoices/approval)</i>"]:::secNode

    B_APP --> A_INCOMING["Incoming Sources:<br/>• Single Task Invoices<br/>• Bulk Invoice Batches<br/>• Recurring Retainer Invoices"]
    B_APP --> A_PREVIEW["Interactive Review Pane:<br/>• Line items breakdown & tax schedule<br/>• Client details, advance deductions<br/>• Submitter identity & timestamp"]
    B_APP --> A_REJECT["Rejection Workflow:<br/>• Mandatory rejection remarks / reason<br/>• Routes invoice back to editable Draft state"]
    B_APP --> A_APPROVE["Approval Workflow:<br/>• Authorizer approval remarks<br/>• Auto-generates unique sequential Invoice # (e.g. INV-2026-0001)<br/>• Generates & archives legal PDF<br/>• Locks financial fields from direct edits<br/>• Automatically publishes invoice to Accounts Receivable"]

    %% -------------------------------------------------------------
    %% Branch 6: Receipt Module
    %% -------------------------------------------------------------
    ROOT --> B_RECEIPT["<b>6. Receipt Module</b><br/><i>(/receipts)</i>"]:::secNode

    B_RECEIPT --> RC_PURPOSE["Primary Objective:<br/>Daily bank statement reconciliation & payment recording"]
    B_RECEIPT --> RC_INPUT["Receipt Parameters:<br/>• Client selection<br/>• Transaction date & amount<br/>• Bank reference / UTR transaction ID<br/>• Mode (Bank Transfer, NEFT, RTGS, UPI, Cheque)"]
    B_RECEIPT --> RC_TYPE1["<b>Receipt Type 1: Advance</b><br/>• Records advance payments before invoicing<br/>• Automatically credits Client Advance Ledger<br/>• Available for future task invoice adjustments"]
    B_RECEIPT --> RC_TYPE2["<b>Receipt Type 2: Set-off Claim</b><br/>• Settle unpaid outstanding invoices<br/>• Lists all client's pending invoices with live balances<br/>• Allocate payment across one or multiple invoices<br/>• Updates invoice status to 'Paid' or 'Partially Paid'<br/>• Excess unallocated amount automatically credits advance ledger"]
    B_RECEIPT --> RC_AUDIT["Receipt History & Vouchers:<br/>• Searchable ledger of all bank settlements<br/>• Printable official payment voucher"]

    %% -------------------------------------------------------------
    %% Branch 7: Accounts Receivable
    %% -------------------------------------------------------------
    ROOT --> B_AR["<b>7. Accounts Receivable</b><br/><i>(/accounts-receivable)</i>"]:::secNode

    B_AR --> AR_KPIS["<b>Top 7 Real-time KPI Cards:</b><br/>1. Total Invoiced (Grand total of finalized bills)<br/>2. Total Received (Total reconciled bank receipts)<br/>3. Total Outstanding (Current net market dues)<br/>4. Client Advances Held (Total unadjusted credit float)<br/>5. Partially Paid Bills (Count & remaining amount)<br/>6. Fully Settled Invoices (Count & cleared value)<br/>7. Overdue Invoices (Count & overdue balance)"]
    B_AR --> AR_TABS["<b>6 Analytical Tabs:</b><br/>• Tab 1: Overview (Cashflow metrics & aging distribution)<br/>• Tab 2: Client-wise AR (Total billed, paid, due per client)<br/>• Tab 3: Invoice-wise AR (Itemized grid of all bills & statuses)<br/>• Tab 4: Advance Balances (All client unadjusted credit balances)<br/>• Tab 5: Payment & Receipt History (Full bank settlement log)<br/>• Tab 6: Overdue Invoices (Past-due accounts for collection)"]
    B_AR --> AR_ACTIONS["Client 360 & Collections:<br/>• Client Financial 360° statement modal<br/>• One-click WhatsApp payment reminders with custom templates"]

    %% -------------------------------------------------------------
    %% Branch 8: Dual-Ledger Financial Integrity
    %% -------------------------------------------------------------
    ROOT --> B_LEDGER["<b>8. Dual-Ledger Financial Engine</b><br/><i>(Authoritative Balances)</i>"]:::secNode

    B_LEDGER --> L_ADV["<b>Client Advance Ledger (Credit Balance)</b><br/>• Stored in 'client_advance_ledger'<br/>• Increases (+) on: Advance Receipt or Set-off Excess<br/>• Decreases (-) on: Task Billing Advance Adjustment or Refund<br/>• Formula: Balance = Σ(Receipt_Adv) - Σ(Invoice_Adj + Refund)"]
    B_LEDGER --> L_AR["<b>Invoice Receivables Ledger (Debit Balance)</b><br/>• Stored in 'invoices' & 'receipt_allocations'<br/>• Increases (+) on: Approved Finalized Invoice<br/>• Decreases (-) on: Set-off Claim Allocation or Advance Adjustment<br/>• Formula: Outstanding = Net_Payable - Paid_Amount"]

    %% Class Styling
    classDef rootNode fill:#1E1E4F,stroke:#E0A95C,stroke-width:3px,color:#FFFFFF,font-size:16px;
    classDef secNode fill:#F4F4FD,stroke:#272769,stroke-width:2px,color:#1E1E4F,font-weight:bold,font-size:13px;
```

---

## 2. End-to-End Operational Workflow Diagram

```mermaid
flowchart TD
    %% Tasks Phase
    subgraph PHASE_1 ["Phase 1: Task Execution & Billing Definition"]
        T_START["Task Created & Assigned"] --> T_WORK["Work in Progress"]
        T_WORK --> T_DLG["Open Task Details → 'Billing Overview'"]
        T_DLG --> T_CONFIG["Configure Fees + Reimbursements + Advance Adjustment"]
        T_CONFIG --> T_SAVE_BILL["Save Billing (Payload Ready)"]
        T_SAVE_BILL --> T_COMPLETE["Mark Task 'Completed'"]
    end

    %% Invoicing Phase
    subgraph PHASE_2 ["Phase 2: Invoicing Channels"]
        T_COMPLETE -->|Payload Available| CH_SINGLE["Channel A: Single Invoice (/invoices/single)<br/>Select completed task payloads"]
        CH_BULK["Channel B: Bulk Invoice (/invoices/bulk)<br/>Create template → Clone across Client Directory"]
        CH_REC["Channel C: Recurring Invoice (/invoices/recurring)<br/>Automated retainer schedule trigger"]
    end

    %% Approval Phase
    subgraph PHASE_3 ["Phase 3: Central Authorization Engine"]
        CH_SINGLE -->|Submit Draft| APP_QUEUE["Central Invoice Approval Queue (/invoices/approval)"]
        CH_BULK -->|Submit Batch| APP_QUEUE
        CH_REC -->|Auto-Submit| APP_QUEUE

        APP_QUEUE --> APP_REVIEW{"Partner / Director Review"}
        APP_REVIEW -->|Rejected| APP_REJECT_ACT["Rejected with Remarks → Returns to Draft for Correction"]
        APP_REJECT_ACT --> CH_SINGLE
        APP_REJECT_ACT --> CH_BULK

        APP_REVIEW -->|Approved| APP_APPROVE_ACT["Approved by Authorizer"]
        APP_APPROVE_ACT --> APP_SEAL["1. Generate Unique Invoice Number (INV-2026-XXXX)<br/>2. Generate & Archive Official Legal PDF<br/>3. Lock Financial Fields<br/>4. Post as Active Receivable (Unpaid)"]
    end

    %% Accounts Receivable Phase
    subgraph PHASE_4 ["Phase 4: Accounts Receivable & Client Ledger"]
        APP_SEAL --> AR_POST["Published to Accounts Receivable (/accounts-receivable)"]
        AR_POST --> AR_MONITOR["Live AR Dashboard: 7 KPIs & 6 Analytical Tabs"]
    end

    %% Payment Reconciliation Phase
    subgraph PHASE_5 ["Phase 5: Daily Bank Statement Reconciliation"]
        BANK_ENTRY["Bank Statement Received"] --> REC_CREATE["+ Create Receipt (/receipts)"]
        REC_CREATE --> REC_DECIDE{"Select Receipt Type"}

        REC_DECIDE -->|Advance Payment| REC_ACT_ADV["Advance Receipt Recorded:<br/>• Credits Client Advance Ledger<br/>• Increases Available Advance Balance"]
        REC_DECIDE -->|Invoice Payment| REC_ACT_SETOFF["Set-off Claim Recorded:<br/>• Select Outstanding Invoices<br/>• Allocate Received Amount"]

        REC_ACT_SETOFF --> REC_UPDATE_INV["Update Invoices:<br/>• Increment Paid Amount<br/>• Decrement Outstanding Balance<br/>• Update Status: Partially Paid / Paid"]
        REC_UPDATE_INV --> AR_MONITOR
        REC_ACT_ADV -.->|Provides Available Funds for Deduction| T_CONFIG
    end
```

---

## 3. Financial Ledger Integrity & Formula Reference

### A. The Client Advance Balance (Credit Float)
Tracks all funds received from the client before services are rendered or before invoices are issued.
* **Database Table**: `public.client_advance_ledger`
* **Entry Types**:
  * `RECEIPT_ADVANCE`: Added via Advance Receipts or excess Set-off allocations (+).
  * `INVOICE_ADJUSTMENT`: Deducted when applied to an invoice payload (-).
  * `SET_OFF_ALLOCATION`: Applied to clear invoice debts (-).
  * `REFUND`: Returned to client (-).
* **Mathematical Formula**:
  $$\text{Available Advance Balance} = \sum(\text{RECEIPT\_ADVANCE}) - \sum(\text{INVOICE\_ADJUSTMENT} + \text{SET\_OFF\_ALLOCATION} + \text{REFUND})$$

### B. The Accounts Receivable Balance (Market Dues)
Tracks all approved, legal invoices awaiting customer payment.
* **Database Tables**: `public.invoices` and `public.receipt_allocations`
* **Mathematical Formula**:
  $$\text{Invoice Outstanding} = \text{Net Payable} - \text{Total Allocated Payments}$$
  $$\text{Client Total Outstanding} = \sum_{\text{All Finalized Invoices}}(\text{Invoice Outstanding})$$

### C. Task Billing Tax Computation Engine
* **Taxable Base**:
  $$\text{Taxable Base} = \text{Service Subtotal} + \text{Taxable Reimbursements}$$
* **GST Calculation**:
  $$\text{Total GST} = \text{Taxable Base} \times \left(\frac{\text{GST Rate}}{100}\right)$$
  *(Split into CGST + SGST for intra-state, or IGST for inter-state based on client POS)*
* **Net Payable Calculation**:
  $$\text{Net Payable} = (\text{Taxable Base} + \text{Total GST} + \text{Non-taxable Reimbursements}) - \text{Advance Adjustment}$$

---

## 4. Module Navigation Structure

```
Finance & Billing
├── Invoice
│   ├── Single Invoice          (/invoices/single)
│   ├── Bulk Invoice            (/invoices/bulk)
│   └── Recurring Invoice       (/invoices/recurring)
├── Receipt                     (/receipts)
├── Accounts Receivable         (/accounts-receivable)
└── Invoice Approval            (/invoices/approval)
```
