import React, { useState } from "react";
import {
  Building2,
  Landmark,
  Phone,
  Mail,
  MapPin,
  FileText,
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Clock,
  X,
  CreditCard,
  CheckSquare,
  Receipt,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { pmsStore } from "@/lib/data/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Client,
  ServiceEngagement,
  Project,
  Task,
  Service,
} from "@/types";
import { toast } from "sonner";

export interface ClientProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client;
  engagements: ServiceEngagement[];
  clientProjects: Project[];
  clientTasks: Task[];
  isEmployee: boolean;
  onOpenEditModal: (initialTab?: string) => void;
  availableCatalogServices: Service[];
  selectedServiceId: string;
  setSelectedServiceId: (id: string) => void;
  agreedFee: number | string;
  setAgreedFee: (fee: any) => void;
  onAddService: (e: React.FormEvent) => void;
}

export function ClientProfileModal({
  open,
  onOpenChange,
  client,
  engagements,
  clientProjects,
  clientTasks,
  isEmployee,
  onOpenEditModal,
  availableCatalogServices,
  selectedServiceId,
  setSelectedServiceId,
  agreedFee,
  setAgreedFee,
  onAddService,
}: ClientProfileModalProps) {
  const [profileTab, setProfileTab] = useState("overview");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[94vw] h-[85vh] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-slate-300 bg-white shadow-2xl z-50 no-scrollbar">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs">
              <Building2 className="h-5 w-5 text-[#2DD4BF]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
                  Client Profile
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
          <div className="flex items-center gap-2">
            {!isEmployee && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onOpenEditModal("basic");
                }}
                className="bg-neutral-900 hover:bg-black text-white gap-1.5 shadow-xs font-semibold mr-6 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </Button>
            )}
          </div>
        </div>

        {/* 5 Tabs Navigation & Content */}
        <Tabs
          value={profileTab}
          onValueChange={setProfileTab}
          className="flex-1 flex flex-col min-h-0 bg-white"
        >
          {/* Centered Tab Navigation Bar - Unified white background, comfortable tab pill padding */}
          <div className="px-6 py-2.5 border-b border-slate-200 bg-white shrink-0 flex items-center justify-center">
            <TabsList className="bg-slate-100 p-1.5 rounded-2xl h-auto inline-flex flex-wrap items-center justify-center gap-1.5 border border-slate-200/90 shadow-2xs">
              <TabsTrigger
                value="overview"
                className="font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all text-center justify-center whitespace-nowrap min-w-fit cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
              >
                1. Overview
              </TabsTrigger>
              <TabsTrigger
                value="client-details"
                className="font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all text-center justify-center whitespace-nowrap min-w-fit cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
              >
                2. Client Details
              </TabsTrigger>
              <TabsTrigger
                value="contact-info"
                className="font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all text-center justify-center whitespace-nowrap min-w-fit cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
              >
                3. Contact Information
              </TabsTrigger>
              <TabsTrigger
                value="registrations"
                className="font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all text-center justify-center whitespace-nowrap min-w-fit cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
              >
                4. Registrations
              </TabsTrigger>
              <TabsTrigger
                value="services"
                className="font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all text-center justify-center whitespace-nowrap min-w-fit cursor-pointer !text-[#0F172A] hover:!text-[#1E1E56] hover:bg-slate-200/50 data-[state=active]:!bg-[#1E1E56] data-[state=active]:!text-[#FFFFFF] data-[state=active]:shadow-xs"
              >
                5. Subscribed Services ({engagements.length})
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Centered Scrollable Page Content Container */}
          <div className="flex-1 overflow-y-auto p-6 no-scrollbar min-h-0 bg-white">
            <div className="max-w-3xl mx-auto w-full space-y-6">
              {/* 1. OVERVIEW TAB */}
              <TabsContent value="overview" className="m-0 space-y-6">
                {/* Main KPI Statistics */}
                <div
                  className={`grid grid-cols-1 ${isEmployee ? "sm:grid-cols-2" : "sm:grid-cols-3"
                    } gap-4`}
                >
                  <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                          {isEmployee ? "Assigned services" : "Active services"}
                        </span>
                        <div className="text-2xl font-black text-[#1E1E56] mt-0.5">
                          {isEmployee
                            ? engagements.length
                            : client.active_services_count || engagements.length}
                        </div>
                        <span className="text-[11px] text-slate-500 font-medium">
                          Contracted engagements
                        </span>
                      </div>
                      <div className="h-11 w-11 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                        <Briefcase className="h-5 w-5" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                          Projects
                        </span>
                        <div className="text-2xl font-black text-[#16A6A1] mt-0.5">
                          {clientProjects.length}
                          <span className="text-xs font-semibold text-slate-500 ml-2">
                            (
                            {
                              clientProjects.filter(
                                (p) => p.status === "Completed"
                              ).length
                            }{" "}
                            done)
                          </span>
                        </div>
                        <span className="text-[11px] text-[#16A6A1] font-bold">
                          {
                            clientTasks.filter((t) => t.status !== "Completed")
                              .length
                          }{" "}
                          pending tasks
                        </span>
                      </div>
                      <div className="h-11 w-11 rounded-2xl bg-[#E6F8F7] text-[#16A6A1] flex items-center justify-center shrink-0">
                        <CheckSquare className="h-5 w-5" />
                      </div>
                    </CardContent>
                  </Card>

                  {!isEmployee && (
                    <Card className="rounded-[20px] border border-slate-200/90 bg-white shadow-2xs hover:shadow-xs transition-all">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                            Outstanding balance
                          </span>
                          <div className="text-2xl font-black text-amber-700 mt-0.5">
                            {formatCurrency(client.outstanding_amount || 0)}
                          </div>
                          <span className="text-[11px] text-amber-700 font-bold">
                            Pending collection
                          </span>
                        </div>
                        <div className="h-11 w-11 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                          <Receipt className="h-5 w-5" />
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Quick Profile Summary Card */}
                  <Card className="lg:col-span-2 shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <CardTitle className="text-base font-extrabold text-[#0F172A]">
                        Client Profile Snapshot
                      </CardTitle>
                      {!isEmployee && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenEditModal("basic");
                          }}
                          className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#1E1E56]" />
                          <span>Edit</span>
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="font-bold text-slate-500 block">
                          Category / Sector
                        </span>
                        <p className="text-[#0F172A] text-sm font-semibold mt-0.5">
                          {client.category || "General Services"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block">
                          Reference Name
                        </span>
                        <p className="text-sm font-bold mt-0.5 text-[#1E1E56]">
                          {client.reference_name || "—"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block">
                          Nature of Income
                        </span>
                        <p className="text-[#0F172A] text-sm font-semibold mt-0.5">
                          {client.nature_of_income || "Business Income"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block">
                          Permanent Account Number (PAN)
                        </span>
                        <p className="font-mono text-[#1E1E56] text-sm font-bold mt-0.5">
                          {client.registration?.pan || "—"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500 block">
                          DOI
                        </span>
                        <p className="text-[#0F172A] text-sm font-bold mt-0.5">
                          {client.registration?.dob_or_doi
                            ? formatDate(client.registration.dob_or_doi)
                            : "—"}
                        </p>
                      </div>
                      <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                        <span className="font-bold text-slate-500 block">
                          Internal Instructions &amp; Remarks
                        </span>
                        <p className="text-slate-700 text-xs mt-1 leading-relaxed">
                          {client.remarks || "No specific instructions recorded."}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Upcoming Deadlines */}
                  <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100">
                      <CardTitle className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#1E1E56]" />
                        Upcoming Compliance Due Dates
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3">
                      {clientProjects.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">
                          No active project deadlines.
                        </p>
                      ) : (
                        clientProjects.map((p) => (
                          <div
                            key={p.id}
                            className="p-3 bg-slate-50 rounded-xl border border-slate-200/80"
                          >
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-bold text-slate-800">
                                {p.project_name}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-bold"
                              >
                                {p.priority}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                              <Clock className="h-3 w-3 text-[#1E1E56]" />
                              <span>Due: {formatDate(p.due_date)}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* 2. CLIENT DETAILS TAB */}
              <TabsContent value="client-details" className="m-0 space-y-6">
                <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                  <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-extrabold text-[#0F172A]">
                      Section A — Basic Master Information
                    </CardTitle>
                    {!isEmployee && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          onOpenChange(false);
                          onOpenEditModal("basic");
                        }}
                        className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#1E1E56]" />
                        <span>Edit Basic Info</span>
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-sm">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block">
                        Client ID
                      </span>
                      <span className="font-mono font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200/80 px-2.5 py-0.5 rounded-lg text-xs mt-1 inline-block">
                        {client.client_code}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Trade / Client Name
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.client_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Legal Registered Name
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.legal_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Nick Name
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.nick_name || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Reference Name
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.reference_name || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Constitution
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.constitution}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Category / Sector
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.category || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Nature of Income
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.nature_of_income || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Relationship Manager
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {client.relationship_manager_name || "Not Specified"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">
                        Onboarding Date
                      </span>
                      <span className="text-slate-800 text-sm mt-0.5 block">
                        {formatDate(client.created_at)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 3. CONTACT INFORMATION TAB */}
              <TabsContent value="contact-info" className="m-0 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <CardTitle className="text-base font-extrabold text-[#0F172A]">
                        Contact Persons
                      </CardTitle>
                      {!isEmployee && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenEditModal("contacts");
                          }}
                          className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#1E1E56]" />
                          <span>Manage Contacts</span>
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="p-6 space-y-4 text-sm">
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
                      ).map((c, idx) => (
                        <div
                          key={c.id || idx}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {c.contact_person || client.client_name}{" "}
                              {c.designation ? `(${c.designation})` : ""}
                            </span>
                            <Badge
                              className={`text-[10px] font-bold ${
                                c.is_primary || idx === 0
                                  ? "bg-[#1E1E56] text-white"
                                  : "bg-slate-200 text-slate-800"
                              }`}
                            >
                              {c.is_primary || idx === 0
                                ? "Primary"
                                : `Contact ${idx + 1}`}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                                Mobile Number
                              </span>
                              <span className="font-mono font-semibold text-slate-800">
                                {c.mobile_number || "—"}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                                Official Email
                              </span>
                              <span className="text-slate-800 font-medium">{c.email || "—"}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <CardTitle className="text-base font-extrabold text-[#0F172A]">
                        Registered &amp; Communication Addresses
                      </CardTitle>
                      {!isEmployee && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenEditModal("addresses");
                          }}
                          className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#1E1E56]" />
                          <span>Manage Addresses</span>
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="p-6 space-y-4 text-sm">
                      {client.addresses?.map((addr, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-slate-50 rounded-xl border border-slate-200/80"
                        >
                          <Badge
                            className="text-[10px] mb-1 font-bold bg-[#E5E9F6] text-[#1E1E56] border border-blue-200"
                          >
                            {addr.address_type} Address
                          </Badge>
                          <p className="text-xs text-slate-700 leading-relaxed font-medium">
                            {addr.street_address}
                          </p>
                          <p className="text-xs font-bold text-slate-900 mt-1">
                            {addr.city}, {addr.state} - {addr.pin_code},{" "}
                            {addr.country}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* 4. REGISTRATIONS TAB */}
              <TabsContent value="registrations" className="m-0 space-y-6">
                <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                  <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-extrabold text-[#0F172A]">
                      Section C — Statutory Registration Identifiers &amp; Banking
                    </CardTitle>
                    {!isEmployee && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenEditModal("registrations");
                          }}
                          className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#1E1E56]" />
                          <span>Edit Registrations</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            onOpenEditModal("banking");
                          }}
                          className="h-8 px-2.5 text-xs text-[#1E1E56] hover:bg-[#E5E9F6] rounded-xl font-bold gap-1.5 cursor-pointer"
                        >
                          <Landmark className="h-3.5 w-3.5 text-[#1E1E56]" />
                          <span>Edit Bank Accounts</span>
                        </Button>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-sm">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block uppercase">
                        PAN
                      </span>
                      <span className="font-mono font-bold text-[#1E1E56] text-base">
                        {client.registration?.pan || "—"}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block uppercase">
                        GSTIN
                      </span>
                      <span className="font-mono font-bold text-[#1E1E56] text-base">
                        {client.registration?.gstin || "Not Registered"}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block uppercase">
                        CIN / LLPIN
                      </span>
                      <span className="font-mono font-bold text-[#1E1E56] text-base">
                        {client.registration?.cin || "—"}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block uppercase">
                        DOB / DOI
                      </span>
                      <span className="font-bold text-slate-900 text-base">
                        {formatDate(client.registration?.dob_or_doi)}
                      </span>
                    </div>

                    {client.registration?.additional_registrations &&
                      client.registration.additional_registrations.length > 0 && (
                        <div className="col-span-full pt-4 border-t border-slate-100">
                          <h4 className="text-xs font-semibold text-slate-700 uppercase mb-3">
                            Additional Statutory Identifiers
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {client.registration.additional_registrations.map(
                              (r, i) => (
                                <div
                                  key={i}
                                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900">
                                        {r.type}
                                      </span>
                                      <span className="font-mono font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded">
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
                                      <span>
                                        Reg Date:{" "}
                                        {formatDate(r.date_of_registration)}
                                      </span>
                                    )}
                                    {r.remarks && (
                                      <span>Remarks: {r.remarks}</span>
                                    )}
                                  </div>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                    {client.bank_accounts && client.bank_accounts.length > 0 && (
                      <div className="col-span-full pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-2 mb-3">
                          <Landmark className="h-4 w-4 text-blue-600" />
                          <h4 className="text-xs font-semibold text-slate-700 uppercase">
                            Bank Account Details ({client.bank_accounts.length})
                          </h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {client.bank_accounts.map((acc, i) => (
                            <div
                              key={acc.id || i}
                              className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-900 text-sm">
                                    {acc.bank_name}
                                  </span>
                                  {acc.is_primary && (
                                    <Badge className="bg-blue-100 text-blue-800 text-[10px]">
                                      Primary
                                    </Badge>
                                  )}
                                </div>
                                <Badge
                                  variant="outline"
                                  className="text-[10px]"
                                >
                                  {acc.account_type || "Current"}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-slate-600">
                                <div>
                                  <span className="text-[11px] text-slate-400 block">
                                    Account Number
                                  </span>
                                  <span className="font-mono font-semibold text-slate-900">
                                    {acc.account_number}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[11px] text-slate-400 block">
                                    IFSC Code
                                  </span>
                                  <span className="font-mono font-semibold text-blue-700">
                                    {acc.ifsc_code}
                                  </span>
                                </div>
                                {acc.account_holder_name && (
                                  <div className="col-span-2">
                                    <span className="text-[11px] text-slate-400 block">
                                      Account Holder
                                    </span>
                                    <span className="font-medium text-slate-800">
                                      {acc.account_holder_name}
                                    </span>
                                  </div>
                                )}
                                {acc.branch_name && (
                                  <div>
                                    <span className="text-[11px] text-slate-400 block">
                                      Branch
                                    </span>
                                    <span className="text-slate-800">
                                      {acc.branch_name}
                                    </span>
                                  </div>
                                )}
                                {acc.upi_id && (
                                  <div>
                                    <span className="text-[11px] text-slate-400 block">
                                      UPI / VPA
                                    </span>
                                    <span className="font-mono text-emerald-700">
                                      {acc.upi_id}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 5. SUBSCRIBED SERVICES TAB */}
              <TabsContent value="services" className="m-0 space-y-6">
                {/* Subscribe New Service Box (Admin Only) */}
                {!isEmployee && (
                  <Card className="shadow-2xs rounded-[20px] border-[1.5px] border-slate-200/90 bg-[#F6F5FB]">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-extrabold text-[#1E1E56] flex items-center gap-1.5">
                        <Plus className="h-4 w-4 text-[#1E1E56]" />
                        Subscribe Additional Service to Client
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <form
                        onSubmit={onAddService}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                      >
                        <div className="sm:col-span-6 space-y-1">
                          <label className="text-xs font-bold text-slate-900 block">
                            Select Service from Catalog
                          </label>
                          <CustomDropdown
                            value={selectedServiceId}
                            onChange={(val) => {
                              setSelectedServiceId(val);
                              const s = availableCatalogServices.find((srv) => srv.id === val);
                              if (s) setAgreedFee(s.default_fee);
                            }}
                            disabled={availableCatalogServices.length === 0}
                            placeholder={availableCatalogServices.length === 0 ? "All catalog services are subscribed" : "Select catalog service..."}
                            options={availableCatalogServices.map((srv) => ({
                              value: srv.id,
                              label: `${srv.service_name} (${srv.service_code})`,
                              badge: `₹${srv.default_fee}`,
                            }))}
                          />
                        </div>
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-xs font-bold text-slate-900 block">
                            Agreed Fee (₹)
                          </label>
                          <Input
                            type="number"
                            value={agreedFee}
                            onChange={(e) => setAgreedFee(e.target.value)}
                            disabled={availableCatalogServices.length === 0}
                            className="h-10 rounded-xl border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                            placeholder="Agreed Fee"
                            required
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Button
                            type="submit"
                            size="sm"
                            disabled={availableCatalogServices.length === 0}
                            className="w-full h-10 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                          >
                            {availableCatalogServices.length === 0
                              ? "All Added"
                              : "Assign Engagement"}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}

                {/* Box Grid of Contracted Services */}
                <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
                  <CardContent className="p-5">
                    {engagements.length === 0 ? (
                      <p className="text-center py-8 text-xs text-slate-500 font-medium">
                        No services contracted for this client yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {engagements.map((eng) => (
                          <div
                            key={eng.id}
                            className="rounded-[20px] border-[1.5px] border-slate-200 bg-white p-4 space-y-3 hover:border-[#1E1E56] hover:shadow-md transition-all"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200 px-2.5 py-0.5 rounded-lg">
                                {eng.service_code}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] font-bold"
                                >
                                  {eng.billing_frequency}
                                </Badge>
                                <Badge
                                  variant="success"
                                  className="text-[10px] font-bold"
                                >
                                  {eng.status}
                                </Badge>
                                {!isEmployee && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (
                                        !window.confirm(
                                          `Remove subscribed service "${eng.service_name}" and its linked project/tasks from ${client.client_name}?`
                                        )
                                      ) {
                                        return;
                                      }
                                      try {
                                        await pmsStore.deleteServiceEngagement(
                                          eng.id
                                        );
                                        toast.success(
                                          `Removed service "${eng.service_name}".`
                                        );
                                      } catch (err: any) {
                                        toast.error(
                                          err?.message ||
                                          "Failed to delete engagement from database."
                                        );
                                      }
                                    }}
                                    className="p-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    title="Delete Service Subscription"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <h4 className="font-extrabold text-sm text-[#0F172A]">
                              {eng.service_name}
                            </h4>
                            <div
                              className={`grid ${isEmployee ? "grid-cols-2" : "grid-cols-3"
                                } gap-2 text-xs rounded-xl bg-slate-50 border border-slate-200/90 p-2.5`}
                            >
                              {!isEmployee && (
                                <div>
                                  <span className="text-[10px] text-slate-500 font-bold block">
                                    Agreed fees
                                  </span>
                                  <span className="font-extrabold text-[#16A6A1]">
                                    {formatCurrency(eng.agreed_fee)}
                                  </span>
                                </div>
                              )}
                              <div>
                                <span className="text-[10px] text-slate-500 font-medium block">
                                  Start date
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {formatDate(eng.start_date)}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-medium block">
                                  {isEmployee ? "Frequency" : "Payment terms"}
                                </span>
                                <span className="font-semibold text-slate-800 truncate block">
                                  {isEmployee
                                    ? eng.billing_frequency
                                    : eng.payment_terms || "15 Days Net"}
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
            </div>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
