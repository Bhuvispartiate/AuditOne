# Workflow, Recurring Invoice & Approval Architecture Guide

This document provides a factual, end-to-end breakdown of how **Workflows**, **Deliverable Task Billings**, **Recurring Invoices**, and the **Invoice Approval & Permission Engine** operate within the PMS application, based directly on the actual codebase implementation (`src/lib/data/store.ts`, `src/pages/workflows/`, `src/pages/invoices/recurring/page.tsx`, and `src/pages/invoices/approval/page.tsx`).

---

## Table of Contents
1. [Core Architectural Overview](#1-core-architectural-overview)
2. [How Workflows Are Created & Cascaded](#2-how-workflows-are-created--cascaded)
3. [How Workflow Tasks Connect to Deliverable Invoicing](#3-how-workflow-tasks-connect-to-deliverable-invoicing)
4. [How Recurring Invoices Work (Retainer Engine)](#4-how-recurring-invoices-work-retainer-engine)
5. [The Permission & Approval Workflow (Maker-Checker Engine)](#5-the-permission--approval-workflow-maker-checker-engine)
6. [Complete Step-by-Step Data Flow Diagram](#6-complete-step-by-step-data-flow-diagram)

---

## 1. Core Architectural Overview

The application separates billable financial generation into distinct pipelines:
- **Pipeline A: Service Workflows & Deliverables**: Service delivery templates broken into Milestones, Stages, Sub-Stages, and Tasks. Billing is derived from completed task deliverables and fee overviews.
- **Pipeline B: Recurring Retainers (`RecurringInvoice`)**: Periodic, scheduled retainer contracts (Monthly, Quarterly, Half-Yearly, Yearly, Weekly) independent of task completion or tied to ongoing advisory engagements.
- **Pipeline C: Central Invoice Approval Engine (`InvoiceRequest` & `InvoiceApprovalLog`)**: The gatekeeper. No invoice is issued directly with an official GST number. Every invoice (single deliverable, recurring cycle, or bulk batch) must pass through a strict **maker-checker authorization system** before it becomes a finalized legal tax document.

---

## 2. How Workflows Are Created & Cascaded

### A. Creation of Workflow Templates
* **Location**: `src/pages/workflows/page.tsx` & `src/pages/workflows/[id]/page.tsx`
* **Hierarchy**:
  ```text
  WorkflowTemplate
    └── Milestones (e.g., Planning, Execution, Sign-off)
          └── Stages (e.g., Data Ingestion, Verification)
                └── Sub-Stages (e.g., Bank Reconciliation, Ledger Audit)
                      └── Template Tasks (Deliverables)
                            ├── Subtasks (Checklist items)
                            └── Document Attachments (Workpapers, forms)
  ```
* **Key Properties of a Workflow**:
  - `workflow_code`: Unique identifier (e.g., `WF-STAT-001`).
  - `service_id` & `service_name`: Linked to a service in the Services Catalog (e.g., "Statutory Audit", "Monthly GST Retainer").
  - `template_tasks`: Deliverables containing relative start offsets (`start_day_offset`), expected duration (`duration_days`), assigned roles, priority, checklist subtasks, and document templates.

### B. Instantiating a Workflow for a Client
Workflows become active deliverables through two mechanisms:
1. **Client Onboarding Engagement Cascade (`addServiceEngagementCascade`)**:
   - When a client subscribes to a service (e.g., during New Client Onboarding), the system matches the service to the published `WorkflowTemplate`.
   - It automatically generates the client service engagement, calculates milestone deadlines from offsets, and creates the deliverables and subtasks assigned to the designated Relationship Manager or staff.
2. **Bulk Workflow Synchronization (`syncWorkflowTasksToSubscribedClients`)**:
   - If an administrator modifies or publishes an updated workflow template, they can trigger synchronization. The system scans all active client engagements linked to that service and injects newly added template tasks without duplicating existing deliverables.

---

## 3. How Workflow Tasks Connect to Deliverable Invoicing

Once workflow tasks are created and assigned to team members:

1. **Task Execution & Completion**:
   - Senior staff and managers execute the deliverable tasks (vouching, drafting workpapers, statutory filings).
   - Once work is complete, the task status is marked as `Completed`.

2. **Task Billing Overview Configuration (`TaskBillingPayload`)**:
   - For every task, a billing overview can be configured containing:
     - **Agreed Fee Items**: Line items describing the professional service rendered and base amount.
     - **Reimbursements**: Segregated into Taxable Reimbursements or Pure Agent (exempt) out-of-pocket expenses.
     - **GST & Taxes**: CGST + SGST (Intrastate) or IGST (Interstate) at 18% (or custom rate).
     - **Advance Adjustment**: Automatic deduction against client advance ledger balances.
   - Status progression:
     - `draft` / `saved_billing` → Editable by team members.
     - `invoiced` → Locked when submitted for formal invoice authorization.

3. **Submitting Deliverable for Invoice Approval (`submitTaskBillingForApproval`)**:
   - The user clicks **Submit for Approval** on the task or from the **Single Invoice** screen.
   - The system validates that the task is linked to a client and has billing line items.
   - An `InvoiceRequest` record is generated with:
     - `request_type: "single"`
     - SAC Code `998311` (Legal and Accounting Services)
     - Full tax breakdown (CGST, SGST, IGST)
     - `status: "Pending Approval"`
   - An audit trail entry (`InvoiceApprovalLog`) is recorded with `action: "SUBMITTED"`.

---

## 4. How Recurring Invoices Work (Retainer Engine)

### A. Purpose & Independence
* **Location**: `src/pages/invoices/recurring/page.tsx`
* **Underlying Model**: `RecurringInvoice` in `src/lib/data/store.ts`
* Recurring invoices represent **scheduled periodic retainers** (e.g., Monthly GST Retainer, Quarterly Audit Advisory) where billing occurs on a calendar cycle regardless of whether tasks are open or closed.

### B. Creating a Recurring Retainer Schedule (`createRecurringInvoice`)
Administrators configure a retainer schedule by providing:
- **Client**: Target client entity.
- **Retainer Title**: Descriptive service title (e.g., *"Monthly Corporate Retainer & GST Compliance"*).
- **Billing Frequency**: Choice of:
  - `Weekly` (+7 days)
  - `Monthly` (+1 month)
  - `Quarterly` (+3 months)
  - `Half-Yearly` (+6 months)
  - `Yearly` (+1 year)
- **Base Amount (₹)**: Taxable fee before taxes.
- **GST Rate**: Default 18% (or custom).
- **Start Date & End Date**: Duration of the retainer contract.
- **Notes / Terms**: Custom terms for payment.

**Resulting Record**:
- System generates code: `REC-YYYY-XXXX` (e.g., `REC-2026-0001`).
- Status set to `Active`.
- `next_billing_date` initialized to the start date.
- `invoices_generated_count` initialized to `0`.
- `auto_submit_for_approval` set to `true`.

### C. The Recurring Scheduler Trigger (`triggerRecurringScheduler`)
Billing cycles can be checked either on an automated firm schedule or on demand via the **Run Scheduler Check** button:

1. **Due Schedule Inspection**:
   - The scheduler scans all `RecurringInvoice` records where:
     $$\text{status} = \text{"Active"} \quad \text{AND} \quad \text{next\_billing\_date} \le \text{today}$$
2. **Invoice Request Generation**:
   - For every due schedule, the scheduler creates an `InvoiceRequest`:
     - `request_type: "recurring"`
     - `recurring_invoice_id: schedule.id`
     - Description: `"{Title} ({Frequency} Retainer)"`
     - SAC Code: `998311`
     - Base Amount + Tax Calculation (CGST/SGST or IGST)
     - `status: "Pending Approval"`
3. **Advancing the Billing Cycle**:
   - The schedule's `next_billing_date` is automatically pushed forward by its frequency:
     - If Monthly on Nov 26 → Next date becomes Dec 26.
   - `last_generated_date` is stamped with today's date.
   - `invoices_generated_count` is incremented by 1.
4. **Audit Trail Logging**:
   - An `InvoiceApprovalLog` entry is inserted:
     - `action: "SUBMITTED"`
     - `actor_name: "Recurring Billing Scheduler"`
     - Note: *"Automated cycle triggered for retainer schedule REC-2026-XXXX. Next cycle: YYYY-MM-DD."*

---

## 5. The Permission & Approval Workflow (Maker-Checker Engine)

To protect the firm against unauthorized tax document generation, **all invoices must be authorized** through the Invoice Approval screen (`/invoices/approval`).

```
[Employee / Task Manager]
   or [Automated Scheduler]
              │
              ▼
   (Creates InvoiceRequest)
   Status: "Pending Approval"
              │
              ▼
    [Invoice Approval Hub]  ◄── Admin / Partner / Finance Head
              │
      ┌───────┴───────┐
      ▼               ▼
  [APPROVE]       [REJECT]
```

### A. Role Permissions
- **Staff / Trainees / Managers (Makers)**:
  - Can draft billing overviews on tasks.
  - Can configure recurring retainer schedules.
  - Can submit requests for approval.
  - *Cannot* assign an official GST invoice number or finalize tax documents.
- **Admin / Managing Partner / Finance Head (Checkers)**:
  - Can access `/invoices/approval`.
  - Can inspect line items, client GSTIN, SAC codes, place of supply, and advance set-offs.
  - Holds exclusive authority to execute **Approve** or **Reject**.

### B. What Happens When an Invoice Request is Approved (`approveInvoiceRequest`)
1. **Official GST Invoice Issuance (`addInvoice`)**:
   - System assigns an official sequential invoice number (`INV-2026-XXXX`).
   - Copies client legal address, GSTIN, and line items.
   - Sets status to `Finalized`.
2. **Financial Register & Accounts Receivable**:
   - The invoice is placed into the central Invoice Register (`/invoices`) and **Accounts Receivable** (`/accounts-receivable`).
   - The client portal immediately displays the finalized invoice with full print and PDF download capabilities.
3. **Deliverable Task Reconciliation**:
   - If the request originated from a deliverable task, the billed amount is credited, pending amounts are cleared, and the task billing status moves to `Billed` or `Partially Billed`.
4. **Request & Audit Update**:
   - The `InvoiceRequest` status is updated to `Approved` with references to `generated_invoice_id` and `generated_invoice_number`.
   - Immutable audit log logged: `APPROVED` with `actor_name`, `approved_at`, and approval remarks.

### C. What Happens When an Invoice Request is Rejected (`rejectInvoiceRequest`)
1. The approver must provide a mandatory rejection reason (e.g., *"Incorrect GST rate applied; please adjust out-of-pocket reimbursements"*).
2. The `InvoiceRequest` status is set to `Rejected`.
3. If linked to a deliverable task, reserved pending amounts are released so the staff member can correct the draft and resubmit.
4. An immutable audit log entry is recorded with `action: "REJECTED"` and the admin's explanation.

---

## 6. Complete Step-by-Step Data Flow Diagram

```
+-----------------------------------------------------------------------------------------+
|                                1. SERVICE WORKFLOW SETUP                                |
|  - Define Template: Milestones -> Stages -> Sub-Stages -> Deliverable Tasks             |
|  - Published to Service Catalog (e.g., Corporate Retainer, Statutory Audit)            |
+-----------------------------------------------------------------------------------------+
                                             |
                                             v
+-----------------------------------------------------------------------------------------+
|                               2. CLIENT SUBSCRIPTION / CONTRACT                         |
|  - Client Onboarded & Subscribed to Service Engagement                                  |
|  - Workflows auto-cascade tasks OR Admin creates Recurring Retainer Schedule            |
+-----------------------------------------------------------------------------------------+
                     |                                              |
                     | [Deliverable Path]                           | [Retainer Path]
                     v                                              v
+-----------------------------------------+    +------------------------------------------+
|          TASK BILLING OVERVIEW          |    |        RECURRING INVOICE SCHEDULE        |
| - Staff finishes deliverable tasks      |    | - Schedule: REC-2026-0001 (Monthly)      |
| - Fee items & reimbursements added      |    | - Base fee: Rs. 25,000 + 18% GST         |
| - Advance adjustments calculated        |    | - Auto-checks next_billing_date <= today |
| - Submitter clicks "Submit for Approval"|    | - Scheduler generates InvoiceRequest     |
+-----------------------------------------+    +------------------------------------------+
                     \                                              /
                      \                                            /
                       v                                          v
+-----------------------------------------------------------------------------------------+
|                           3. INVOICE REQUEST QUEUE (CENTRAL HUB)                        |
|  - Status: "Pending Approval"                                                           |
|  - Contains SAC 998311, GST tax split (CGST+SGST/IGST), Client GSTIN                    |
|  - Recorded in Audit Trail as "SUBMITTED"                                               |
+-----------------------------------------------------------------------------------------+
                                             |
                                             v
+-----------------------------------------------------------------------------------------+
|                          4. CHECKER AUTHORIZATION (/invoices/approval)                  |
|  - Partner / Finance Admin reviews request and checks tax legality                     |
|                                                                                         |
|       [ REJECT ]                                              [ APPROVE ]               |
|            |                                                       |                    |
|            v                                                       v                    |
|  - Mandatory reason recorded                          - Generates Official Invoice      |
|  - Status -> "Rejected"                                 (e.g., INV-2026-0142)           |
|  - Released back to draft                             - Moves to Accounts Receivable    |
|                                                       - Updates Task Billing to Billed  |
|                                                       - Next billing date advanced      |
+-----------------------------------------------------------------------------------------+
```

---

*File generated directly from Linear Audit PMS production logic.*
