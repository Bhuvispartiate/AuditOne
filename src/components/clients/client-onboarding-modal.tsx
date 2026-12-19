import React, { useState, useEffect } from "react";
import {
  Building2,
  Phone,
  FileCheck,
  Landmark,
  Briefcase,
  Plus,
  Trash2,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  X,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Save,
  Check,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { CustomCheckbox } from "@/components/ui/custom-checkbox";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdminEmail } from "@/lib/supabase/client";
import {
  BillingFrequency,
  Client,
  ClientConstitution,
  ClientStatus,
} from "@/types";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface ClientOnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newClient: Client) => void;
}

const CONSTITUTION_OPTIONS = [
  { value: "Private Limited", label: "Private Limited Company" },
  { value: "Public Limited", label: "Public Limited Company" },
  { value: "LLP", label: "Limited Liability Partnership (LLP)" },
  { value: "Partnership", label: "Partnership Firm" },
  { value: "Proprietorship", label: "Sole Proprietorship" },
  { value: "Individual", label: "Individual / Salaried / Professional" },
  { value: "Trust", label: "Trust / Non-Profit / NGO" },
  { value: "Society", label: "Cooperative Society / Club" },
];

const CATEGORY_OPTIONS = [
  "Information Technology & ITES",
  "Manufacturing & Engineering",
  "Real Estate & Infrastructure",
  "Banking & Financial Services",
  "Healthcare & Pharmaceuticals",
  "Retail & E-Commerce",
  "Hospitality & Tourism",
  "Education & Institutions",
  "Import & Export Trading",
  "Professional & Consulting Services",
  "Other Commercial Enterprise",
];

const ADDRESS_TYPE_OPTIONS = [
  { value: "Registration", label: "Registered Principal Office" },
  { value: "Communication", label: "Communication / Mailing Address" },
  { value: "Branch", label: "Branch / Operational Office" },
  { value: "Factory", label: "Factory / Plant / Warehouse" },
  { value: "Other", label: "Other Business Premises" },
];

const STATUTORY_TYPE_OPTIONS = [
  { value: "TAN", label: "TAN (Tax Deduction Account Number)" },
  { value: "GSTIN", label: "GSTIN (Goods & Services Tax)" },
  { value: "CIN", label: "CIN (Corporate Identity Number)" },
  { value: "LLPIN", label: "LLPIN (LLP Identification Number)" },
  { value: "MSME", label: "MSME / Udyam Registration" },
  { value: "IEC", label: "Import Export Code (IEC)" },
  { value: "EPFO", label: "EPFO (Employees' Provident Fund)" },
  { value: "ESIC", label: "ESIC (Employees' State Insurance)" },
  { value: "PT", label: "Professional Tax Registration (PTEC/PTRC)" },
  { value: "FSSAI", label: "FSSAI Food License Number" },
  { value: "OTHER", label: "Other Statutory License" },
];

const ACCOUNT_TYPE_OPTIONS = [
  { value: "Current", label: "Current Account" },
  { value: "Savings", label: "Savings Account" },
  { value: "Cash Credit / OD", label: "Cash Credit / Overdraft (CC/OD)" },
  { value: "Escrow", label: "Escrow / Project Account" },
];

const BILLING_FREQ_OPTIONS = [
  { value: "Monthly", label: "Monthly Retainer" },
  { value: "Quarterly", label: "Quarterly Compliance" },
  { value: "Half-yearly", label: "Half-Yearly Retainer" },
  { value: "Annually", label: "Annual / Statutory Filing" },
  { value: "One-time", label: "One-Time Engagement" },
];

const CLIENT_STATUS_OPTIONS = [
  { value: "Active", label: "Active Client (Full Execution)" },
  { value: "Prospect", label: "Prospect / Lead (Under Discussion)" },
];

const STEPS = [
  { id: 1, title: "Entity Details", icon: Building2 },
  { id: 2, title: "Contacts & Address", icon: Phone },
  { id: 3, title: "Statutory & Tax", icon: FileCheck },
  { id: 4, title: "Bank Accounts", icon: Landmark },
  { id: 5, title: "Services & Review", icon: Briefcase },
];

interface RetainerDraft {
  id: string;
  service_id: string;
  service_code: string;
  service_name: string;
  default_gst_rate: number;
  billing_frequency: BillingFrequency;
  agreed_fee: number;
  start_date: string;
  end_date: string;
  payment_terms: string;
}

export function ClientOnboardingModal({
  open,
  onOpenChange,
  onSuccess,
}: ClientOnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Store data
  const employees = pmsStore.getEmployees();
  const availableServices = pmsStore.getServices().filter((s) => s.status === "Active");
  const previewClientCode = pmsStore.getNextClientCode();

  // -------------------------------------------------------------
  // STEP 1: Entity Master State
  // -------------------------------------------------------------
  const [clientName, setClientName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [nickName, setNickName] = useState("");
  const [folderName, setFolderName] = useState("");
  const [referenceName, setReferenceName] = useState("");
  const [constitution, setConstitution] = useState<ClientConstitution>("Private Limited");
  const [category, setCategory] = useState("Information Technology & ITES");
  const [natureOfIncome, setNatureOfIncome] = useState("Professional Services & Consulting");

  // Auto-generate legal name & folder name from client name if blank
  const handleClientNameChange = (val: string) => {
    setClientName(val);
    if (!legalName || legalName === clientName) {
      setLegalName(val);
    }
    if (!folderName) {
      setFolderName(`${val} ${previewClientCode}`.trim());
    }
  };

  // -------------------------------------------------------------
  // STEP 2: Contacts & Address State
  // -------------------------------------------------------------
  // Primary Contact Inputs
  const [contactPerson, setContactPerson] = useState("");
  const [contactDesignation, setContactDesignation] = useState("Director / Authorized Signatory");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [contactsList, setContactsList] = useState<
    Array<{
      id: string;
      contact_person: string;
      designation: string;
      mobile_number: string;
      email: string;
      is_primary: boolean;
    }>
  >([]);

  // Primary Address Inputs
  const [addressType, setAddressType] = useState<string>("Registration");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [addressesList, setAddressesList] = useState<
    Array<{
      id: string;
      address_type: string;
      street_address: string;
      city: string;
      state: string;
      pin_code: string;
      country: string;
      is_primary: boolean;
    }>
  >([]);

  // -------------------------------------------------------------
  // STEP 3: Statutory & Registrations State
  // -------------------------------------------------------------
  const [pan, setPan] = useState("");
  const [dobOrDoi, setDobOrDoi] = useState("");
  const [extraRegistrations, setExtraRegistrations] = useState<
    Array<{
      type: string;
      value: string;
      date_of_registration?: string;
      status?: "Active" | "Inactive";
      remarks?: string;
    }>
  >([]);
  // Quick Add Registration Input
  const [extraType, setExtraType] = useState("GSTIN");
  const [extraValue, setExtraValue] = useState("");
  const [extraRegDate, setExtraRegDate] = useState("");

  // -------------------------------------------------------------
  // STEP 4: Bank Account State
  // -------------------------------------------------------------
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountType, setAccountType] = useState("Current");
  const [ifscCode, setIfscCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bankAccountsList, setBankAccountsList] = useState<
    Array<{
      id: string;
      bank_name: string;
      account_number: string;
      account_type: string;
      ifsc_code: string;
      branch_name?: string;
      upi_id?: string;
      is_primary: boolean;
    }>
  >([]);

  // -------------------------------------------------------------
  // STEP 5: Services & Review State
  // -------------------------------------------------------------
  const [relationshipManagerId, setRelationshipManagerId] = useState("");
  const [clientStatus, setClientStatus] = useState<ClientStatus>("Active");
  const [remarks, setRemarks] = useState("");
  const [autoCreateProject, setAutoCreateProject] = useState(true);

  // Retainers
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [retainerFrequency, setRetainerFrequency] = useState<BillingFrequency>("Monthly");
  const [retainerFee, setRetainerFee] = useState<number | string>("");
  const [retainerStartDate, setRetainerStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [retainerEndDate, setRetainerEndDate] = useState("");
  const [selectedRetainers, setSelectedRetainers] = useState<RetainerDraft[]>([]);

  // When a service is picked, pre-fill its fee and billing type
  const handleServiceSelect = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    const srv = availableServices.find((s) => s.id === serviceId);
    if (srv) {
      setRetainerFee(srv.default_fee || 10000);
      setRetainerFrequency(srv.billing_type === "One-time" ? "One-time" : "Monthly");
    }
  };

  const handleAddRetainer = () => {
    const srv = availableServices.find((s) => s.id === selectedServiceId);
    if (!srv) {
      toast.error("Please pick a service from the catalog first.");
      return;
    }
    if (selectedRetainers.some((r) => r.service_id === srv.id)) {
      toast.error(`"${srv.service_name}" is already added.`);
      return;
    }
    const feeNum = Number(retainerFee) || srv.default_fee || 0;
    const item: RetainerDraft = {
      id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      service_id: srv.id,
      service_code: srv.service_code,
      service_name: srv.service_name,
      default_gst_rate: srv.default_gst_rate,
      billing_frequency: retainerFrequency,
      agreed_fee: feeNum,
      start_date: retainerStartDate,
      end_date: retainerEndDate,
      payment_terms: "15 Days Net",
    };
    setSelectedRetainers((prev) => [...prev, item]);
    setSelectedServiceId("");
    setRetainerFee("");
    toast.success(`Allotted "${srv.service_name}".`);
  };

  const handleRemoveRetainer = (id: string) => {
    setSelectedRetainers((prev) => prev.filter((r) => r.id !== id));
  };

  // Helper additions for lists
  const handleAddContactToList = () => {
    if (!contactPerson.trim() && !mobileNumber.trim() && !email.trim()) {
      toast.error("Provide at least Name, Mobile, or Email to add contact.");
      return;
    }
    const isPrimary = contactsList.length === 0;
    setContactsList((prev) => [
      ...prev,
      {
        id: `cnt-${Date.now()}`,
        contact_person: contactPerson.trim() || clientName.trim(),
        designation: contactDesignation.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        is_primary: isPrimary,
      },
    ]);
    setContactPerson("");
    setMobileNumber("");
    setEmail("");
    toast.success("Contact person added.");
  };

  const handleAddAddressToList = () => {
    if (!streetAddress.trim() && !city.trim() && !pinCode.trim()) {
      toast.error("Provide street address or city to add address.");
      return;
    }
    const isPrimary = addressesList.length === 0;
    setAddressesList((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}`,
        address_type: addressType,
        street_address: streetAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        pin_code: pinCode.trim(),
        country: "India",
        is_primary: isPrimary,
      },
    ]);
    setStreetAddress("");
    setCity("");
    setState("");
    setPinCode("");
    toast.success("Address added.");
  };

  const handleAddExtraRegistrationToList = () => {
    if (!extraType || !extraValue.trim()) {
      toast.error("Provide both registration type and identification number.");
      return;
    }
    setExtraRegistrations((prev) => [
      ...prev,
      {
        type: extraType,
        value: extraValue.trim().toUpperCase(),
        date_of_registration: extraRegDate || undefined,
        status: "Active",
      },
    ]);
    setExtraValue("");
    setExtraRegDate("");
    toast.success(`Added ${extraType} record.`);
  };

  const handleAddBankToList = () => {
    if (!bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
      toast.error("Bank Name, Account Number and IFSC are required.");
      return;
    }
    const isPrimary = bankAccountsList.length === 0;
    setBankAccountsList((prev) => [
      ...prev,
      {
        id: `bnk-${Date.now()}`,
        bank_name: bankName.trim(),
        account_number: accountNumber.trim(),
        account_type: accountType,
        ifsc_code: ifscCode.trim().toUpperCase(),
        branch_name: branchName.trim() || undefined,
        upi_id: upiId.trim() || undefined,
        is_primary: isPrimary,
      },
    ]);
    setBankName("");
    setAccountNumber("");
    setIfscCode("");
    setBranchName("");
    setUpiId("");
    toast.success("Bank account added.");
  };

  // Step Validation before advancing
  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!clientName.trim()) {
        toast.error("Client Trade / Display Name is required.");
        return false;
      }
      if (!legalName.trim()) {
        toast.error("Client Registered Legal Name is required.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      // If contact person inputs are partially filled but not added to list, offer auto-inclusion
      if (contactsList.length === 0 && !contactPerson.trim() && !mobileNumber.trim() && !email.trim()) {
        toast.error("Please add at least one primary contact person.");
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!pan.trim()) {
        toast.error("PAN Card Number is mandatory for CA statutory onboarding.");
        return false;
      }
      if (pan.trim().length !== 10) {
        toast.error("PAN Number must be exactly 10 alphanumeric characters (e.g. ABCDE1234F).");
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(STEPS.length, prev + 1));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  // Final Submission to Supabase & Store
  const handleFinalSubmit = async () => {
    if (!validateStep(1) || !validateStep(3)) return;

    setIsSubmitting(true);
    try {
      // Assemble Contacts
      const finalContacts = [...contactsList];
      if (
        (contactPerson.trim() || mobileNumber.trim() || email.trim()) &&
        !finalContacts.some((c) => c.contact_person === contactPerson.trim())
      ) {
        finalContacts.push({
          id: `cnt-${Date.now()}`,
          contact_person: contactPerson.trim() || clientName.trim(),
          designation: contactDesignation.trim(),
          mobile_number: mobileNumber.trim(),
          email: email.trim(),
          is_primary: finalContacts.length === 0,
        });
      }
      if (finalContacts.length === 0) {
        finalContacts.push({
          id: `cnt-${Date.now()}`,
          contact_person: clientName.trim(),
          designation: "Authorized Person",
          mobile_number: "",
          email: "",
          is_primary: true,
        });
      }

      // Assemble Addresses
      const finalAddresses = [...addressesList];
      if (
        (streetAddress.trim() || city.trim() || pinCode.trim()) &&
        !finalAddresses.some((a) => a.street_address === streetAddress.trim())
      ) {
        finalAddresses.push({
          id: `addr-${Date.now()}`,
          address_type: addressType,
          street_address: streetAddress.trim(),
          city: city.trim(),
          state: state.trim(),
          pin_code: pinCode.trim(),
          country: "India",
          is_primary: finalAddresses.length === 0,
        });
      }
      if (finalAddresses.length === 0) {
        finalAddresses.push({
          id: `addr-${Date.now()}`,
          address_type: "Registration",
          street_address: "Registered Office Address",
          city: "Metropolis",
          state: "Delhi",
          pin_code: "110001",
          country: "India",
          is_primary: true,
        });
      }

      // Assemble Bank Accounts
      const finalBankAccounts = [...bankAccountsList];
      if (
        bankName.trim() &&
        accountNumber.trim() &&
        ifscCode.trim() &&
        !finalBankAccounts.some((b) => b.account_number === accountNumber.trim())
      ) {
        finalBankAccounts.push({
          id: `bnk-${Date.now()}`,
          bank_name: bankName.trim(),
          account_number: accountNumber.trim(),
          account_type: accountType,
          ifsc_code: ifscCode.trim().toUpperCase(),
          branch_name: branchName.trim() || undefined,
          upi_id: upiId.trim() || undefined,
          is_primary: finalBankAccounts.length === 0,
        });
      }

      // Assemble Extra Registrations
      const finalExtraRegistrations = [...extraRegistrations];
      if (
        extraType &&
        extraValue.trim() &&
        !finalExtraRegistrations.some((r) => r.value === extraValue.trim().toUpperCase())
      ) {
        finalExtraRegistrations.push({
          type: extraType,
          value: extraValue.trim().toUpperCase(),
          date_of_registration: extraRegDate || undefined,
          status: "Active",
        });
      }

      const rm = employees.find((e) => e.id === relationshipManagerId);

      const createdClient = await pmsStore.addClient(
        {
          client_name: clientName.trim(),
          legal_name: legalName.trim(),
          nick_name: nickName.trim() || undefined,
          folder_name:
            folderName.trim() || `${clientName.trim()} ${previewClientCode}`,
          reference_name: referenceName.trim() || undefined,
          constitution,
          category,
          nature_of_income: natureOfIncome,
          remarks: remarks.trim() || undefined,
          relationship_manager_id: relationshipManagerId || undefined,
          relationship_manager_name: rm?.full_name || undefined,
          status: clientStatus,
          contact: {
            ...finalContacts[0],
            client_id: "",
          },
          contacts: finalContacts.map((c) => ({ ...c, client_id: "" })),
          addresses: finalAddresses.map((a, idx) => ({
            id: a.id || `addr-${idx}`,
            client_id: "",
            address_type: a.address_type as any,
            street_address: a.street_address,
            city: a.city,
            state: a.state,
            pin_code: a.pin_code,
            country: a.country || "India",
            is_primary: a.is_primary,
          })),
          registration: {
            id: `reg-${Date.now()}`,
            client_id: "",
            pan: pan.trim().toUpperCase(),
            dob_or_doi: dobOrDoi || undefined,
            additional_registrations: finalExtraRegistrations,
          },
          bank_accounts: finalBankAccounts.map((b) => ({
            ...b,
            client_id: "",
          })),
        },
        { skipDefaultProject: !autoCreateProject && selectedRetainers.length > 0 }
      );

      // Create service engagements cascade
      for (const ret of selectedRetainers) {
        await pmsStore.addServiceEngagementCascade({
          client_id: createdClient.id,
          client_name: createdClient.client_name,
          service_id: ret.service_id,
          service_name: ret.service_name,
          service_code: ret.service_code,
          agreed_fee: ret.agreed_fee,
          gst_rate: ret.default_gst_rate,
          billing_frequency: ret.billing_frequency,
          payment_terms: ret.payment_terms,
          relationship_manager_id: relationshipManagerId,
          start_date: ret.start_date,
          end_date: ret.end_date || undefined,
          status: "Active",
        });
      }

      toast.success(`Client "${createdClient.client_name}" onboarded successfully.`);
      onSuccess?.(createdClient);
      onOpenChange(false);
    } catch (err: any) {
      console.error("Onboarding error:", err);
      toast.error(err?.message || "Failed to onboard client. Please check the inputs.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Employee dropdown options (Excludes Super Admin, provides Not Specified)
  const rmDropdownOptions = [
    {
      value: "",
      label: "Not Specified",
      description: "No relationship manager assigned initially",
    },
    ...employees
      .filter((emp) => emp.role_code !== "SUPER_ADMIN" && !isSuperAdminEmail(emp.email))
      .map((emp) => ({
        value: emp.id,
        label: emp.full_name,
        description: emp.designation_name || emp.role_code,
      })),
  ];

  // Available Services options
  const serviceDropdownOptions = availableServices.map((srv) => ({
    value: srv.id,
    label: `${srv.service_code} — ${srv.service_name}`,
    description: `₹${formatCurrency(srv.default_fee)} (${srv.billing_type})`,
    badge: srv.billing_type,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[94vw] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-slate-300 bg-white shadow-2xl z-50 no-scrollbar">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs">
              <Building2 className="h-5 w-5 text-[#2DD4BF]" />
            </div>
            <div className="flex items-center gap-2.5">
              <DialogTitle className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                New Client Onboarding
              </DialogTitle>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-100 text-slate-900 border border-slate-300">
                {previewClientCode}
              </span>
              <DialogDescription className="sr-only">
                New client onboarding form
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 pr-6">
            <span className="text-xs font-extrabold text-slate-800 bg-slate-100 px-3 py-1 rounded-full border border-slate-300">
              Step {currentStep} of {STEPS.length}
            </span>
          </div>
        </div>

        {/* Step Progress Tabs Bar: Balanced 5-column grid with high-contrast active/completed states */}
        <div className="px-6 py-2.5 bg-[#F8FAFC] border-b border-slate-200 no-scrollbar">
          <div className="grid grid-cols-5 gap-2 w-full">
            {STEPS.map((step) => {
              const StepIcon = step.icon;
              const isPassed = currentStep > step.id;
              const isCurrent = currentStep === step.id;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    if (isPassed || isCurrent) setCurrentStep(step.id);
                  }}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all duration-150",
                    isCurrent
                      ? "bg-[#1E1E56] text-white border-2 border-[#1E1E56] shadow-sm cursor-default"
                      : isPassed
                      ? "bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-slate-900 cursor-pointer"
                      : "bg-white border border-slate-300 text-slate-900 cursor-not-allowed"
                  )}
                  style={{
                    backgroundColor: isCurrent ? "#1E1E56" : isPassed ? "#ECFDF5" : "#FFFFFF",
                    borderColor: isCurrent ? "#1E1E56" : isPassed ? "#6EE7B7" : "#CBD5E1",
                  }}
                >
                  <div
                    className={cn(
                      "h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition-colors",
                      isCurrent
                        ? "bg-white/20 text-white"
                        : isPassed
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-900 border border-slate-300"
                    )}
                    style={{
                      backgroundColor: isCurrent ? "rgba(255,255,255,0.2)" : isPassed ? "#059669" : "#F1F5F9",
                      color: isCurrent || isPassed ? "#FFFFFF" : "#0F172A",
                    }}
                  >
                    {isPassed ? <Check className="h-4 w-4 text-white" /> : <StepIcon className="h-4 w-4" style={{ color: isCurrent ? "#FFFFFF" : "#0F172A" }} />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <span
                      className="block text-xs font-black truncate leading-tight"
                      style={{ color: isCurrent ? "#FFFFFF" : "#0F172A" }}
                    >
                      {step.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
          {/* ============================================================== */}
          {/* STEP 1: ENTITY MASTER                                          */}
          {/* ============================================================== */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-in fade-in-50 duration-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Client Trade / Display Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Acme FinTech Labs"
                    value={clientName}
                    onChange={(e) => handleClientNameChange(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Official Legal Name (for Invoices/GST) <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Acme FinTech Private Limited"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Nickname / Short Brand Alias
                  </label>
                  <Input
                    placeholder="e.g. Acme India"
                    value={nickName}
                    onChange={(e) => setNickName(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  />
                </div>

                <div className="space-y-1">
                  <CustomDropdown
                    label="Entity Constitution"
                    required
                    value={constitution}
                    onChange={(val) => setConstitution(val as ClientConstitution)}
                    options={CONSTITUTION_OPTIONS}
                  />
                </div>

                <div className="space-y-1">
                  <CustomDropdown
                    label="Industry / Business Category"
                    required
                    value={category}
                    onChange={(val) => setCategory(val)}
                    options={CATEGORY_OPTIONS}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Referred By (Partner / Client Referral)
                  </label>
                  <Input
                    placeholder="e.g. Senior Partner Sharma / HDFC Bank"
                    value={referenceName}
                    onChange={(e) => setReferenceName(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Primary Nature of Income / Business Activity
                  </label>
                  <Input
                    placeholder="e.g. Software Export, Commission, Statutory Consultancy"
                    value={natureOfIncome}
                    onChange={(e) => setNatureOfIncome(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 2: CONTACTS & ADDRESSES                                   */}
          {/* ============================================================== */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Part A: Contact Persons */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#1E1E56]" />
                    <span>Authorized Key Contact Persons</span>
                  </h3>
                  <span className="text-[11px] text-slate-700 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                    {contactsList.length} contacts listed
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-slate-300 bg-slate-50">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">Contact Name</label>
                    <Input
                      placeholder="e.g. Rajesh Kumar"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="h-9 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">Designation</label>
                    <Input
                      placeholder="e.g. CFO / Director"
                      value={contactDesignation}
                      onChange={(e) => setContactDesignation(e.target.value)}
                      className="h-9 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">Mobile Number</label>
                    <Input
                      placeholder="+91 98111 22233"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      className="h-9 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">Email Address</label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="email"
                        placeholder="rajesh@acme.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-9 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white flex-1 focus:border-[#1E1E56]"
                      />
                      <Button
                        type="button"
                        onClick={handleAddContactToList}
                        size="sm"
                        className="h-9 px-3 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white shrink-0 font-bold cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Display added contacts */}
                {contactsList.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {contactsList.map((cnt, idx) => (
                      <div
                        key={cnt.id}
                        className="p-3 rounded-xl border border-slate-300 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {cnt.contact_person}
                            </span>
                            {cnt.is_primary && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5 font-medium">
                            {cnt.designation || "Key Contact"} • {cnt.mobile_number || "No Mobile"} • {cnt.email || "No Email"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setContactsList(contactsList.filter((_, i) => i !== idx))}
                          className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Part B: Physical & Registered Addresses */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#1E1E56]" />
                    <span>Business Premises &amp; Addresses</span>
                  </h3>
                  <span className="text-[11px] text-slate-700 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                    {addressesList.length} addresses listed
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl border border-slate-300 bg-slate-50">
                  <div className="sm:col-span-4">
                    <CustomDropdown
                      label="Address Category"
                      value={addressType}
                      onChange={(val) => setAddressType(val as "Registration" | "Communication" | "Other")}
                      options={ADDRESS_TYPE_OPTIONS}
                    />
                  </div>
                  <div className="sm:col-span-8 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">
                      Street Address / Premises Line
                    </label>
                    <Input
                      placeholder="e.g. Unit 402, DLF Cyber City, Tower B"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">City / District</label>
                    <Input
                      placeholder="e.g. Gurugram"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">State</label>
                    <Input
                      placeholder="e.g. Haryana"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">PIN Code</label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="122002"
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white flex-1 focus:border-[#1E1E56]"
                      />
                      <Button
                        type="button"
                        onClick={handleAddAddressToList}
                        size="sm"
                        className="h-10 px-3.5 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white shrink-0 font-bold cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Display added addresses */}
                {addressesList.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {addressesList.map((addr, idx) => (
                      <div
                        key={addr.id}
                        className="p-3 rounded-xl border border-slate-300 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-900">
                              {addr.address_type} Address
                            </span>
                            {addr.is_primary && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-blue-100 text-blue-900 border border-blue-300">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5 font-medium">
                            {addr.street_address}, {addr.city}, {addr.state} - {addr.pin_code}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAddressesList(addressesList.filter((_, i) => i !== idx))}
                          className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 3: STATUTORY & TAX REGISTRATIONS                          */}
          {/* ============================================================== */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* PAN and DOI / DOB */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-900">
                    Permanent Account Number (PAN) <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g. AABCA1234F"
                    maxLength={10}
                    value={pan}
                    onChange={(e) => setPan(e.target.value.toUpperCase())}
                    className="h-10 rounded-xl border-slate-300 text-xs font-mono font-bold tracking-widest text-slate-900 bg-white focus:border-[#1E1E56]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <CustomDatePicker
                    label="Date of Incorporation / Birth (DOI/DOB)"
                    value={dobOrDoi}
                    onChange={(val) => setDobOrDoi(val)}
                    placeholder="Select Date of Incorporation"
                  />
                </div>
              </div>

              {/* Extra Registrations (GSTIN, TAN, CIN, MSME, IEC, etc.) */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-[#1E1E56]" />
                    <span>Additional Statutory &amp; Regulatory Registrations</span>
                  </h3>
                  <span className="text-[11px] text-slate-700 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                    {extraRegistrations.length} registrations active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl border border-slate-300 bg-slate-50">
                  <div className="sm:col-span-4">
                    <CustomDropdown
                      label="Registration Authority / Type"
                      value={extraType}
                      onChange={(val) => setExtraType(val)}
                      options={STATUTORY_TYPE_OPTIONS}
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">
                      Registration Number / Identifier
                    </label>
                    <Input
                      placeholder="e.g. 06AABCA1234F1Z8"
                      value={extraValue}
                      onChange={(e) => setExtraValue(e.target.value.toUpperCase())}
                      className="h-10 rounded-xl border-slate-300 text-xs font-mono font-bold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <CustomDatePicker
                          label="Registration Date (Optional)"
                          value={extraRegDate}
                          onChange={(val) => setExtraRegDate(val)}
                          placeholder="Select Date"
                        />
                      </div>
                      <Button
                        type="button"
                        onClick={handleAddExtraRegistrationToList}
                        size="sm"
                        className="h-10 px-4 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white shrink-0 font-bold mb-0.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Display added statutory registrations */}
                {extraRegistrations.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {extraRegistrations.map((reg, idx) => (
                      <div
                        key={reg.type + idx}
                        className="p-3.5 rounded-xl border border-slate-300 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-900 border border-slate-300">
                              {reg.type}
                            </span>
                            <span className="font-mono text-xs font-extrabold text-slate-900 truncate">
                              {reg.value}
                            </span>
                          </div>
                          {reg.date_of_registration && (
                            <p className="text-[11px] text-slate-600 mt-1 font-medium">
                              Registered on: {reg.date_of_registration}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExtraRegistrations(extraRegistrations.filter((_, i) => i !== idx))
                          }
                          className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 4: BANK ACCOUNTS                                          */}
          {/* ============================================================== */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Landmark className="h-4 w-4 text-[#1E1E56]" />
                    <span>Commercial &amp; Statutory Bank Accounts</span>
                  </h3>
                </div>
                <span className="text-[11px] text-slate-700 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                  {bankAccountsList.length} accounts configured
                </span>
              </div>

              {/* Bank Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl border border-slate-300 bg-slate-50">
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold text-slate-900">Bank Institution</label>
                  <Input
                    placeholder="e.g. HDFC Bank, ICICI Bank"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold text-slate-900">Account Number</label>
                  <Input
                    placeholder="e.g. 50200012345678"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 text-xs font-mono font-bold text-slate-900 bg-white focus:border-[#1E1E56]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <CustomDropdown
                    label="Account Classification"
                    value={accountType}
                    onChange={(val) => setAccountType(val)}
                    options={ACCOUNT_TYPE_OPTIONS}
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold text-slate-900">IFSC Code</label>
                  <Input
                    placeholder="e.g. HDFC0000123"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    className="h-10 rounded-xl border-slate-300 text-xs font-mono font-bold text-slate-900 bg-white focus:border-[#1E1E56]"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold text-slate-900">Branch Name</label>
                  <Input
                    placeholder="e.g. Cyber City Branch"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold text-slate-900">Virtual Payment Address (UPI)</label>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="e.g. acme@hdfcbank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white flex-1 focus:border-[#1E1E56]"
                    />
                    <Button
                      type="button"
                      onClick={handleAddBankToList}
                      size="sm"
                      className="h-10 px-3.5 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white shrink-0 font-bold cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Display added bank accounts */}
              {bankAccountsList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bankAccountsList.map((acc, idx) => (
                    <div
                      key={acc.id}
                      className="p-4 rounded-xl border border-slate-300 bg-white flex items-center justify-between shadow-2xs"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {acc.bank_name}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-900 border border-slate-300">
                            {acc.account_type}
                          </span>
                          {acc.is_primary && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
                              Primary
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs text-slate-900 mt-1 font-bold">
                          A/C: {acc.account_number} • IFSC: {acc.ifsc_code}
                        </p>
                        {acc.branch_name && (
                          <p className="text-[10px] text-slate-600 mt-0.5 font-medium">
                            Branch: {acc.branch_name} {acc.upi_id ? `• UPI: ${acc.upi_id}` : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {!acc.is_primary && (
                          <button
                            type="button"
                            onClick={() => {
                              setBankAccountsList((prev) =>
                                prev.map((item, i) => ({ ...item, is_primary: i === idx }))
                              );
                            }}
                            className="text-[10px] font-bold text-[#1E1E56] hover:underline px-2 py-1 cursor-pointer"
                          >
                            Set Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setBankAccountsList(bankAccountsList.filter((_, i) => i !== idx))}
                          className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50">
                  <Landmark className="h-7 w-7 mx-auto text-slate-500 mb-1" />
                  <p className="text-xs font-bold text-slate-900">No bank accounts registered yet</p>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 5: SERVICES & ALLOCATION REVIEW                           */}
          {/* ============================================================== */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Relationship & Status Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomDropdown
                  label="Relationship Manager (Partner / Senior Manager)"
                  searchable
                  value={relationshipManagerId}
                  onChange={(val) => setRelationshipManagerId(val)}
                  options={rmDropdownOptions}
                  placeholder="Select relationship manager or leave Not Specified"
                />

                <CustomDropdown
                  label="Client Lifecycle Status"
                  required
                  value={clientStatus}
                  onChange={(val) => setClientStatus(val as ClientStatus)}
                  options={CLIENT_STATUS_OPTIONS}
                />
              </div>

              {/* Service Allotment */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-[#1E1E56]" />
                    <span>Engagement Retainers &amp; Catalog Services</span>
                  </h3>
                  <span className="text-[11px] font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                    {selectedRetainers.length} services allotted
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl border border-slate-300 bg-slate-50">
                  <div className="sm:col-span-5">
                    <CustomDropdown
                      label="Service Offering"
                      searchable
                      value={selectedServiceId}
                      onChange={handleServiceSelect}
                      options={serviceDropdownOptions}
                      placeholder="Select service from catalog..."
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-[11px] font-bold text-slate-900">Agreed Fee (₹)</label>
                    <Input
                      type="number"
                      placeholder="e.g. 15000"
                      value={retainerFee}
                      onChange={(e) => setRetainerFee(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1E1E56]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <CustomDropdown
                      label="Billing Frequency"
                      value={retainerFrequency}
                      onChange={(val) => setRetainerFrequency(val as BillingFrequency)}
                      options={BILLING_FREQ_OPTIONS}
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <CustomDatePicker
                      label="Retainer Start Date"
                      value={retainerStartDate}
                      onChange={(val) => setRetainerStartDate(val)}
                    />
                  </div>

                  <div className="sm:col-span-6 space-y-1">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <CustomDatePicker
                          label="End Date (Optional)"
                          value={retainerEndDate}
                          onChange={(val) => setRetainerEndDate(val)}
                          placeholder="Ongoing / Open"
                        />
                      </div>
                      <Button
                        type="button"
                        onClick={handleAddRetainer}
                        className="h-10 px-4 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white shrink-0 font-bold mb-0.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Allot</span>
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Display Allotted Retainers */}
                {selectedRetainers.length > 0 && (
                  <div className="space-y-2">
                    {selectedRetainers.map((ret) => (
                      <div
                        key={ret.id}
                        className="p-3.5 rounded-xl border border-slate-300 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <div className="min-w-0 flex-1 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-300">
                              {ret.service_code}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {ret.service_name}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-slate-100 text-slate-800 border border-slate-300">
                              {ret.billing_frequency}
                            </span>
                          </div>
                          <p className="text-xs text-slate-900 font-extrabold mt-1">
                            ₹{formatCurrency(ret.agreed_fee)}{" "}
                            <span className="text-[11px] font-medium text-slate-600">
                              (+{ret.default_gst_rate}% GST) • Start: {ret.start_date}
                              {ret.end_date ? ` • End: ${ret.end_date}` : ""}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRetainer(ret.id)}
                          className="h-8 w-8 rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Delivery Project Automation Checkbox */}
              <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-between">
                <CustomCheckbox
                  checked={autoCreateProject}
                  onChange={setAutoCreateProject}
                  label="Auto-provision Initial Practice Delivery Project"
                  description="Automatically creates the primary delivery project and default audit tasks for immediate team allotment."
                />
              </div>

              {/* Additional Remarks */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-900">
                  Internal Engagement Notes / Special Provisions
                </label>
                <Textarea
                  placeholder="Key audit instructions, client specific accounting software, portal passwords or notes..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="rounded-xl border-slate-300 bg-white text-xs font-medium text-slate-900 min-h-[60px] focus:border-[#1E1E56]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs h-10 px-4 cursor-pointer"
          >
            Cancel
          </Button>

          <div className="flex items-center gap-2.5">
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={isSubmitting}
                className="rounded-xl border-slate-300 text-slate-900 font-bold text-xs h-10 px-4 gap-1.5 hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>
            )}

            {currentStep < STEPS.length ? (
              <Button
                type="button"
                onClick={handleNext}
                className="rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-extrabold text-xs h-10 px-5 gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <span>Continue to Step {currentStep + 1}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-black text-xs h-10 px-6 gap-2 shadow-md transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Registering Client...</span>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" />
                    <span>Complete Onboarding</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
