import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getConstitutionBadgeClass } from "@/lib/constitution-colors";
import {
  Users2,
  Building2,
  Search,
  Download,
  Plus,
  ExternalLink,
  ShieldCheck,
  Briefcase,
  Mail,
  Phone,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isClientAssignedToEmployee } from "@/lib/access";
import { toast } from "sonner";

export default function ClientDirectoryPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [constitutionFilter, setConstitutionFilter] = useState("ALL");
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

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
      (c.registration?.pan && c.registration.pan.toLowerCase().includes(search.toLowerCase())) ||
      (c.reference_name && c.reference_name.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus =
      statusFilter === "ALL" || c.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesConstitution =
      constitutionFilter === "ALL" ||
      (c.constitution && c.constitution.toLowerCase() === constitutionFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesConstitution;
  });

  const handleExportCSV = () => {
    if (filteredClients.length === 0) {
      toast.error("No clients to export.");
      return;
    }
    const headers = [
      "Client Code",
      "Client Name",
      "Legal Name",
      "Folder Name",
      "Constitution",
      "Status",
      "PAN",
      "Reference",
      "Contact Person",
      "Phone",
      "Email",
    ];
    const rows = filteredClients.map((c) => [
      c.client_code || "",
      `"${(c.client_name || "").replace(/"/g, '""')}"`,
      `"${(c.legal_name || "").replace(/"/g, '""')}"`,
      `"${(c.folder_name || "").replace(/"/g, '""')}"`,
      c.constitution || "",
      c.status || "",
      c.registration?.pan || "",
      `"${(c.reference_name || "").replace(/"/g, '""')}"`,
      `"${((c.contacts?.[0] || c.contact)?.contact_person || "").replace(/"/g, '""')}"`,
      (c.contacts?.[0] || c.contact)?.mobile_number || "",
      (c.contacts?.[0] || c.contact)?.email || "",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `client_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Client directory exported successfully.");
  };

  const constitutions = Array.from(
    new Set(allClients.map((c) => c.constitution).filter(Boolean))
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-8 w-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Building2 className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Client Directory
            </h1>
            <Badge variant="outline" className="text-xs font-semibold text-slate-600 bg-slate-50">
              {allClients.length} Registered
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Comprehensive directory of all client profiles, entities, compliance registrations, and contacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="rounded-xl border-slate-300 text-xs font-semibold gap-1.5 shadow-xs"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export Directory</span>
          </Button>

          {!isEmployee && (
            <Link to="/clients/new">
              <Button
                size="sm"
                className="bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold gap-1.5 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Onboard Client</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Directory Notice / Status Banner */}
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileSpreadsheet className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-blue-950">
              Client Registry & Directory Overview
            </h3>
            <p className="text-[11px] text-blue-700 mt-0.5">
              Instant access to directory contacts, filing references, PAN, and Client 360° dossiers.
            </p>
          </div>
        </div>

        <Link to="/clients">
          <Button size="sm" variant="outline" className="text-xs font-semibold border-blue-200 text-blue-800 bg-white hover:bg-blue-50 gap-1 shrink-0">
            <span>View Client 360°</span>
            <ExternalLink className="h-3 w-3" />
          </Button>
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="search"
            placeholder="Search directory by name, code, folder, PAN, reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs rounded-xl border-slate-300"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700 font-medium focus:ring-1 focus:ring-blue-600 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Pending">Pending</option>
          </select>

          {/* Constitution Filter */}
          <select
            value={constitutionFilter}
            onChange={(e) => setConstitutionFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700 font-medium focus:ring-1 focus:ring-blue-600 focus:outline-none"
          >
            <option value="ALL">All Constitutions</option>
            {constitutions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <Card className="rounded-2xl border-slate-200 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Client / Entity</th>
                  <th className="py-3 px-4">Code & Folder</th>
                  <th className="py-3 px-4">Constitution</th>
                  <th className="py-3 px-4">PAN / Tax ID</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Key Contact</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Users2 className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-medium">No clients match your filter criteria</p>
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => {
                    const primaryContact = client.contacts?.[0] || client.contact;
                    return (
                      <tr key={client.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          <Link
                            to={`/clients/${client.id}`}
                            className="hover:text-blue-600 hover:underline flex flex-col"
                          >
                            <span className="text-[13px]">{client.client_name}</span>
                            {client.legal_name && client.legal_name !== client.client_name && (
                              <span className="text-[11px] font-normal text-slate-400">
                                {client.legal_name}
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 inline-block">
                              {client.client_code}
                            </span>
                            {client.folder_name && (
                              <div className="font-mono text-[10px] text-slate-500 truncate max-w-[140px]">
                                📁 {client.folder_name}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {client.constitution ? (
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getConstitutionBadgeClass(client.constitution)}`}
                            >
                              {client.constitution}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                          {client.registration?.pan || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-blue-700 font-medium">
                          {client.reference_name ? `Ref: ${client.reference_name}` : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {primaryContact ? (
                            <div className="space-y-0.5">
                              <span className="font-semibold block">{primaryContact.contact_person}</span>
                              {primaryContact.mobile_number && (
                                <span className="text-[10px] text-slate-500 block">
                                  {primaryContact.mobile_number}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              client.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {client.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link to={`/clients/${client.id}`}>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2"
                            >
                              360° Profile
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
