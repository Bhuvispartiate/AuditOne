import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Users2,
  Plus,
  Search,
  Download,
  Building2,
  Briefcase,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { ClientOnboardingModal } from "@/components/clients/client-onboarding-modal";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isClientAssignedToEmployee } from "@/lib/access";
import { toast } from "sonner";

function getClientInitials(name: string): string {
  if (!name) return "CL";
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function ClientsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [, setTick] = useState(0);
  const [search, setSearch] = useState(initialSearch);
  const [constitutionFilter, setConstitutionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("Active");
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(
    searchParams.get("onboard") === "true"
  );

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    const querySearch = searchParams.get("search");
    if (querySearch !== null) {
      setSearch(querySearch);
    }
  }, [searchParams]);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const empId = currentUser?.id || "";

  const rawClients = pmsStore.getClients();
  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();
  const allEngagements = pmsStore.getAllEngagements();

  const allClients = isEmployee
    ? rawClients.filter((c) =>
        isClientAssignedToEmployee(c, empId, allProjects, allTasks, allEngagements)
      )
    : rawClients;

  const filteredClients = allClients.filter((c) => {
    const matchesSearch =
      c.client_name.toLowerCase().includes(search.toLowerCase()) ||
      c.legal_name.toLowerCase().includes(search.toLowerCase()) ||
      c.client_code.toLowerCase().includes(search.toLowerCase()) ||
      (c.folder_name && c.folder_name.toLowerCase().includes(search.toLowerCase())) ||
      (c.nick_name && c.nick_name.toLowerCase().includes(search.toLowerCase())) ||
      (c.registration?.pan && c.registration.pan.toLowerCase().includes(search.toLowerCase())) ||
      (c.registration?.gstin && c.registration.gstin.toLowerCase().includes(search.toLowerCase()));

    const matchesConst =
      constitutionFilter === "ALL" || c.constitution === constitutionFilter;

    const matchesStatus =
      statusFilter === "ALL" || c.status === statusFilter;

    return matchesSearch && matchesConst && matchesStatus;
  });

  const exportToExcel = async () => {
    const XLSX = await import("xlsx");
    const exportData = filteredClients.map((c) => ({
      "Client ID": c.client_code,
      "Client Name": c.client_name,
      "Legal Name": c.legal_name,
      Constitution: c.constitution,
      Category: c.category || "—",
      PAN: c.registration?.pan || "—",
      GSTIN: c.registration?.gstin || "—",
      "Relationship Manager": c.relationship_manager_name || "—",
      Status: c.status,
      "Total Invoiced (₹)": c.total_invoiced_amount || 0,
      "Total Collected (₹)": c.total_payments_received || 0,
      "Outstanding (₹)": c.outstanding_amount || 0,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Clients Master");
    XLSX.writeFile(wb, `PMS_Clients_Master_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("Client directory exported to Excel.");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
            Client 360° Master Directory
          </h1>
        </div>
        {isEmployee ? (
          <Badge
            variant="outline"
            className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]"
          >
            Assigned Accounts
          </Badge>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => setIsOnboardingModalOpen(true)}
              size="sm"
              className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 rounded-2xl shadow-xs font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Onboard New Client</span>
            </Button>
          </div>
        )}
      </div>

      {/* Filter, Search and View Switcher Bar */}
      <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by client name, ID, PAN, GSTIN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-10 rounded-xl border-slate-300 bg-white text-xs font-medium focus:border-[#1E1E56] shadow-2xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-48">
                <CustomDropdown
                  value={constitutionFilter}
                  onChange={(val) => setConstitutionFilter(val)}
                  options={[
                    { value: "ALL", label: "All Constitutions" },
                    { value: "Private Limited", label: "Private Limited" },
                    { value: "Public Limited", label: "Public Limited" },
                    { value: "LLP", label: "LLP" },
                    { value: "Partnership", label: "Partnership" },
                    { value: "Proprietorship", label: "Proprietorship" },
                    { value: "Individual", label: "Individual" },
                  ]}
                  triggerClassName="h-10 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="w-44">
                <CustomDropdown
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val)}
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                    { value: "On Hold", label: "On Hold" },
                    { value: "Archived", label: "Archived" },
                  ]}
                  triggerClassName="h-10 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Header Strip */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Users2 className="h-4 w-4 text-[#1E1E56]" />
          <span className="text-sm font-extrabold text-[#0F172A]">
            Registered Clients ({filteredClients.length})
          </span>
        </div>
        <span className="text-xs text-slate-500">
          Showing all verified client master records
        </span>
      </div>

      {/* Box View Only */}
      {filteredClients.length === 0 ? (
        <Card className="shadow-xs rounded-[24px] border border-slate-200 bg-white">
          <CardContent className="py-16 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5E9F6] text-[#1E1E56]">
              <Building2 className="h-6 w-6 text-[#1E1E56]" />
            </div>
            <p className="text-sm font-bold text-slate-900">No clients found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {isEmployee
                ? "No assigned client accounts match the current search or filter criteria."
                : "No clients match the current search or filter criteria. Try adjusting filters or onboard a new client."}
            </p>
            {!isEmployee && (
              <div className="pt-2">
                <Button
                  onClick={() => setIsOnboardingModalOpen(true)}
                  size="sm"
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl gap-1.5 font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Onboard New Client</span>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
          {filteredClients.map((client) => {
            const isActive = client.status === "Active";
            const initials = getClientInitials(client.client_name);

            return (
              <Link
                key={client.id}
                to={`/clients/${client.id}`}
                className="block group"
              >
                <Card
                  className="rounded-[22px] border-[1.5px] border-slate-200/90 bg-white shadow-2xs hover:border-[#1E1E56] hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden"
                >
                  <CardContent className="p-4 sm:p-5">
                    {/* Top Row: Avatar & Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Company / Profile Avatar Squircle */}
                        <div className="relative shrink-0">
                          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#1E1E56] via-[#2A2A75] to-[#16A6A1] text-white flex items-center justify-center font-black text-sm tracking-wide shadow-xs border border-white/20 group-hover:scale-105 transition-transform">
                            {initials}
                          </div>
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white",
                              isActive ? "bg-emerald-500" : "bg-slate-300"
                            )}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <span className="text-[14px] font-black text-slate-900 group-hover:text-[#16A6A1] transition-colors leading-tight block truncate">
                            {client.client_name}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="font-mono font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#C5D0EB] px-2 py-0.5 rounded-md text-[10px]">
                              {client.client_code}
                            </span>
                            {client.constitution && (
                              <span className="font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md text-[10px] truncate max-w-[120px]">
                                {client.constitution}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border flex items-center gap-1 ${
                          isActive
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                        <span>{client.status}</span>
                      </span>
                    </div>

                    {/* Bottom Action Hint */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100/80 flex items-center justify-between text-[11px] text-slate-400 group-hover:text-[#1E1E56] font-semibold transition-colors">
                      <span>View 360° Profile</span>
                      <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pop-up Step-by-Step Onboarding Modal */}
      <ClientOnboardingModal
        open={isOnboardingModalOpen}
        onOpenChange={(open) => {
          setIsOnboardingModalOpen(open);
          if (!open && searchParams.get("onboard") === "true") {
            searchParams.delete("onboard");
            setSearchParams(searchParams);
          }
        }}
      />
    </div>
  );
}
