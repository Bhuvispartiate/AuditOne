import React, { useEffect, useState } from "react";
import {
  Briefcase,
  Plus,
  Search,
  CheckCircle2,
  Edit2,
  Trash2,
  Tag,
  Percent,
  Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Service } from "@/types";
import { toast } from "sonner";

export default function ServicesPage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const services = pmsStore.getServices();

  // Form State for Adding / Editing Service
  const [serviceCode, setServiceCode] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [description, setDescription] = useState("");
  const [defaultFee, setDefaultFee] = useState(10000);
  const [defaultGstRate, setDefaultGstRate] = useState(18);
  const [billingType, setBillingType] = useState<"One-time" | "Recurring">("Recurring");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");

  const openCreateModal = () => {
    setEditingService(null);
    setServiceCode("");
    setServiceName("");
    setDescription("");
    setDefaultFee(10000);
    setDefaultGstRate(18);
    setBillingType("Recurring");
    setStatus("Active");
    setIsModalOpen(true);
  };

  const openEditModal = (srv: Service) => {
    setEditingService(srv);
    setServiceCode(srv.service_code);
    setServiceName(srv.service_name);
    setDescription(srv.description || "");
    setDefaultFee(srv.default_fee);
    setDefaultGstRate(srv.default_gst_rate);
    setBillingType(srv.billing_type);
    setStatus(srv.status);
    setIsModalOpen(true);
  };

  const filteredServices = services.filter((s) => {
    const matchesSearch =
      s.service_name.toLowerCase().includes(search.toLowerCase()) ||
      s.service_code.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase());

    const matchesType = typeFilter === "ALL" || s.billing_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceCode.trim() || !serviceName.trim()) {
      toast.error("Please provide both Service Code and Service Name.");
      return;
    }

    try {
      if (editingService) {
        await pmsStore.updateService(editingService.id, {
          service_code: serviceCode.toUpperCase(),
          service_name: serviceName,
          description,
          default_fee: Number(defaultFee),
          default_gst_rate: Number(defaultGstRate),
          billing_type: billingType,
          status,
        });
        toast.success(`Service "${serviceName}" updated in database.`);
      } else {
        await pmsStore.addService({
          service_code: serviceCode.toUpperCase(),
          service_name: serviceName,
          description,
          default_fee: Number(defaultFee),
          default_gst_rate: Number(defaultGstRate),
          billing_type: billingType,
          status,
        });
        toast.success(`Service "${serviceName}" added to Supabase catalog.`);
      }

      setIsModalOpen(false);
      setEditingService(null);
      setServiceCode("");
      setServiceName("");
      setDescription("");
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to save service."}`);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in-50 slide-in-from-bottom-2 duration-300 ease-out">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
            Professional Service Catalog
          </h1>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1">
            {isEmployee
              ? "Reference catalog of standardized practice services and deliverable scopes."
              : "Configure standardized practice deliverables, statutory GST schedules, and client billing rates."}
          </p>
        </div>
        {isEmployee ? (
          <Badge
            variant="outline"
            className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]"
          >
            Read-Only Reference
          </Badge>
        ) : (
          <Button
            onClick={openCreateModal}
            size="sm"
            className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white gap-1.5 rounded-2xl shadow-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Service</span>
          </Button>
        )}
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card className="shadow-xs rounded-[24px] border border-[#E2E8F0] bg-white">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">Total Catalog Offerings</span>
              <div className="text-2xl font-extrabold text-[#1E1E4F] mt-0.5">{services.length} Services</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#F6F5FB] text-[#1E1E56]">
              <Briefcase className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-xs rounded-[24px] border border-[#E2E8F0] bg-white">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">Recurring Compliance</span>
              <div className="text-2xl font-extrabold text-emerald-600 mt-0.5">
                {services.filter((s) => s.billing_type === "Recurring").length} Services
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-xs rounded-[24px] border border-[#E2E8F0] bg-white">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#55557A] font-bold uppercase tracking-wider">One-Time Advisory</span>
              <div className="text-2xl font-extrabold text-amber-600 mt-0.5">
                {services.filter((s) => s.billing_type === "One-time").length} Services
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
              <Tag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="shadow-2xs rounded-[20px] border border-slate-200/90 bg-white">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by service code, title, or scope description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl border-slate-300 bg-white text-xs font-medium text-slate-900 focus:border-[#1E1E56] shadow-2xs"
            />
          </div>
          <div className="w-56">
            <CustomDropdown
              value={typeFilter}
              onChange={(val) => setTypeFilter(val)}
              options={[
                { value: "ALL", label: "All Billing Types" },
                { value: "Recurring", label: "Recurring (Retainer)" },
                { value: "One-time", label: "One-Time Engagement" },
              ]}
              triggerClassName="h-10 rounded-xl text-xs font-semibold"
            />
          </div>
        </CardContent>
      </Card>

      {/* Services Box View */}
      {filteredServices.length === 0 ? (
        <Card className="rounded-[24px] border border-[#E2E8F0] bg-white">
          <CardContent className="py-16 text-center space-y-2">
            <Briefcase className="h-8 w-8 mx-auto text-[#8E9FC8]" />
            <p className="text-sm font-bold text-[#1E1E4F]">No services found</p>
            <p className="text-xs text-[#55557A]">
              {isEmployee
                ? "No services match your current search or filter."
                : "Click \u201cAdd New Service\u201d to create your first professional offering."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredServices.map((srv) => (
            <Card
              key={srv.id}
              className="group rounded-[24px] border border-[#E2E8F0] bg-white shadow-xs hover:shadow-md hover:border-[#1E1E56]/40 transition-all duration-200 flex flex-col justify-between"
            >
              <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                {/* Top Badges */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-[#1E1E4F] bg-[#F6F5FB] border border-[#E2E8F0] px-2.5 py-1 rounded-xl">
                      {srv.service_code}
                    </span>
                    <Badge
                      variant={srv.billing_type === "Recurring" ? "info" : "secondary"}
                      className="text-[10px] font-semibold rounded-full px-2.5 py-0.5"
                    >
                      {srv.billing_type}
                    </Badge>
                  </div>
                  <Badge
                    variant={srv.status === "Active" ? "success" : "secondary"}
                    className="text-[10px] rounded-full shrink-0"
                  >
                    {srv.status}
                  </Badge>
                </div>

                {/* Title & Scope */}
                <div>
                  <h3 className="text-base font-extrabold text-[#1E1E4F] leading-snug group-hover:text-[#1E1E56] transition-colors">
                    {srv.service_name}
                  </h3>
                  <p className="text-xs text-[#55557A] mt-1 line-clamp-2 leading-relaxed">
                    {srv.description || "No scope description provided."}
                  </p>
                </div>

                {/* Fee & GST Inner Boxes (Admin Only for fee schedule, or scope summary for Employee) */}
                {!isEmployee && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6F5FB] px-3 py-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#55557A] block">
                        Default Fee
                      </span>
                      <span className="text-sm font-extrabold text-[#1E1E4F] mt-0.5 block">
                        {formatCurrency(srv.default_fee)}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#55557A] block">
                        GST Rate
                      </span>
                      <span className="font-mono text-sm font-extrabold text-[#1E1E4F] mt-0.5 block">
                        {srv.default_gst_rate}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Footer Action */}
                {!isEmployee && (
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F6F5FB]">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditModal(srv)}
                      className="h-8 px-3.5 rounded-xl bg-[#E5E9F6] hover:bg-[#1E1E56] text-[#1E1E56] hover:text-white border border-[#CAD4ED] text-xs font-bold gap-1.5 transition-colors shadow-none cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit Service</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        if (!window.confirm(`Delete service "${srv.service_name}" from catalog?`)) return;
                        try {
                          await pmsStore.deleteService(srv.id);
                          toast.success(`Deleted service "${srv.service_name}".`);
                        } catch (err: any) {
                          toast.error(`Failed to delete service: ${err.message || err}`);
                        }
                      }}
                      className="h-8 px-2.5 rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold gap-1 transition-colors shadow-none cursor-pointer"
                      title="Delete Service"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Service Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg rounded-[24px] border border-slate-300 bg-white p-6 shadow-2xl z-50">
          <DialogHeader className="pb-3 border-b border-slate-200">
            <DialogTitle className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-[#1E1E56]" />
              <span>{editingService ? "Edit Service" : "Add Service to Catalog"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Define standard deliverables, baseline fees and statutory GST rates.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveService} className="space-y-4 pt-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Service Code *</label>
                <Input
                  placeholder="e.g. SRV-FEMA-01"
                  value={serviceCode}
                  onChange={(e) => setServiceCode(e.target.value.toUpperCase())}
                  className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  required
                />
              </div>
              <div className="space-y-1">
                <CustomDropdown
                  label="Billing Type"
                  value={billingType}
                  onChange={(val) => setBillingType(val as any)}
                  options={[
                    { value: "Recurring", label: "Recurring (Retainer)" },
                    { value: "One-time", label: "One-Time Engagement" },
                  ]}
                  triggerClassName="h-10 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Service Name *</label>
              <Input
                placeholder="e.g. FEMA FC-GPR Annual Return Filing"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Scope Description</label>
              <Textarea
                placeholder="Detailed scope of services, regulatory provisions and expected deliverables..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="rounded-xl border-slate-300 text-xs font-medium text-slate-900 focus:border-[#1E1E56] min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Default Fee (₹) *</label>
                <Input
                  type="number"
                  value={defaultFee}
                  onChange={(e) => setDefaultFee(Number(e.target.value))}
                  className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Default GST (%) *</label>
                <Input
                  type="number"
                  value={defaultGstRate}
                  onChange={(e) => setDefaultGstRate(Number(e.target.value))}
                  className="h-10 rounded-xl border-slate-300 text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                  required
                />
              </div>
              <div className="space-y-1">
                <CustomDropdown
                  label="Status"
                  value={status}
                  onChange={(val) => setStatus(val as "Active" | "Inactive")}
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                  ]}
                  triggerClassName="h-10 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <DialogFooter className="pt-4 border-t border-slate-200 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="rounded-xl border-slate-300 text-slate-700 font-semibold">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl font-bold cursor-pointer transition-colors">
                {editingService ? "Update Service" : "Save Service"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

