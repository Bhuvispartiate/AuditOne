import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  UserCheck,
  Building2,
  Lock,
  CreditCard,
  Save,
  ShieldCheck,
  Check,
  X,
  Sparkles,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { pmsStore, INITIAL_DESIGNATIONS } from "@/lib/data/store";
import { isSuperAdmin } from "@/lib/access";
import { RoleCode } from "@/types";
import { toast } from "sonner";

export default function NewEmployeePage() {
  const navigate = useNavigate();
  const currentUser = pmsStore.getCurrentUser();
  const canAssignAdminRole = isSuperAdmin(currentUser);
  const designations = INITIAL_DESIGNATIONS;
  const currentEmployees = pmsStore.getEmployees();

  // Multi-step popup wizard state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 3;

  // Step 1: Personal Details
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  // Step 2: Professional Role & Hierarchy
  const [designationId, setDesignationId] = useState(designations[3]?.id || "");
  const [supervisorId, setSupervisorId] = useState(currentEmployees[0]?.id || "");
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));
  const [employmentStatus, setEmploymentStatus] = useState<any>("Active");
  const [roleCode, setRoleCode] = useState<RoleCode>("EMPLOYEE");

  // Step 3: Bank details
  const [bankName, setBankName] = useState("HDFC Bank Ltd");
  const [accountType, setAccountType] = useState("Salary");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const existingWithEmail = currentEmployees.find(
    (e) => (e.email || "").trim().toLowerCase() === email.trim().toLowerCase() && email.trim() !== ""
  );

  const validateStep1 = (): boolean => {
    if (!firstName.trim()) {
      toast.error("Please enter employee's first name.");
      return false;
    }
    if (!lastName.trim()) {
      toast.error("Please enter employee's last name.");
      return false;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid official email address.");
      return false;
    }
    if (!mobileNumber.trim()) {
      toast.error("Please enter employee's mobile phone number.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!validateStep1()) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!validateStep1()) {
      setCurrentStep(1);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    const desig = designations.find((d) => d.id === designationId);
    const sup = currentEmployees.find((e) => e.id === supervisorId);

    try {
      const newEmp = await pmsStore.addEmployee({
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`,
        email,
        mobile_number: mobileNumber,
        father_name: fatherName,
        date_of_birth: dateOfBirth,
        designation_id: designationId,
        designation_name: desig?.title,
        supervisor_id: supervisorId,
        supervisor_name: sup?.full_name,
        joining_date: joiningDate,
        employment_status: employmentStatus,
        is_active: true,
        role_code: roleCode,
        assigned_projects_count: 0,
        assigned_tasks_count: 0,
        completed_tasks_count: 0,
      });

      toast.success(
        existingWithEmail
          ? `Employee ${newEmp.full_name} updated successfully`
          : `Employee ${newEmp.full_name} onboarded with ID ${newEmp.employee_code}`
      );
      navigate("/employees");
    } catch (err: any) {
      toast.error(err?.message || "Failed to onboard employee to database.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepTitles = [
    { number: 1, title: "Personal Details", desc: "Identity & Contacts", icon: UserCheck },
    { number: 2, title: "Role & Designation", desc: "Designation & Supervisor", icon: Building2 },
    { number: 3, title: "Bank Details", desc: "Payroll Disbursal", icon: CreditCard },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <Card className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border-slate-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Wizard Popup Header */}
        <div className="bg-gradient-to-r from-[#1E1E4F] to-[#272769] p-5 sm:p-6 relative">
          <div className="flex items-center justify-between pr-8 text-white">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-amber-300" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-white">Onboard New Employee</h2>
                <p className="text-xs text-white/80">Section-wise Registration Wizard</p>
              </div>
            </div>
            <Badge className="bg-white/15 text-white border-none text-[11px] font-bold">
              Step {currentStep} of {totalSteps}
            </Badge>
          </div>

          <Link
            to="/employees"
            className="absolute top-5 right-5 h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-all"
            title="Close Wizard"
          >
            <X className="h-4 w-4" />
          </Link>

          {/* Stepper Tabs Bar */}
          <div className="grid grid-cols-3 gap-2 mt-5">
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
                    if (st.number < currentStep) setCurrentStep(st.number);
                    else if (st.number === 2 && validateStep1()) setCurrentStep(2);
                    else if (st.number === 3 && validateStep1()) setCurrentStep(3);
                  }}
                  style={{
                    backgroundColor: isActive ? "#ffffff" : isPast ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.05)",
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl text-left transition-all cursor-pointer ${
                    isActive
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

        {/* Wizard Section Content */}
        <CardContent className="p-6">
          {/* SECTION 1: Personal & Contact Information */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Section 1: Personal & Contact Information</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    First Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Rahul"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Last Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Kapoor"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Official Email Address <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="email"
                    placeholder="rahul.kapoor@pmsfirm.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  {existingWithEmail && (
                    <p className="text-[11px] font-medium text-amber-600">
                      An employee with this email already exists ({existingWithEmail.full_name}). Saving will update their profile.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Mobile Number <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="+91 98110 00112"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Father's Full Name</Label>
                  <Input
                    placeholder="e.g. Ramesh Kapoor"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Date of Birth</Label>
                  <Input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: Role, Designation & Team Assignment */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Building2 className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Section 2: Practice Designation, Supervisor & Hierarchy</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Practice Designation</Label>
                  <select
                    value={designationId}
                    onChange={(e) => setDesignationId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs"
                  >
                    {designations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} (Level {d.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Reporting Supervisor / Manager</Label>
                  <select
                    value={supervisorId}
                    onChange={(e) => setSupervisorId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs"
                  >
                    {currentEmployees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.full_name} ({e.designation_name || "Employee"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">System RBAC Role</Label>
                  <select
                    value={roleCode}
                    onChange={(e) => setRoleCode(e.target.value as RoleCode)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="EMPLOYEE">Staff Employee</option>
                    <option value="SUPERVISOR">Supervisor / Manager</option>
                    <option value="TRAINEE">Articled Trainee</option>
                    <option value="HEAD">Department Head</option>
                    <option value="DIRECTOR">Director</option>
                    {canAssignAdminRole && <option value="ADMIN">System Admin</option>}
                    {canAssignAdminRole && <option value="SUPER_ADMIN">Super Admin</option>}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Joining Date</Label>
                  <Input
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Employment Status</Label>
                  <select
                    value={employmentStatus}
                    onChange={(e) => setEmploymentStatus(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs"
                  >
                    <option value="Active">Active Employee</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Resigned">Resigned</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Salary Bank Account Details */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Section 3: Salary Bank Account Details (Disbursement)</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Bank Name</Label>
                  <Input
                    placeholder="e.g. HDFC Bank Ltd"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Type</Label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs"
                  >
                    <option value="Salary">Salary Account</option>
                    <option value="Savings">Savings Account</option>
                    <option value="Current">Current Account</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Number</Label>
                  <Input
                    placeholder="e.g. 5010029384756"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">IFSC Code</Label>
                  <Input
                    placeholder="e.g. HDFC0000043"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    className="font-mono uppercase text-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold">Account Holder Name (as per Identity Proof)</Label>
                  <Input
                    placeholder="Full official name as per PAN / Aadhaar..."
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                  />
                </div>
              </div>

              {/* Summary Review Card */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">{firstName} {lastName}</span>
                  <span className="text-slate-500">{email} • {mobileNumber}</span>
                </div>
                <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]">
                  Ready to Onboard
                </Badge>
              </div>
            </div>
          )}
        </CardContent>

        {/* Wizard Bottom Action Navigation Bar */}
        <div className="flex items-center justify-between p-4 sm:p-5 bg-slate-50 border-t border-slate-100">
          <div>
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrev}
                className="rounded-xl text-xs font-bold gap-1.5 border-slate-300 hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous Section</span>
              </Button>
            ) : (
              <Link to="/employees">
                <Button type="button" variant="ghost" className="rounded-xl text-xs font-bold text-slate-500">
                  Cancel
                </Button>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep < totalSteps ? (
              <Button
                type="button"
                onClick={handleNext}
                className="bg-[#272769] hover:bg-[#1E1E4F] text-white rounded-xl text-xs font-bold gap-1.5 px-5 shadow-xs"
              >
                <span>Next: {stepTitles[currentStep]?.title || "Next"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold gap-2 px-6 shadow-md"
              >
                <Save className="h-4 w-4" />
                <span>{isSubmitting ? "Onboarding Employee..." : "Complete & Register Employee"}</span>
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
