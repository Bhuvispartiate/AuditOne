import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Phone,
  FileCheck,
  ShieldCheck,
  Landmark,
  Plus,
  Save,
  Briefcase,
  Trash2,
  Check,
  X,
  Sparkles,
  Calendar,
  Download,
  Upload,
  FileSpreadsheet
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { BillingFrequency, ClientConstitution, ClientStatus } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { ClientExcelImportDialog } from "@/components/clients/client-excel-import-dialog";

interface SelectedRetainerDraft {
  id: string;
  service_id: string;
  service_code?: string;
  service_name: string;
  default_gst_rate: number;
  billing_frequency: BillingFrequency;
  agreed_fee: number;
  start_date: string;
  end_date: string;
  payment_terms: string;
}

const stepTitles = [
  { number: 1, title: "Entity Info", desc: "Basic & Legal Details", icon: Building2 },
  { number: 2, title: "Contacts & Addresses", desc: "Key Persons & Locations", icon: Phone },
  { number: 3, title: "Registrations", desc: "PAN, Tax & Licenses", icon: FileCheck },
  { number: 4, title: "Bank Accounts", desc: "Banking & Settlement", icon: Landmark },
  { number: 5, title: "Retainer Services", desc: "Engagements & Rates", icon: Briefcase },
  { number: 6, title: "Governance & Review", desc: "RM, Status & Finalize", icon: ShieldCheck },
];

export default function NewClientOnboardingPage() {
  const navigate = useNavigate();
  const employees = pmsStore.getEmployees();
  const availableServices = pmsStore.getServices().filter((s) => s.status === "Active");
  const previewClientCode = pmsStore.getNextClientCode();

  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);

  // Multi-step popup wizard state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 6;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Section A: Master Client Info
  const [clientName, setClientName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [nickName, setNickName] = useState("");
  const [folderName, setFolderName] = useState("");
  const [folderManuallyEdited, setFolderManuallyEdited] = useState(false);
  const [referenceName, setReferenceName] = useState("");
  const [aadharNo, setAadharNo] = useState("");
  const [nameAsPerAadhar, setNameAsPerAadhar] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [constitution, setConstitution] = useState<ClientConstitution>("Private Limited");
  const [category, setCategory] = useState("Information Technology & ITES");
  const [natureOfIncome, setNatureOfIncome] = useState("Business");

  // Proprietorship Multi-Company Support
  const [proprietorCompanies, setProprietorCompanies] = useState<
    Array<{ id: string; company_name: string }>
  >([{ id: "comp-1", company_name: "" }]);
  const [activeCompanyIdx, setActiveCompanyIdx] = useState(0);
  const [companyProfiles, setCompanyProfiles] = useState<Record<string, any>>({});

  // Section B: Contacts
  const [contactPerson, setContactPerson] = useState("");
  const [contactDesignation, setContactDesignation] = useState("");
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

  // Section B: Addresses
  const [addressType, setAddressType] = useState<"Registered" | "Communication" | "Other">("Registered");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [addressesList, setAddressesList] = useState<
    Array<{
      id: string;
      address_type: "Registered" | "Communication" | "Other" | string;
      street_address: string;
      city: string;
      state: string;
      pin_code: string;
      country: string;
      is_primary: boolean;
    }>
  >([]);

  // Section C: Tax & Registrations
  const [pan, setPan] = useState("");
  const [gstin, setGstin] = useState("");
  const [cin, setCin] = useState("");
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
  const [extraType, setExtraType] = useState("TAN");
  const [extraValue, setExtraValue] = useState("");
  const [extraRegDate, setExtraRegDate] = useState("");
  const [extraStatus, setExtraStatus] = useState<"Active" | "Inactive">("Active");
  const [extraRemarks, setExtraRemarks] = useState("");

  // Section D: Bank Accounts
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
      account_holder_name?: string;
      account_type: string;
      ifsc_code: string;
      branch_name?: string;
      upi_id?: string;
      is_primary: boolean;
    }>
  >([]);

  // Section E: Relationship & Governance
  const [relationshipManagerId, setRelationshipManagerId] = useState(employees[0]?.id || "");
  const [clientStatus, setClientStatus] = useState<ClientStatus>("Active");
  const [remarks, setRemarks] = useState("");

  // Section E: Retainer Services & Subscription Plan
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [retainerFrequency, setRetainerFrequency] = useState<BillingFrequency>("Monthly");
  const [retainerFee, setRetainerFee] = useState<number | string>("");
  const [retainerStartDate, setRetainerStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [retainerEndDate, setRetainerEndDate] = useState("");
  const [retainerPaymentTerms, setRetainerPaymentTerms] = useState("15 Days Net");
  const [selectedRetainers, setSelectedRetainers] = useState<SelectedRetainerDraft[]>([]);

  const handleServiceSelectChange = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    const match = availableServices.find((s) => s.id === serviceId);
    if (match) {
      setRetainerFee(match.default_fee ? match.default_fee : "");
      setRetainerFrequency(match.billing_type === "One-time" ? "One-time" : "Monthly");
    }
  };

  const handleAddRetainer = () => {
    const srv = availableServices.find((s) => s.id === selectedServiceId);
    if (!srv) {
      toast.error("Please select a service from your Services catalog.");
      return;
    }
    if (selectedRetainers.some((r) => r.service_id === srv.id)) {
      toast.error(`Service "${srv.service_name}" has already been added.`);
      return;
    }
    const parsedFee = retainerFee === "" ? 0 : Number(retainerFee);
    if (parsedFee < 0 || Number.isNaN(parsedFee)) {
      toast.error("Please enter a valid agreed fee.");
      return;
    }

    const newItem: SelectedRetainerDraft = {
      id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      service_id: srv.id,
      service_code: srv.service_code,
      service_name: srv.service_name,
      default_gst_rate: srv.default_gst_rate,
      billing_frequency: retainerFrequency,
      agreed_fee: parsedFee,
      start_date: retainerStartDate,
      end_date: retainerEndDate,
      payment_terms: retainerPaymentTerms,
    };

    setSelectedRetainers((prev) => [...prev, newItem]);
    setSelectedServiceId("");
    setRetainerFee("");
    toast.success(`Added "${srv.service_name}" to selected retainers.`);
  };

  const handleRemoveRetainer = (id: string) => {
    setSelectedRetainers((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddContact = () => {
    if (!contactPerson.trim() && !mobileNumber.trim() && !email.trim()) {
      toast.error("Please enter at least Contact Person, Mobile Number, or Email.");
      return;
    }
    const isPrimary = contactsList.length === 0;
    setContactsList((prev) => [
      ...prev,
      {
        id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        contact_person: contactPerson.trim() || clientName.trim() || "Authorized Contact",
        designation: contactDesignation.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        is_primary: isPrimary,
      },
    ]);
    setContactPerson("");
    setContactDesignation("");
    setMobileNumber("");
    setEmail("");
    toast.success("Contact added to list.");
  };

  const handleRemoveContact = (id: string) => {
    setContactsList((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length > 0 && !next.some((c) => c.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next;
    });
  };

  const handleAddAddress = () => {
    if (!streetAddress.trim() && !city.trim() && !pinCode.trim()) {
      toast.error("Please enter at least address, city, or PIN code.");
      return;
    }
    const isPrimary = addressesList.length === 0;
    setAddressesList((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
    toast.success("Address added to list.");
  };

  const handleRemoveAddress = (id: string) => {
    setAddressesList((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (next.length > 0 && !next.some((a) => a.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next;
    });
  };

  const handleAddExtraRegistration = () => {
    if (!extraType.trim() || !extraValue.trim()) {
      toast.error("Please enter both Identifier Field (e.g. TAN) and Register Number.");
      return;
    }
    const trimmedType = extraType.trim();
    const trimmedVal = extraValue.trim();
    if (trimmedType.toUpperCase().includes("GST") && !gstin) {
      setGstin(trimmedVal.toUpperCase());
    }
    if (trimmedType.toUpperCase().includes("CIN") && !cin) {
      setCin(trimmedVal.toUpperCase());
    }

    setExtraRegistrations((prev) => [
      ...prev,
      {
        type: trimmedType,
        value: trimmedVal,
        date_of_registration: extraRegDate || undefined,
        status: extraStatus,
        remarks: extraRemarks.trim() || undefined,
      },
    ]);
    setExtraType("");
    setExtraValue("");
    setExtraRegDate("");
    setExtraStatus("Active");
    setExtraRemarks("");
    toast.success("Registration added.");
  };

  const handleRemoveExtra = (index: number) => {
    setExtraRegistrations(extraRegistrations.filter((_, i) => i !== index));
  };

  const handleAddBankAccount = () => {
    if (!bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
      toast.error("Please fill Bank Name, Account Number, and IFSC Code to add bank account.");
      return;
    }
    const isFirst = bankAccountsList.length === 0;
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
        is_primary: isFirst,
      },
    ]);
    setBankName("");
    setAccountNumber("");
    setAccountType("Current");
    setIfscCode("");
    setBranchName("");
    setUpiId("");
    toast.success("Bank account added to draft list.");
  };

  const handleRemoveBankAccount = (index: number) => {
    setBankAccountsList((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((a) => a.is_primary)) {
        next[0].is_primary = true;
      }
      return next;
    });
  };

  const handleSetPrimaryBank = (index: number) => {
    setBankAccountsList((prev) =>
      prev.map((acc, i) => ({
        ...acc,
        is_primary: i === index,
      }))
    );
  };

  // Step validation
  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!clientName.trim()) {
        toast.error("Please enter Client Display Name.");
        return false;
      }
      if (!legalName.trim()) {
        toast.error("Please enter Legal Registered Name.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      // Auto-commit draft contact if partially filled
      if (contactPerson.trim() || mobileNumber.trim() || email.trim()) {
        handleAddContact();
      }
      // Auto-commit draft address if partially filled
      if (streetAddress.trim() || city.trim() || pinCode.trim()) {
        handleAddAddress();
      }
      return true;
    }
    if (step === 3) {
      if (!pan.trim()) {
        toast.error("PAN Card is a mandatory required field in Section C.");
        return false;
      }
      // Auto-commit extra reg if partially filled
      if (extraType.trim() && extraValue.trim()) {
        handleAddExtraRegistration();
      }
      return true;
    }
    if (step === 4) {
      // If user typed into bank fields, validate
      if (bankName.trim() || accountNumber.trim() || ifscCode.trim()) {
        if (!bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
          toast.error("Please fill Bank Name, Account Number, and IFSC Code to save bank details.");
          return false;
        }
        handleAddBankAccount();
      }
      return true;
    }
    if (step === 5) {
      // If user selected a service but forgot to click Add
      if (selectedServiceId) {
        handleAddRetainer();
      }
      return true;
    }
    return true;
  };

  const snapshotCurrentCompanyProfile = () => ({
    contactPerson,
    contactDesignation,
    mobileNumber,
    email,
    contactsList,
    addressType,
    streetAddress,
    city,
    state,
    pinCode,
    addressesList,
    pan,
    gstin,
    cin,
    dobOrDoi,
    extraRegistrations,
    bankName,
    accountNumber,
    accountType,
    ifscCode,
    branchName,
    upiId,
    bankAccountsList,
    relationshipManagerId,
    clientStatus,
    remarks,
    selectedRetainers,
    category,
    natureOfIncome,
  });

  const loadCompanyProfile = (profile: any) => {
    setContactPerson(profile?.contactPerson ?? "");
    setContactDesignation(profile?.contactDesignation ?? "");
    setMobileNumber(profile?.mobileNumber ?? "");
    setEmail(profile?.email ?? "");
    setContactsList(profile?.contactsList ?? []);
    setAddressType(profile?.addressType ?? "Registered");
    setStreetAddress(profile?.streetAddress ?? "");
    setCity(profile?.city ?? "");
    setState(profile?.state ?? "");
    setPinCode(profile?.pinCode ?? "");
    setAddressesList(profile?.addressesList ?? []);
    setPan(profile?.pan ?? "");
    setGstin(profile?.gstin ?? "");
    setCin(profile?.cin ?? "");
    setDobOrDoi(profile?.dobOrDoi ?? "");
    setExtraRegistrations(profile?.extraRegistrations ?? []);
    setBankName(profile?.bankName ?? "");
    setAccountNumber(profile?.accountNumber ?? "");
    setAccountType(profile?.accountType ?? "Current");
    setIfscCode(profile?.ifscCode ?? "");
    setBranchName(profile?.branchName ?? "");
    setUpiId(profile?.upiId ?? "");
    setBankAccountsList(profile?.bankAccountsList ?? []);
    setRelationshipManagerId(profile?.relationshipManagerId ?? (employees[0]?.id || ""));
    setClientStatus(profile?.clientStatus ?? "Active");
    setRemarks(profile?.remarks ?? "");
    setSelectedRetainers(profile?.selectedRetainers ?? []);
    setCategory(profile?.category ?? "Information Technology & ITES");
    setNatureOfIncome(profile?.natureOfIncome ?? "Business");
  };

  const switchProprietorCompany = (nextIdx: number) => {
    if (nextIdx === activeCompanyIdx) return;
    const currentComp = proprietorCompanies[activeCompanyIdx];
    const nextComp = proprietorCompanies[nextIdx];
    if (!currentComp || !nextComp) return;
    const snap = snapshotCurrentCompanyProfile();
    const updatedProfiles = { ...companyProfiles, [currentComp.id]: snap };
    setCompanyProfiles(updatedProfiles);
    setActiveCompanyIdx(nextIdx);
    loadCompanyProfile(updatedProfiles[nextComp.id]);
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }
    if (!validateStep(3)) {
      setCurrentStep(3);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    const rm = employees.find((emp) => emp.id === relationshipManagerId);

    const retainersToCreate = [...selectedRetainers];
    if (selectedServiceId) {
      const pendingSrv = availableServices.find((s) => s.id === selectedServiceId);
      if (pendingSrv) {
        retainersToCreate.push({
          id: `ret-pending-${Date.now()}`,
          service_id: pendingSrv.id,
          service_code: pendingSrv.service_code,
          service_name: pendingSrv.service_name,
          default_gst_rate: pendingSrv.default_gst_rate,
          billing_frequency: retainerFrequency,
          agreed_fee: Number(retainerFee || pendingSrv.default_fee || 0),
          start_date: retainerStartDate,
          end_date: retainerEndDate,
          payment_terms: retainerPaymentTerms,
        });
      }
    }

    const finalContacts = [...contactsList];
    if (contactPerson.trim() || mobileNumber.trim() || email.trim() || contactDesignation.trim()) {
      finalContacts.push({
        id: `cnt-${Date.now()}`,
        contact_person: contactPerson.trim() || clientName,
        designation: contactDesignation.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        is_primary: finalContacts.length === 0,
      });
    }
    if (finalContacts.length === 0) {
      finalContacts.push({
        id: `cnt-${Date.now()}`,
        contact_person: clientName,
        designation: "",
        mobile_number: "",
        email: "",
        is_primary: true,
      });
    }

    const finalExtraRegistrations = [...extraRegistrations];
    if (extraType.trim() && extraValue.trim()) {
      finalExtraRegistrations.push({
        type: extraType.trim(),
        value: extraValue.trim(),
        date_of_registration: extraRegDate || undefined,
        status: extraStatus,
        remarks: extraRemarks.trim() || undefined,
      });
    }

    const effectiveGstin =
      gstin.trim().toUpperCase() ||
      finalExtraRegistrations.find((r) => r.type.toUpperCase().includes("GST"))?.value.trim().toUpperCase() ||
      undefined;
    const effectiveCin =
      cin.trim().toUpperCase() ||
      finalExtraRegistrations.find((r) => r.type.toUpperCase().includes("CIN"))?.value.trim().toUpperCase() ||
      undefined;

    const finalBankAccounts = [...bankAccountsList];
    if (bankName.trim() || accountNumber.trim() || ifscCode.trim()) {
      if (!bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
        toast.error("Please fill Bank Name, Account Number, and IFSC Code to save bank details.");
        setIsSubmitting(false);
        return;
      }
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

    const finalAddresses = [...addressesList];
    if (streetAddress.trim() || city.trim() || pinCode.trim() || state.trim()) {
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
        street_address: "",
        city: "",
        state: "",
        pin_code: "",
        country: "India",
        is_primary: true,
      });
    }

    try {
      if (constitution === "Proprietorship") {
        const currentComp = proprietorCompanies[activeCompanyIdx];
        const allProfiles = {
          ...companyProfiles,
          ...(currentComp ? { [currentComp.id]: snapshotCurrentCompanyProfile() } : {}),
        };

        const companiesToSave = proprietorCompanies.filter((c) => c.company_name.trim() || proprietorCompanies.length === 1);
        const createdClients: any[] = [];
        let totalTasksCount = 0;

        for (const comp of companiesToSave) {
          const prof = allProfiles[comp.id] || snapshotCurrentCompanyProfile();
          const compNameTrimmed = comp.company_name.trim();
          const resolvedClientName = compNameTrimmed
            ? `${clientName.trim()} - ${compNameTrimmed}`
            : clientName.trim();
          const resolvedLegalName = compNameTrimmed || legalName;

          const compContacts = [...(prof.contactsList || [])];
          if (prof.contactPerson?.trim() || prof.mobileNumber?.trim() || prof.email?.trim()) {
            compContacts.push({
              id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              contact_person: prof.contactPerson?.trim() || resolvedClientName,
              designation: prof.contactDesignation?.trim() || "Proprietor",
              mobile_number: prof.mobileNumber?.trim() || "",
              email: prof.email?.trim() || "",
              is_primary: compContacts.length === 0,
            });
          }
          if (compContacts.length === 0) {
            compContacts.push({
              id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              contact_person: resolvedClientName,
              designation: "Proprietor",
              mobile_number: "",
              email: "",
              is_primary: true,
            });
          }

          const compAddresses = [...(prof.addressesList || [])];
          if (prof.streetAddress?.trim() || prof.city?.trim() || prof.state?.trim() || prof.pinCode?.trim()) {
            compAddresses.push({
              id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              address_type: prof.addressType || "Registered",
              street_address: prof.streetAddress?.trim() || "",
              city: prof.city?.trim() || "",
              state: prof.state?.trim() || "",
              pin_code: prof.pinCode?.trim() || "",
              country: "India",
              is_primary: compAddresses.length === 0,
            });
          }
          if (compAddresses.length === 0) {
            compAddresses.push({
              id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              address_type: "Registered",
              street_address: "",
              city: "",
              state: "",
              pin_code: "",
              country: "India",
              is_primary: true,
            });
          }

          const compBanks = [...(prof.bankAccountsList || [])];
          if (prof.bankName?.trim() || prof.accountNumber?.trim() || prof.ifscCode?.trim()) {
            compBanks.push({
              id: `bnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              bank_name: prof.bankName?.trim() || "Primary Bank",
              account_number: prof.accountNumber?.trim() || "",
              account_holder_name: resolvedLegalName,
              account_type: prof.accountType || "Current",
              ifsc_code: (prof.ifscCode || "").trim().toUpperCase(),
              branch_name: prof.branchName?.trim() || undefined,
              upi_id: prof.upiId?.trim() || undefined,
              is_primary: compBanks.length === 0,
            });
          }

          const compExtraRegs = [...(prof.extraRegistrations || [])];
          const compGstin = (prof.gstin || "").trim().toUpperCase();
          const compCin = (prof.cin || "").trim().toUpperCase();
          const compRetainers = prof.selectedRetainers || [];
          const compRmId = prof.relationshipManagerId || relationshipManagerId;
          const compRm = employees.find((emp) => emp.id === compRmId);

          const created = await pmsStore.addClient(
            {
              client_name: resolvedClientName,
              legal_name: resolvedLegalName,
              nick_name: nickName.trim() || undefined,
              folder_name:
                compNameTrimmed ||
                folderName.trim() ||
                (nickName.trim() ? `${nickName.trim()} ${previewClientCode}` : undefined),
              reference_name: referenceName || undefined,
              constitution: "Proprietorship",
              category: prof.category ?? category,
              nature_of_income: prof.natureOfIncome ?? natureOfIncome,
              remarks: prof.remarks ?? remarks,
              relationship_manager_id: compRmId,
              relationship_manager_name: compRm?.full_name,
              status: prof.clientStatus || clientStatus,
              contact: {
                ...compContacts[0],
                client_id: "",
              },
              contacts: compContacts.map((c: any) => ({ ...c, client_id: "" })),
              addresses: compAddresses.map((a: any, idx: number) => ({
                id: a.id || `addr-${idx}-${Date.now()}`,
                client_id: "",
                address_type: (a.address_type === "Registration" ? "Registered" : a.address_type) as any,
                street_address: a.street_address,
                city: a.city,
                state: a.state,
                pin_code: a.pin_code,
                country: a.country || "India",
                is_primary: a.is_primary,
              })),
              registration: {
                id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                client_id: "",
                pan: (prof.pan || "").trim().toUpperCase(),
                gstin: compGstin || "Unregistered",
                cin: compCin || "Unregistered",
                dob_or_doi: prof.dobOrDoi || undefined,
                additional_registrations: compExtraRegs,
              },
              bank_accounts: compBanks.map((b: any) => ({
                ...b,
                client_id: "",
              })),
            },
            { skipDefaultProject: compRetainers.length > 0 }
          );
          createdClients.push(created);

          for (const ret of compRetainers) {
            const result = await pmsStore.addServiceEngagementCascade({
              client_id: created.id,
              client_name: created.client_name,
              service_id: ret.service_id,
              service_name: ret.service_name,
              service_code: ret.service_code,
              agreed_fee: ret.agreed_fee,
              gst_rate: ret.default_gst_rate,
              billing_frequency: ret.billing_frequency,
              payment_terms: ret.payment_terms,
              relationship_manager_id: compRmId,
              relationship_manager_name: compRm?.full_name,
              start_date: ret.start_date,
              end_date: ret.end_date || undefined,
              status: "Active",
              remarks: "Subscribed during client onboarding",
            });
            totalTasksCount += result.tasks.length;
          }
        }

        toast.success(
          createdClients.length > 1
            ? `Onboarded ${createdClients.length} Proprietorship client profiles for ${clientName}${totalTasksCount > 0 ? ` (${totalTasksCount} task(s) created)` : ""}.`
            : `Client ${createdClients[0]?.client_name || clientName} successfully onboarded.`
        );
        navigate(createdClients.length === 1 && createdClients[0] ? `/clients/${createdClients[0].id}` : "/clients");
        return;
      }

      const newClient = await pmsStore.addClient(
        {
          client_name: clientName,
          legal_name: legalName,
          nick_name: nickName.trim() || undefined,
          folder_name:
            folderName.trim() ||
            (nickName.trim() ? `${nickName.trim()} ${previewClientCode}` : undefined),
          reference_name: referenceName || undefined,
          constitution,
          category,
          nature_of_income: natureOfIncome,
          remarks,
          relationship_manager_id: relationshipManagerId,
          relationship_manager_name: rm?.full_name,
          status: clientStatus,
          contact: {
            ...finalContacts[0],
            client_id: "",
          },
          contacts: finalContacts.map((c) => ({ ...c, client_id: "" })),
          addresses: finalAddresses.map((a, idx) => ({
            id: a.id || `addr-${idx}-${Date.now()}`,
            client_id: "",
            address_type: (a.address_type === "Registration" ? "Registered" : a.address_type) as any,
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
            gstin: effectiveGstin,
            cin: effectiveCin,
            dob_or_doi: dobOrDoi || undefined,
            additional_registrations: finalExtraRegistrations,
          },
          bank_accounts: finalBankAccounts.map((b) => ({
            ...b,
            client_id: "",
          })),
        },
        { skipDefaultProject: retainersToCreate.length > 0 }
      );

      let createdTasksCount = 0;

      for (const ret of retainersToCreate) {
        const result = await pmsStore.addServiceEngagementCascade({
          client_id: newClient.id,
          client_name: newClient.client_name,
          service_id: ret.service_id,
          service_name: ret.service_name,
          service_code: ret.service_code,
          agreed_fee: ret.agreed_fee,
          gst_rate: ret.default_gst_rate,
          billing_frequency: ret.billing_frequency,
          payment_terms: ret.payment_terms,
          relationship_manager_id: relationshipManagerId,
          relationship_manager_name: rm?.full_name,
          start_date: ret.start_date,
          end_date: ret.end_date || undefined,
          status: "Active",
          remarks: "Subscribed during client onboarding",
        });
        createdTasksCount += result.tasks.length;
      }

      toast.success(
        retainersToCreate.length > 0
          ? `Client ${newClient.client_name} (${newClient.client_code}) created with ${retainersToCreate.length} service(s) & ${createdTasksCount} deliverable task(s).`
          : `Client ${newClient.client_name} (${newClient.client_code}) successfully onboarded.`
      );
      navigate(`/clients/${newClient.id}`);
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to save client to Supabase."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <Card className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh]">
        {/* Top Header with Dark Blue Gradient */}
        <div className="relative bg-gradient-to-r from-[#1E1E4F] via-[#272769] to-[#1E1E4F] p-5 sm:p-6 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-xs border border-white/10 shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white">New Client Onboarding Wizard</h2>
                  <Badge variant="outline" className="text-white border-white/20 bg-white/10 text-[10px]">
                    Step {currentStep} of {totalSteps}
                  </Badge>
                </div>
                <p className="text-xs text-white/70">
                  {stepTitles[currentStep - 1]?.title} — {stepTitles[currentStep - 1]?.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsExcelImportOpen(true)}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl gap-1.5 text-xs font-semibold backdrop-blur-xs h-8 px-3"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import Excel</span>
              </Button>

              <Link
                to="/clients"
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                title="Close Wizard"
              >
                <X className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Stepper Tabs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4">
            {stepTitles.map((st) => {
              const Icon = st.icon;
              const isActive = currentStep === st.number;
              const isPast = currentStep > st.number;

              return (
                <button
                  type="button"
                  key={st.number}
                  data-wizard-active={isActive ? "true" : "false"}
                  onClick={() => {
                    if (st.number < currentStep) {
                      setCurrentStep(st.number);
                    } else {
                      if (currentStep === 1 && !validateStep(1)) return;
                      if (currentStep === 3 && !validateStep(3)) return;
                      setCurrentStep(st.number);
                    }
                  }}
                  style={{
                    backgroundColor: isActive ? "#ffffff" : isPast ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.05)",
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl text-left transition-all cursor-pointer ${isActive
                    ? "bg-white wizard-active-tab shadow-md font-bold"
                    : isPast
                      ? "text-white hover:bg-white/15"
                      : "text-white/50"
                    }`}
                >
                  <div
                    style={{
                      backgroundColor: isActive ? "#1E1E4F" : isPast ? "#10b981" : "rgba(255, 255, 255, 0.15)",
                      color: "#ffffff",
                    }}
                    className={`h-6 w-6 rounded-lg flex items-center justify-center text-xs shrink-0 font-bold wizard-tab-num`}
                  >
                    {isPast ? <Check className="h-3.5 w-3.5 text-white" /> : st.number}
                  </div>
                  <div className="min-w-0">
                    <p
                      style={{ color: isActive ? "#0f172a" : "#ffffff" }}
                      className={`text-xs truncate leading-tight font-bold ${isActive ? "wizard-active-tab" : ""}`}
                    >
                      {st.title}
                    </p>
                    <p
                      style={{ color: isActive ? "#475569" : "rgba(255, 255, 255, 0.7)" }}
                      className={`text-[10px] truncate wizard-tab-desc ${isActive ? "font-semibold" : "font-normal"}`}
                    >
                      {st.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wizard Scrollable Content Body */}
        <CardContent className="p-6 overflow-y-auto flex-1">
          {/* SECTION A — Basic Client Information */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Building2 className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section A: Master Client Info &amp; Commercial Categorization
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Specify legal entity details, preview code, constitution, and commercial categorization.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Client Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Acme Tech Solutions"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Legal Registered Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Acme Tech Solutions Private Limited"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nick Name</Label>
                  <Input
                    placeholder="e.g. Acme"
                    value={nickName}
                    onChange={(e) => {
                      const nextNick = e.target.value;
                      setNickName(nextNick);
                      if (!folderManuallyEdited) {
                        setFolderName(nextNick.trim() ? `${nextNick.trim()} ${previewClientCode}` : "");
                      }
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Folder Name</Label>
                  <Input
                    placeholder={`e.g. Acme ${previewClientCode}`}
                    value={folderName}
                    onChange={(e) => {
                      setFolderName(e.target.value);
                      setFolderManuallyEdited(Boolean(e.target.value.trim()));
                    }}
                  />
                  <p className="text-[11px] text-slate-500">
                    Auto-formatted as &quot;&lt;Nick Name&gt; {previewClientCode}&quot;
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Reference</Label>
                  <Input
                    placeholder="e.g. Acme Group"
                    value={referenceName}
                    onChange={(e) => setReferenceName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Constitution <span className="text-red-500">*</span>
                  </Label>
                  <select
                    value={constitution}
                    onChange={(e) => setConstitution(e.target.value as ClientConstitution)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-sm focus:ring-1 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="Proprietorship">Proprietorship</option>
                    <option value="Partnership">Partnership</option>
                    <option value="LLP">LLP</option>
                    <option value="Private Limited">Private Limited</option>
                    <option value="Public Limited">Public Limited</option>
                    <option value="Individual">Individual</option>
                    <option value="Trust">Trust</option>
                    <option value="Society">Society</option>
                    <option value="HUF">HUF</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Industry / Category</Label>
                  <Input
                    placeholder="e.g. FinTech, Real Estate, Manufacturing"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nature of Income</Label>
                  <Input
                    placeholder="e.g. Business profits, Export services, Royalty"
                    value={natureOfIncome}
                    onChange={(e) => setNatureOfIncome(e.target.value)}
                  />
                </div>
              </div>

              {constitution === "Proprietorship" && (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Proprietorship Companies / Firms ({proprietorCompanies.length})
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Add all companies owned by this proprietor. Steps 2–6 can be configured separately for each company.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setProprietorCompanies((prev) => [
                          ...prev,
                          { id: `comp-${Date.now()}-${prev.length + 1}`, company_name: "" },
                        ])
                      }
                      className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1.5 shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Company</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {proprietorCompanies.map((comp, idx) => (
                      <div
                        key={comp.id}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                      >
                        <span className="text-[11px] font-bold text-slate-500 shrink-0 px-1.5">
                          #{idx + 1}
                        </span>
                        <Input
                          placeholder={`Company ${idx + 1} Name *`}
                          value={comp.company_name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setProprietorCompanies((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, company_name: val } : c))
                            );
                          }}
                          className="h-8 text-xs bg-white"
                        />
                        {proprietorCompanies.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setProprietorCompanies((prev) => prev.filter((_, i) => i !== idx));
                              if (activeCompanyIdx >= idx && activeCompanyIdx > 0) {
                                setActiveCompanyIdx((a) => a - 1);
                              }
                            }}
                            className="h-8 w-8 text-rose-500 hover:bg-rose-50 shrink-0"
                            title="Remove Company"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Proprietorship Company Switcher for Steps 2-6 */}
          {currentStep >= 2 && constitution === "Proprietorship" && proprietorCompanies.length > 1 && (
            <div className="mb-5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-950">
                Configuring Details For:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {proprietorCompanies.map((comp, idx) => {
                  const isActive = idx === activeCompanyIdx;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => switchProprietorCompany(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {comp.company_name.trim() || `Company ${idx + 1}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION B — Contact Persons & Primary Communication */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Phone className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section B: Contact Persons &amp; Communication Addresses
                </h3>
              </div>

              {/* Sub-section 1: Contacts */}
              <div className="space-y-3">
                <Label className="text-xs font-semibold text-slate-800 block">
                  Add Key Contact Person:
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-slate-600">Contact Person</Label>
                    <Input
                      placeholder="e.g. John Doe"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-slate-600">Designation</Label>
                    <Input
                      placeholder="e.g. Director / CFO"
                      value={contactDesignation}
                      onChange={(e) => setContactDesignation(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-slate-600">Mobile Number</Label>
                    <Input
                      placeholder="+91 98765 43210"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-slate-600">Email Address</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="email"
                        placeholder="john@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-9 text-xs bg-white flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddContact}
                        title="Add Contact"
                        className="h-9 w-9 shrink-0 rounded-md border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 shadow-xs flex items-center justify-center p-0"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {contactsList.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                    <span className="text-xs font-bold text-slate-700 block">
                      Added Contacts ({contactsList.length})
                    </span>
                    <div className="space-y-2">
                      {contactsList.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{c.contact_person}</span>
                            {c.designation && (
                              <Badge variant="outline" className="text-[10px]">
                                {c.designation}
                              </Badge>
                            )}
                            {c.mobile_number && (
                              <span className="text-slate-600 font-mono">{c.mobile_number}</span>
                            )}
                            {c.email && (
                              <span className="text-slate-500">{c.email}</span>
                            )}
                            {c.is_primary && (
                              <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Primary</Badge>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveContact(c.id)}
                            className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sub-section 2: Addresses */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <Label className="text-xs font-semibold text-slate-800 block">
                  Add Operating / Registered Address:
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Type</Label>
                    <select
                      value={addressType}
                      onChange={(e) => setAddressType(e.target.value as any)}
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      <option value="Registered">Registered</option>
                      <option value="Communication">Communication</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="lg:col-span-4 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Street / Suite</Label>
                    <Input
                      placeholder="e.g. 101, Business Park"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">City</Label>
                    <Input
                      placeholder="e.g. New Delhi"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">State</Label>
                    <Input
                      placeholder="e.g. Delhi"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">PIN Code</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="110001"
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        className="h-9 text-xs bg-white flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddAddress}
                        title="Add Address"
                        className="h-9 w-9 shrink-0 rounded-md border-blue-300 bg-white text-blue-700 hover:bg-blue-50 hover:text-blue-800 shadow-xs flex items-center justify-center p-0"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {addressesList.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                    <span className="text-xs font-bold text-slate-700 block">
                      Added Addresses ({addressesList.length})
                    </span>
                    <div className="space-y-2">
                      {addressesList.map((addr) => (
                        <div
                          key={addr.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={addr.address_type === "Registered" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {addr.address_type}
                            </Badge>
                            <span className="text-slate-800 font-medium">
                              {addr.street_address}
                              {addr.city && `, ${addr.city}`}
                              {addr.state && `, ${addr.state}`}
                              {addr.pin_code && ` - ${addr.pin_code}`}
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveAddress(addr.id)}
                            className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION C — Tax & Statutory Registrations */}
          {currentStep === 3 && (
            <div className="space-y-4 pb-28 min-h-[360px] animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <FileCheck className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section C: Statutory Registration Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    PAN Card <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. ABCDE1234F"
                    value={pan}
                    onChange={(e) => setPan(e.target.value.toUpperCase())}
                    maxLength={10}
                    required
                    className="uppercase font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">GSTIN</Label>
                  <Input
                    placeholder="e.g. 33AAAAA0000A1Z5"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    className="uppercase font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">CIN / LLPIN</Label>
                  <Input
                    placeholder="e.g. U74999TN2020PTC123456"
                    value={cin}
                    onChange={(e) => setCin(e.target.value.toUpperCase())}
                    maxLength={21}
                    className="uppercase font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">DOB / Date of Incorporation</Label>
                  <div className="relative flex items-center">
                    <Input
                      id="dob-or-doi-input"
                      type="date"
                      value={dobOrDoi}
                      onChange={(e) => setDobOrDoi(e.target.value)}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as any).showPicker?.();
                        } catch {}
                      }}
                      className="h-10 bg-white pr-9 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById("dob-or-doi-input") as any;
                        try {
                          el?.showPicker?.();
                        } catch {
                          el?.focus();
                        }
                      }}
                      className="absolute right-2 p-1.5 text-slate-400 hover:text-slate-700"
                      title="Click to select Date of Incorporation / DOB"
                    >
                      <Calendar className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Multiple Additional Registrations Support */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700 block">
                    Additional Statutory Identifiers (TAN, IEC, MSME, EPFO, etc.) — Optional
                  </Label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Enter the main identifier field (e.g. TAN, IEC, MSME, EPFO), register number, date of registration, status, and remarks.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">
                      Main Field (e.g. TAN)
                    </Label>
                    <Input
                      list="statutory-identifier-presets"
                      placeholder="e.g. TAN, IEC, MSME"
                      value={extraType}
                      onChange={(e) => setExtraType(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                    <datalist id="statutory-identifier-presets">
                      <option value="TAN" />
                      <option value="GSTIN" />
                      <option value="IEC" />
                      <option value="CIN" />
                      <option value="MSME" />
                      <option value="EPFO" />
                      <option value="ESIC" />
                      <option value="Professional Tax (PT)" />
                      <option value="Shop & Establishment" />
                      <option value="LEI Code" />
                      <option value="FSSAI" />
                      <option value="Other" />
                    </datalist>
                  </div>

                  <div className="lg:col-span-3 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">
                      Registration Number
                    </Label>
                    <Input
                      placeholder="e.g. DELA12345B"
                      value={extraValue}
                      onChange={(e) => setExtraValue(e.target.value.toUpperCase())}
                      className="h-9 text-xs uppercase font-mono bg-white"
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Reg. Date</Label>
                    <Input
                      type="date"
                      value={extraRegDate}
                      onChange={(e) => setExtraRegDate(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>

                  <div className="lg:col-span-2 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Status</Label>
                    <select
                      value={extraStatus}
                      onChange={(e) => setExtraStatus(e.target.value as "Active" | "Inactive")}
                      className="w-full h-9 rounded-md border border-slate-300 bg-white px-2 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="lg:col-span-3 space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Remarks</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="e.g. Filing cycle, Ward..."
                        value={extraRemarks}
                        onChange={(e) => setExtraRemarks(e.target.value)}
                        className="h-9 text-xs bg-white flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddExtraRegistration}
                        title="Add Registration"
                        className="h-9 w-9 shrink-0 rounded-md border-violet-300 bg-white text-violet-700 hover:bg-violet-50 hover:text-violet-800 shadow-xs flex items-center justify-center p-0"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {extraRegistrations.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {extraRegistrations.map((extra, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="font-bold text-slate-800">
                            {extra.type}
                          </Badge>
                          <span className="font-mono font-semibold text-slate-900">{extra.value}</span>
                          {extra.date_of_registration && (
                            <span className="text-slate-500">Reg: {extra.date_of_registration}</span>
                          )}
                          <Badge
                            variant={extra.status === "Active" ? "default" : "secondary"}
                            className="text-[10px]"
                          >
                            {extra.status}
                          </Badge>
                          {extra.remarks && (
                            <span className="text-slate-500 italic">({extra.remarks})</span>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveExtra(idx)}
                          className="h-7 w-7 text-rose-500 hover:text-red-600 hover:bg-rose-50 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION D — Bank Accounts */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Landmark className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section D: Client Bank Account Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Bank Name</Label>
                  <Input
                    list="bank-name-presets"
                    placeholder="e.g. HDFC Bank, SBI, ICICI"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                  <datalist id="bank-name-presets">
                    <option value="HDFC Bank" />
                    <option value="State Bank of India (SBI)" />
                    <option value="ICICI Bank" />
                    <option value="Axis Bank" />
                    <option value="Kotak Mahindra Bank" />
                    <option value="Bank of Baroda" />
                    <option value="Punjab National Bank" />
                    <option value="Canara Bank" />
                    <option value="Union Bank of India" />
                    <option value="IndusInd Bank" />
                    <option value="Yes Bank" />
                    <option value="Federal Bank" />
                    <option value="IDFC FIRST Bank" />
                    <option value="Standard Chartered Bank" />
                    <option value="Citibank" />
                    <option value="HSBC Bank" />
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Type</Label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="w-full h-10 rounded-2xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 font-sans focus:ring-1 focus:ring-neutral-500 focus:outline-none"
                  >
                    <option value="Current">Current Account</option>
                    <option value="Savings">Savings Account</option>
                    <option value="Cash Credit / Overdraft">Cash Credit (CC) / OD</option>
                    <option value="Escrow">Escrow Account</option>
                    <option value="NRE / NRO">NRE / NRO Account</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Number</Label>
                  <Input
                    placeholder="e.g. 50200012345678"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">IFSC Code</Label>
                  <Input
                    placeholder="e.g. HDFC0000123"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    maxLength={11}
                    className="uppercase font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Branch Name / City (Optional)</Label>
                  <Input
                    placeholder="e.g. Nariman Point Branch, Mumbai"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">UPI ID / VPA (Optional)</Label>
                  <Input
                    placeholder="e.g. company@okhdfcbank"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>

                <div className="flex items-end md:col-span-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddBankAccount}
                    className="w-full h-9 gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50 font-semibold text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Bank Account to List</span>
                  </Button>
                </div>
              </div>

              {bankAccountsList.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 mt-4">
                  <span className="text-xs font-bold text-slate-700 block">
                    Added Bank Accounts ({bankAccountsList.length})
                  </span>
                  <div className="space-y-2">
                    {bankAccountsList.map((acc, idx) => (
                      <div
                        key={acc.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{acc.bank_name}</span>
                          <span className="font-mono bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-semibold">
                            A/C: {acc.account_number}
                          </span>
                          <span className="font-mono text-blue-700 font-semibold">
                            IFSC: {acc.ifsc_code}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {acc.account_type}
                          </Badge>
                          {acc.branch_name && (
                            <span className="text-slate-500">Branch: {acc.branch_name}</span>
                          )}
                          {acc.upi_id && (
                            <span className="text-emerald-600 font-mono">UPI: {acc.upi_id}</span>
                          )}
                          {acc.is_primary ? (
                            <Badge className="bg-blue-100 text-blue-800 text-[10px]">Primary</Badge>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSetPrimaryBank(idx)}
                              className="h-6 text-[10px] text-slate-600 hover:text-blue-600 px-1.5"
                            >
                              Set as Primary
                            </Button>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveBankAccount(idx)}
                          className="h-7 w-7 text-rose-500 hover:text-red-600 hover:bg-rose-50 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION E — Retainer Services */}
          {currentStep === 5 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Briefcase className="h-4 w-4 text-lime-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section E: Retainer Services &amp; Service Engagements
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Select services to subscribe this client to. Each added retainer automatically sets up linked deliverable Tasks.
              </p>

              {/* Add Subscribed Service Row */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <Label className="text-xs font-semibold text-slate-800 block">
                  Add Subscribed Service:
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-5">
                    <select
                      value={selectedServiceId}
                      onChange={(e) => handleServiceSelectChange(e.target.value)}
                      disabled={availableServices.length === 0}
                      className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:ring-1 focus:ring-blue-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {availableServices.length === 0 ? (
                        <option value="">No services added in catalog yet</option>
                      ) : (
                        <>
                          <option value="">— Select a Service to Subscribe —</option>
                          {availableServices
                            .filter((srv) => !selectedRetainers.some((r) => r.service_id === srv.id))
                            .map((srv) => (
                              <option key={srv.id} value={srv.id}>
                                {srv.service_name}
                              </option>
                            ))}
                        </>
                      )}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <select
                      value={retainerFrequency}
                      onChange={(e) => setRetainerFrequency(e.target.value as BillingFrequency)}
                      className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      <option value="Monthly">Monthly</option>
                      <option value="Quarterly">Quarterly</option>
                      <option value="Half-Yearly">Half-Yearly</option>
                      <option value="Annual">Annual</option>
                      <option value="One-time">One-time / Milestone</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      type="number"
                      placeholder="Agreed Fee ₹"
                      value={retainerFee}
                      onChange={(e) => setRetainerFee(e.target.value)}
                      className="h-10 text-xs font-mono"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button
                      type="button"
                      onClick={handleAddRetainer}
                      className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Retainer</span>
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Start Date</Label>
                    <Input
                      type="date"
                      value={retainerStartDate}
                      onChange={(e) => setRetainerStartDate(e.target.value)}
                      className="h-8 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">
                      End Date (Optional)
                    </Label>
                    <Input
                      type="date"
                      value={retainerEndDate}
                      onChange={(e) => setRetainerEndDate(e.target.value)}
                      className="h-8 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-600">Payment Terms</Label>
                    <Input
                      value={retainerPaymentTerms}
                      onChange={(e) => setRetainerPaymentTerms(e.target.value)}
                      placeholder="15 Days Net"
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Selected Retainers List */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-800">
                    Selected Retainers ({selectedRetainers.length}):
                  </Label>
                  {selectedRetainers.length > 0 && (
                    <span className="text-xs font-semibold text-slate-600">
                      Total Agreed Value:{" "}
                      <strong className="text-slate-900">
                        {formatCurrency(selectedRetainers.reduce((sum, r) => sum + r.agreed_fee, 0))}
                      </strong>
                    </span>
                  )}
                </div>

                {selectedRetainers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
                    No services added yet. Select a service above to add to retainer, or click Next to proceed.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedRetainers.map((ret) => (
                      <div
                        key={ret.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {ret.service_name}
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                              {ret.billing_frequency}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                            <span>Start: {ret.start_date}</span>
                            {ret.end_date && <span>End: {ret.end_date}</span>}
                            <span>Terms: {ret.payment_terms}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-center">
                          <span className="text-sm font-extrabold text-slate-900">
                            {formatCurrency(ret.agreed_fee)}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveRetainer(ret.id)}
                            className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Remove service"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION F — Governance & Final Review */}
          {currentStep === 6 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <ShieldCheck className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section F: Governance, Relationship Manager &amp; Final Review
                </h3>
              </div>

              {/* Governance Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Assigned Relationship Manager</Label>
                  <select
                    value={relationshipManagerId}
                    onChange={(e) => setRelationshipManagerId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-sm focus:ring-1 focus:ring-blue-600 focus:outline-none"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.designation_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Client Status</Label>
                  <select
                    value={clientStatus}
                    onChange={(e) => setClientStatus(e.target.value as ClientStatus)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-sm focus:ring-1 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Internal Remarks &amp; Compliance Scope</Label>
                  <Textarea
                    placeholder="Specific instructions, billing covenants or tax residency notes..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
              </div>

              {/* Review Summary Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Onboarding Overview Summary
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Client &amp; Constitution</span>
                    <span className="font-bold text-slate-900 block truncate">{clientName || "—"}</span>
                    <span className="text-slate-600 text-[11px]">{constitution}</span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Primary Contact</span>
                    <span className="font-bold text-slate-900 block truncate">
                      {contactsList[0]?.contact_person || contactPerson || clientName}
                    </span>
                    <span className="text-slate-600 text-[11px]">
                      {contactsList[0]?.mobile_number || mobileNumber || "No mobile specified"}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Statutory PAN</span>
                    <span className="font-mono font-bold text-slate-900 block">{pan || "—"}</span>
                    <span className="text-slate-600 text-[11px]">
                      {extraRegistrations.length} additional registration(s)
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Bank Accounts</span>
                    <span className="font-bold text-slate-900 block">
                      {bankAccountsList.length > 0 ? `${bankAccountsList.length} Account(s)` : "None added"}
                    </span>
                    <span className="text-slate-600 text-[11px]">
                      {bankAccountsList[0] ? `${bankAccountsList[0].bank_name}` : "Can add later"}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Retainer Subscriptions</span>
                    <span className="font-bold text-slate-900 block">
                      {selectedRetainers.length} Service(s)
                    </span>
                    <span className="text-emerald-700 font-semibold text-[11px]">
                      Total: {formatCurrency(selectedRetainers.reduce((s, r) => s + r.agreed_fee, 0))}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Relationship Manager</span>
                    <span className="font-bold text-slate-900 block truncate">
                      {employees.find((e) => e.id === relationshipManagerId)?.full_name || "Unassigned"}
                    </span>
                    <Badge variant="outline" className="text-[10px] mt-0.5">
                      {clientStatus}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        {/* Wizard Footer Navigation */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrev}
                className="gap-2 text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous Section</span>
              </Button>
            ) : (
              <Link to="/clients">
                <Button type="button" variant="outline" className="text-slate-500 hover:text-slate-700">
                  Cancel
                </Button>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 hidden sm:inline">
              Step {currentStep} of {totalSteps}
            </span>

            {currentStep < totalSteps ? (
              <Button
                type="button"
                onClick={handleNext}
                className="bg-[#1E1E4F] hover:bg-[#272769] text-white gap-2 shadow-xs px-5"
              >
                <span>Next: {stepTitles[currentStep]?.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 shadow-md px-6 font-semibold"
              >
                <Save className="h-4 w-4" />
                <span>{isSubmitting ? "Creating Client..." : "Complete Onboarding & View 360°"}</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      <ClientExcelImportDialog
        open={isExcelImportOpen}
        onOpenChange={setIsExcelImportOpen}
        onSuccess={() => navigate("/clients")}
      />
    </div>
  );
}
