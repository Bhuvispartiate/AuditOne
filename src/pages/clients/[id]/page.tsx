import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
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
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { pmsStore } from "@/lib/data/store";
import {
  isEmployeeRestricted,
  isClientAssignedToEmployee,
  isProjectAssignedToEmployee,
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
import { ProjectTimeline } from "@/components/tasks/project-timeline";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { ClientProfileModal } from "@/components/clients/client-profile-modal";
import { GenerateInvoiceModal } from "@/components/invoices/generate-invoice-modal";
import { CreateProjectModal } from "@/components/projects/create-project-modal";

export default function Client360ProfilePage() {
  const params = useParams();
  const navigate = useNavigate();
  const [, setRefreshKey] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [isTaskDetailOpen, setIsTaskDetailOpen] = useState(false);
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

  // Client Profile Popup Modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileTab, setProfileTab] = useState("overview");
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [deleteProjectTarget, setDeleteProjectTarget] = useState<{ id: string; project_name: string; project_code: string } | null>(null);
  const [isDeletingClientProject, setIsDeletingClientProject] = useState(false);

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
    setIsProfileModalOpen(false);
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
      toast.error("PAN Card is a mandatory required field.");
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
  const allStoreProjects = pmsStore.getProjects();
  const allStoreTasks = pmsStore.getTasks();
  const allStoreEngagements = pmsStore.getAllEngagements();
  const clientEngagementsAll = pmsStore.getEngagementsByClientId(clientId);

  const rawClientProjects = allStoreProjects.filter((p) => p.client_id === clientId);
  const clientProjects = isEmployee
    ? rawClientProjects.filter((p) => isProjectAssignedToEmployee(p, empId, allStoreTasks))
    : rawClientProjects;
  const clientTasks = isEmployee
    ? allStoreTasks.filter(
      (t) =>
        clientProjects.some((p) => p.id === t.project_id) &&
        (clientProjects.some((p) => p.id === t.project_id && p.project_manager_id === empId) ||
          isTaskAssignedToEmployee(t, empId))
    )
    : allStoreTasks.filter((t) => clientProjects.some((p) => p.id === t.project_id));

  const assignedServiceNames = new Set(
    clientProjects.map((p) => p.service_name).filter((s): s is string => Boolean(s))
  );
  const assignedEngagementIds = new Set(
    clientProjects.map((p) => p.service_engagement_id).filter((id): id is string => Boolean(id))
  );
  const engagements = isEmployee
    ? clientEngagementsAll.filter(
      (e) =>
        assignedEngagementIds.has(e.id) ||
        (e.service_name ? assignedServiceNames.has(e.service_name) : false)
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
  const assignedProjectIdSet = new Set(clientProjects.map((p) => p.id));
  const assignedTaskIdSet = collectTaskIds(clientTasks);
  const clientDocuments = pmsStore.getDocuments().filter((d) => {
    if (!isEmployee) return d.entity_id === clientId;
    const entityId = d.entity_id || "";
    const linked =
      entityId === clientId ||
      assignedProjectIdSet.has(entityId) ||
      assignedTaskIdSet.has(entityId);
    return (
      linked &&
      isDocumentVisibleToEmployee(
        d,
        empId,
        assignedClientIdSet,
        assignedProjectIdSet,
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
      allStoreProjects,
      allStoreTasks,
      allStoreEngagements
    )
  ) {
    return (
      <div className="text-center py-24 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-500">
          Employees can only view Client 360° accounts assigned to their projects or tasks.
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

    const { project, tasks: createdTasks } = await pmsStore.addServiceEngagementCascade({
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

    toast.success(`Subscribed to ${service.service_name} — created ${project.project_code} & ${createdTasks.length} task(s).`);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/90 pb-6">
        <div className="flex items-start gap-4">
          <Link to="/clients">
            <Button variant="outline" size="icon" className="h-10 w-10 shrink-0 mt-1">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {client.client_code}
              </span>
              <Badge variant="secondary" className="text-xs">
                {client.constitution}
              </Badge>
              <Badge
                variant={client.status === "Active" ? "success" : "secondary"}
                className="text-xs"
              >
                {client.status}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {client.client_name}
            </h1>
            <div className="mt-2 space-y-1 text-xs text-slate-500">
              <div>Legal: <span className="font-medium text-slate-700">{client.legal_name}</span></div>
              {client.reference_name && (
                <div>Reference: <span className="font-bold text-blue-700">{client.reference_name}</span></div>
              )}
              <div>RM: <span className="font-medium text-slate-700">{client.relationship_manager_name || "Unassigned"}</span></div>
              <div>Onboarded: <span className="font-medium text-slate-700">{formatDate(client.created_at)}</span></div>
            </div>
          </div>
        </div>

        {isEmployee ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsProfileModalOpen(true)}
              className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 shadow-xs font-bold cursor-pointer"
            >
              <Building2 className="h-4 w-4 text-[#2DD4BF]" />
              <span>Client Profile</span>
            </Button>
            <Badge
              variant="outline"
              className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-amber-50 text-amber-800 border-amber-300 self-start sm:self-auto"
            >
              View-Only Mode
            </Badge>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsProfileModalOpen(true)}
              className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 shadow-xs font-bold cursor-pointer"
            >
              <Building2 className="h-4 w-4 text-[#2DD4BF]" />
              <span>Client Profile</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setIsInvoiceModalOpen(true)}
              className="border-slate-300 gap-1.5 shadow-xs font-semibold cursor-pointer"
            >
              <Receipt className="h-4 w-4 text-blue-600" />
              <span>Raise Invoice</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                if (
                  !window.confirm(
                    `Delete client "${client.client_name}" along with all linked engagements, projects & tasks?`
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
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 gap-1.5 shadow-xs"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Client</span>
            </Button>
          </div>
        )}
      </div>

      {/* OPERATIONAL DELIVERY TABS */}
      <Tabs defaultValue="projects" className="w-full">
        <TabsList className="bg-slate-100 p-1.5 rounded-2xl mb-6 flex-wrap h-auto gap-1.5 border border-slate-200/90 shadow-2xs">
          <TabsTrigger
            value="projects"
            className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs cursor-pointer"
          >
            Projects ({clientProjects.length})
          </TabsTrigger>
          <TabsTrigger
            value="tasks"
            className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs cursor-pointer"
          >
            Tasks ({clientTasks.length})
          </TabsTrigger>
          {!isEmployee && (
            <>
              <TabsTrigger
                value="finance"
                className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs cursor-pointer"
              >
                Finance &amp; Payments
              </TabsTrigger>
              <TabsTrigger
                value="activity"
                className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs cursor-pointer"
              >
                Activity History
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* 6. PROJECTS TAB */}
        <TabsContent value="projects">
          <Card className="shadow-2xs rounded-[24px] border border-slate-200 bg-white">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-extrabold text-[#0F172A]">Client Projects ({clientProjects.length})</CardTitle>
              {!isEmployee && (
                <Button
                  size="sm"
                  type="button"
                  onClick={() => setIsNewProjectModalOpen(true)}
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 rounded-xl shadow-xs font-bold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Project</span>
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-5">
              {clientProjects.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <FolderGit2 className="h-8 w-8 mx-auto text-slate-300" />
                  <p className="text-xs font-bold text-slate-700">No projects linked yet.</p>
                  <p className="text-[11px] text-slate-500">Create operational deliverables under this client.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientProjects.map((p) => (
                    <div key={p.id} className="rounded-[20px] border-[1.5px] border-slate-200 bg-white p-4 space-y-3 hover:border-[#1E1E56] hover:shadow-md transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200 px-2.5 py-0.5 rounded-lg">
                          {p.project_code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={p.priority === "Urgent" ? "destructive" : "warning"} className="text-[10px] font-bold">{p.priority}</Badge>
                          <Badge variant="outline" className="text-[10px] font-bold">{p.status}</Badge>
                        </div>
                      </div>
                      <h4 className="font-extrabold text-sm text-[#0F172A]">{p.project_name}</h4>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">
                            {formatDate(p.start_date)} → {formatDate(p.due_date)}
                          </span>
                          <span className="font-black text-[#1E1E56]">{p.progress_percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-[#1E1E56] h-2 rounded-full transition-all" style={{ width: `${p.progress_percentage}%` }} />
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {(p.tasks || []).length} Task(s)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Link to={`/projects/${p.id}`}>
                            <Button size="sm" className="h-7 text-xs bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl font-bold cursor-pointer">
                              Open Workspace
                            </Button>
                          </Link>
                          {!isEmployee && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() =>
                                setDeleteProjectTarget({
                                  id: p.id,
                                  project_name: p.project_name,
                                  project_code: p.project_code,
                                })
                              }
                              title="Delete Project"
                              className="h-7 w-7 rounded-xl border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 7. TASKS TAB */}
        <TabsContent value="tasks" className="space-y-5">
          <Card className="shadow-2xs rounded-[24px] border border-slate-200 bg-white">
            <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-extrabold text-[#0F172A]">Client Tasks ({clientTasks.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {clientTasks.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <CheckSquare className="h-8 w-8 mx-auto text-slate-300" />
                  <p className="text-xs font-bold text-slate-700">No tasks created yet for this client.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientTasks.map((t) => {
                    return (
                      <div key={t.id} className="rounded-[20px] border-[1.5px] border-slate-200 bg-white p-4 space-y-3 hover:border-[#1E1E56] hover:shadow-md transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200 px-2.5 py-0.5 rounded-lg">
                            {t.task_code}
                          </span>
                          {isEmployee && !isTaskAssignedToEmployee(t, empId) ? (
                            <Badge variant="outline" className="text-[11px] font-bold text-slate-800 border-slate-300 bg-slate-50">
                              {t.status}
                            </Badge>
                          ) : (
                            <CustomDropdown
                              value={t.status}
                              onChange={async (newStatus) => {
                                try {
                                  await pmsStore.updateTaskStatus(t.id, newStatus as TaskStatus);
                                  toast.success(`Status updated to ${newStatus}`);
                                } catch (err: any) {
                                  toast.error(err?.message || "Failed to update task status in database.");
                                }
                              }}
                              options={pmsStore.getTaskStatusNames().map((st) => ({ value: st, label: st }))}
                              triggerClassName="h-7 rounded-lg border-slate-300 text-[11px] font-bold px-2"
                              className="w-auto min-w-[120px]"
                            />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTaskId(t.id);
                            setIsTaskDetailOpen(true);
                          }}
                          className="text-left block w-full group cursor-pointer"
                        >
                          <h4 className="font-extrabold text-sm text-slate-900 group-hover:text-[#16A6A1] transition-colors">{t.title}</h4>
                        </button>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                          <span className="inline-flex items-center gap-1">
                            <span className="font-semibold text-slate-500">Assignee:</span>
                            <strong className="text-slate-800 truncate max-w-[200px]">{t.assigned_employee_name || "Unassigned"}</strong>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 gap-2">
                          <span className="font-medium text-slate-600">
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
                              className="h-7 text-[11px] font-bold border-slate-300 hover:border-[#1E1E56] hover:text-[#1E1E56] rounded-xl cursor-pointer"
                            >
                              Task Details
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
                                className="h-7 w-7 rounded-lg border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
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
        </TabsContent>

        {/* 9. FINANCE & PAYMENTS TAB (Admin Only) */}
        {!isEmployee && (
          <TabsContent value="finance" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Total Invoiced</span>
                    <div className="text-2xl font-black text-[#1E1E56] mt-0.5">{formatCurrency(client.total_invoiced_amount || 0)}</div>
                    <span className="text-[11px] text-slate-500 font-medium">Billed across all engagements</span>
                  </div>
                  <div className="h-11 w-11 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                    <Receipt className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Total Collected</span>
                    <div className="text-2xl font-black text-[#16A6A1] mt-0.5">{formatCurrency(client.total_payments_received || 0)}</div>
                    <span className="text-[11px] text-[#16A6A1] font-bold">Verified remittances</span>
                  </div>
                  <div className="h-11 w-11 rounded-2xl bg-[#E6F8F7] text-[#16A6A1] flex items-center justify-center shrink-0">
                    <CreditCard className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Remaining Balance</span>
                    <div className="text-2xl font-black text-[#0F172A] mt-0.5">{formatCurrency(client.outstanding_amount || 0)}</div>
                    <span className="text-[11px] text-amber-700 font-bold">Pending collection</span>
                  </div>
                  <div className="h-11 w-11 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Invoices List */}
            <Card className="shadow-2xs rounded-[24px] border border-slate-200 bg-white">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-[#1E1E56]" />
                    <span>Invoices &amp; Billings ({clientInvoices.length})</span>
                  </CardTitle>
                </div>
                <Button
                  size="sm"
                  onClick={() => setIsInvoiceModalOpen(true)}
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 rounded-xl shadow-xs font-bold cursor-pointer"
                >
                  <Receipt className="h-3.5 w-3.5 text-[#2DD4BF]" />
                  <span>Raise Invoice</span>
                </Button>
              </CardHeader>
              <CardContent className="p-5">
                {clientInvoices.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500 font-medium">No invoices raised for this client yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientInvoices.map((inv) => (
                      <div key={inv.id} className="rounded-[20px] border-[1.5px] border-slate-200 bg-white p-4 space-y-2.5 hover:border-[#1E1E56] hover:shadow-md transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200 px-2 py-0.5 rounded-lg">
                            {inv.invoice_number}
                          </span>
                          <Badge variant={inv.status === "Paid" ? "success" : inv.status === "Partially Paid" ? "warning" : "outline"} className="text-[10px] font-bold">
                            {inv.status}
                          </Badge>
                        </div>
                        <div className="text-lg font-black text-slate-900">{formatCurrency(inv.grand_total)}</div>
                        <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 font-bold block">Issue Date</span>
                            <span className="font-semibold text-slate-800">{formatDate(inv.invoice_date)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 font-bold block">Due Date</span>
                            <span className="font-semibold text-slate-800">{formatDate(inv.due_date)}</span>
                          </div>
                        </div>
                        <div className="pt-1 flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Created by {inv.created_by_name || "Admin"}</span>
                          <Link to={`/invoices/${inv.id}`}>
                            <Button variant="outline" size="sm" className="h-7 text-xs border-slate-300 font-bold rounded-lg hover:border-[#1E1E56]">
                              View Details
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Receipts List */}
            <Card className="shadow-2xs rounded-[24px] border border-slate-200 bg-white">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row items-center justify-between">
                <CardTitle className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-600" />
                  <span>Payment Receipts &amp; Remittances ({clientPayments.length})</span>
                </CardTitle>
                <Link to={`/finance?action=record&clientId=${client.id}`}>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 rounded-xl font-bold cursor-pointer">
                    <Plus className="h-3.5 w-3.5" /> Record Payment
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-5">
                {clientPayments.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500 font-medium">No payments recorded for this client yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientPayments.map((pay) => (
                      <div key={pay.id} className="rounded-[20px] border-[1.5px] border-slate-200 bg-white p-4 space-y-2.5 hover:border-emerald-600 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                            {pay.payment_number}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px] font-bold">{pay.payment_mode}</Badge>
                            <Badge variant="success" className="text-[10px] font-bold">{pay.status}</Badge>
                          </div>
                        </div>
                        <div className="text-lg font-black text-slate-900">{formatCurrency(pay.amount)}</div>
                        <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 font-bold block">Date</span>
                            <span className="font-semibold text-slate-800">{formatDate(pay.payment_date)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-slate-400 font-bold block">Txn Ref</span>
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
          </TabsContent>
        )}


        {/* 12. ACTIVITY HISTORY TAB (Admin Only) */}
        {!isEmployee && (
          <TabsContent value="activity">
            <Card className="shadow-xs border border-slate-300 rounded-[24px] bg-white overflow-hidden">
              <CardHeader className="pb-3 px-6 pt-5 border-b border-slate-200 flex flex-row items-center justify-between bg-slate-50/50">
                <div>
                  <CardTitle className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <History className="h-4 w-4 text-[#1E1E56]" />
                    <span>Activity History &amp; Audit Log</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Immutable chronological record of client master updates, invoices, engagements, and projects.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    {clientInvoices.length + engagements.length + clientProjects.length + 1} Log Events
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-5">Timestamp</th>
                        <th className="py-3 px-4">Event Type</th>
                        <th className="py-3 px-4">Event Summary</th>
                        <th className="py-3 px-4">Actor</th>
                        <th className="py-3 px-5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {/* Master Onboarding */}
                      <tr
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
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-5 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                          {formatDateTime(client.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200">
                            ONBOARDING
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                          Client Master record created for <span className="font-bold">{client.client_name}</span> ({client.client_code})
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                          {client.relationship_manager_name || "Admin"}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-slate-300 group-hover:border-blue-300">
                            Inspect
                          </Button>
                        </td>
                      </tr>

                      {/* Invoices */}
                      {clientInvoices.map((inv) => (
                        <tr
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
                              },
                            });
                            setIsAuditModalOpen(true);
                          }}
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-5 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                            {formatDateTime(inv.created_at)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                              INVOICE
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            Tax Invoice <span className="font-bold">{inv.invoice_number}</span> issued for <span className="font-bold text-emerald-700">{formatCurrency(inv.grand_total)}</span> ({inv.status})
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                            {inv.created_by_name || "Finance Admin"}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-slate-300 group-hover:border-emerald-300">
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}

                      {/* Service Engagements */}
                      {engagements.map((eng) => (
                        <tr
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
                                "Service Code": eng.service_code,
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
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-5 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                            {formatDateTime(eng.created_at || client.created_at)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200">
                              RETAINER
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                            Service Subscription: <span className="font-bold">{eng.service_name}</span> at <span className="font-bold">{formatCurrency(eng.agreed_fee)}</span> / {eng.billing_frequency}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                            {eng.relationship_manager_name || client.relationship_manager_name || "Admin"}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-slate-300 group-hover:border-indigo-300">
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}

                      {/* Projects */}
                      {clientProjects.map((proj) => (
                        <tr
                          key={proj.id}
                          onClick={() => {
                            setSelectedAuditLog({
                              id: proj.id,
                              title: `Project Created: ${proj.project_name}`,
                              type: "Project Lifecycle",
                              actor: client.relationship_manager_name || "Admin",
                              timestamp: proj.created_at || client.created_at,
                              description: `Operational deliverable project initiated under code ${proj.project_code}.`,
                              details: {
                                "Project Code": proj.project_code,
                                "Project Name": proj.project_name,
                                "Status": proj.status,
                                "Priority": proj.priority,
                                "Start Date": formatDate(proj.start_date),
                                "Due Date": formatDate(proj.due_date),
                              },
                            });
                            setIsAuditModalOpen(true);
                          }}
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-5 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                            {formatDateTime(proj.created_at || client.created_at)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200">
                              PROJECT
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 group-hover:text-purple-700 transition-colors">
                            Operational Project initiated: <span className="font-bold">{proj.project_name}</span> ({proj.project_code}) • Priority: {proj.priority}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                            {client.relationship_manager_name || "Admin"}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-slate-300 group-hover:border-purple-300">
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Client Profile Popup Modal */}
      <ClientProfileModal
        open={isProfileModalOpen}
        onOpenChange={setIsProfileModalOpen}
        client={client}
        engagements={engagements}
        clientProjects={clientProjects}
        clientTasks={clientTasks}
        isEmployee={isEmployee}
        onOpenEditModal={handleOpenEditModal}
        availableCatalogServices={availableCatalogServices}
        selectedServiceId={selectedServiceId}
        setSelectedServiceId={setSelectedServiceId}
        agreedFee={agreedFee}
        setAgreedFee={setAgreedFee}
        onAddService={handleAddService}
      />

      {/* Generate GST Invoice Popup Modal */}
      <GenerateInvoiceModal
        open={isInvoiceModalOpen}
        onOpenChange={setIsInvoiceModalOpen}
        initialClientId={client.id}
        onSuccess={(inv) => {
          setRefreshKey((k) => k + 1);
          navigate(`/invoices/${inv.id}`);
        }}
      />

      {/* Create New Project Popup Modal */}
      <CreateProjectModal
        open={isNewProjectModalOpen}
        onOpenChange={setIsNewProjectModalOpen}
        initialClientId={client.id}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

      {/* Delete Project Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteProjectTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteProjectTarget(null);
        }}
      >
        <DialogContent className="max-w-md rounded-[20px]">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-slate-900">
              Delete Project
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900">{deleteProjectTarget?.project_name}</strong> (
              {deleteProjectTarget?.project_code})? Associated tasks will also be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteProjectTarget(null)}
              disabled={isDeletingClientProject}
              className="rounded-xl text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                if (!deleteProjectTarget) return;
                setIsDeletingClientProject(true);
                try {
                  await pmsStore.deleteProject(deleteProjectTarget.id);
                  toast.success(`Project "${deleteProjectTarget.project_name}" deleted.`);
                  setDeleteProjectTarget(null);
                  setRefreshKey((k) => k + 1);
                } catch (err: any) {
                  toast.error(err?.message || "Failed to delete project.");
                } finally {
                  setIsDeletingClientProject(false);
                }
              }}
              disabled={isDeletingClientProject}
              className="rounded-xl text-xs font-bold gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isDeletingClientProject ? "Deleting..." : "Delete Project"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Client Profile Modal Dialog */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-4xl w-[94vw] h-[85vh] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-slate-300 bg-white shadow-2xl z-50 no-scrollbar">
          {/* Top Header Bar - Matching Client Profile */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs">
                <Building2 className="h-5 w-5 text-[#2DD4BF]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
                    Edit Client Profile
                  </DialogTitle>
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                    {client.client_code}
                  </span>
                  <Badge
                    variant={client.status === "Active" ? "success" : "secondary"}
                    className="text-[10px]"
                  >
                    {client.status}
                  </Badge>
                </div>
                <p className="text-xs font-bold text-slate-600 truncate max-w-md">
                  {client.client_name}{" "}
                  {client.legal_name && client.legal_name !== client.client_name
                    ? `(${client.legal_name})`
                    : ""}
                </p>
              </div>
            </div>
            <DialogDescription className="sr-only">
              Modify master business information, contact persons, multi-location addresses, statutory registration identifiers, and banking details.
            </DialogDescription>
          </div>

          <form onSubmit={handleSaveClientEdit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <Tabs value={editTab} onValueChange={setEditTab} className="flex-1 flex flex-col min-h-0 bg-white">
              {/* Centered Tab Navigation Bar - Matching Client Profile */}
              <div className="px-6 py-2.5 border-b border-slate-200 bg-white shrink-0 flex items-center justify-center">
                <TabsList className="bg-slate-100 p-1.5 rounded-2xl h-auto inline-flex flex-wrap items-center justify-center gap-1.5 border border-slate-200/90 shadow-2xs">
                  <TabsTrigger
                    value="basic"
                    className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all text-center justify-center whitespace-nowrap cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
                  >
                    1. Master Info
                  </TabsTrigger>
                  <TabsTrigger
                    value="contacts"
                    className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all text-center justify-center whitespace-nowrap cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
                  >
                    2. Contacts ({editContacts.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="addresses"
                    className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all text-center justify-center whitespace-nowrap cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
                  >
                    3. Addresses ({editAddresses.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="registrations"
                    className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all text-center justify-center whitespace-nowrap cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
                  >
                    4. Registrations
                  </TabsTrigger>
                  <TabsTrigger
                    value="banking"
                    className="font-extrabold text-xs px-4 py-2 rounded-xl transition-all text-center justify-center whitespace-nowrap cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
                  >
                    5. Bank ({editBankAccounts.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Centered Scrollable Page Content Container */}
              <div className="flex-1 overflow-y-auto p-6 no-scrollbar min-h-0 bg-white">
                <div className="max-w-3xl mx-auto w-full space-y-6">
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
                      <CustomDropdown
                        value={editConstitution}
                        onChange={(val) => setEditConstitution(val as ClientConstitution)}
                        options={[
                          "Proprietorship",
                          "Partnership",
                          "LLP",
                          "Private Limited",
                          "Public Limited",
                          "Trust",
                          "Society",
                          "HUF",
                          "Individual",
                          "Other",
                        ]}
                        triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-900"
                      />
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
                      <CustomDropdown
                        value={editRelationshipManagerId}
                        onChange={(val) => setEditRelationshipManagerId(val)}
                        options={[
                          { value: "unassigned", label: "Unassigned" },
                          ...employees.map((emp) => ({
                            value: emp.id,
                            label: `${emp.full_name} (${emp.designation_name || "Staff"})`,
                          })),
                        ]}
                        triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Status</Label>
                      <CustomDropdown
                        value={editStatus}
                        onChange={(val) => setEditStatus(val as ClientStatus)}
                        options={[
                          { value: "Active", label: "Active" },
                          { value: "Suspended", label: "Suspended" },
                          { value: "Inactive", label: "Inactive" },
                        ]}
                        triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-900"
                      />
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
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleStartEditContact(idx)}
                                    className="h-6 w-6 p-0 text-slate-500 hover:text-blue-600"
                                    title="Edit Contact"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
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
                                  <CustomDropdown
                                    value={editAddressDraft?.address_type || "Registered"}
                                    onChange={(val) => setEditAddressDraft((prev: any) => ({ ...prev, address_type: val }))}
                                    options={["Registered", "Communication", "Other"]}
                                    triggerClassName="h-7 text-xs bg-white mt-0.5 rounded-lg border-slate-300 font-medium"
                                  />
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
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleStartEditAddress(idx)}
                                    className="h-6 w-6 p-0 text-slate-500 hover:text-blue-600"
                                    title="Edit Address"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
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
                        <CustomDropdown
                          value={newAddressType}
                          onChange={setNewAddressType}
                          options={["Registered", "Communication", "Other"]}
                          triggerClassName="h-8 text-xs mt-1 rounded-xl border-slate-300 font-medium"
                        />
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
                      <Label className="text-xs font-semibold text-slate-700">PAN Card *</Label>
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
                      <CustomDatePicker
                        value={editDobOrDoi}
                        onChange={setEditDobOrDoi}
                        triggerClassName="h-9 text-xs rounded-xl border-slate-300"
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
                                  <CustomDropdown
                                    value={editExtraRegDraft?.type || "TAN"}
                                    onChange={(val) => setEditExtraRegDraft((prev: any) => ({ ...prev, type: val }))}
                                    options={[
                                      { value: "TAN", label: "TAN (Tax Deduction Acct)" },
                                      { value: "MSME", label: "MSME / Udyam" },
                                      { value: "EPFO", label: "EPF / PF Registration" },
                                      { value: "ESIC", label: "ESI Registration" },
                                      { value: "IEC", label: "Import Export Code (IEC)" },
                                      { value: "FSSAI", label: "FSSAI Food License" },
                                      { value: "PT", label: "Professional Tax (PT)" },
                                      { value: "LEI", label: "Legal Entity Identifier (LEI)" },
                                      { value: "OTHER", label: "Other Statutory ID" },
                                    ]}
                                    triggerClassName="h-7 text-xs bg-white mt-0.5 rounded-lg border-slate-300 font-medium"
                                  />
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
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleStartEditExtraReg(idx)}
                                    className="h-6 w-6 p-0 text-slate-500 hover:text-blue-600"
                                    title="Edit Identifier"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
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
                          <CustomDropdown
                            value={newExtraType}
                            onChange={setNewExtraType}
                            options={[
                              { value: "TAN", label: "TAN (Tax Deduction Acct)" },
                              { value: "MSME", label: "MSME / Udyam" },
                              { value: "EPFO", label: "EPF / PF Registration" },
                              { value: "ESIC", label: "ESI Registration" },
                              { value: "IEC", label: "Import Export Code (IEC)" },
                              { value: "FSSAI", label: "FSSAI Food License" },
                              { value: "PT", label: "Professional Tax (PT)" },
                              { value: "LEI", label: "Legal Entity Identifier (LEI)" },
                              { value: "OTHER", label: "Other Statutory ID" },
                            ]}
                            triggerClassName="h-8 text-xs mt-1 rounded-xl border-slate-300 font-medium"
                          />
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
                          <CustomDatePicker
                            value={newExtraDate}
                            onChange={setNewExtraDate}
                            triggerClassName="h-8 text-xs mt-1 rounded-xl border-slate-300"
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
                                  <CustomDropdown
                                    value={editBankDraft?.account_type || "Current"}
                                    onChange={(val) => setEditBankDraft((prev: any) => ({ ...prev, account_type: val }))}
                                    options={["Current", "Savings", "OD/CC"]}
                                    triggerClassName="h-7 text-xs bg-white mt-0.5 rounded-lg border-slate-300 font-medium"
                                  />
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
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleStartEditBank(idx)}
                                    className="h-6 w-6 p-0 text-slate-500 hover:text-blue-600"
                                    title="Edit Bank Account"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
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
                        <CustomDropdown
                          value={newAccountType}
                          onChange={setNewAccountType}
                          options={["Current", "Savings", "OD/CC"]}
                          triggerClassName="h-8 text-xs mt-1 rounded-xl border-slate-300 font-medium"
                        />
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
              </div>

              {/* Bottom Action Footer - Matching Client Profile */}
              <div className="px-6 py-3.5 border-t border-slate-200 bg-white shrink-0 flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={isSavingClient}
                  className="rounded-xl border-slate-300 font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingClient}
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs gap-2 cursor-pointer transition-colors"
                >
                  <Check className="h-4 w-4" />
                  <span>{isSavingClient ? "Saving Changes..." : "Save All Changes"}</span>
                </Button>
              </div>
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

