import React, { useState, useEffect, useMemo } from "react";
import {
  FileSpreadsheet,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  MoreVertical,
  Pencil,
  Trash2,
  FolderPlus,
  Layers,
  ArrowUpRight,
  Sparkles,
  Link2,
  FileCheck2,
  Receipt,
  Building2,
  Briefcase,
  Globe,
  Share2,
  Clock,
  Eye,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { TrackerCategory, TrackerItem } from "@/types";
import { toast } from "sonner";

// Predefined palette for categories
const CATEGORY_COLORS = [
  { label: "Indigo", value: "#4F46E5", bg: "bg-indigo-50", border: "border-indigo-200", text: "text-indigo-700" },
  { label: "Emerald", value: "#059669", bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700" },
  { label: "Amber", value: "#D97706", bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700" },
  { label: "Rose", value: "#E11D48", bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700" },
  { label: "Violet", value: "#7C3AED", bg: "bg-violet-50", border: "border-violet-200", text: "text-violet-700" },
  { label: "Sky", value: "#0284C7", bg: "bg-sky-50", border: "border-sky-200", text: "text-sky-700" },
  { label: "Slate", value: "#475569", bg: "bg-slate-50", border: "border-slate-200", text: "text-slate-700" },
];

function getDomainFromUrl(url: string): string {
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    return parsed.hostname.replace("www.", "");
  } catch {
    return "external link";
  }
}

export default function TrackersPage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Category Dialog State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TrackerCategory | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDesc, setCategoryDesc] = useState("");
  const [categoryColor, setCategoryColor] = useState("#4F46E5");

  // Tracker Dialog State
  const [isTrackerModalOpen, setIsTrackerModalOpen] = useState(false);
  const [editingTracker, setEditingTracker] = useState<TrackerItem | null>(null);
  const [targetCategoryId, setTargetCategoryId] = useState("");
  const [trackerName, setTrackerName] = useState("");
  const [trackerLink, setTrackerLink] = useState("");
  const [trackerDesc, setTrackerDesc] = useState("");
  const [trackerType, setTrackerType] = useState<"excel" | "sheets" | "drive" | "link" | "document">("sheets");
  const [trackerTags, setTrackerTags] = useState("");

  // Delete Confirm Dialog State
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "category" | "tracker";
    id: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);

  const categories = pmsStore.getTrackerCategories();
  const allTrackers = pmsStore.getTrackerItems();
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  // Filter categories and trackers based on search and active tab
  const filteredCategories = useMemo(() => {
    let list = categories;
    if (selectedCategoryFilter !== "ALL") {
      list = list.filter((c) => c.id === selectedCategoryFilter);
    }
    return list;
  }, [categories, selectedCategoryFilter]);

  const query = search.trim().toLowerCase();

  const getFilteredTrackersForCategory = (catId: string) => {
    const list = allTrackers.filter((t) => t.category_id === catId);
    if (!query) return list;
    return list.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query)) ||
        t.link.toLowerCase().includes(query) ||
        (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(query)))
    );
  };

  const totalTrackersCount = allTrackers.length;

  // Handler: Click Tracker Card -> Open Link
  const handleOpenTracker = (tracker: TrackerItem) => {
    let link = tracker.link.trim();
    if (!link.startsWith("http://") && !link.startsWith("https://")) {
      link = `https://${link}`;
    }
    pmsStore.incrementTrackerClick(tracker.id);
    window.open(link, "_blank", "noopener,noreferrer");
    toast.success(`Opening "${tracker.name}"`);
  };

  // Handler: Copy Link
  const handleCopyLink = (e: React.MouseEvent, tracker: TrackerItem) => {
    e.stopPropagation();
    let link = tracker.link.trim();
    if (!link.startsWith("http://") && !link.startsWith("https://")) {
      link = `https://${link}`;
    }
    navigator.clipboard.writeText(link);
    setCopiedId(tracker.id);
    toast.success("Tracker link copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Category Modal Handlers
  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryName("");
    setCategoryDesc("");
    setCategoryColor("#4F46E5");
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (e: React.MouseEvent, cat: TrackerCategory) => {
    e.stopPropagation();
    setEditingCategory(cat);
    setCategoryName(cat.name);
    setCategoryDesc(cat.description || "");
    setCategoryColor(cat.color || "#4F46E5");
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    if (editingCategory) {
      await pmsStore.updateTrackerCategory(editingCategory.id, {
        name: categoryName.trim(),
        description: categoryDesc.trim(),
        color: categoryColor,
      });
      toast.success(`Category "${categoryName.trim()}" updated`);
    } else {
      await pmsStore.addTrackerCategory({
        name: categoryName.trim(),
        description: categoryDesc.trim(),
        color: categoryColor,
      });
      toast.success(`Category "${categoryName.trim()}" created`);
    }
    setIsCategoryModalOpen(false);
  };

  // Tracker Modal Handlers
  const openCreateTrackerModal = (preselectedCatId?: string) => {
    setEditingTracker(null);
    setTargetCategoryId(preselectedCatId || (categories[0]?.id || ""));
    setTrackerName("");
    setTrackerLink("");
    setTrackerDesc("");
    setTrackerType("sheets");
    setTrackerTags("");
    setIsTrackerModalOpen(true);
  };

  const openEditTrackerModal = (e: React.MouseEvent, tracker: TrackerItem) => {
    e.stopPropagation();
    setEditingTracker(tracker);
    setTargetCategoryId(tracker.category_id);
    setTrackerName(tracker.name);
    setTrackerLink(tracker.link);
    setTrackerDesc(tracker.description || "");
    setTrackerType(tracker.icon_type || "sheets");
    setTrackerTags((tracker.tags || []).join(", "));
    setIsTrackerModalOpen(true);
  };

  const handleSaveTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetCategoryId) {
      toast.error("Please select a category");
      return;
    }
    if (!trackerName.trim()) {
      toast.error("Please enter a tracker name");
      return;
    }
    if (!trackerLink.trim()) {
      toast.error("Please enter a valid link / URL");
      return;
    }

    const tagsArray = trackerTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingTracker) {
      await pmsStore.updateTrackerItem(editingTracker.id, {
        category_id: targetCategoryId,
        name: trackerName.trim(),
        link: trackerLink.trim(),
        description: trackerDesc.trim(),
        icon_type: trackerType,
        tags: tagsArray,
      });
      toast.success(`Tracker "${trackerName.trim()}" updated`);
    } else {
      await pmsStore.addTrackerItem({
        category_id: targetCategoryId,
        name: trackerName.trim(),
        link: trackerLink.trim(),
        description: trackerDesc.trim(),
        icon_type: trackerType,
        tags: tagsArray,
      });
      toast.success(`Tracker "${trackerName.trim()}" added`);
    }
    setIsTrackerModalOpen(false);
  };

  // Delete Action Handler
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === "category") {
      await pmsStore.deleteTrackerCategory(deleteTarget.id);
      toast.success(`Category "${deleteTarget.title}" deleted`);
    } else {
      await pmsStore.deleteTrackerItem(deleteTarget.id);
      toast.success(`Tracker "${deleteTarget.title}" deleted`);
    }
    setDeleteTarget(null);
  };

  const renderTrackerIcon = (type?: string, url?: string) => {
    const lowerUrl = (url || "").toLowerCase();
    if (type === "excel" || lowerUrl.includes("excel") || lowerUrl.includes("1drv.ms")) {
      return (
        <div className="h-10 w-10 rounded-xl bg-emerald-100/90 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200 shadow-sm">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
      );
    }
    if (type === "sheets" || lowerUrl.includes("sheet") || lowerUrl.includes("google.com/spreadsheets")) {
      return (
        <div className="h-10 w-10 rounded-xl bg-green-100/90 text-green-800 flex items-center justify-center shrink-0 border border-green-200 shadow-sm">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
      );
    }
    if (type === "drive" || lowerUrl.includes("drive.google")) {
      return (
        <div className="h-10 w-10 rounded-xl bg-sky-100/90 text-sky-800 flex items-center justify-center shrink-0 border border-sky-200 shadow-sm">
          <Globe className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div className="h-10 w-10 rounded-xl bg-indigo-100/90 text-indigo-800 flex items-center justify-center shrink-0 border border-indigo-200 shadow-sm">
        <Link2 className="h-5 w-5" />
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* VIEW 1: CATEGORIES FIRST (NO CATEGORY SELECTED) */}
      {!selectedCategory ? (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                  Practice Trackers
                </h1>
                <Badge className="bg-[#272769] hover:bg-[#1f1f54] text-white text-xs px-2.5 py-0.5 rounded-full font-semibold">
                  Categories
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Select a practice category to view and manage live spreadsheets, registers, and compliance checklists.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                onClick={openCreateCategoryModal}
                className="h-10 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold gap-1.5 shadow-md shadow-indigo-950/10 cursor-pointer"
              >
                <FolderPlus className="h-4 w-4" />
                <span>New Category</span>
              </Button>
            </div>
          </div>

          {/* Search Bar for Categories */}
          <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border-[1.5px] border-slate-200 shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="search"
                placeholder="Search tracker categories by name or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 rounded-xl border-slate-200 text-xs bg-slate-50/50 focus:bg-white"
              />
            </div>
            <span className="text-xs font-bold text-slate-500 pr-2">
              {categories.length} Categories &bull; {totalTrackersCount} Trackers
            </span>
          </div>

          {/* Categories Grid */}
          {categories.length === 0 ? (
            <Card className="rounded-3xl border-dashed border-2 border-slate-200 p-12 text-center bg-slate-50/50">
              <CardContent className="space-y-4">
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-700 mx-auto flex items-center justify-center">
                  <Layers className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">No Tracker Categories Found</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                    Get started by creating categories (such as Audit, GST, MCA, Operations) and adding your team&apos;s spreadsheet links.
                  </p>
                </div>
                <Button
                  onClick={openCreateCategoryModal}
                  className="h-9 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create First Category</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories
                .filter(
                  (c) =>
                    !search.trim() ||
                    c.name.toLowerCase().includes(search.toLowerCase()) ||
                    (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
                )
                .map((cat) => {
                  const trackersCount = allTrackers.filter((t) => t.category_id === cat.id).length;

                  return (
                    <div
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategoryId(cat.id);
                        setSearch("");
                      }}
                      className="group relative cursor-pointer rounded-3xl border-2 border-slate-200 hover:border-[#272769] bg-white p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-5"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div
                            className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-md"
                            style={{ backgroundColor: cat.color || "#4F46E5" }}
                          >
                            <FileSpreadsheet className="h-6 w-6" />
                          </div>
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <Badge
                              variant="outline"
                              className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-50 text-slate-700 border-slate-200"
                            >
                              {trackersCount} {trackersCount === 1 ? "Tracker" : "Trackers"}
                            </Badge>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44 rounded-xl">
                                <DropdownMenuItem
                                  onClick={(e) => openEditCategoryModal(e, cat)}
                                  className="text-xs font-medium cursor-pointer gap-2"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                  <span>Edit Category</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: "category",
                                      id: cat.id,
                                      title: cat.name,
                                    })
                                  }
                                  className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer gap-2"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                  <span>Delete Category</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        <h3 className="text-lg font-black text-slate-900 group-hover:text-[#272769] transition-colors">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                          {cat.description || "Live practice checklists, registers, and spreadsheets."}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-600 group-hover:text-[#272769] transition-colors">
                          View Trackers
                        </span>
                        <div className="flex items-center gap-1 font-extrabold text-xs text-[#272769] group-hover:translate-x-1 transition-transform">
                          <span>Enter Category</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </div>
                  );
                })}

              {/* Add Category Card */}
              <div
                onClick={openCreateCategoryModal}
                className="cursor-pointer rounded-3xl border-2 border-dashed border-slate-300 hover:border-[#272769] p-6 text-center bg-slate-50/50 hover:bg-slate-100/60 transition-all flex flex-col items-center justify-center gap-3 min-h-[200px] group"
              >
                <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-[#272769] group-hover:bg-[#272769] group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
                  <FolderPlus className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800">Add New Category</h4>
                  <p className="text-xs text-slate-500 mt-0.5">e.g. Audit, GST, Income Tax, Operations</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* VIEW 2: CATEGORY DRILL-DOWN VIEW */
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Breadcrumb Navigation & Back Button */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategoryId(null);
                setSearch("");
              }}
              className="h-9 px-3 rounded-xl border-slate-300 text-xs font-bold gap-1.5 shadow-2xs hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>All Categories</span>
            </Button>
            <span className="text-slate-300 font-bold">/</span>
            <span className="text-xs font-extrabold text-[#272769]">{selectedCategory.name}</span>
          </div>

          {/* Selected Category Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border-[1.5px] border-slate-200 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div
                className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
                style={{ backgroundColor: selectedCategory.color || "#4F46E5" }}
              >
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {selectedCategory.name}
                  </h1>
                  <Badge className="bg-[#272769] text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {getFilteredTrackersForCategory(selectedCategory.id).length} Trackers
                  </Badge>
                </div>
                {selectedCategory.description && (
                  <p className="text-xs text-slate-500 mt-1 max-w-xl">
                    {selectedCategory.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => openEditCategoryModal(e, selectedCategory)}
                className="h-9 rounded-xl border-slate-300 text-xs font-bold gap-1.5 shadow-2xs"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-600" />
                <span>Edit Category</span>
              </Button>

              <Button
                size="sm"
                onClick={() => openCreateTrackerModal(selectedCategory.id)}
                className="h-9 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold gap-1.5 shadow-md shadow-indigo-950/10 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Tracker</span>
              </Button>
            </div>
          </div>

          {/* Search Bar for Category's Trackers */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder={`Search ${selectedCategory.name} trackers by name, keyword, or link...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl border-slate-200 text-xs bg-white shadow-2xs"
            />
          </div>

          {/* Trackers in Selected Category */}
          {getFilteredTrackersForCategory(selectedCategory.id).length === 0 ? (
            <div
              onClick={() => openCreateTrackerModal(selectedCategory.id)}
              className="cursor-pointer border-2 border-dashed border-slate-200 hover:border-[#272769]/50 rounded-3xl p-12 text-center bg-white hover:bg-slate-50 transition-all flex flex-col items-center justify-center gap-3 group"
            >
              <div className="h-12 w-12 rounded-2xl bg-[#272769]/10 text-[#272769] flex items-center justify-center">
                <Plus className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {search ? `No trackers match "${search}"` : `No trackers in ${selectedCategory.name} yet`}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Click here to add your first Google Sheet, Excel workbook, or live register.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {getFilteredTrackersForCategory(selectedCategory.id).map((item) => {
                const domain = getDomainFromUrl(item.link);
                const isCopied = copiedId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenTracker(item)}
                    className="group relative cursor-pointer rounded-2xl border-[1.5px] border-slate-200/90 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_24px_rgba(39,39,105,0.08)] hover:border-[#272769]/40 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3"
                  >
                    {/* Top Row: Icon + Quick Actions */}
                    <div className="flex items-start justify-between gap-2">
                      {renderTrackerIcon(item.icon_type, item.link)}

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity"
                      >
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Copy link"
                          onClick={(e) => handleCopyLink(e, item)}
                          className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 rounded-xl">
                            <DropdownMenuItem
                              onClick={(e) => openEditTrackerModal(e, item)}
                              className="text-xs font-medium cursor-pointer gap-2"
                            >
                              <Pencil className="h-3.5 w-3.5 text-slate-500" />
                              <span>Edit Tracker</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                setDeleteTarget({
                                  type: "tracker",
                                  id: item.id,
                                  title: item.name,
                                })
                              }
                              className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer gap-2"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                              <span>Delete Tracker</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {/* Middle: Name & Description */}
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#272769] transition-colors line-clamp-2 leading-snug">
                        {item.name}
                      </h3>
                      {item.description ? (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Click box to launch tracker</p>
                      )}
                    </div>

                    {/* Bottom Row: Domain / Destination Preview */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono bg-slate-50 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200/80 max-w-[170px] truncate">
                        {domain}
                      </span>

                      <div className="flex items-center gap-1 font-bold text-[#272769] group-hover:translate-x-0.5 transition-transform">
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT CATEGORY MODAL */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editingCategory ? "Edit Tracker Category" : "Create Tracker Category"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Categories group related spreadsheets (e.g. Audit, GST, MCA Filings).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Category Name *</label>
              <Input
                placeholder="e.g. Statutory & Tax Audit"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                required
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Description (Optional)</label>
              <Textarea
                placeholder="Brief summary of what registers are tracked here..."
                value={categoryDesc}
                onChange={(e) => setCategoryDesc(e.target.value)}
                rows={2}
                className="rounded-xl text-xs resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Theme Color</label>
              <div className="flex items-center gap-2 pt-1">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategoryColor(c.value)}
                    className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${categoryColor === c.value ? "ring-2 ring-offset-2 ring-slate-800 scale-110" : "hover:scale-105"
                      }`}
                    style={{ backgroundColor: c.value }}
                  >
                    {categoryColor === c.value && <Check className="h-3.5 w-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCategoryModalOpen(false)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold"
              >
                {editingCategory ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE / EDIT TRACKER MODAL */}
      <Dialog open={isTrackerModalOpen} onOpenChange={setIsTrackerModalOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editingTracker ? "Edit Tracker" : "Add New Tracker"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter the tracker name and the live URL (Google Sheets, Excel, or OneDrive).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveTracker} className="space-y-3.5 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Select Category *</label>
              <select
                value={targetCategoryId}
                onChange={(e) => setTargetCategoryId(e.target.value)}
                required
                className="w-full h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="" disabled>Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Tracker Name *</label>
              <Input
                placeholder="e.g. Monthly GST Return Filing Status Tracker"
                value={trackerName}
                onChange={(e) => setTrackerName(e.target.value)}
                required
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Tracker Link / URL *</label>
              <Input
                type="text"
                placeholder="https://docs.google.com/spreadsheets/d/... or OneDrive link"
                value={trackerLink}
                onChange={(e) => setTrackerLink(e.target.value)}
                required
                className="h-9 rounded-xl text-xs font-mono"
              />
              <span className="text-[11px] text-slate-400 block">
                Paste any Google Sheet, Microsoft Excel Online, or web spreadsheet URL.
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Tracker Type</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: "sheets", label: "Google Sheets" },
                  { id: "excel", label: "MS Excel" },
                  { id: "drive", label: "Google Drive" },
                  { id: "link", label: "Web Link" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrackerType(t.id as any)}
                    className={`h-8 rounded-xl text-[11px] font-semibold border transition-all ${trackerType === t.id
                      ? "border-[#272769] bg-[#272769]/10 text-[#272769]"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Description / Notes (Optional)</label>
              <Textarea
                placeholder="e.g. Live tracking sheet for all FY 2026-27 statutory audit clients"
                value={trackerDesc}
                onChange={(e) => setTrackerDesc(e.target.value)}
                rows={2}
                className="rounded-xl text-xs resize-none"
              />
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTrackerModalOpen(false)}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold"
              >
                {editingTracker ? "Save Changes" : "Add Tracker"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CONFIRM DELETE DIALOG */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl p-6">
          <DialogHeader>
            <div className="h-10 w-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-2">
              <Trash2 className="h-5 w-5" />
            </div>
            <DialogTitle className="text-center text-base font-bold text-slate-900">
              Delete {deleteTarget?.type === "category" ? "Category" : "Tracker"}?
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-slate-500 pt-1">
              Are you sure you want to delete <strong>"{deleteTarget?.title}"</strong>?
              {deleteTarget?.type === "category" &&
                " All tracker links within this category will also be permanently deleted."}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3 gap-2 sm:justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmDelete}
              className="h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
