import React, { useEffect, useState } from "react";
import {
  UserCheck,
  Briefcase,
  CreditCard,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { pmsStore } from "@/lib/data/store";
import { Employee } from "@/types";
import { toast } from "sonner";

export interface OnboardEmployeeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (newEmployee: Employee) => void;
}

const STEPS = [
  { step: 1, title: "Personal Info", desc: "Identity & Contact" },
  { step: 2, title: "Designation", desc: "Title & Joining" },
  { step: 3, title: "Bank & Payroll", desc: "Salary Account" },
  { step: 4, title: "Review", desc: "Confirm & Onboard" },
];

export function OnboardEmployeeModal({
  open,
  onOpenChange,
  onSuccess,
}: OnboardEmployeeModalProps) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    return pmsStore.subscribe(() => setVersion((v) => v + 1));
  }, []);

  const teams = pmsStore.getTeams();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Personal Info
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  // Step 2: Designation & Joining
  const [designationName, setDesignationName] = useState("");
  const [teamId, setTeamId] = useState("");
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));

  // Step 3: Bank & Payroll Details
  const [bankName, setBankName] = useState("HDFC Bank Ltd");
  const [accountType, setAccountType] = useState("Salary");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");

  // Reset wizard state whenever modal opens
  useEffect(() => {
    if (!open) return;
    setCurrentStep(1);
    setFirstName("");
    setLastName("");
    setEmail("");
    setMobileNumber("");
    setFatherName("");
    setDateOfBirth("");
    setDesignationName("");
    setTeamId("");
    setJoiningDate(new Date().toISOString().slice(0, 10));
    setBankName("HDFC Bank Ltd");
    setAccountType("Salary");
    setAccountNumber("");
    setIfscCode("");
    setAccountHolderName("");
    setIsSubmitting(false);
  }, [open]);

  const validateStep1 = () => {
    if (!firstName.trim() || !lastName.trim()) {
      toast.error("Please enter both first name and last name.");
      return false;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid official email address.");
      return false;
    }
    if (!mobileNumber.trim()) {
      toast.error("Please enter the employee's mobile number.");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!joiningDate) {
      toast.error("Please select a joining date.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!validateStep1()) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!validateStep2()) return;
      setCurrentStep(3);
    } else if (currentStep === 3) {
      setCurrentStep(4);
    }
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      return;
    }
    if (currentStep === 1 && !validateStep1()) return;
    if (targetStep >= 3 && !validateStep2()) return;
    setCurrentStep(targetStep);
  };

  const selectedTeam = teams.find((t) => t.id === teamId);
  const activeTeams = teams.filter((t) => t.status === "Active");

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (currentStep < 4) {
      handleNext();
      return;
    }
    if (!validateStep1() || !validateStep2()) return;

    setIsSubmitting(true);
    try {
      const newEmp = await pmsStore.addEmployee({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        full_name: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim(),
        mobile_number: mobileNumber.trim(),
        father_name: fatherName.trim() || undefined,
        date_of_birth: dateOfBirth || undefined,
        designation_name: designationName.trim() || undefined,
        team_id: selectedTeam?.id,
        team_name: selectedTeam?.name,
        joining_date: joiningDate,
        employment_status: "Active",
        is_active: true,
        role_code: "EMPLOYEE",
        assigned_projects_count: 0,
        assigned_tasks_count: 0,
        completed_tasks_count: 0,
      });

      toast.success(`Employee ${newEmp.full_name} onboarded with ID ${newEmp.employee_code}`);
      onOpenChange(false);
      onSuccess?.(newEmp);
    } catch (err: any) {
      toast.error(err?.message || "Failed to onboard employee to database.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[96vw] max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-slate-300 bg-white shadow-2xl z-50">
        {/* Top Header */}
        <DialogHeader className="px-6 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center gap-3 pr-6">
            <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs shrink-0">
              <UserCheck className="h-5 w-5 text-[#2DD4BF]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
                Onboard New Employee
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-medium">
                Create professional employee profile, hierarchy designation, and payroll mapping
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Step Indicator Stepper */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-6 py-3 shrink-0">
          <div className="flex items-center justify-between max-w-3xl mx-auto">
            {STEPS.map((s, idx) => {
              const isCurrent = currentStep === s.step;
              const isPast = currentStep > s.step;
              const isClickable = isPast || s.step === currentStep + 1;

              return (
                <React.Fragment key={s.step}>
                  {idx > 0 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 rounded transition-colors ${
                        currentStep >= s.step ? "bg-[#1E1E56]" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => isClickable && handleStepClick(s.step)}
                    disabled={!isClickable && !isCurrent}
                    className={`flex items-center gap-2 text-left transition-all ${
                      isClickable ? "cursor-pointer" : isCurrent ? "cursor-default" : "cursor-default opacity-60"
                    }`}
                  >
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0 ${
                        isCurrent
                          ? "bg-[#1E1E56] text-white ring-4 ring-[#1E1E56]/15"
                          : isPast
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isPast ? <CheckCircle2 className="h-4 w-4" /> : s.step}
                    </div>
                    <div className="hidden sm:block">
                      <div
                        className={`text-xs font-bold leading-tight ${
                          isCurrent
                            ? "text-[#1E1E56]"
                            : isPast
                            ? "text-slate-800"
                            : "text-slate-400"
                        }`}
                      >
                        {s.title}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">{s.desc}</div>
                    </div>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-6 min-h-0 bg-slate-50/40">
          <form id="onboard-employee-form" onSubmit={handleSubmit} className="max-w-3xl mx-auto w-full">
            {/* STEP 1: PERSONAL & CONTACT DETAILS */}
            {currentStep === 1 && (
              <Card className="rounded-[20px] border border-slate-300 bg-white shadow-none">
                <CardHeader className="pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Step 1 &bull; Personal &amp; Contact Information
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500">
                        Core identity details and official communication contact
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">
                      First Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="e.g. Rahul"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">
                      Last Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="e.g. Kapoor"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">
                      Official Email Address <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      type="email"
                      placeholder="rahul.kapoor@pmsfirm.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">
                      Mobile Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="+91 98110 00112"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">
                      Father&apos;s Full Name
                    </Label>
                    <Input
                      placeholder="e.g. Ramesh Kapoor"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Date of Birth</Label>
                    <CustomDatePicker
                      value={dateOfBirth}
                      onChange={setDateOfBirth}
                      triggerClassName="h-10 text-xs rounded-xl border-slate-300 font-semibold"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* STEP 2: DESIGNATION & JOINING */}
            {currentStep === 2 && (
              <Card className="rounded-[20px] border border-slate-300 bg-white shadow-none">
                <CardHeader className="pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Step 2 &bull; Designation &amp; Joining
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500">
                        Enter the employee&apos;s designation and joining date
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Designation</Label>
                    <Input
                      placeholder="e.g. Senior Audit Executive"
                      value={designationName}
                      onChange={(e) => setDesignationName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Joining Date</Label>
                    <CustomDatePicker
                      value={joiningDate}
                      onChange={setJoiningDate}
                      triggerClassName="h-10 text-xs rounded-xl border-slate-300 font-semibold"
                    />
                  </div>

                  {activeTeams.length > 0 && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Team (Optional)</Label>
                      <CustomDropdown
                        value={teamId}
                        onChange={setTeamId}
                        options={[
                          { value: "", label: "Unassigned / No Team" },
                          ...activeTeams.map((t) => ({ value: t.id, label: t.name })),
                        ]}
                        triggerClassName="h-10 rounded-xl border-slate-300 text-xs font-semibold"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* STEP 3: SALARY BANK ACCOUNT DETAILS */}
            {currentStep === 3 && (
              <Card className="rounded-[20px] border border-slate-300 bg-white shadow-none">
                <CardHeader className="pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Step 3 &bull; Salary Bank Account Details (Optional)
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500">
                        Direct payroll disbursement credentials (protected by RBAC permissions)
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Bank Name</Label>
                    <Input
                      placeholder="e.g. HDFC Bank Ltd"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Account Type</Label>
                    <CustomDropdown
                      value={accountType}
                      onChange={setAccountType}
                      options={[
                        { value: "Salary", label: "Salary Account" },
                        { value: "Savings", label: "Savings Account" },
                        { value: "Current", label: "Current Account" },
                      ]}
                      triggerClassName="h-10 rounded-xl border-slate-300 text-xs font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">Account Number</Label>
                    <Input
                      placeholder="e.g. 5010029384756"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 font-mono text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-700">IFSC Code</Label>
                    <Input
                      placeholder="e.g. HDFC0000043"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      className="h-10 rounded-xl border-slate-300 font-mono uppercase text-xs"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold text-slate-700">
                      Account Holder Name (as per Aadhaar)
                    </Label>
                    <Input
                      placeholder="Full official name as per identity proof..."
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* STEP 4: REVIEW & CONFIRM */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <Card className="rounded-[20px] border border-slate-300 bg-white shadow-none">
                  <CardHeader className="pb-3 border-b border-slate-200 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                        <ShieldCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-slate-900">
                          Step 4 &bull; Review Employee Details
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500">
                          Verify details before adding the employee to the directory
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 space-y-4 text-xs">
                    {/* Personal Summary */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          1. Personal &amp; Contact
                        </span>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="text-[11px] font-bold text-[#1E1E56] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-slate-500 block">Full Name</span>
                          <span className="font-bold text-slate-900">
                            {firstName} {lastName}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Official Email</span>
                          <span className="font-bold text-slate-900">{email}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Mobile Number</span>
                          <span className="font-bold text-slate-900">{mobileNumber}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Father&apos;s Name / DOB</span>
                          <span className="font-medium text-slate-800">
                            {fatherName || "—"} {dateOfBirth ? `• DOB: ${dateOfBirth}` : ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Designation Summary */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          2. Designation &amp; Joining
                        </span>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="text-[11px] font-bold text-[#1E1E56] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-slate-500 block">Designation</span>
                          <span className="font-bold text-slate-900">
                            {designationName.trim() || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Joining Date</span>
                          <span className="font-bold text-slate-900">
                            {joiningDate}
                          </span>
                        </div>
                        {selectedTeam && (
                          <div>
                            <span className="text-slate-500 block">Team</span>
                            <span className="font-medium text-slate-800">{selectedTeam.name}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bank Summary */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          3. Bank &amp; Payroll Escrow
                        </span>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(3)}
                          className="text-[11px] font-bold text-[#1E1E56] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <div>
                          <span className="text-slate-500 block">Bank &amp; Account Type</span>
                          <span className="font-bold text-slate-900">
                            {bankName || "—"} ({accountType})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Account Number</span>
                          <span className="font-mono font-bold text-slate-900">
                            {accountNumber || "Not provided"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">IFSC Code</span>
                          <span className="font-mono font-bold text-slate-900">
                            {ifscCode || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </form>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-white shrink-0">
          <div>
            {currentStep === 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl border-slate-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                className="rounded-xl border-slate-300 font-bold text-xs gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Back: {STEPS[currentStep - 2]?.title}</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentStep < 4 ? (
              <Button
                key="onboard-next-step-btn"
                type="button"
                onClick={handleNext}
                className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs gap-1.5 cursor-pointer transition-colors"
              >
                <span>Next: {STEPS[currentStep]?.title}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                key="onboard-submit-btn"
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs gap-2 cursor-pointer transition-colors"
              >
                <Save className="h-4 w-4" />
                <span>{isSubmitting ? "Onboarding..." : "Complete Onboarding"}</span>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
