import React, { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate, Navigate } from "react-router-dom";
import { getConstitutionBadgeClass } from "@/lib/constitution-colors";
import {
  ArrowLeft,
  Building2,
  Landmark,
  Phone,
  Mail,
  MapPin,
  FileText,
  Briefcase,
  FolderGit2,
  CheckSquare,
  GitBranch,
  CreditCard,
  Receipt,
  FileCheck,
  History,
  Plus,
  ExternalLink,
  ShieldAlert,
  AlertCircle,
  Download,
  UploadCloud,
  CheckCircle2,
  Calendar,
  Clock,
  ListChecks,
  MessageSquare,
  Trash2,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pmsStore } from "@/lib/data/store";
import {
  isEmployeeRestricted,
  isClientAssignedToEmployee,
  isTaskAssignedToEmployee,
  collectTaskIds,
  isDocumentVisibleToEmployee,
} from "@/lib/access";
import { formatCurrency, formatDate, formatDateTime, formatBytes } from "@/lib/utils";
import {
  TaskStatus,
  Client,
  ClientConstitution,
  ClientStatus,
  ClientContact,
  ClientAddress,
  ClientBankAccount,
} from "@/types";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { ProjectTimeline } from "@/components/tasks/project-timeline";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";

export default function Client360ProfilePage() {
  if (isEmployeeRestricted(pmsStore.getCurrentUser())) {
    return <Navigate to="/dashboard" replace />;
  }

  const params = useParams();
  const navigate = useNavigate();
  const [, setRefreshKey] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [isTaskDetailOpen, setIsTaskDetailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  useEffect(() => {
    const updateIndicator = () => {
      const el = tabRefs.current[activeTab];
      if (el) {
        setTabIndicator({
          left: el.offsetLeft,
          width: el.offsetWidth,
          opacity: 1,
        });
      }
    };
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeTab]);
  const [selectedAuditLog, setSelectedAuditLog] = useState<{
    id: string;
    title: string;
    type: string;
    actor: string;
    timestamp: string;
    description?: string;
    details?: Record<string, any>;
  } | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const clientId = params.id as string;
  const client = pmsStore.getClientById(clientId);
  const employees = pmsStore.getEmployees();

  // Edit Client Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editTab, setEditTab] = useState("basic");
  const [isSavingClient, setIsSavingClient] = useState(false);

  // Deleted ID trackers to sync with DB
  const [deletedContactIds, setDeletedContactIds] = useState<string[]>([]);
  const [deletedAddressIds, setDeletedAddressIds] = useState<string[]>([]);
  const [deletedBankAccountIds, setDeletedBankAccountIds] = useState<string[]>([]);

  // Edit fields (Section A & Snapshot)
  const [editClientName, setEditClientName] = useState("");
  const [editLegalName, setEditLegalName] = useState("");
  const [editNickName, setEditNickName] = useState("");
  const [editFolderName, setEditFolderName] = useState("");
  const [editReferenceName, setEditReferenceName] = useState("");
  const [editConstitution, setEditConstitution] = useState<ClientConstitution>("Private Limited");
  const [editCategory, setEditCategory] = useState("");
  const [editNatureOfIncome, setEditNatureOfIncome] = useState("");
  const [editRelationshipManagerId, setEditRelationshipManagerId] = useState("");
  const [editStatus, setEditStatus] = useState<ClientStatus>("Active");
  const [editRemarks, setEditRemarks] = useState("");

  // Contacts (Section B)
  const [editContacts, setEditContacts] = useState<ClientContact[]>([]);
  const [newContactPerson, setNewContactPerson] = useState("");
  const [newContactDesignation, setNewContactDesignation] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactMobile, setNewContactMobile] = useState("");

  // Addresses (Section B Addresses)
  const [editAddresses, setEditAddresses] = useState<ClientAddress[]>([]);
  const [newAddressType, setNewAddressType] = useState<string>("Registered");
  const [newStreetAddress, setNewStreetAddress] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("");
  const [newPinCode, setNewPinCode] = useState("");

  // Registrations (Section C)
  const [editPan, setEditPan] = useState("");
  const [editDobOrDoi, setEditDobOrDoi] = useState("");
  const [editGstin, setEditGstin] = useState("");
  const [editCin, setEditCin] = useState("");
  const [editExtraRegs, setEditExtraRegs] = useState<
    Array<{ type: string; value: string; date_of_registration?: string; status?: "Active" | "Inactive"; remarks?: string }>
  >([]);
  const [newExtraType, setNewExtraType] = useState("TAN");
  const [newExtraValue, setNewExtraValue] = useState("");
  const [newExtraDate, setNewExtraDate] = useState("");
  const [newExtraRemarks, setNewExtraRemarks] = useState("");

  // Bank Accounts (Section D)
  const [editBankAccounts, setEditBankAccounts] = useState<ClientBankAccount[]>([]);
  const [newBankName, setNewBankName] = useState("");
  const [newAccountNumber, setNewAccountNumber] = useState("");
  const [newAccountType, setNewAccountType] = useState("Current");
  const [newIfscCode, setNewIfscCode] = useState("");
  const [newBranchName, setNewBranchName] = useState("");
  const [newUpiId, setNewUpiId] = useState("");

  // Inline edit states for existing items in Edit Client Modal
  const [editingContactIndex, setEditingContactIndex] = useState<number | null>(null);
  const [editContactDraft, setEditContactDraft] = useState<Partial<ClientContact> | null>(null);

  const [editingAddressIndex, setEditingAddressIndex] = useState<number | null>(null);
  const [editAddressDraft, setEditAddressDraft] = useState<Partial<ClientAddress> | null>(null);

  const [editingExtraRegIndex, setEditingExtraRegIndex] = useState<number | null>(null);
  const [editExtraRegDraft, setEditExtraRegDraft] = useState<{ type: string; value: string; date_of_registration?: string; status?: "Active" | "Inactive"; remarks?: string } | null>(null);

  const [editingBankIndex, setEditingBankIndex] = useState<number | null>(null);
  const [editBankDraft, setEditBankDraft] = useState<Partial<ClientBankAccount> | null>(null);

  const handleOpenEditModal = (initialTab = "basic") => {
    if (!client) return;
    setEditTab(initialTab);
    setEditClientName(client.client_name || "");
    setEditLegalName(client.legal_name || "");
    setEditNickName(client.nick_name || "");
    setEditFolderName(client.folder_name || "");
    setEditReferenceName(client.reference_name || "");
    setEditConstitution(client.constitution || "Private Limited");
    setEditCategory(client.category || "");
    setEditNatureOfIncome(client.nature_of_income || "");
    setEditRelationshipManagerId(client.relationship_manager_id || "");
    setEditStatus(client.status || "Active");
    setEditRemarks(client.remarks || "");

    const contactsList =
      client.contacts && client.contacts.length > 0
        ? [...client.contacts]
        : client.contact
          ? [{ ...client.contact }]
          : [];
    setEditContacts(contactsList);
    setDeletedContactIds([]);

    setEditAddresses(client.addresses ? [...client.addresses] : []);
    setDeletedAddressIds([]);

    setEditPan(client.registration?.pan || "");
    setEditDobOrDoi(client.registration?.dob_or_doi || "");
    setEditGstin(client.registration?.gstin || "");
    setEditCin(client.registration?.cin || "");
    setEditExtraRegs(
      client.registration?.additional_registrations
        ? [...client.registration.additional_registrations]
        : []
    );

    setEditBankAccounts(client.bank_accounts ? [...client.bank_accounts] : []);
    setDeletedBankAccountIds([]);

    setNewContactPerson("");
    setNewContactDesignation("");
    setNewContactEmail("");
    setNewContactMobile("");
    setNewAddressType("Registered");
    setNewStreetAddress("");
    setNewCity("");
    setNewState("");
    setNewPinCode("");
    setNewExtraType("TAN");
    setNewExtraValue("");
    setNewExtraDate("");
    setNewExtraRemarks("");
    setNewBankName("");
    setNewAccountNumber("");
    setNewAccountType("Current");

    setNewIfscCode("");
    setNewBranchName("");
    setNewUpiId("");

    setEditingContactIndex(null);
    setEditContactDraft(null);
    setEditingAddressIndex(null);
    setEditAddressDraft(null);
    setEditingExtraRegIndex(null);
    setEditExtraRegDraft(null);
    setEditingBankIndex(null);
    setEditBankDraft(null);

    setIsEditModalOpen(true);
  };

  const handleAddContact = () => {
    if (!newContactPerson.trim() && !newContactMobile.trim() && !newContactEmail.trim()) {
      toast.error("Please enter at least a contact person name, mobile, or email.");
      return;
    }
    const newContact: ClientContact = {
      id: `cnt-${Date.now()}`,
      client_id: clientId,
      contact_person: newContactPerson.trim() || editClientName,
      designation: newContactDesignation.trim() || undefined,
      mobile_number: newContactMobile.trim(),
      email: newContactEmail.trim(),
      is_primary: editContacts.length === 0,
    };
    setEditContacts((prev) => [...prev, newContact]);
    setNewContactPerson("");
    setNewContactDesignation("");
    setNewContactEmail("");
    setNewContactMobile("");
  };

  const handleRemoveContact = (index: number) => {
    const item = editContacts[index];
    if (item?.id) {
      setDeletedContactIds((prev) => [...prev, item.id]);
    }
    setEditContacts((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (item?.is_primary && updated.length > 0) {
        updated[0] = { ...updated[0], is_primary: true };
      }
      return updated;
    });
  };

  const handleSetPrimaryContact = (index: number) => {
    setEditContacts((prev) =>
      prev.map((c, i) => ({
        ...c,
        is_primary: i === index,
      }))
    );
  };

  const handleAddAddress = () => {
    if (!newStreetAddress.trim() && !newCity.trim() && !newPinCode.trim()) {
      toast.error("Please provide street address, city, or PIN code.");
      return;
    }
    const newAddr: ClientAddress = {
      id: `addr-${Date.now()}`,
      client_id: clientId,
      address_type: (newAddressType === "Registration" ? "Registered" : newAddressType) as any,
      street_address: newStreetAddress.trim(),
      city: newCity.trim(),
      state: newState.trim(),
      pin_code: newPinCode.trim(),
      country: "India",
      is_primary: editAddresses.length === 0,
    };
    setEditAddresses((prev) => [...prev, newAddr]);
    setNewAddressType("Registered");
    setNewStreetAddress("");
    setNewCity("");
    setNewState("");
    setNewPinCode("");
  };

  const handleRemoveAddress = (index: number) => {
    const item = editAddresses[index];
    if (item?.id) {
      setDeletedAddressIds((prev) => [...prev, item.id]);
    }
    setEditAddresses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddExtraReg = () => {
    if (!newExtraValue.trim()) {
      toast.error("Please enter registration / identifier number.");
      return;
    }
    setEditExtraRegs((prev) => [
      ...prev,
      {
        type: newExtraType.trim(),
        value: newExtraValue.trim(),
        date_of_registration: newExtraDate || undefined,
        status: "Active",
        remarks: newExtraRemarks.trim() || undefined,
      },
    ]);
    setNewExtraType("TAN");
    setNewExtraValue("");
    setNewExtraDate("");
    setNewExtraRemarks("");
  };

  const handleRemoveExtraReg = (index: number) => {
    setEditExtraRegs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddBankAccount = () => {
    if (!newBankName.trim() || !newAccountNumber.trim() || !newIfscCode.trim()) {
      toast.error("Bank name, account number, and IFSC code are required.");
      return;
    }
    const newBank: ClientBankAccount = {
      id: `bnk-${Date.now()}`,
      client_id: clientId,
      bank_name: newBankName.trim(),
      account_number: newAccountNumber.trim(),
      account_type: newAccountType,
      ifsc_code: newIfscCode.trim().toUpperCase(),
      branch_name: newBranchName.trim() || undefined,
      upi_id: newUpiId.trim() || undefined,
      is_primary: editBankAccounts.length === 0,
    };
    setEditBankAccounts((prev) => [...prev, newBank]);
    setNewBankName("");
    setNewAccountNumber("");
    setNewAccountType("Current");
    setNewIfscCode("");
    setNewBranchName("");
    setNewUpiId("");
  };

  const handleRemoveBankAccount = (index: number) => {
    const item = editBankAccounts[index];
    if (item?.id) {
      setDeletedBankAccountIds((prev) => [...prev, item.id]);
    }
    setEditBankAccounts((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (item?.is_primary && updated.length > 0) {
        updated[0] = { ...updated[0], is_primary: true };
      }
      return updated;
    });
  };

  const handleSetPrimaryBankAccount = (index: number) => {
    setEditBankAccounts((prev) =>
      prev.map((b, i) => ({
        ...b,
        is_primary: i === index,
      }))
    );
  };

  // Inline Contact edit
  const handleStartEditContact = (index: number) => {
    setEditingContactIndex(index);
    setEditContactDraft({ ...editContacts[index] });
  };
  const handleSaveContactEdit = () => {
    if (editingContactIndex === null || !editContactDraft) return;
    if (!editContactDraft.contact_person?.trim()) {
      toast.error("Contact person name is required.");
      return;
    }
    setEditContacts((prev) =>
      prev.map((c, i) => (i === editingContactIndex ? { ...c, ...editContactDraft } as ClientContact : c))
    );
    setEditingContactIndex(null);
    setEditContactDraft(null);
    toast.success("Contact updated.");
  };
  const handleCancelContactEdit = () => {
    setEditingContactIndex(null);
    setEditContactDraft(null);
  };

  // Inline Address edit
  const handleStartEditAddress = (index: number) => {
    setEditingAddressIndex(index);
    setEditAddressDraft({ ...editAddresses[index] });
  };
  const handleSaveAddressEdit = () => {
    if (editingAddressIndex === null || !editAddressDraft) return;
    if (!editAddressDraft.street_address?.trim() && !editAddressDraft.city?.trim()) {
      toast.error("Street address or city is required.");
      return;
    }
    setEditAddresses((prev) =>
      prev.map((a, i) => (i === editingAddressIndex ? { ...a, ...editAddressDraft } as ClientAddress : a))
    );
    setEditingAddressIndex(null);
    setEditAddressDraft(null);
    toast.success("Address updated.");
  };
  const handleCancelAddressEdit = () => {
    setEditingAddressIndex(null);
    setEditAddressDraft(null);
  };

  // Inline Statutory Registration edit
  const handleStartEditExtraReg = (index: number) => {
    setEditingExtraRegIndex(index);
    setEditExtraRegDraft({ ...editExtraRegs[index] });
  };
  const handleSaveExtraRegEdit = () => {
    if (editingExtraRegIndex === null || !editExtraRegDraft) return;
    if (!editExtraRegDraft.value?.trim()) {
      toast.error("Registration / Identifier number is required.");
      return;
    }
    setEditExtraRegs((prev) =>
      prev.map((r, i) => (i === editingExtraRegIndex ? { ...r, ...editExtraRegDraft } : r))
    );
    setEditingExtraRegIndex(null);
    setEditExtraRegDraft(null);
    toast.success("Identifier updated.");
  };
  const handleCancelExtraRegEdit = () => {
    setEditingExtraRegIndex(null);
    setEditExtraRegDraft(null);
  };

  // Inline Bank Account edit
  const handleStartEditBank = (index: number) => {
    setEditingBankIndex(index);
    setEditBankDraft({ ...editBankAccounts[index] });
  };
  const handleSaveBankEdit = () => {
    if (editingBankIndex === null || !editBankDraft) return;
    if (!editBankDraft.bank_name?.trim() || !editBankDraft.account_number?.trim() || !editBankDraft.ifsc_code?.trim()) {
      toast.error("Bank name, account number, and IFSC code are required.");
      return;
    }
    setEditBankAccounts((prev) =>
      prev.map((b, i) => (i === editingBankIndex ? { ...b, ...editBankDraft } as ClientBankAccount : b))
    );
    setEditingBankIndex(null);
    setEditBankDraft(null);
    toast.success("Bank account updated.");
  };
  const handleCancelBankEdit = () => {
    setEditingBankIndex(null);
    setEditBankDraft(null);
  };

  const handleSaveClientEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    if (!editClientName.trim() || !editLegalName.trim()) {
      toast.error("Client Name and Legal Name are required.");
      return;
    }
    if (!editPan.trim()) {
      toast.error("PAN is a mandatory required field.");
      return;
    }

    setIsSavingClient(true);
    try {
      // 1. Delete removed items from Supabase
      for (const cid of deletedContactIds) {
        try { await pmsStore.deleteClientContact(client.id, cid); } catch { }
      }
      for (const aid of deletedAddressIds) {
        try { await pmsStore.deleteClientAddress(client.id, aid); } catch { }
      }
      for (const bid of deletedBankAccountIds) {
        try { await pmsStore.deleteClientBankAccount(client.id, bid); } catch { }
      }

      const rm = employees.find((e) => e.id === editRelationshipManagerId);

      const finalContacts = [...editContacts];
      if (newContactPerson.trim() || newContactMobile.trim() || newContactEmail.trim()) {
        finalContacts.push({
          id: `cnt-${Date.now()}`,
          client_id: client.id,
          contact_person: newContactPerson.trim() || editClientName,
          designation: newContactDesignation.trim() || undefined,
          mobile_number: newContactMobile.trim(),
          email: newContactEmail.trim(),
          is_primary: finalContacts.length === 0,
        });
      }

      const finalAddresses = [...editAddresses];
      if (newStreetAddress.trim() || newCity.trim() || newPinCode.trim()) {
        finalAddresses.push({
          id: `addr-${Date.now()}`,
          client_id: client.id,
          address_type: (newAddressType === "Registration" ? "Registered" : newAddressType) as any,
          street_address: newStreetAddress.trim(),
          city: newCity.trim(),
          state: newState.trim(),
          pin_code: newPinCode.trim(),
          country: "India",
          is_primary: finalAddresses.length === 0,
        });
      }

      const finalExtraRegs = [...editExtraRegs];
      if (newExtraType.trim() && newExtraValue.trim()) {
        finalExtraRegs.push({
          type: newExtraType.trim(),
          value: newExtraValue.trim(),
          date_of_registration: newExtraDate || undefined,
          status: "Active",
          remarks: newExtraRemarks.trim() || undefined,
        });
      }

      const finalBankAccounts = [...editBankAccounts];
      if (newBankName.trim() && newAccountNumber.trim() && newIfscCode.trim()) {
        finalBankAccounts.push({
          id: `bnk-${Date.now()}`,
          client_id: client.id,
          bank_name: newBankName.trim(),
          account_number: newAccountNumber.trim(),
          account_type: newAccountType,
          ifsc_code: newIfscCode.trim().toUpperCase(),
          branch_name: newBranchName.trim() || undefined,
          upi_id: newUpiId.trim() || undefined,
          is_primary: finalBankAccounts.length === 0,
        });
      }

      const updates: Partial<Client> = {
        client_name: editClientName.trim(),
        legal_name: editLegalName.trim(),
        nick_name: editNickName.trim() || undefined,
        folder_name:
          editFolderName.trim() ||
          (editNickName.trim()
            ? `${editNickName.trim()} ${client.client_code}`
            : `${editClientName.trim()} ${client.client_code}`),
        reference_name: editReferenceName.trim() || undefined,
        constitution: editConstitution,
        category: editCategory.trim() || undefined,
        nature_of_income: editNatureOfIncome.trim() || undefined,
        relationship_manager_id: editRelationshipManagerId || undefined,
        relationship_manager_name: rm?.full_name,
        status: editStatus,
        remarks: editRemarks.trim() || undefined,
        contact: finalContacts.find((c) => c.is_primary) || finalContacts[0],
        contacts: finalContacts,
        addresses: finalAddresses,
        registration: {
          id: client.registration?.id || `reg-${Date.now()}`,
          client_id: client.id,
          pan: editPan.trim().toUpperCase(),
          dob_or_doi: editDobOrDoi || undefined,
          gstin: editGstin.trim().toUpperCase() || undefined,
          cin: editCin.trim().toUpperCase() || undefined,
          additional_registrations: finalExtraRegs,
        },
        bank_accounts: finalBankAccounts,
      };

      await pmsStore.updateClient(client.id, updates);
      toast.success("Client profile updated successfully in Supabase.");
      setIsEditModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update client profile.");
    } finally {
      setIsSavingClient(false);
    }
  };

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setRefreshKey((k) => k + 1));
    return unsub;
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const empId = currentUser?.id || "";

  const allServices = pmsStore.getServices();
  const allStoreTasks = pmsStore.getTasks();
  const allStoreEngagements = pmsStore.getAllEngagements();
  const clientEngagementsAll = pmsStore.getEngagementsByClientId(clientId);

  const rawClientTasks = allStoreTasks.filter((t) => t.client_id === clientId);
  const handleDownloadClientStatement = () => {
    if (!client) return;
    type StatementRow = {
      date: string;
      transaction: string;
      title: string;
      description: string;
      amount: number;
      payment: number;
    };

    const rows: StatementRow[] = [];

    // 1. Invoices
    clientInvoices.forEach((inv) => {
      const firstItem = inv.items?.[0];
      const title = firstItem?.description || inv.invoice_number || "Invoice";
      const desc =
        inv.items && inv.items.length > 1
          ? inv.items.map((it) => it.description).filter(Boolean).join("; ")
          : inv.notes || firstItem?.description || "";
      rows.push({
        date: inv.invoice_date || inv.created_at?.slice(0, 10) || "",
        transaction: "Invoice",
        title,
        description: desc,
        amount: Number((inv as any).total_amount ?? (inv as any).grand_total) || 0,
        payment: 0,
      });
    });

    // 2. Payments & Tax Withheld (TDS)
    const clientPayments = pmsStore
      .getPayments()
      .filter((p) => p.client_id === client.id);
    clientPayments.forEach((pay) => {
      rows.push({
        date: pay.payment_date || pay.created_at?.slice(0, 10) || "",
        transaction: "Payment Received",
        title: (pay as any).reference_number || pay.payment_mode || "Payment",
        description: (pay as any).notes || `Payment via ${pay.payment_mode}`,
        amount: 0,
        payment: Number(((pay as any).amount_received ?? (pay as any).amount)) || 0,
      });
      if (Number((pay as any).tds_deducted) > 0) {
        rows.push({
          date: pay.payment_date || pay.created_at?.slice(0, 10) || "",
          transaction: "Tax Withheld",
          title: (pay as any).reference_number || "TDS Deducted",
          description: `TDS withheld on ${(pay as any).reference_number || "payment"}`,
          amount: 0,
          payment: Number((pay as any).tds_deducted) || 0,
        });
      }
    });

    // 3. Receipts (Setoff / Advance)
    const clientReceipts = pmsStore
      .getReceipts()
      .filter((r) => r.client_id === client.id);
    clientReceipts.forEach((rec) => {
      rows.push({
        date: (rec as any).receipt_date || rec.created_at?.slice(0, 10) || "",
        transaction: "Payment Received",
        title: rec.receipt_number || "Receipt",
        description: (rec as any).notes || `${rec.payment_mode || "Receipt"} (${rec.status})`,
        amount: 0,
        payment: Number(((rec as any).total_amount ?? (rec as any).amount)) || 0,
      });
    });

    rows.sort((a, b) => (a.date || "").localeCompare(b.date || ""));

    let runningOutstanding = 0;
    let runningReceived = 0;
    let totalInvoiced = 0;

    const tableBody: string[][] = [
      [
        client.created_at?.slice(0, 10) || "—",
        "Opening Balance",
        "Opening Balance",
        `Opening balance for ${client.client_name}`,
        "0.00",
        "0.00",
        "0.00",
        "0.00",
      ],
    ];

    rows.forEach((r) => {
      totalInvoiced += r.amount;
      runningOutstanding = Math.round((runningOutstanding + r.amount - r.payment + Number.EPSILON) * 100) / 100;
      runningReceived = Math.round((runningReceived + r.payment + Number.EPSILON) * 100) / 100;
      tableBody.push([
        r.date || "—",
        r.transaction,
        r.title,
        r.description,
        r.amount.toFixed(2),
        r.payment.toFixed(2),
        runningOutstanding.toFixed(2),
        runningReceived.toFixed(2),
      ]);
    });

    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(18);
    doc.setTextColor(30, 30, 79);
    doc.text("Client Account Statement", 40, 44);

    doc.setFontSize(10);
    doc.setTextColor(85, 85, 122);
    doc.text(`Client: ${client.client_name} (${client.client_code})`, 40, 64);
    doc.text(`Legal Name: ${client.legal_name || "—"}   |   PAN: ${client.registration?.pan || "—"}`, 40, 79);
    doc.text(`Generated: ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`, 40, 94);
    doc.text(
      `Total Invoiced: INR ${totalInvoiced.toFixed(2)}   |   Total Received: INR ${runningReceived.toFixed(2)}   |   Closing Balance: INR ${runningOutstanding.toFixed(2)}`,
      40,
      112
    );

    autoTable(doc, {
      startY: 128,
      head: [["Date", "Transaction", "Title", "Description", "Amount", "Payment", "Outstanding", "Received"]],
      body: tableBody,
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [28, 27, 102], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [246, 245, 251] },
      columnStyles: {
        4: { halign: "right" },
        5: { halign: "right" },
        6: { halign: "right" },
        7: { halign: "right" },
      },
    });

    doc.save(`${client.client_code || "client"}-statement.pdf`);
    toast.success(`Downloaded PDF statement for ${client.client_name}.`);
  };

  const clientTasks = isEmployee
    ? rawClientTasks.filter((t) => isTaskAssignedToEmployee(t, empId))
    : rawClientTasks;

  const assignedServiceIds = new Set(
    clientTasks.map((t) => t.service_engagement_id || t.service_id).filter((s): s is string => Boolean(s))
  );
  const engagements = isEmployee
    ? clientEngagementsAll.filter(
      (e) => assignedServiceIds.has(e.id) || (e.service_id && assignedServiceIds.has(e.service_id))
    )
    : clientEngagementsAll;

  // Available catalog services not yet subscribed
  const availableCatalogServices = React.useMemo(() => {
    return allServices.filter(
      (srv) => !engagements.some((eng) => eng.service_id === srv.id)
    );
  }, [allServices, engagements]);

  const clientInvoices = isEmployee
    ? []
    : pmsStore.getInvoices().filter((i) => i.client_id === clientId);
  const clientPayments = isEmployee
    ? []
    : pmsStore.getPayments().filter((p) => p.client_id === clientId);

  const assignedClientIdSet = new Set([clientId]);
  const assignedTaskIdSet = collectTaskIds(clientTasks);
  const clientDocuments = pmsStore.getDocuments().filter((d) => {
    if (!isEmployee) return d.entity_id === clientId;
    const entityId = d.entity_id || "";
    const linked = entityId === clientId || assignedTaskIdSet.has(entityId);
    return (
      linked &&
      isDocumentVisibleToEmployee(
        d,
        empId,
        assignedClientIdSet,
        new Set<string>(),
        assignedTaskIdSet
      )
    );
  });

  // Quick Subscribe Service state
  const [selectedServiceId, setSelectedServiceId] = useState(allServices[0]?.id || "");
  const [agreedFee, setAgreedFee] = useState<number | string>(allServices[0]?.default_fee ?? "");
  const [billingFreq, setBillingFreq] = useState<any>("Monthly");

  if (!client) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Client Not Found</h2>
        <p className="text-sm text-slate-500">The requested client ID does not exist in master records.</p>
        <Link to="/clients">
          <Button variant="outline">Back to Clients</Button>
        </Link>
      </div>
    );
  }

  if (
    isEmployee &&
    !isClientAssignedToEmployee(
      client,
      empId,
      [],
      allStoreTasks,
      allStoreEngagements
    )
  ) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-500">
          Employees can only view Client 360° accounts assigned to their deliverable tasks.
        </p>
        <Link to="/clients">
          <Button variant="outline">Back to Assigned Clients</Button>
        </Link>
      </div>
    );
  }

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const service = allServices.find((s) => s.id === selectedServiceId);
    if (!service) {
      toast.error("Please select a valid service.");
      return;
    }

    if (engagements.some((eng) => eng.service_id === service.id)) {
      toast.error(`Service "${service.service_name}" is already subscribed to this client.`);
      return;
    }

    const { tasks: createdTasks } = await pmsStore.addServiceEngagementCascade({
      client_id: client.id,
      client_name: client.client_name,
      service_id: service.id,
      service_name: service.service_name,
      service_code: service.service_code,
      agreed_fee: Number(agreedFee),
      gst_rate: service.default_gst_rate,
      billing_frequency: billingFreq,
      payment_terms: "15 Days Net",
      relationship_manager_id: client.relationship_manager_id,
      relationship_manager_name: client.relationship_manager_name,
      start_date: new Date().toISOString().slice(0, 10),
      status: "Active",
      remarks: "Subscribed via Client 360°",
    });

    toast.success(`Subscribed to ${service.service_name} — created ${createdTasks.length} deliverable task(s).`);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/clients" className="hover:text-indigo-700 font-medium transition-colors">
          Clients
        </Link>
        <span>›</span>
        <span className="font-semibold text-slate-900">{client.client_name}</span>
      </div>

      {/* Dark Ink Hero Panel */}
      <div className="rounded-2xl bg-gradient-to-br from-[#211f63] via-[#17154a] to-[#0f173a] text-white p-6 sm:p-8 space-y-6 animate-pop-jump">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <Link
              to="/clients"
              className="h-9 w-9 rounded-full border border-white/20 bg-white/5 text-white hover:bg-white/15 flex items-center justify-center shrink-0 mt-1 transition-colors"
              title="Back to Clients"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[11px] font-mono font-bold text-white bg-[#4338ca] px-2.5 py-0.5 rounded-full">
                  {client.client_code}
                </span>
                <span className="text-[11px] font-semibold text-white/85 bg-white/10 px-2.5 py-0.5 rounded-full">
                  {client.folder_name || (client.nick_name ? `${client.nick_name} ${client.client_code}` : client.client_code)}
                </span>
                <span className="text-[11px] font-semibold text-white/80 bg-white/10 px-2.5 py-0.5 rounded-full">
                  {client.constitution}
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {client.client_name}
              </h1>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-white/75">
                <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2">
                  <div className="text-[#C7D2FE] uppercase tracking-wider text-[10px] font-semibold">Legal</div>
                  <div className="text-white font-bold text-xs mt-0.5">{client.legal_name}</div>
                </div>
                {client.reference_name && (
                  <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2">
                    <div className="text-[#C7D2FE] uppercase tracking-wider text-[10px] font-semibold">Reference</div>
                    <div className="text-white font-bold text-xs mt-0.5">{client.reference_name}</div>
                  </div>
                )}
                <div className="rounded-xl bg-white/5 border border-[#F5C13A]/40 px-3.5 py-2">
                  <div className="text-[#F5C13A] uppercase tracking-wider text-[10px] font-semibold">Relationship manager</div>
                  <div className="text-white font-bold text-xs mt-0.5">{client.relationship_manager_name || "Unassigned"}</div>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 px-3.5 py-2">
                  <div className="text-[#C7D2FE] uppercase tracking-wider text-[10px] font-semibold">Onboarded</div>
                  <div className="text-white font-bold text-xs mt-0.5">{formatDate(client.created_at)}</div>
                </div>
              </div>
            </div>
          </div>

          {isEmployee ? (
            <Badge
              variant="outline"
              className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-amber-50 text-amber-800 border-amber-300 self-start sm:self-auto"
            >
              View-Only Mode
            </Badge>
          ) : (
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <Button
                type="button"
                size="icon"
                title="Edit Profile"
                aria-label="Edit Profile"
                onClick={() => handleOpenEditModal("basic")}
                className="h-10 w-10 rounded-full bg-[#4338ca] text-white hover:bg-[#3730a3] border-0 shadow-xs"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                title="Download Statement"
                aria-label="Download Statement"
                onClick={handleDownloadClientStatement}
                className="h-10 w-10 rounded-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                title="Delete Client"
                aria-label="Delete Client"
                onClick={async () => {
                  if (
                    !window.confirm(
                      `Delete client "${client.client_name}" along with all linked engagements & deliverable tasks?`
                    )
                  ) {
                    return;
                  }
                  try {
                    await pmsStore.deleteClient(client.id);
                    toast.success(`Deleted client "${client.client_name}".`);
                    navigate("/clients");
                  } catch (err: any) {
                    toast.error(err?.message || "Failed to delete client from database.");
                  }
                }}
                className="h-10 w-10 rounded-full border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 hover:text-rose-100 shadow-xs"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Attached Tab Bar inside Hero Box */}
        {(() => {
          const tabItems: { value: string; num: number; label: string }[] = [
            { value: "overview", num: 1, label: "Overview" },
            { value: "client-details", num: 2, label: "Client Details" },
            { value: "registrations", num: 3, label: "Registrations" },
            { value: "services", num: 4, label: "Subscribed Services" },
            { value: "tasks", num: 5, label: "Deliverable Tasks" },
            ...(!isEmployee
              ? [{ value: "finance", num: 6, label: "Finance & Payments" }]
              : []),
            {
              value: "documents",
              num: isEmployee ? 6 : 7,
              label: "Documents",
            },
            ...(!isEmployee
              ? [{ value: "activity", num: 8, label: "Activity History" }]
              : []),
          ];

          return (
            <div className="pt-4 border-t border-white/10 overflow-x-auto pb-1 scrollbar-none">
              <div
                ref={tabListRef}
                role="tablist"
                aria-label="Client 360 Sections"
                className="relative flex w-full items-center justify-between gap-1 rounded-[18px] p-1 min-w-max"
              >
                {/* Smoothly gliding white active pill */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${tabIndicator.left}px)`,
                    width: `${tabIndicator.width}px`,
                    opacity: tabIndicator.opacity,
                  }}
                  className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-xl bg-white shadow-[0_4px_14px_rgba(255,255,255,0.22)] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />

                {tabItems.map((tab) => {
                  const isActive = activeTab === tab.value;
                  return (
                    <button
                      key={tab.value}
                      ref={(node) => {
                        tabRefs.current[tab.value] = node;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.value)}
                      style={{ color: isActive ? "#14104A" : undefined }}
                      className={`relative z-10 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition-colors duration-200 cursor-pointer whitespace-nowrap ${isActive
                        ? "!text-[#14104A] font-bold"
                        : "text-indigo-100/85 hover:text-white font-medium"
                        }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-colors duration-200 ${isActive
                          ? "bg-[#4F46E5] text-white"
                          : "bg-white/10 text-indigo-200"
                          }`}
                      >
                        {tab.num}
                      </span>
                      <span
                        className={`relative z-20 ${isActive ? "!text-[#14104A]" : "!text-[#E0E7FF]"}`}
                        style={{
                          color: isActive ? "#14104A" : "#E0E7FF",
                          WebkitTextFillColor: isActive ? "#14104A" : "#E0E7FF",
                        }}
                      >
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Summary Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Subscribed services</span>
          <span className="font-serif text-2xl font-bold text-slate-900 tabular-nums">{clientEngagementsAll.length}</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Deliverable tasks</span>
          <span className="font-serif text-2xl font-bold text-slate-900 tabular-nums">{clientTasks.length}</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Invoices</span>
          <span className="font-serif text-2xl font-bold text-slate-900 tabular-nums">{clientInvoices.length}</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Documents</span>
          <span className="font-serif text-2xl font-bold text-slate-900 tabular-nums">{clientDocuments.length}</span>
        </div>
      </div>

      {/* ALL MANDATORY TABS (Financial / Admin-only tabs hidden in Employee View-Only Mode) */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full text-[15px]">

        {/* 1. OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          {(() => {
            const onboardedDate = client.created_at ? new Date(client.created_at) : null;
            const daysAgo = onboardedDate
              ? Math.max(0, Math.floor((Date.now() - onboardedDate.getTime()) / (1000 * 60 * 60 * 24)))
              : null;

            return (
              <div className="rounded-[28px] border border-[#E6E4F0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(30,30,79,0.06)] space-y-6">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                      Overview
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                      Client profile snapshot
                    </h2>
                  </div>
                  {!isEmployee && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditModal("basic")}
                      className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 shadow-2xs"
                    >
                      Edit
                    </Button>
                  )}
                </div>

                {/* BUSINESS PROFILE */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
                      Business Profile
                    </span>
                    <div className="h-px flex-1 bg-[#E6E4F0]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        Category / Sector
                      </span>
                      <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                        {client.category || "General Services"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        Nature of Income
                      </span>
                      <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                        {client.nature_of_income || "Business"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        Constitution
                      </span>
                      <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                        {client.constitution}
                      </p>
                    </div>
                  </div>
                </div>

                {/* TAX & REGISTRATION */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
                      Tax &amp; Registration
                    </span>
                    <div className="h-px flex-1 bg-[#E6E4F0]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-gradient-to-br from-[#0F173A] via-[#1C1B66] to-[#2B1B7C] px-5 py-4 shadow-md">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                        PAN
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <span className="font-mono text-base font-extrabold text-white">
                          {client.registration?.pan || "—"}
                        </span>
                        {client.registration?.pan && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(client.registration?.pan || "");
                              toast.success("PAN copied to clipboard");
                            }}
                            className="px-2.5 py-0.5 rounded-full border border-white/25 bg-white/10 text-[10px] font-semibold text-white hover:bg-white/20 transition-colors"
                          >
                            Copy
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        DOB / DOI
                      </span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-base font-extrabold text-slate-950">
                          {client.registration?.dob_or_doi ? formatDate(client.registration.dob_or_doi) : "—"}
                        </span>
                        {!client.registration?.dob_or_doi && !isEmployee && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal("registrations")}
                            className="text-xs font-semibold text-indigo-700 hover:underline"
                          >
                            Add date
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        Other Registrations
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("registrations")}
                        className="text-xs font-bold text-indigo-700 hover:underline mt-2 inline-flex items-center gap-1"
                      >
                        <span>View in Registrations tab &rarr;</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* RELATIONSHIP */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
                      Relationship
                    </span>
                    <div className="h-px flex-1 bg-[#E6E4F0]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        Reference
                      </span>
                      <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                        {client.reference_name || "—"}
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl border px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)] ${client.relationship_manager_name
                        ? "border-[#ECEAF4] bg-white"
                        : "border-amber-200/80 bg-[#FDF2DA]"
                        }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase tracking-widest block ${client.relationship_manager_name ? "text-indigo-700" : "text-amber-900"
                          }`}
                      >
                        Relationship Manager
                      </span>
                      <div className="flex items-center gap-2 mt-1.5">
                        {client.relationship_manager_name ? (
                          <span className="text-base font-extrabold text-slate-950">
                            {client.relationship_manager_name}
                          </span>
                        ) : (
                          <>
                            <span className="text-base font-extrabold text-amber-800">
                              Unassigned
                            </span>
                            {!isEmployee && (
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal("basic")}
                                className="text-xs font-semibold text-indigo-700 hover:underline"
                              >
                                Assign
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-indigo-200/60 bg-[#F0EEFD] px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block">
                        Onboarded
                      </span>
                      <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                        {formatDate(client.created_at)}
                      </p>
                      {daysAgo !== null && (
                        <span className="text-[11px] text-indigo-700/80 font-medium block mt-0.5">
                          {daysAgo === 0 ? "Today" : `${daysAgo} days ago`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* INTERNAL INSTRUCTIONS & REMARKS */}
                <div className="rounded-2xl border border-[#E6E4F0] bg-[#FAF9FD] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Internal Instructions &amp; Remarks &bull; Team Only
                    </span>
                    <p className="text-sm font-medium text-slate-900 mt-1">
                      {client.remarks || "No specific instructions recorded."}
                    </p>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      Never shown to the client, even if the portal is enabled.
                    </span>
                  </div>
                  {!isEmployee && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditModal("basic")}
                      className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 shrink-0 self-start sm:self-center"
                    >
                      {client.remarks ? "Edit remark" : "Add remark"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })()}
        </TabsContent>

        {/* 2. CLIENT DETAILS TAB (Includes Contacts & Addresses) */}
        <TabsContent value="client-details" className="space-y-6">
          <div className="rounded-[28px] border border-[#E6E4F0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(30,30,79,0.06)] space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                  Section A &bull; Client Details
                </span>
                <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                  Basic master information
                </h2>
              </div>
              {!isEmployee && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEditModal("basic")}
                  className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 gap-1.5 shadow-2xs"
                >
                  <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Edit Basic Info</span>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Row 1: Client ID (2 cols dark indigo) + Trade / Client Name (1 col white) */}
              <div className="sm:col-span-2 rounded-2xl bg-gradient-to-br from-[#0F173A] via-[#1C1B66] to-[#2B1B7C] px-6 py-5 shadow-md flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                  Client ID
                </span>
                <p className="font-mono text-2xl font-extrabold text-white tracking-tight mt-1.5">
                  {client.client_code}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Trade / Client Name
                </span>
                <p className="text-lg font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.client_name}
                </p>
              </div>

              {/* Row 2 */}
              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Legal Registered Name
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.legal_name}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Nick Name
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.nick_name || "—"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Folder Name
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.folder_name || (client.nick_name ? `${client.nick_name} ${client.client_code}` : "—")}
                </p>
              </div>

              {/* Row 3 */}
              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Reference Name
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.reference_name || "—"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Constitution
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.constitution}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Nature of Income
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.nature_of_income || "—"}
                </p>
              </div>

              {/* Row 4 */}
              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Category / Sector
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {client.category || "—"}
                </p>
              </div>

              <div
                className={`rounded-2xl border px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] ${client.relationship_manager_name
                  ? "border-[#ECEAF4] bg-white"
                  : "border-amber-200/80 bg-[#FDF2DA]"
                  }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest block ${client.relationship_manager_name ? "text-indigo-700" : "text-amber-900"
                    }`}
                >
                  Relationship Manager
                </span>
                <p
                  className={`text-base font-extrabold mt-1.5 leading-snug ${client.relationship_manager_name ? "text-slate-950" : "text-amber-800"
                    }`}
                >
                  {client.relationship_manager_name || "Unassigned"}
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-200/60 bg-[#F0EEFD] px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block">
                  Onboarding Date
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5 leading-snug">
                  {formatDate(client.created_at)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="rounded-[28px] border border-[#E6E4F0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(30,30,79,0.06)] space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                    Section B &bull; Contacts
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                    Contact persons
                  </h2>
                </div>
                {!isEmployee && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditModal("contacts")}
                    className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 gap-1.5 shadow-2xs"
                  >
                    <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Manage</span>
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {(client.contacts && client.contacts.length > 0
                  ? client.contacts
                  : client.contact
                    ? [client.contact]
                    : [
                      {
                        id: "fallback",
                        client_id: client.id,
                        contact_person: client.client_name,
                        designation: "Authorized Signatory",
                        mobile_number: "—",
                        email: "—",
                        is_primary: true,
                      },
                    ]
                ).map((c, idx) => {
                  const isPrimary = Boolean(c.is_primary || idx === 0);
                  return (
                    <div
                      key={c.id || idx}
                      className={`rounded-2xl border px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] space-y-3 ${isPrimary
                        ? "border-indigo-200/60 bg-[#F0EEFD]"
                        : "border-[#ECEAF4] bg-white"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-base font-extrabold text-slate-950">
                            {c.contact_person || client.client_name}
                          </span>
                          {c.designation && (
                            <span className="text-xs text-slate-600 ml-1.5">({c.designation})</span>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold rounded-full ${isPrimary
                            ? "bg-[#1C1B66] text-white border-[#1C1B66]"
                            : "bg-white text-slate-600 border-[#E6E4F0]"
                            }`}
                        >
                          {isPrimary ? "Primary" : `Contact ${idx + 1}`}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                            Mobile Number
                          </span>
                          <span className="font-mono text-sm font-extrabold text-slate-950 mt-1 block">
                            {c.mobile_number || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                            Official Email
                          </span>
                          <span className="text-sm font-extrabold text-slate-950 mt-1 block break-all">
                            {c.email || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[28px] border border-[#E6E4F0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(30,30,79,0.06)] space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                    Locations
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                    Registered &amp; communication addresses
                  </h2>
                </div>
                {!isEmployee && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditModal("addresses")}
                    className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 gap-1.5 shadow-2xs"
                  >
                    <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Manage</span>
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {!client.addresses || client.addresses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E6E4F0] bg-[#FAF9FD] p-6 text-center text-xs text-slate-500">
                    No addresses recorded yet.
                  </div>
                ) : (
                  client.addresses.map((addr, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] space-y-1.5"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                        {addr.address_type} Address
                      </span>
                      <p className="text-sm font-medium text-slate-700 leading-relaxed">{addr.street_address}</p>
                      <p className="text-sm font-extrabold text-slate-950">
                        {addr.city}, {addr.state} - {addr.pin_code}, {addr.country}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* 4. REGISTRATIONS TAB */}
        <TabsContent value="registrations">
          <div className="rounded-[28px] border border-[#E6E4F0] bg-white p-6 sm:p-8 shadow-[0_12px_36px_rgba(30,30,79,0.06)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                  Section C &bull; Compliance &amp; Banking
                </span>
                <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                  Statutory registrations &amp; bank accounts
                </h2>
              </div>
              {!isEmployee && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditModal("registrations")}
                    className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 gap-1.5 shadow-2xs"
                  >
                    <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Edit Registrations</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditModal("banking")}
                    className="h-9 px-4 rounded-full border-[#E6E4F0] bg-white text-xs font-semibold text-indigo-700 hover:bg-slate-50 gap-1.5 shadow-2xs"
                  >
                    <Landmark className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Edit Bank Accounts</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Core Identifiers Bento Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 rounded-2xl bg-gradient-to-br from-[#0F173A] via-[#1C1B66] to-[#2B1B7C] px-6 py-5 shadow-md flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                  Permanent Account Number (PAN)
                </span>
                <p className="font-mono text-2xl font-extrabold text-white tracking-tight mt-1.5">
                  {client.registration?.pan || "—"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  GSTIN
                </span>
                <p className="font-mono text-base font-extrabold text-slate-950 mt-1.5">
                  {client.registration?.gstin || "Not Registered"}
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-200/60 bg-[#F0EEFD] px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] sm:col-span-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block">
                  Date of Birth / Incorporation (DOB / DOI)
                </span>
                <p className="text-base font-extrabold text-slate-950 mt-1.5">
                  {client.registration?.dob_or_doi ? formatDate(client.registration.dob_or_doi) : "—"}
                </p>
              </div>
            </div>

            {(() => {
              const hasCinValue = Boolean(
                client.registration?.cin &&
                !["unregistered", "na", "n/a", "none", "-", "—"].includes(
                  client.registration.cin.trim().toLowerCase()
                )
              );
              const extraRegs = client.registration?.additional_registrations || [];
              if (!hasCinValue && extraRegs.length === 0) return null;
              return (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
                      Additional Statutory Identifiers
                    </span>
                    <div className="h-px flex-1 bg-[#E6E4F0]" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {hasCinValue && (
                      <div className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)] text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-950 text-sm">CIN / LLPIN</span>
                            <span className="font-mono font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                              {client.registration?.cin}
                            </span>
                          </div>
                          <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">Active</Badge>
                        </div>
                      </div>
                    )}
                    {extraRegs.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-4 shadow-[0_4px_16px_rgba(30,30,79,0.04)] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-950 text-sm">{r.type}</span>
                            <span className="font-mono font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                              {r.value}
                            </span>
                          </div>
                          <Badge
                            className={
                              r.status === "Inactive"
                                ? "bg-slate-200 text-slate-700 text-[10px]"
                                : "bg-emerald-100 text-emerald-700 text-[10px]"
                            }
                          >
                            {r.status || "Active"}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                          {r.date_of_registration && (
                            <span>Reg Date: {formatDate(r.date_of_registration)}</span>
                          )}
                          {r.remarks && <span>Remarks: {r.remarks}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {client.bank_accounts && client.bank_accounts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
                    Bank Accounts ({client.bank_accounts.length})
                  </span>
                  <div className="h-px flex-1 bg-[#E6E4F0]" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {client.bank_accounts.map((acc, i) => (
                    <div
                      key={acc.id || i}
                      className="rounded-2xl border border-[#ECEAF4] bg-white px-5 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] text-xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-950 text-base">{acc.bank_name}</span>
                          {acc.is_primary && (
                            <Badge className="bg-[#1C1B66] text-white text-[10px] rounded-full">Primary</Badge>
                          )}
                        </div>
                        <Badge variant="outline" className="text-[10px] rounded-full border-[#E6E4F0] bg-white">
                          {acc.account_type || "Current"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 text-slate-600">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">Account Number</span>
                          <span className="font-mono font-extrabold text-slate-950 text-sm">{acc.account_number}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">IFSC Code</span>
                          <span className="font-mono font-extrabold text-indigo-700 text-sm">{acc.ifsc_code}</span>
                        </div>
                        {acc.account_holder_name && (
                          <div className="col-span-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">Account Holder</span>
                            <span className="font-bold text-slate-900">{acc.account_holder_name}</span>
                          </div>
                        )}
                        {acc.branch_name && (
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">Branch</span>
                            <span className="font-semibold text-slate-900">{acc.branch_name}</span>
                          </div>
                        )}
                        {acc.upi_id && (
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">UPI / VPA</span>
                            <span className="font-mono font-semibold text-emerald-700">{acc.upi_id}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* 5. SUBSCRIBED SERVICES TAB */}
        <TabsContent value="services" className="space-y-6">
          {/* Subscribe New Service Box (Admin Only) */}
          {!isEmployee && (
            <Card className="shadow-xs border-dashed border-2 border-blue-200 bg-blue-50/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-blue-950 flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-blue-600" />
                  Subscribe Additional Service to Client
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <form onSubmit={handleAddService} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">Select Service from Catalog</label>
                    <select
                      value={selectedServiceId}
                      onChange={(e) => {
                        setSelectedServiceId(e.target.value);
                        const s = availableCatalogServices.find((srv) => srv.id === e.target.value);
                        if (s) setAgreedFee(s.default_fee);
                      }}
                      disabled={availableCatalogServices.length === 0}
                      className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none font-sans"
                    >
                      {availableCatalogServices.length === 0 ? (
                        <option value="">All catalog services are currently subscribed</option>
                      ) : (
                        availableCatalogServices.map((srv) => (
                          <option key={srv.id} value={srv.id}>
                            {srv.service_name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={availableCatalogServices.length === 0}
                      className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      {availableCatalogServices.length === 0 ? "All Services Added" : "Assign Engagement"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Box Grid of Contracted Services */}
          <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
            <CardContent className="p-6 sm:p-8">
              {engagements.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">No services contracted for this client yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {engagements.map((eng) => (
                    <div key={eng.id} className="rounded-2xl border border-[#ECEAF4] bg-white p-5 space-y-3 shadow-[0_4px_16px_rgba(30,30,79,0.04)] hover:border-indigo-300 transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-sm text-slate-900 truncate">{eng.service_name}</h4>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="secondary" className="text-[10px]">{eng.billing_frequency}</Badge>
                          <Badge variant="success" className="text-[10px]">{eng.status}</Badge>
                          {!isEmployee && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    `Remove subscribed service "${eng.service_name}" and its linked deliverable tasks from ${client.client_name}?`
                                  )
                                ) {
                                  return;
                                }
                                try {
                                  pmsStore.addActivityLog(
                                    `Deleted subscribed service "${eng.service_name}" (previous fee: ${formatCurrency(eng.agreed_fee)}, frequency: ${eng.billing_frequency}) for ${client.client_name}`,
                                    "client",
                                    client.id
                                  );
                                  await pmsStore.deleteServiceEngagement(eng.id);
                                  toast.success(`Removed service "${eng.service_name}".`);
                                } catch (err: any) {
                                  toast.error(err?.message || "Failed to delete engagement from database.");
                                }
                              }}
                              className="p-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                              title="Delete Service Subscription"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-slate-50 border border-slate-300 p-2.5">
                        <div>
                          <span className="text-[10px] text-slate-500 font-medium block">Start date</span>
                          <span className="font-semibold text-slate-800">{formatDate(eng.start_date)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 font-medium block">
                            {isEmployee ? "Frequency" : "Payment terms"}
                          </span>
                          <span className="font-semibold text-slate-800 truncate block">
                            {isEmployee ? eng.billing_frequency : eng.payment_terms || "15 Days Net"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. DELIVERABLE TASKS TAB */}
        <TabsContent value="tasks" className="space-y-5">
          {clientTasks.length > 0 && (
            <ProjectTimeline
              tasks={clientTasks}
              onSelectTask={(tid) => {
                setActiveTaskId(tid);
                setIsTaskDetailOpen(true);
              }}
            />
          )}

          <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
            <CardContent className="p-6 sm:p-8">
              {clientTasks.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">No tasks created yet for this client.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientTasks.map((t) => {
                    const subtasks = t.subtasks || [];
                    const doneSubs = subtasks.filter((s) => s.status === "Completed").length;
                    return (
                      <div key={t.id} className="rounded-2xl border border-[#ECEAF4] bg-white p-5 space-y-3 shadow-[0_4px_16px_rgba(30,30,79,0.04)] hover:border-indigo-300 transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-blue-700 font-bold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                            {t.task_code}
                          </span>
                          {isEmployee ? (
                            <Badge variant="outline" className="text-[11px] font-bold text-slate-800 border-slate-300 bg-slate-50">
                              {t.status}
                            </Badge>
                          ) : (
                            <select
                              value={t.status}
                              onChange={async (e) => {
                                const newStatus = e.target.value as TaskStatus;
                                try {
                                  await pmsStore.updateTaskStatus(t.id, newStatus);
                                  toast.success(`Status updated to ${newStatus}`);
                                } catch (err: any) {
                                  toast.error(err?.message || "Failed to update task status in database.");
                                }
                              }}
                              className="h-7 rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-bold text-slate-800"
                            >
                              {pmsStore.getTaskStatusNames().map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTaskId(t.id);
                            setIsTaskDetailOpen(true);
                          }}
                          className="text-left block w-full group"
                        >
                          <h4 className="font-bold text-sm text-slate-900 group-hover:text-violet-700">{t.title}</h4>
                        </button>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 rounded-xl border border-[#E6E4F0] bg-white px-3 py-2">
                          <span className="inline-flex items-center gap-1">
                            <ListChecks className="h-3.5 w-3.5 text-violet-600" />
                            Subtasks: <strong>{doneSubs}/{subtasks.length}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5 text-sky-600" />
                            Comments: <strong>{t.comments_count || 0}</strong>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 gap-2">
                          <span>
                            {formatDate(t.start_date || t.created_at)} → {formatDate(t.due_date)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setActiveTaskId(t.id);
                                setIsTaskDetailOpen(true);
                              }}
                              className="h-7 text-[11px] font-bold border-slate-300"
                            >
                              Subtasks & Comments
                            </Button>
                            {!isEmployee && (
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    await pmsStore.deleteTask(t.id);
                                    toast.success(`Deleted task ${t.task_code}`);
                                  } catch (err: any) {
                                    toast.error(err?.message || "Failed to delete task from database.");
                                  }
                                }}
                                className="h-7 w-7 rounded-lg border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                title="Delete Task"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Attached Compliance Workflows */}
          <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
            <CardHeader className="p-6 sm:p-8 pb-4 border-b border-[#E6E4F0]">
              <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                Workflows
              </span>
              <CardTitle className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Attached Compliance Workflows
              </CardTitle>
              <CardDescription className="text-xs">
                Real workflow templates linked to this client&apos;s subscribed services
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {(() => {
                const subscribedServiceIds = new Set(engagements.map((e) => e.service_id));
                const clientWorkflows = pmsStore
                  .getWorkflows()
                  .filter((w) => w.is_active && (!w.service_id || subscribedServiceIds.has(w.service_id)));

                if (clientWorkflows.length === 0) {
                  return (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                      No custom workflow templates configured yet for this client&apos;s contracted services.
                    </div>
                  );
                }

                return clientWorkflows.map((wf) => {
                  const templateTasks = wf.template_tasks || [];
                  const stages = wf.versions?.[0]?.stages || [];
                  return (
                    <div key={wf.id} className="p-4 bg-[#FAF9FD] rounded-2xl border border-[#E6E4F0] space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <GitBranch className="h-4 w-4 text-violet-600" />
                          <h4 className="font-bold text-slate-900 text-sm">
                            {wf.workflow_name} (v{wf.version})
                          </h4>
                          {wf.service_name && (
                            <Badge variant="outline" className="text-[10px]">
                              {wf.service_name}
                            </Badge>
                          )}
                        </div>
                        <Badge variant="success">Active</Badge>
                      </div>
                      {templateTasks.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                          {templateTasks.map((tt, idx) => (
                            <div
                              key={tt.id}
                              className="p-3 bg-white border-[1.5px] border-slate-300 rounded-xl space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 truncate">
                                  {idx + 1}. {tt.task_name}
                                </span>
                                <Badge variant="secondary" className="text-[10px] shrink-0">
                                  Day {tt.start_day_offset + 1} · {tt.duration_days}d
                                </Badge>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>{tt.subtasks.length} Subtasks</span>
                                <span>{tt.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        stages.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            {stages.map((st, idx) => (
                              <div key={st.id} className="p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800">
                                {idx + 1}. {st.stage_name}
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  );
                });
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 9. FINANCE & PAYMENTS TAB (Admin Only) */}
        {!isEmployee && (
          <TabsContent value="finance" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-gradient-to-br from-[#0F173A] via-[#1C1B66] to-[#2B1B7C] px-6 py-5 shadow-md">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                  Total Invoiced
                </span>
                <div className="text-2xl font-extrabold text-white mt-1.5 tabular-nums">
                  {formatCurrency(client.total_invoiced_amount || 0)}
                </div>
              </div>
              <div className="rounded-2xl border border-[#ECEAF4] bg-white px-6 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 block">
                  Total Collected
                </span>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1.5 tabular-nums">
                  {formatCurrency(client.total_payments_received || 0)}
                </div>
              </div>
              <div
                className={`rounded-2xl border px-6 py-5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] ${(client.outstanding_amount || 0) > 0
                  ? "border-amber-200/80 bg-[#FDF2DA]"
                  : "border-indigo-200/60 bg-[#F0EEFD]"
                  }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest block ${(client.outstanding_amount || 0) > 0 ? "text-amber-900" : "text-indigo-800"
                    }`}
                >
                  Remaining Balance
                </span>
                <div
                  className={`text-2xl font-extrabold mt-1.5 tabular-nums ${(client.outstanding_amount || 0) > 0 ? "text-amber-800" : "text-slate-950"
                    }`}
                >
                  {formatCurrency(client.outstanding_amount || 0)}
                </div>
              </div>
            </div>

            <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
              <CardHeader className="p-6 sm:p-8 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
                <div>
                  <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                    Receipts
                  </span>
                  <CardTitle className="text-2xl font-extrabold text-slate-950 tracking-tight">Payment Receipts &amp; Remittances ({clientPayments.length})</CardTitle>
                </div>
                <Link to={`/finance?action=record&clientId=${client.id}`}>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-4 gap-1">
                    <Plus className="h-3.5 w-3.5" /> Record Payment
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-6 sm:p-8">
                {clientPayments.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500">No payments recorded for this client yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientPayments.map((pay) => (
                      <div key={pay.id} className="rounded-2xl border border-[#ECEAF4] bg-white p-5 space-y-2.5 shadow-[0_4px_16px_rgba(30,30,79,0.04)] hover:border-indigo-300 transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                            {pay.payment_number}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px]">{pay.payment_mode}</Badge>
                            <Badge variant="success" className="text-[10px]">{pay.status}</Badge>
                          </div>
                        </div>
                        <div className="text-lg font-extrabold text-slate-900">{formatCurrency(pay.amount)}</div>
                        <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-[#FAF9FD] border border-[#E6E4F0] p-2.5">
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 block">Date</span>
                            <span className="font-semibold text-slate-800">{formatDate(pay.payment_date)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 block">Txn Ref</span>
                            <span className="font-mono font-semibold text-slate-800 truncate block">{pay.transaction_reference || "—"}</span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500">Received by {pay.received_by_name}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Client Tax Invoices */}
            <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
              <CardHeader className="p-6 sm:p-8 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
                <div>
                  <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                    Billing
                  </span>
                  <CardTitle className="text-2xl font-extrabold text-slate-950 tracking-tight">Client Tax Invoices ({clientInvoices.length})</CardTitle>
                </div>
                <Link to={`/invoices/new?clientId=${client.id}`}>
                  <Button size="sm" className="bg-indigo-700 hover:bg-indigo-800 text-white rounded-full px-4 gap-1">
                    <Plus className="h-3.5 w-3.5" /> Generate Invoice
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-6 sm:p-8">
                {clientInvoices.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500">No invoices generated yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientInvoices.map((inv) => (
                      <div key={inv.id} className="rounded-2xl border border-[#ECEAF4] bg-white p-5 space-y-3 shadow-[0_4px_16px_rgba(30,30,79,0.04)] hover:border-indigo-300 transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                            {inv.invoice_number}
                          </span>
                          <Badge variant={inv.status === "Paid" ? "success" : "warning"} className="text-[10px]">{inv.status}</Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs rounded-xl bg-slate-50 border border-slate-300 p-2.5">
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 block">Total</span>
                            <span className="font-bold text-slate-900">{formatCurrency(inv.grand_total)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 block">Paid</span>
                            <span className="font-bold text-emerald-700">{formatCurrency(inv.paid_amount)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 block">Balance</span>
                            <span className="font-bold text-amber-700">{formatCurrency(inv.outstanding_balance)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                          <span className="text-slate-500">Due {formatDate(inv.due_date)}</span>
                          <Link to={`/invoices/${inv.id}`}>
                            <Button variant="navy" size="sm" className="h-7 text-xs bg-[#191971] hover:bg-[#272769] text-white font-bold">View / PDF</Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* 11. DOCUMENTS TAB (Cloudflare R2) */}
        <TabsContent value="documents" className="space-y-4">
          <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
            <CardHeader className="p-6 sm:p-8 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
              <div>
                <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                  Repository
                </span>
                <CardTitle className="text-2xl font-extrabold text-slate-950 tracking-tight">Client Cloudflare R2 Documents</CardTitle>
                <CardDescription className="text-xs">Secure private bucket storage with presigned link access</CardDescription>
              </div>
              {!isEmployee && (
                <Link to={`/documents?clientId=${client.id}&upload=true`}>
                  <Button size="sm" className="bg-indigo-700 hover:bg-indigo-800 text-white rounded-full px-4 gap-1.5">
                    <UploadCloud className="h-4 w-4" /> Upload Document
                  </Button>
                </Link>
              )}
            </CardHeader>
            <CardContent className="p-6 sm:p-8">
              {clientDocuments.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">No documents uploaded for this client yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientDocuments.map((doc) => (
                    <div key={doc.id} className="rounded-2xl border border-[#ECEAF4] bg-white p-5 space-y-3 shadow-[0_4px_16px_rgba(30,30,79,0.04)] hover:border-indigo-300 transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary" className="text-[10px]">{doc.category}</Badge>
                        <span className="font-mono text-[11px] font-bold bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-lg">v{doc.version_number}</span>
                      </div>
                      <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        <span className="truncate">{doc.file_name}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200">
                        <span>{formatBytes(doc.file_size)} &bull; {formatDate(doc.created_at)}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toast.success(`Simulating presigned Cloudflare R2 download for ${doc.file_name}`)}
                          className="h-7 gap-1 text-xs border-slate-300"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 12. ACTIVITY HISTORY TAB (Admin Only) */}
        {!isEmployee && (
          <TabsContent value="activity">
            <Card className="rounded-[28px] border border-[#E6E4F0] bg-white shadow-[0_12px_36px_rgba(30,30,79,0.06)]">
              <CardHeader className="p-6 sm:p-8 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
                <div>
                  <div className="w-6 h-0.5 bg-amber-400 rounded-full mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-800 block mb-1">
                    Audit Log
                  </span>
                  <CardTitle className="text-2xl font-extrabold text-slate-950 tracking-tight">
                    Audit Trail &amp; Historic Activity
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Click any activity record to view its full audit details and captured metadata.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-6 sm:p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Master Onboarding Event */}
                  <div
                    onClick={() => {
                      setSelectedAuditLog({
                        id: `onboard-${client.id}`,
                        title: "Client Onboarded & Master Record Created",
                        type: "Master Onboarding",
                        actor: client.relationship_manager_name || "System Admin",
                        timestamp: client.created_at,
                        description: `Initial client entity master record established in Supabase PostgreSQL for ${client.client_name}.`,
                        details: {
                          "Client ID": client.client_code,
                          "Trade Name": client.client_name,
                          "Legal Registered Name": client.legal_name,
                          "Nick Name": client.nick_name || "—",
                          "Folder Name": client.folder_name || (client.nick_name ? `${client.nick_name} ${client.client_code}` : "—"),
                          "Constitution": client.constitution,
                          "Category": client.category || "—",
                          "PAN": client.registration?.pan || "—",
                          "DOI": client.registration?.dob_or_doi ? formatDate(client.registration.dob_or_doi) : "—",
                          "Relationship Manager": client.relationship_manager_name || "Unassigned",
                          "Status": client.status,
                        },
                      });
                      setIsAuditModalOpen(true);
                    }}
                    className="rounded-2xl border-[1.5px] border-slate-300 bg-white p-4 flex items-start justify-between gap-3 text-xs cursor-pointer hover:border-blue-500 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-blue-600 mt-1 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          Client Onboarded & Master Record Created
                        </span>
                        <p className="text-slate-500 text-[11px] mt-0.5">By {client.relationship_manager_name || "Admin"}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block">{formatDateTime(client.created_at)}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0 group-hover:border-blue-300">Inspect</Badge>
                  </div>

                  {/* Invoices Audit Events */}
                  {clientInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      onClick={() => {
                        setSelectedAuditLog({
                          id: inv.id,
                          title: `Invoice ${inv.invoice_number} Raised`,
                          type: "Billing & Invoicing",
                          actor: inv.created_by_name || client.relationship_manager_name || "Finance Admin",
                          timestamp: inv.created_at,
                          description: `Tax invoice ${inv.invoice_number} issued with status "${inv.status}".`,
                          details: {
                            "Invoice Number": inv.invoice_number,
                            "Invoice Date": formatDate(inv.invoice_date),
                            "Due Date": formatDate(inv.due_date),
                            "Subtotal": formatCurrency(inv.subtotal),
                            "Total Tax / GST": formatCurrency(inv.total_gst || 0),
                            "Grand Total": formatCurrency(inv.grand_total),
                            "Status": inv.status,
                            "Place of Supply": inv.place_of_supply,
                            "Payment Terms": inv.terms_label || "15 Days Net",
                          },
                        });
                        setIsAuditModalOpen(true);
                      }}
                      className="rounded-2xl border-[1.5px] border-slate-300 bg-white p-4 flex items-start justify-between gap-3 text-xs cursor-pointer hover:border-emerald-500 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-emerald-600 mt-1 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            Invoice {inv.invoice_number} Raised for {formatCurrency(inv.grand_total)}
                          </span>
                          <p className="text-slate-500 text-[11px] mt-0.5">Place of supply: {inv.place_of_supply}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">{formatDateTime(inv.created_at)}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 group-hover:border-emerald-300">Inspect</Badge>
                    </div>
                  ))}

                  {/* Service Engagement Events */}
                  {engagements.map((eng) => (
                    <div
                      key={eng.id}
                      onClick={() => {
                        setSelectedAuditLog({
                          id: eng.id,
                          title: `Service Engagement: ${eng.service_name}`,
                          type: "Retainer Service",
                          actor: eng.relationship_manager_name || client.relationship_manager_name || "Admin",
                          timestamp: eng.created_at || client.created_at,
                          description: `Subscribed client to service catalog engagement: ${eng.service_name}.`,
                          details: {
                            "Service Name": eng.service_name,
                            "Agreed Fee": formatCurrency(eng.agreed_fee),
                            "Billing Frequency": eng.billing_frequency,
                            "Payment Terms": eng.payment_terms || "15 Days Net",
                            "Start Date": formatDate(eng.start_date),
                            "End Date": eng.end_date ? formatDate(eng.end_date) : "Ongoing",
                            "Status": eng.status,
                          },
                        });
                        setIsAuditModalOpen(true);
                      }}
                      className="rounded-2xl border-[1.5px] border-slate-300 bg-white p-4 flex items-start justify-between gap-3 text-xs cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-600 mt-1 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                            Subscribed to {eng.service_name}
                          </span>
                          <p className="text-slate-500 text-[11px] mt-0.5">Agreed fee: {formatCurrency(eng.agreed_fee)} • {eng.billing_frequency}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">{formatDateTime(eng.created_at || client.created_at)}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 group-hover:border-indigo-300">Inspect</Badge>
                    </div>
                  ))}

                  {/* Deliverable Task Events */}
                  {clientTasks.slice(0, 15).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelectedAuditLog({
                          id: t.id,
                          title: `Task Initiated: ${t.title}`,
                          type: "Deliverable Lifecycle",
                          actor: t.assigned_employee_name || client.relationship_manager_name || "Admin",
                          timestamp: t.created_at || client.created_at,
                          description: `Operational deliverable task initiated under code ${t.task_code}.`,
                          details: {
                            "Task Code": t.task_code,
                            "Title": t.title,
                            "Status": t.status,
                            "Priority": t.priority,
                            "Due Date": formatDate(t.due_date),
                          },
                        });
                        setIsAuditModalOpen(true);
                      }}
                      className="rounded-2xl border-[1.5px] border-slate-300 bg-white p-4 flex items-start justify-between gap-3 text-xs cursor-pointer hover:border-purple-500 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-purple-600 mt-1 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                            Deliverable: {t.title} ({t.task_code})
                          </span>
                          <p className="text-slate-500 text-[11px] mt-0.5">Priority: {t.priority} • Due: {formatDate(t.due_date)}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">{formatDateTime(t.created_at || client.created_at)}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 group-hover:border-purple-300">Inspect</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Edit Client Profile Modal Dialog */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-slate-50/60 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
                {client.client_code}
              </span>
              <DialogTitle className="text-lg font-bold text-slate-900">
                Edit Client Profile — {client.client_name}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              Modify master business information, contact persons, multi-location addresses, statutory registration identifiers, and banking details.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveClientEdit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <Tabs value={editTab} onValueChange={setEditTab} className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-3 border-b border-slate-100 shrink-0">
                <TabsList className="grid grid-cols-5 h-9 bg-slate-100/90 text-xs">
                  <TabsTrigger value="basic" className="text-xs font-medium">1. Master Info</TabsTrigger>
                  <TabsTrigger value="contacts" className="text-xs font-medium">
                    2. Contacts ({editContacts.length})
                  </TabsTrigger>
                  <TabsTrigger value="addresses" className="text-xs font-medium">
                    3. Addresses ({editAddresses.length})
                  </TabsTrigger>
                  <TabsTrigger value="registrations" className="text-xs font-medium">4. Registrations</TabsTrigger>
                  <TabsTrigger value="banking" className="text-xs font-medium">
                    5. Bank ({editBankAccounts.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* TAB 1: MASTER INFO */}
                <TabsContent value="basic" className="m-0 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Client / Trade Name *</Label>
                      <Input
                        value={editClientName}
                        onChange={(e) => setEditClientName(e.target.value)}
                        placeholder="e.g. Acme Corp"
                        className="text-sm h-9"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Legal Registered Name *</Label>
                      <Input
                        value={editLegalName}
                        onChange={(e) => setEditLegalName(e.target.value)}
                        placeholder="e.g. Acme Technologies Private Limited"
                        className="text-sm h-9"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Nick Name</Label>
                      <Input
                        value={editNickName}
                        onChange={(e) => setEditNickName(e.target.value)}
                        placeholder="e.g. Acme"
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Folder Name</Label>
                      <Input
                        value={editFolderName}
                        onChange={(e) => setEditFolderName(e.target.value)}
                        placeholder="Auto-generated if blank"
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Reference Name</Label>
                      <Input
                        value={editReferenceName}
                        onChange={(e) => setEditReferenceName(e.target.value)}
                        placeholder="e.g. Referred by Partner"
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Constitution / Entity Type *</Label>
                      <Select value={editConstitution} onValueChange={(val: ClientConstitution) => setEditConstitution(val)}>
                        <SelectTrigger className="text-sm h-9">
                          <SelectValue placeholder="Select constitution" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Proprietorship">Proprietorship</SelectItem>
                          <SelectItem value="Partnership">Partnership</SelectItem>
                          <SelectItem value="LLP">Limited Liability Partnership (LLP)</SelectItem>
                          <SelectItem value="Private Limited">Private Limited Company</SelectItem>
                          <SelectItem value="Public Limited">Public Limited Company</SelectItem>
                          <SelectItem value="Trust">Trust</SelectItem>
                          <SelectItem value="Society">Society</SelectItem>
                          <SelectItem value="HUF">Hindu Undivided Family (HUF)</SelectItem>
                          <SelectItem value="Individual">Individual</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Category / Sector</Label>
                      <Input
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        placeholder="e.g. Information Technology"
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Nature of Income</Label>
                      <Input
                        value={editNatureOfIncome}
                        onChange={(e) => setEditNatureOfIncome(e.target.value)}
                        placeholder="e.g. Profits and Gains from Business"
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Relationship Manager</Label>
                      <Select value={editRelationshipManagerId} onValueChange={setEditRelationshipManagerId}>
                        <SelectTrigger className="text-sm h-9">
                          <SelectValue placeholder="Select relationship manager" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {employees.map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>
                              {emp.full_name} ({emp.designation_name || "Staff"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Status</Label>
                      <Select value={editStatus} onValueChange={(val: ClientStatus) => setEditStatus(val)}>
                        <SelectTrigger className="text-sm h-9">
                          <SelectValue placeholder="Select client status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Active">Active</SelectItem>
                          <SelectItem value="Suspended">Suspended</SelectItem>
                          <SelectItem value="Inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-2">
                    <Label className="text-xs font-semibold text-slate-700">Internal Instructions & Remarks</Label>
                    <Textarea
                      value={editRemarks}
                      onChange={(e) => setEditRemarks(e.target.value)}
                      placeholder="Special client preferences, billing notes, or workflow instructions..."
                      rows={3}
                      className="text-sm"
                    />
                  </div>
                </TabsContent>

                {/* TAB 2: CONTACTS */}
                <TabsContent value="contacts" className="m-0 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                        Existing Contacts ({editContacts.length})
                      </h4>
                      <span className="text-[11px] text-slate-500">First contact or designated contact will be Primary</span>
                    </div>

                    {editContacts.length === 0 ? (
                      <div className="p-4 text-center border border-dashed rounded-lg text-slate-500 text-xs">
                        No contacts listed. Add a contact person below.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editContacts.map((cnt, idx) => (
                          editingContactIndex === idx ? (
                            <div
                              key={cnt.id || idx}
                              className="p-3.5 rounded-xl border border-blue-300 bg-blue-50/40 text-xs space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-blue-900 text-xs">Edit Contact Person</span>
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveContactEdit}
                                    className="h-7 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                                  >
                                    <Check className="h-3 w-3" /> Save
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelContactEdit}
                                    className="h-7 px-2 text-slate-500 hover:text-slate-800 text-xs"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Contact Person Name</Label>
                                  <Input
                                    value={editContactDraft?.contact_person || ""}
                                    onChange={(e) => setEditContactDraft((prev: any) => ({ ...prev, contact_person: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Designation</Label>
                                  <Input
                                    value={editContactDraft?.designation || ""}
                                    onChange={(e) => setEditContactDraft((prev: any) => ({ ...prev, designation: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Official Email</Label>
                                  <Input
                                    type="email"
                                    value={editContactDraft?.email || ""}
                                    onChange={(e) => setEditContactDraft((prev: any) => ({ ...prev, email: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Mobile Number</Label>
                                  <Input
                                    value={editContactDraft?.mobile_number || ""}
                                    onChange={(e) => setEditContactDraft((prev: any) => ({ ...prev, mobile_number: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={cnt.id || idx}
                              className={`p-3 rounded-lg border text-xs space-y-2 relative transition-colors ${cnt.is_primary ? "bg-blue-50/60 border-blue-200" : "bg-slate-50 border-slate-200"
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-slate-900 block">{cnt.contact_person}</span>
                                  {cnt.designation && (
                                    <span className="text-[11px] text-slate-500">{cnt.designation}</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  {cnt.is_primary ? (
                                    <Badge className="bg-blue-600 text-white text-[10px]">Primary</Badge>
                                  ) : (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleSetPrimaryContact(idx)}
                                      className="h-6 px-1.5 text-[10px] text-slate-600 hover:text-blue-600"
                                    >
                                      Set Primary
                                    </Button>
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleStartEditContact(idx)}
                                    className="h-6 px-2 text-[10px] font-semibold text-blue-700 bg-blue-50/60 border-blue-200 hover:bg-blue-100 gap-1 shadow-2xs"
                                    title="Edit Contact"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveContact(idx)}
                                    className="h-6 w-6 p-0 text-slate-400 hover:text-rose-600"
                                    title="Delete Contact"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <div className="space-y-0.5 text-slate-600 text-[11px]">
                                {cnt.email && <div>✉ {cnt.email}</div>}
                                {cnt.mobile_number && <div>📱 {cnt.mobile_number}</div>}
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Contact Form */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Plus className="h-4 w-4 text-blue-600" />
                      Add Contact Person
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Contact Person Name</Label>
                        <Input
                          value={newContactPerson}
                          onChange={(e) => setNewContactPerson(e.target.value)}
                          placeholder="e.g. John Doe"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Designation</Label>
                        <Input
                          value={newContactDesignation}
                          onChange={(e) => setNewContactDesignation(e.target.value)}
                          placeholder="e.g. Director / CFO"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Official Email</Label>
                        <Input
                          type="email"
                          value={newContactEmail}
                          onChange={(e) => setNewContactEmail(e.target.value)}
                          placeholder="john@example.com"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Mobile Number</Label>
                        <Input
                          value={newContactMobile}
                          onChange={(e) => setNewContactMobile(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddContact}
                      className="bg-slate-900 text-white text-xs h-8 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Contacts List
                    </Button>
                  </div>
                </TabsContent>

                {/* TAB 3: ADDRESSES */}
                <TabsContent value="addresses" className="m-0 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                        Saved Addresses ({editAddresses.length})
                      </h4>
                      <span className="text-[11px] text-slate-500">Registered, Communication, or Branch locations</span>
                    </div>

                    {editAddresses.length === 0 ? (
                      <div className="p-4 text-center border border-dashed rounded-lg text-slate-500 text-xs">
                        No addresses registered. Add an address below.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editAddresses.map((addr, idx) => (
                          editingAddressIndex === idx ? (
                            <div
                              key={addr.id || idx}
                              className="p-3.5 rounded-xl border border-blue-300 bg-blue-50/40 text-xs space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-blue-900 text-xs">Edit Address</span>
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveAddressEdit}
                                    className="h-7 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                                  >
                                    <Check className="h-3 w-3" /> Save
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelAddressEdit}
                                    className="h-7 px-2 text-slate-500 hover:text-slate-800 text-xs"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Address Type</Label>
                                  <Select
                                    value={editAddressDraft?.address_type || "Registered"}
                                    onValueChange={(val) => setEditAddressDraft((prev: any) => ({ ...prev, address_type: val }))}
                                  >
                                    <SelectTrigger className="h-7 text-xs bg-white mt-0.5 font-sans">
                                      <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Registered">Registered</SelectItem>
                                      <SelectItem value="Communication">Communication</SelectItem>
                                      <SelectItem value="Other">Other</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="sm:col-span-2">
                                  <Label className="text-[10px] text-slate-600 font-semibold">Street / Office Address</Label>
                                  <Input
                                    value={editAddressDraft?.street_address || ""}
                                    onChange={(e) => setEditAddressDraft((prev: any) => ({ ...prev, street_address: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">City</Label>
                                  <Input
                                    value={editAddressDraft?.city || ""}
                                    onChange={(e) => setEditAddressDraft((prev: any) => ({ ...prev, city: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">State</Label>
                                  <Input
                                    value={editAddressDraft?.state || ""}
                                    onChange={(e) => setEditAddressDraft((prev: any) => ({ ...prev, state: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">PIN Code</Label>
                                  <Input
                                    value={editAddressDraft?.pin_code || ""}
                                    onChange={(e) => setEditAddressDraft((prev: any) => ({ ...prev, pin_code: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5 font-mono"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={addr.id || idx}
                              className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2 relative"
                            >
                              <div className="flex items-center justify-between">
                                <Badge variant="outline" className="text-[10px] font-semibold">
                                  {addr.address_type} Address
                                </Badge>
                                <div className="flex items-center gap-1">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleStartEditAddress(idx)}
                                    className="h-6 px-2 text-[10px] font-semibold text-blue-700 bg-blue-50/60 border-blue-200 hover:bg-blue-100 gap-1 shadow-2xs"
                                    title="Edit Address"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveAddress(idx)}
                                    className="h-6 w-6 p-0 text-slate-400 hover:text-rose-600"
                                    title="Delete Address"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <p className="text-slate-800 text-xs leading-relaxed">{addr.street_address}</p>
                              <p className="text-[11px] font-medium text-slate-600">
                                {addr.city}, {addr.state} - {addr.pin_code}, {addr.country || "India"}
                              </p>
                            </div>
                          )
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Address Form */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Plus className="h-4 w-4 text-blue-600" />
                      Add New Address
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Address Type</Label>
                        <Select value={newAddressType} onValueChange={setNewAddressType}>
                          <SelectTrigger className="h-8 text-xs mt-1">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Registered">Registered</SelectItem>
                            <SelectItem value="Communication">Communication</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[11px] font-medium text-slate-600">Street / Office Address</Label>
                        <Input
                          value={newStreetAddress}
                          onChange={(e) => setNewStreetAddress(e.target.value)}
                          placeholder="e.g. Plot No. 12, Cyber Gateway, Hitech City"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">City</Label>
                        <Input
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          placeholder="e.g. Hyderabad"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">State</Label>
                        <Input
                          value={newState}
                          onChange={(e) => setNewState(e.target.value)}
                          placeholder="e.g. Telangana"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">PIN Code</Label>
                        <Input
                          value={newPinCode}
                          onChange={(e) => setNewPinCode(e.target.value)}
                          placeholder="e.g. 500081"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddAddress}
                      className="bg-slate-900 text-white text-xs h-8 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Addresses List
                    </Button>
                  </div>
                </TabsContent>

                {/* TAB 4: REGISTRATIONS */}
                <TabsContent value="registrations" className="m-0 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">PAN *</Label>
                      <Input
                        value={editPan}
                        onChange={(e) => setEditPan(e.target.value.toUpperCase())}
                        placeholder="ABCDE1234F"
                        className="text-sm h-9 font-mono uppercase"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Date of Incorp / Birth (DOI)</Label>
                      <Input
                        type="date"
                        value={editDobOrDoi}
                        onChange={(e) => setEditDobOrDoi(e.target.value)}
                        className="text-sm h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">GSTIN</Label>
                      <Input
                        value={editGstin}
                        onChange={(e) => setEditGstin(e.target.value.toUpperCase())}
                        placeholder="36ABCDE1234F1Z5"
                        className="text-sm h-9 font-mono uppercase"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">CIN / LLPIN</Label>
                      <Input
                        value={editCin}
                        onChange={(e) => setEditCin(e.target.value.toUpperCase())}
                        placeholder="U72200TG2020PTC..."
                        className="text-sm h-9 font-mono uppercase"
                      />
                    </div>
                  </div>

                  {/* Additional Statutory Identifiers */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Additional Statutory Identifiers ({editExtraRegs.length})
                    </h4>

                    {editExtraRegs.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editExtraRegs.map((reg, idx) => (
                          editingExtraRegIndex === idx ? (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-blue-300 bg-blue-50/40 text-xs space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-blue-900 text-xs">Edit Statutory Identifier</span>
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveExtraRegEdit}
                                    className="h-7 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                                  >
                                    <Check className="h-3 w-3" /> Save
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelExtraRegEdit}
                                    className="h-7 px-2 text-slate-500 hover:text-slate-800 text-xs"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Identifier Type</Label>
                                  <Select
                                    value={editExtraRegDraft?.type || "TAN"}
                                    onValueChange={(val) => setEditExtraRegDraft((prev: any) => ({ ...prev, type: val }))}
                                  >
                                    <SelectTrigger className="h-7 text-xs bg-white mt-0.5 font-sans">
                                      <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent className="font-sans text-xs">
                                      <SelectItem value="TAN">TAN (Tax Deduction Acct)</SelectItem>
                                      <SelectItem value="MSME">MSME / Udyam</SelectItem>
                                      <SelectItem value="EPFO">EPF / PF Registration</SelectItem>
                                      <SelectItem value="ESIC">ESI Registration</SelectItem>
                                      <SelectItem value="IEC">Import Export Code (IEC)</SelectItem>
                                      <SelectItem value="FSSAI">FSSAI Food License</SelectItem>
                                      <SelectItem value="PT">Professional Tax (PT)</SelectItem>
                                      <SelectItem value="LEI">Legal Entity Identifier (LEI)</SelectItem>
                                      <SelectItem value="OTHER">Other Statutory ID</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Registration / ID Number</Label>
                                  <Input
                                    value={editExtraRegDraft?.value || ""}
                                    onChange={(e) => setEditExtraRegDraft((prev: any) => ({ ...prev, value: e.target.value.toUpperCase() }))}
                                    className="h-7 text-xs bg-white mt-0.5 font-mono uppercase"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Remarks / Authority</Label>
                                  <Input
                                    value={editExtraRegDraft?.remarks || ""}
                                    onChange={(e) => setEditExtraRegDraft((prev: any) => ({ ...prev, remarks: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                    placeholder="Optional notes"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={idx}
                              className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5 relative"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">{reg.type}</span>
                                <div className="flex items-center gap-1">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleStartEditExtraReg(idx)}
                                    className="h-6 px-2 text-[10px] font-semibold text-blue-700 bg-blue-50/60 border-blue-200 hover:bg-blue-100 gap-1 shadow-2xs"
                                    title="Edit Identifier"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveExtraReg(idx)}
                                    className="h-6 w-6 p-0 text-slate-400 hover:text-rose-600"
                                    title="Delete Identifier"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <div className="font-mono font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded inline-block">
                                {reg.value}
                              </div>
                              {reg.remarks && (
                                <p className="text-[11px] text-slate-500">{reg.remarks}</p>
                              )}
                            </div>
                          )
                        ))}
                      </div>
                    )}

                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
                      <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Plus className="h-4 w-4 text-blue-600" />
                        Add Identifier (TAN, MSME, PF, ESI, IEC, FSSAI)
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <Label className="text-[11px] font-medium text-slate-600">Identifier Type</Label>
                          <Select value={newExtraType} onValueChange={setNewExtraType}>
                            <SelectTrigger className="h-8 text-xs mt-1">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="TAN">TAN (Tax Deduction Acct)</SelectItem>
                              <SelectItem value="MSME">MSME / Udyam</SelectItem>
                              <SelectItem value="EPFO">EPF / PF Registration</SelectItem>
                              <SelectItem value="ESIC">ESI Registration</SelectItem>
                              <SelectItem value="IEC">Import Export Code (IEC)</SelectItem>
                              <SelectItem value="FSSAI">FSSAI Food License</SelectItem>
                              <SelectItem value="PT">Professional Tax (PT)</SelectItem>
                              <SelectItem value="LEI">Legal Entity Identifier (LEI)</SelectItem>
                              <SelectItem value="OTHER">Other Statutory ID</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-[11px] font-medium text-slate-600">Registration / ID Number</Label>
                          <Input
                            value={newExtraValue}
                            onChange={(e) => setNewExtraValue(e.target.value)}
                            placeholder="e.g. HYDD12345E"
                            className="h-8 text-xs mt-1 font-mono uppercase"
                          />
                        </div>
                        <div>
                          <Label className="text-[11px] font-medium text-slate-600">Registration Date</Label>
                          <Input
                            type="date"
                            value={newExtraDate}
                            onChange={(e) => setNewExtraDate(e.target.value)}
                            className="h-8 text-xs mt-1"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Label className="text-[11px] font-medium text-slate-600">Remarks / Authority</Label>
                          <Input
                            value={newExtraRemarks}
                            onChange={(e) => setNewExtraRemarks(e.target.value)}
                            placeholder="Optional notes or issuing jurisdiction..."
                            className="h-8 text-xs mt-1"
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddExtraReg}
                        className="bg-slate-900 text-white text-xs h-8 gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Identifier
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                {/* TAB 5: BANK ACCOUNTS */}
                <TabsContent value="banking" className="m-0 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                        Configured Bank Accounts ({editBankAccounts.length})
                      </h4>
                      <span className="text-[11px] text-slate-500">First account or designated account will be Primary</span>
                    </div>

                    {editBankAccounts.length === 0 ? (
                      <div className="p-4 text-center border border-dashed rounded-lg text-slate-500 text-xs">
                        No bank accounts registered. Add a bank account below.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editBankAccounts.map((acc, idx) => (
                          editingBankIndex === idx ? (
                            <div
                              key={acc.id || idx}
                              className="p-3.5 rounded-xl border border-blue-300 bg-blue-50/40 text-xs space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-blue-900 text-xs">Edit Bank Account</span>
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSaveBankEdit}
                                    className="h-7 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                                  >
                                    <Check className="h-3 w-3" /> Save
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelBankEdit}
                                    className="h-7 px-2 text-slate-500 hover:text-slate-800 text-xs"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Bank Name</Label>
                                  <Input
                                    value={editBankDraft?.bank_name || ""}
                                    onChange={(e) => setEditBankDraft((prev: any) => ({ ...prev, bank_name: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Account Number</Label>
                                  <Input
                                    value={editBankDraft?.account_number || ""}
                                    onChange={(e) => setEditBankDraft((prev: any) => ({ ...prev, account_number: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5 font-mono"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Account Type</Label>
                                  <Select
                                    value={editBankDraft?.account_type || "Current"}
                                    onValueChange={(val) => setEditBankDraft((prev: any) => ({ ...prev, account_type: val }))}
                                  >
                                    <SelectTrigger className="h-7 text-xs bg-white mt-0.5 font-sans font-medium text-slate-800">
                                      <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent className="font-sans text-xs">
                                      <SelectItem value="Current">Current Account</SelectItem>
                                      <SelectItem value="Savings">Savings Account</SelectItem>
                                      <SelectItem value="OD/CC">OD / CC Account</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">IFSC Code</Label>
                                  <Input
                                    value={editBankDraft?.ifsc_code || ""}
                                    onChange={(e) => setEditBankDraft((prev: any) => ({ ...prev, ifsc_code: e.target.value.toUpperCase() }))}
                                    className="h-7 text-xs bg-white mt-0.5 font-mono uppercase"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">Branch Name</Label>
                                  <Input
                                    value={editBankDraft?.branch_name || ""}
                                    onChange={(e) => setEditBankDraft((prev: any) => ({ ...prev, branch_name: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5"
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-slate-600 font-semibold">UPI / VPA ID</Label>
                                  <Input
                                    value={editBankDraft?.upi_id || ""}
                                    onChange={(e) => setEditBankDraft((prev: any) => ({ ...prev, upi_id: e.target.value }))}
                                    className="h-7 text-xs bg-white mt-0.5 font-mono"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={acc.id || idx}
                              className={`p-3 rounded-lg border text-xs space-y-2 relative transition-colors ${acc.is_primary ? "bg-blue-50/60 border-blue-200" : "bg-slate-50 border-slate-200"
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-slate-900 text-sm block">{acc.bank_name}</span>
                                  <Badge variant="outline" className="text-[10px] mt-0.5">
                                    {acc.account_type}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-1">
                                  {acc.is_primary ? (
                                    <Badge className="bg-blue-600 text-white text-[10px]">Primary</Badge>
                                  ) : (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleSetPrimaryBankAccount(idx)}
                                      className="h-6 px-1.5 text-[10px] text-slate-600 hover:text-blue-600"
                                    >
                                      Set Primary
                                    </Button>
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleStartEditBank(idx)}
                                    className="h-6 px-2 text-[10px] font-semibold text-blue-700 bg-blue-50/60 border-blue-200 hover:bg-blue-100 gap-1 shadow-2xs"
                                    title="Edit Bank Account"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveBankAccount(idx)}
                                    className="h-6 w-6 p-0 text-slate-400 hover:text-rose-600"
                                    title="Delete Bank Account"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-slate-600 text-[11px]">
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Account Number</span>
                                  <span className="font-mono font-semibold text-slate-900">{acc.account_number}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">IFSC Code</span>
                                  <span className="font-mono font-semibold text-blue-700">{acc.ifsc_code}</span>
                                </div>
                                {acc.branch_name && (
                                  <div>
                                    <span className="text-[10px] text-slate-400 block">Branch</span>
                                    <span>{acc.branch_name}</span>
                                  </div>
                                )}
                                {acc.upi_id && (
                                  <div>
                                    <span className="text-[10px] text-slate-400 block">UPI / VPA</span>
                                    <span className="font-mono text-emerald-700">{acc.upi_id}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Bank Account Form */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Landmark className="h-4 w-4 text-blue-600" />
                      Add Bank Account
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Bank Name *</Label>
                        <Input
                          value={newBankName}
                          onChange={(e) => setNewBankName(e.target.value)}
                          placeholder="e.g. HDFC Bank"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Account Number *</Label>
                        <Input
                          value={newAccountNumber}
                          onChange={(e) => setNewAccountNumber(e.target.value)}
                          placeholder="e.g. 50100234567890"
                          className="h-8 text-xs mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Account Type</Label>
                        <Select value={newAccountType} onValueChange={setNewAccountType}>
                          <SelectTrigger className="h-8 text-xs mt-1 font-sans font-medium text-slate-800">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent className="font-sans text-xs">
                            <SelectItem value="Current">Current Account</SelectItem>
                            <SelectItem value="Savings">Savings Account</SelectItem>
                            <SelectItem value="OD/CC">OD / CC Account</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">IFSC Code *</Label>
                        <Input
                          value={newIfscCode}
                          onChange={(e) => setNewIfscCode(e.target.value.toUpperCase())}
                          placeholder="e.g. HDFC0001234"
                          className="h-8 text-xs mt-1 font-mono uppercase"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">Branch Name</Label>
                        <Input
                          value={newBranchName}
                          onChange={(e) => setNewBranchName(e.target.value)}
                          placeholder="e.g. Cyber Towers Branch"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] font-medium text-slate-600">UPI / VPA ID</Label>
                        <Input
                          value={newUpiId}
                          onChange={(e) => setNewUpiId(e.target.value)}
                          placeholder="company@hdfcbank"
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddBankAccount}
                      className="bg-slate-900 text-white text-xs h-8 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Bank Accounts List
                    </Button>
                  </div>
                </TabsContent>
              </div>

              <DialogFooter className="p-4 px-6 border-t border-slate-100 bg-slate-50/80 shrink-0 flex items-center justify-between sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={isSavingClient}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    disabled={isSavingClient}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4"
                  >
                    {isSavingClient ? "Saving Changes..." : "Save All Changes"}
                  </Button>
                </div>
              </DialogFooter>
            </Tabs>
          </form>
        </DialogContent>
      </Dialog>

      {/* Audit Detail Modal Dialog */}
      <Dialog open={isAuditModalOpen} onOpenChange={setIsAuditModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {selectedAuditLog?.type || "Audit Log"}
              </Badge>
              <DialogTitle className="text-base font-bold text-slate-900">
                {selectedAuditLog?.title}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Recorded on {selectedAuditLog?.timestamp ? formatDateTime(selectedAuditLog.timestamp) : "—"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1 border border-slate-200">
              <span className="font-semibold text-slate-600 block">Initiated / Logged By</span>
              <p className="text-slate-900 font-medium">{selectedAuditLog?.actor || "System"}</p>
              {selectedAuditLog?.description && (
                <p className="text-slate-600 mt-1 leading-relaxed">{selectedAuditLog.description}</p>
              )}
            </div>

            {selectedAuditLog?.details && (
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  Audit Metadata & Snapshot
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {Object.entries(selectedAuditLog.details).map(([key, val]) => (
                    <div key={key} className="flex items-center justify-between px-3 py-2">
                      <span className="text-slate-500 font-medium">{key}</span>
                      <span className="text-slate-900 font-semibold text-right">{String(val ?? "—")}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <TaskDetailDialog
        taskId={activeTaskId}
        open={isTaskDetailOpen}
        onOpenChange={setIsTaskDetailOpen}
        onUpdated={() => setRefreshKey((k) => k + 1)}
        readOnly={isEmployee}
      />
    </div>
  );
}

