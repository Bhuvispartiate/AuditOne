import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  CreditCard,
  FolderKanban,
  ExternalLink,
  ShieldCheck,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";

export function ClientDetailsPage() {
  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  const projects = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getProjects().filter((p) => p.client_id === clientId);
  }, [clientId]);

  if (!client) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">Client Profile Not Found</h2>
        <p className="text-sm text-slate-500 mt-1">
          No client information is linked to your current authenticated account.
        </p>
      </div>
    );
  }

  const primaryContact = client.contact || client.contacts?.[0];
  const primaryAddress = client.addresses?.[0];
  const registration = client.registration;
  const bankAccounts = client.bank_accounts || [];

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {client.client_name}
            </h1>
            <Badge className="bg-[#19196F] text-white text-xs">{client.client_code}</Badge>
            <Badge
              variant="outline"
              className={
                client.status === "Active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }
            >
              {client.status}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Official company profile, registered statutory credentials, and designated contacts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs text-slate-600 bg-white border-slate-300 py-1 px-3">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-700 mr-1.5" />
            Verified Statutory Profile
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Legal Profile & Contacts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Legal Entity Information */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#19196F]" />
                Legal Entity & Business Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Legal Entity Name
                </span>
                <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                  {client.legal_name || client.client_name}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Constitution / Entity Type
                </span>
                <span className="font-medium text-slate-700 mt-0.5 block">
                  {client.constitution || "Private Limited"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Business Category
                </span>
                <span className="font-medium text-slate-700 mt-0.5 block">
                  {client.category || "Corporate / Enterprise"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Nature of Income / Industry
                </span>
                <span className="font-medium text-slate-700 mt-0.5 block">
                  {client.nature_of_income || "Information Technology / Services"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Onboarding Date
                </span>
                <span className="font-medium text-slate-700 mt-0.5 block">
                  {client.created_at ? new Date(client.created_at).toLocaleDateString("en-IN") : "N/A"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Relationship Manager
                </span>
                <span className="font-medium text-slate-700 mt-0.5 block">
                  {client.relationship_manager_name || "Assigned Practice Partner"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Statutory Registrations (PAN, GSTIN, CIN) */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#19196F]" />
                Statutory & Tax Registrations
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Permanent Account Number (PAN)
                </span>
                <span className="font-mono font-bold text-slate-800 text-sm mt-1 block">
                  {registration?.pan || "N/A"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  GST Identification Number (GSTIN)
                </span>
                <span className="font-mono font-bold text-slate-800 text-sm mt-1 block">
                  {registration?.gstin || "N/A"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Corporate Identification Number (CIN)
                </span>
                <span className="font-mono font-bold text-slate-800 text-sm mt-1 block">
                  {registration?.cin || "N/A"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">
                  Date of Incorporation / Birth
                </span>
                <span className="font-mono font-bold text-slate-800 text-sm mt-1 block">
                  {registration?.dob_or_doi || "N/A"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Associated Ongoing Projects */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-[#19196F]" />
                Associated Engagements & Projects ({projects.length})
              </CardTitle>
              <Link to="/client/tasks" className="text-xs text-blue-700 font-semibold hover:underline flex items-center gap-1">
                View Task Workflows <ExternalLink className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {projects.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No active projects assigned.</p>
              ) : (
                projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-800 text-xs">{proj.project_name}</span>
                        <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-mono">
                          {proj.project_code}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {proj.description || "Active compliance and audit milestone tracking."}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Due Date</span>
                        <span className="text-xs font-semibold text-slate-700">
                          {proj.due_date || "N/A"}
                        </span>
                      </div>
                      <Badge
                        className={`text-[10px] ${
                          proj.status === "In Progress"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : proj.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {proj.status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Contact Persons & Address */}
        <div className="space-y-6">
          {/* Primary Contact Person */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#19196F]" />
                Primary Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex items-center gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <div className="h-10 w-10 rounded-full bg-[#19196F] text-white flex items-center justify-center font-bold text-sm">
                  {primaryContact?.contact_person?.slice(0, 1) || "C"}
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    {primaryContact?.contact_person || client.client_name}
                  </h4>
                  <span className="text-[11px] text-slate-500 block">
                    {primaryContact?.designation || "Authorized Representative"}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                  <span className="truncate">{primaryContact?.email || currentUser?.email || "N/A"}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                  <span>{primaryContact?.mobile_number || "N/A"}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Registered Office Address */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#19196F]" />
                Registered Address
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-2 text-xs text-slate-700">
              <p className="font-semibold text-slate-800">
                {primaryAddress?.street_address || "Headquarters / Corporate Office"}
              </p>
              <p>
                {[primaryAddress?.city, primaryAddress?.state, primaryAddress?.pin_code]
                  .filter(Boolean)
                  .join(", ") || "India"}
              </p>
              {primaryAddress?.country && <p className="text-slate-500">{primaryAddress.country}</p>}
            </CardContent>
          </Card>

          {/* Bank Accounts on Record */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#19196F]" />
                Bank Accounts on File
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              {bankAccounts.length === 0 ? (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-center">
                  Standard settlement bank account active for billing remittances.
                </div>
              ) : (
                bankAccounts.map((acc, i) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <span className="font-bold text-slate-800 block">{acc.bank_name}</span>
                    <p className="text-slate-600 font-mono text-[11px]">A/C: {acc.account_number}</p>
                    <p className="text-slate-500 font-mono text-[11px]">IFSC: {acc.ifsc_code}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
