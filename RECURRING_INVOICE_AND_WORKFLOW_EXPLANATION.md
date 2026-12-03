# Complete End-to-End Guide: Workflow Creation, Task Management, Billing, Recurring Invoices & Maker–Checker Approval

This document provides a comprehensive, step-by-step technical and operational breakdown of the entire lifecycle within the Linear Audit PMS application:
1. **Creating the Workflow Template**
2. **Instantiating Workflows & Adding Deliverable Tasks**
3. **Configuring Deliverable Task Billing (Fee Items, OPE, Taxes & Advances)**
4. **Creating Recurring Retainer Invoices (Exclusively Linked to Workflows)**
5. **Running the Automated Recurring Scheduler (With Anti-Duplicate Protection)**
6. **Central Maker–Checker Invoice Authorization & Accounting Reconciliation**

---

## Complete Lifecycle Flowchart

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
                           STAGE 1: CREATE WORKFLOW TEMPLATE                                   
     - Location: /workflows -> "Create Workflow"                                               
     - Define Milestones -> Stages -> Sub-Stages -> Template Tasks                             
     - Set Start Day Offsets (start_day_offset), Duration (duration_days), & Checklists        
     - Bind to Service Catalog (e.g., "Corporate Statutory Audit & GST Retainer")              
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
                      STAGE 2: INSTANTIATE WORKFLOW & ADD TASKS TO CLIENT                      
     - Trigger A: Client Onboarding Cascade (addServiceEngagementCascade)                      
     - Trigger B: Template Sync (syncWorkflowTasksToSubscribedClients)                         
     - Trigger C: Direct Task Creation under Workflow (addTask)                                
     - Result: Active deliverables with computed calendar due dates & assigned staff        
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
                         STAGE 3: CONFIGURE TASK BILLING OVERVIEW                              
     - Staff executes tasks and marks deliverables as "Completed"                              
     - Configure TaskBillingPayload on the task:                                               
         * Agreed Professional Fee Items (Base amounts)                                        
         * Out-of-Pocket Expenses: Taxable Reimbursements vs. Pure Agent Exempt                
         * GST Tax Splitting: CGST (9%) + SGST (9%) or IGST (18%)                              
         * Automatic Deduction against Client Advance Ledger Balance                           
     - Status progression: "draft" -> "saved_billing" -> "invoiced"                            
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
                  STAGE 4: CREATE RECURRING INVOICE (RETAINER SCHEDULE)                        
     - Location: /invoices/recurring -> "Create Recurring Invoice"                             
     - MANDATORY ANCHOR: Must select Client AND linked Workflow Concept                        
     - Choose Frequency: Weekly (+7d), Monthly (+1m), Quarterly (+3m), Yearly (+1y)            
     - STRICT INTEGRITY GUARANTEES:                                                            
         1. Zero orphan retainers (throws error if workflow_id is missing)                     
         2. Auto-provisions deliverable task under workflow if not already present             
         3. Automatically injects & syncs TaskBillingPayload with schedule details             
         4. Assigns Schedule Code: REC-2026-XXXX                                               
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
                   STAGE 5: RUN RECURRING SCHEDULER & ANTI-DUPLICATE ENGINE                    
     - Automated firm cron or Manual Run: triggerRecurringScheduler()                          
     - Scans active schedules where next_billing_date <= today                                 
     - DUAL IDEMPOTENCY LOCKS (PREVENT DUPLICATES):                                            
         * Lock 1: Skips if an InvoiceRequest is already "Pending Approval" for schedule       
         * Lock 2: Skips if invoice was already generated for schedule today                   
     - Generates InvoiceRequest linked to Workflow Task (SAC Code 998311, GST split)           
     - Pushes next_billing_date forward by frequency (+1 month, +3 months, etc.)               
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
                    STAGE 6: CENTRAL MAKER–CHECKER APPROVAL GATEKEEPER                         
     - Location: /invoices/approval                                                            
     - Maker Role: Staff / Managers submit requests                                            
     - Checker Role: Managing Partner / Finance Head holds exclusive authority                 
                                                                                               
          ┌────────────────────────────────┴────────────────────────────────┐                  
          ▼                                                                 ▼                  
     [ REJECT ]                                                        [ APPROVE ]             
     - Mandatory rejection reason recorded                             - Issues Official       
     - Request status -> "Rejected"                                      Invoice Number        
     - Reserved billing lock & advances                                  (INV-2026-XXXX)       
       released back to "draft"                                        - RECONCILES            
     - Audit Log: action="REJECTED"                                      Workflow Task         
                                                                         Billing to "Billed│
                                                                       - Posts to Accounts     
                                                                         Receivable Ledger     
                                                                       - Syncs to Client       
                                                                         Portal Download       
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Detailed Step-by-Step Breakdown

### STAGE 1: Creating the Workflow Template
* **Where**: Workflow Master (`/workflows`) or Workflow Detail (`/workflows/[id]`)
* **Underlying Model**: `WorkflowTemplate` in `src/lib/data/store.ts`
* **Hierarchy**:
  ```text
  WorkflowTemplate (e.g. WF-STAT-001 "Corporate Statutory Audit & Tax Retainer")
    └── Milestones (e.g. Planning & Risk Assessment, Substantive Vouching, Audit Sign-off)
          └── Stages (e.g. Ledger Audit, Bank Reconciliation, Tax Compliance)
                └── Sub-Stages (e.g. GSTR-2B vs Books, TDS 26AS Matching)
                      └── Template Tasks (Deliverables)
                            ├── Checklist Subtasks (Specific action items)
                            └── Document Templates (Required workpapers & statutory forms)
  ```
* **Key Properties**:
  - `workflow_code`: Unique identifier (e.g., `WF-2026-001`).
  - `service_id` & `service_name`: Bound to a service in the Services Catalog.
  - `start_day_offset`: Relative start date offset from engagement start (e.g. Day 0, Day 15).
  - `duration_days`: Expected working days to complete the deliverable.
  - `assigned_role`: Role responsible (Senior Consultant, Audit Senior, Practice Admin).

---

### STAGE 2: Instantiating the Workflow & Adding Tasks to Client
Workflows become actionable deliverables for clients via three pathways:
1. **Client Onboarding Cascade (`addServiceEngagementCascade`)**:
   - During New Client Onboarding, selecting a service automatically matches the published `WorkflowTemplate`.
   - The store creates the client service engagement, calculates milestone deadlines from offsets:
     $$\text{due\_date} = \text{engagement\_start\_date} + \text{start\_day\_offset} + \text{duration\_days}$$
   - Assigns deliverable tasks and subtasks to the Relationship Manager or staff.
2. **Bulk Workflow Synchronization (`syncWorkflowTasksToSubscribedClients`)**:
   - If administrators update a workflow template (e.g. new tax checklist item), clicking sync injects newly added tasks across all active subscribed client engagements without duplicating work.
3. **Direct Task Creation (`addTask`)**:
   - Team members or automated modules create tasks directly linked to `workflow_id` and `client_id`.

---

### STAGE 3: Configuring Deliverable Task Billing Overview
Once tasks are executed:
1. **Task Execution**: Senior staff and managers vouch records, complete workpapers, and mark task status as `Completed`.
2. **Task Billing Configuration (`TaskBillingPayload`)**:
   - Accessed from the Task modal or Single Invoice generator.
   - **Agreed Fee Items**: Specific line items describing services rendered and professional fees.
   - **Reimbursements**: Segregated into **Taxable Reimbursements** (18% GST applies) and **Pure Agent Expenses** (exempt government statutory fees).
   - **Taxes**: Automatically splits taxes based on client place of supply (Intrastate: CGST 9% + SGST 9%; Interstate: IGST 18%).
   - **Advance Set-Off**: Automatically checks client advance balance and sets off the invoice total.
3. **Status Progression**:
   - `draft` &rarr; Editable by staff.
   - `saved_billing` &rarr; Confirmed locally.
   - `invoiced` &rarr; Locked upon submission to approval queue.

---

### STAGE 4: Creating the Recurring Retainer (Exclusively Linked to Workflow)
* **Where**: Recurring Invoices Screen (`/invoices/recurring`) &rarr; **"Create Recurring Invoice"**
* **Method**: `pmsStore.createRecurringInvoice()`

#### Mandatory Integrity Rules:
1. **Workflow Selection is Required**:
   ```ts
   if (!input.workflow_id) {
     throw new Error("Every recurring invoice schedule must be exclusively linked to an existing client Workflow.");
   }
   ```
2. **Automatic Deliverable Task Linking**:
   - The store checks if a task exists under this client and workflow.
   - If not found, it **automatically creates a Deliverable Task** under the workflow (`addTask`).
3. **Task Billing Overview Synchronization**:
   - The store immediately constructs and attaches a `TaskBillingPayload` to the deliverable task.
   - Sets `recurring_schedule_id: id` and `recurring_schedule_code: schedule_code` (e.g., `REC-2026-0001`).
   - Populates fee line items with the recurring retainer title and base amount.
4. **Schedule Configuration**:
   - **Frequency**: Choice of `Weekly`, `Monthly`, `Quarterly`, `Half-Yearly`, `Yearly`.
   - **Base Amount & GST**: Fixed contractual fee + 18% GST.
   - **Status**: Set to `Active`.
   - `next_billing_date` initialized to start date.
   - `auto_submit_for_approval` set to `true`.

---

### STAGE 5: Running the Recurring Scheduler & Anti-Duplicate Engine
* **Method**: `pmsStore.triggerRecurringScheduler()`
* Can be run on an automated firm schedule or manually triggered by clicking **"Run Scheduler Check"**.

#### Step-by-Step Scheduler Execution & Anti-Duplicate Locks:
1. **Due Schedule Detection**:
   - Scans all `RecurringInvoice` records where:
     $$\text{status} = \text{"Active"} \quad \text{AND} \quad \text{next\_billing\_date} \le \text{today}$$
2. **Guardrail 1 (Pending Approval Lock)**:
   - Skips schedule if an `InvoiceRequest` is already in the approval queue with `status: "Pending Approval"`. This prevents duplicate requests if the scheduler is run multiple times before the checker acts.
3. **Guardrail 2 (Daily Generation Lock)**:
   - Skips schedule if an invoice was already generated today (`schedule.last_generated_date === today`).
4. **InvoiceRequest Generation**:
   - Emits an `InvoiceRequest` containing:
     - `request_type: "recurring"`
     - `recurring_invoice_id: schedule.id`
     - `workflow_id: schedule.workflow_id`
     - `task_id: task.id`
     - SAC Code: `998311` (Legal & Accounting Services)
     - Full tax breakdown (CGST/SGST/IGST)
     - `status: "Pending Approval"`
5. **Cycle Advancement**:
   - Automatically pushes `next_billing_date` forward by its frequency:
     - Monthly: +1 month
     - Quarterly: +3 months
     - Yearly: +1 year
   - Increments `invoices_generated_count` by 1.
   - Stamps `last_generated_date` with today's date.
   - Records `SUBMITTED` audit trail in `InvoiceApprovalLog`.

---

### STAGE 6: Central Maker–Checker Approval Gatekeeper & Reconciliation
* **Where**: Invoice Approval Hub (`/invoices/approval`)
* **Maker Role**: Senior staff, task managers, and the automated scheduler submit requests.
* **Checker Role**: Managing Partner and Finance Head hold exclusive authorization authority.

#### Decision Pathways:
1. **IF REJECTED (`rejectInvoiceRequest`)**:
   - Checker must provide a mandatory rejection reason (e.g., *"Adjust out-of-pocket reimbursements; tax rate incorrect"*).
   - Request status set to `Rejected`.
   - Reserved task billing lock and advance holds are released back to `draft`.
   - Immutable audit trail recorded with `action: "REJECTED"`.

2. **IF APPROVED (`approveInvoiceRequest`)**:
   - **Official GST Tax Invoice Issuance**: System generates sequential tax number: `INV-2026-XXXX`.
   - **Accounts Receivable Posting**: Placed into central Invoice Register and `/accounts-receivable`.
   - **Client Portal Sync**: Downloadable PDF immediately available to client.
   - **Workflow Reconciliation**: The associated Deliverable Task billing status is automatically updated to **`Billed`** and billed amounts are locked.
   - **Audit Trail**: Logs `action: "APPROVED"` with approver name, timestamp, and remarks.

---

## Technical Data Model Integrity Matrix

| Field | Source Table | Target Entity | Integrity Purpose |
| :--- | :--- | :--- | :--- |
| `workflow_id` | `WorkflowTemplate` | `RecurringInvoice` | Permanently anchors retainer to parent workflow |
| `task_id` | `Task` | `InvoiceRequest` | Links recurring billing to actionable deliverable work |
| `recurring_schedule_id` | `RecurringInvoice` | `TaskBillingPayload` | Mirrors retainer details directly into Task Billing Overview |
| `billing_status` | Approval Engine | `Task.billing_status` | Automatically updates workflow deliverable to "Billed" |
| `next_billing_date` | Scheduler Engine | `RecurringInvoice` | Advances cycle date and prevents duplicate billing |

---

*This architecture guarantees complete transparency, zero orphan billing records, full statutory auditability, and synchronized accounting integrity.*
