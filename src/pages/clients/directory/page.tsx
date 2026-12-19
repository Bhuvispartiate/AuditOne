import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getConstitutionBadgeClass } from "@/lib/constitution-colors";
import { Search, Download, Plus, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isClientAssignedToEmployee } from "@/lib/access";
import { toast } from "sonner";

type PortalStatus = "Not enabled" | "Invited" | "Active" | "Suspended";

export default function ClientDirectoryPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [constitutionFilter, setConstitutionFilter] = useState("ALL");
  const [portalFilter, setPortalFilter] = useState<"ALL" | PortalStatus>("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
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

  const getPortalStatus = (clientId: string): PortalStatus => {
    const ps = pmsStore.getClientPortalSettings(clientId);
    if (!ps) return "Not enabled";
    if (ps.access_enabled) return "Active";
    if (ps.notes && ps.notes.toLowerCase().includes("invited")) return "Invited";
    return "Suspended";
  };

  const portalCounts = allClients.reduce(
    (acc, c) => {
      const st = getPortalStatus(c.id);
      acc[st] += 1;
      return acc;
    },
    { Active: 0, Invited: 0, "Not enabled": 0, Suspended: 0 } as Record<PortalStatus, number>
  );

  const filteredClients = allClients.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.client_name.toLowerCase().includes(q) ||
      c.legal_name.toLowerCase().includes(q) ||
      c.client_code.toLowerCase().includes(q) ||
      (c.folder_name && c.folder_name.toLowerCase().includes(q)) ||
      (c.registration?.pan && c.registration.pan.toLowerCase().includes(q)) ||
      (c.reference_name && c.reference_name.toLowerCase().includes(q));

    const matchesConstitution =
      constitutionFilter === "ALL" ||
      (c.constitution && c.constitution.toLowerCase() === constitutionFilter.toLowerCase());

    const portalStatus = getPortalStatus(c.id);
    const matchesPortal = portalFilter === "ALL" || portalStatus === portalFilter;

    return matchesSearch && matchesConstitution && matchesPortal;
  });

  const handleBulkPortalAction = async (
    action: "enable" | "invite" | "suspend" | "preset",
    presetName?: string
  ) => {
    if (selectedIds.length === 0) return;
    try {
      for (const cid of selectedIds) {
        if (action === "enable") {
          await pmsStore.setClientPortalAccess(cid, true, "Enabled via Client Directory");
        } else if (action === "invite") {
          await pmsStore.setClientPortalAccess(cid, false, "Portal invite sent (invited)");
        } else if (action === "suspend") {
          await pmsStore.setClientPortalAccess(cid, false, "Suspended via Client Directory");
        } else if (action === "preset" && presetName) {
          const cur = pmsStore.getClientPortalSettings(cid);
          await pmsStore.setClientPortalAccess(
            cid,
            cur?.access_enabled ?? true,
            `Preset: ${presetName}`
          );
        }
      }
      toast.success(
        action === "enable"
          ? `Enabled portal for ${selectedIds.length} client(s).`
          : action === "invite"
          ? `Sent portal invites to ${selectedIds.length} client(s).`
          : action === "suspend"
          ? `Suspended portal access for ${selectedIds.length} client(s).`
          : `Applied "${presetName}" preset to ${selectedIds.length} client(s).`
      );
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update portal settings.");
    }
  };

  const handleExportCSV = () => {
    if (filteredClients.length === 0) {
      toast.error("No clients to export.");
      return;
    }
    const headers = [
      "Client Code",
      "Client Name",
      "Legal Name",
      "Constitution",
      "PAN",
      "Reference",
      "Portal Status",
      "Contact Person",
      "Phone",
      "Email",
    ];
    const rows = filteredClients.map((c) => [
      c.client_code || "",
      `"${(c.client_name || "").replace(/"/g, '""')}"`,
      `"${(c.legal_name || "").replace(/"/g, '""')}"`,
      c.constitution || "",
      c.registration?.pan || "",
      `"${(c.reference_name || "").replace(/"/g, '""')}"`,
      getPortalStatus(c.id),
      `"${((c.contacts?.[0] || c.contact)?.contact_person || "").replace(/"/g, '""')}"`,
      (c.contacts?.[0] || c.contact)?.mobile_number || "",
      (c.contacts?.[0] || c.contact)?.email || "",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `client_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Client directory exported.");
  };

  const constitutions = Array.from(
    new Set(allClients.map((c) => c.constitution).filter(Boolean))
  );

  return (
    <div className="max-w-[1160px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Client directory
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage entity profiles, portal visibility, and client access across {allClients.length} clients.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="rounded-xl border-slate-200 text-xs font-semibold gap-1.5"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </Button>
          {!isEmployee && (
            <Link to="/clients/new">
              <Button
                size="sm"
                className="bg-[#4338ca] hover:bg-[#3730a3] text-white rounded-xl text-xs font-semibold gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Onboard Client</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Portal Adoption Summary Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200 overflow-hidden">
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">Total clients</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
            {allClients.length}
          </span>
        </div>
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">Portal active</span>
          <span className="text-2xl font-bold text-emerald-700 mt-1 block tabular-nums">
            {portalCounts.Active}
          </span>
        </div>
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">Invited</span>
          <span className="text-2xl font-bold text-amber-700 mt-1 block tabular-nums">
            {portalCounts.Invited}
          </span>
        </div>
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">Not enabled</span>
          <span className="text-2xl font-bold text-slate-500 mt-1 block tabular-nums">
            {portalCounts["Not enabled"] + portalCounts.Suspended}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center bg-[#F1EEE6] border border-[#E5E0D5] p-1 rounded-[14px] gap-1">
          {(["ALL", "Active", "Invited", "Not enabled", "Suspended"] as const).map((st) => {
            const active = portalFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setPortalFilter(st)}
                className={`px-3.5 py-1.5 rounded-[10px] text-xs transition-all ${
                  active
                    ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                    : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
                }`}
              >
                {st === "ALL" ? "All" : st}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              type="search"
              placeholder="Search name, code, PAN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl border-slate-200 bg-white"
            />
          </div>
          <select
            value={constitutionFilter}
            onChange={(e) => setConstitutionFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 font-medium"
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

      {/* Bulk Portal Actions Bar */}
      {!isEmployee && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs">
          <span className="font-bold text-indigo-950">
            {selectedIds.length} client(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => handleBulkPortalAction("enable")}
              className="h-8 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              Enable portal
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkPortalAction("invite")}
              className="h-8 rounded-xl border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-100 text-xs font-semibold"
            >
              Send invites
            </Button>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleBulkPortalAction("preset", e.target.value);
                  e.target.value = "";
                }
              }}
              className="h-8 rounded-xl border border-indigo-200 bg-white px-2.5 text-xs font-semibold text-slate-800"
            >
              <option value="" disabled>
                Apply preset...
              </option>
              <option value="Minimal">Minimal</option>
              <option value="Standard">Standard</option>
              <option value="Full">Full</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkPortalAction("suspend")}
              className="h-8 rounded-xl border-rose-200 bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold"
            >
              Suspend access
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds([])}
              className="h-8 rounded-xl text-xs text-slate-600"
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Clean Directory Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                {!isEmployee && (
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all clients"
                      checked={
                        filteredClients.length > 0 &&
                        filteredClients.every((c) => selectedIds.includes(c.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(filteredClients.map((c) => c.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                      className="h-3.5 w-3.5 rounded border-slate-300"
                    />
                  </th>
                )}
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Constitution</th>
                <th className="py-3 px-4">PAN</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Portal</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={isEmployee ? 7 : 8} className="py-12 text-center text-slate-400">
                    <Users2 className="h-7 w-7 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs font-medium">No clients match your filter criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const primaryContact = client.contacts?.[0] || client.contact;
                  const portalStatus = getPortalStatus(client.id);
                  const isSelected = selectedIds.includes(client.id);
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                      {!isEmployee && (
                        <td className="py-3.5 px-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${client.client_name}`}
                            checked={isSelected}
                            onChange={(e) => {
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, client.id]
                                  : prev.filter((id) => id !== client.id)
                              );
                            }}
                            className="h-3.5 w-3.5 rounded border-slate-300"
                          />
                        </td>
                      )}
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/clients/${client.id}`}
                          className="font-bold text-slate-900 hover:text-indigo-700 block text-[13px]"
                        >
                          {client.client_name}
                        </Link>
                        {client.reference_name && (
                          <span className="text-[11px] text-slate-400">
                            Ref: {client.reference_name}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] font-semibold text-slate-700">
                        {client.client_code}
                      </td>
                      <td className="py-3.5 px-4">
                        {client.constitution ? (
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getConstitutionBadgeClass(client.constitution)}`}
                          >
                            {client.constitution}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {client.registration?.pan || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {primaryContact ? (
                          <div>
                            <span className="font-semibold block">{primaryContact.contact_person}</span>
                            {primaryContact.mobile_number && (
                              <span className="text-[11px] text-slate-400 block">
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
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            portalStatus === "Active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : portalStatus === "Invited"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : portalStatus === "Suspended"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {portalStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isEmployee && (
                            <Link to={`/clients/${client.id}`}>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 px-2.5 rounded-lg"
                              >
                                Manage portal
                              </Button>
                            </Link>
                          )}
                          <Link to={`/clients/${client.id}`}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 px-2.5 rounded-lg"
                            >
                              360°
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
