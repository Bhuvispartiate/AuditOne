import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  LogOut,
  MapPin,
  Radar,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Calendar,
  ExternalLink,
  History,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { formatDistance, getBrowserCoordinates } from "@/lib/geo";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Employee, AttendanceRecord } from "@/types";
import { toast } from "sonner";
import { FaceCaptchaDialog } from "./face-captcha-dialog";

export default function AttendancePage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [markingEmployeeId, setMarkingEmployeeId] = useState<string | null>(null);
  const [faceCaptchaTarget, setFaceCaptchaTarget] = useState<{
    employee: Employee;
    action: "check-in" | "check-out";
  } | null>(null);
  const [lastGeoResultByEmp, setLastGeoResultByEmp] = useState<
    Record<string, { matched: boolean; distanceMeters: number; radiusMeters: number; msg: string }>
  >({});

  // Employee Log Modal state
  const [selectedEmployeeForLog, setSelectedEmployeeForLog] = useState<Employee | null>(null);
  const [logFilterDate, setLogFilterDate] = useState<"all" | "today">("all");

  // Office Geo-Fence form states
  const existingGeo = pmsStore.getOfficeGeoConfig();
  const [locationName, setLocationName] = useState(
    existingGeo?.location_name || "Linear Management Advisory — Chennai HQ"
  );
  const [latitude, setLatitude] = useState(
    existingGeo?.latitude !== undefined ? String(existingGeo.latitude) : "13.082680"
  );
  const [longitude, setLongitude] = useState(
    existingGeo?.longitude !== undefined ? String(existingGeo.longitude) : "80.270718"
  );
  const [capturingLocation, setCapturingLocation] = useState(false);
  const [showAdvancedGeo, setShowAdvancedGeo] = useState(false);
  const [coordPaste, setCoordPaste] = useState("");

  useEffect(() => {
    return pmsStore.subscribe(() => {
      setTick((t) => t + 1);
      const latest = pmsStore.getOfficeGeoConfig();
      if (latest) {
        setLocationName(latest.location_name);
        setLatitude(String(latest.latitude));
        setLongitude(String(latest.longitude));
      }
    });
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const empId = currentUser?.id || "";

  const rawEmployees = pmsStore.getEmployees();
  const employees = isEmployee
    ? rawEmployees.filter((e) => e.id === empId)
    : rawEmployees;
  const geoConfig = pmsStore.getOfficeGeoConfig();
  const todayStr = new Date().toISOString().slice(0, 10);
  const rawRecords = pmsStore.getAttendanceRecords();
  const allRecords = isEmployee
    ? rawRecords.filter((r) => r.employee_id === empId)
    : rawRecords;
  const todayRecords = useMemo(
    () => allRecords.filter((r) => r.date === todayStr),
    [allRecords, todayStr]
  );
  const myTodayRecord = todayRecords.find((r) => r.employee_id === empId);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (emp) =>
        emp.full_name.toLowerCase().includes(q) ||
        emp.employee_code.toLowerCase().includes(q) ||
        (emp.designation_name && emp.designation_name.toLowerCase().includes(q))
    );
  }, [employees, search]);

  const dateFilteredLogs = useMemo(() => {
    return allRecords.filter((rec) => (!selectedDate ? true : rec.date === selectedDate));
  }, [allRecords, selectedDate]);

  const presentCount = useMemo(() => {
    const presentIds = new Set(
      todayRecords
        .filter((r) => r.matched && (r.status === "Present" || r.status === "Checked Out"))
        .map((r) => r.employee_id)
    );
    return presentIds.size;
  }, [todayRecords]);

  const pendingCount = Math.max(0, employees.length - presentCount);

  // Selected employee records for log popup
  const employeeSelectedLogs = useMemo(() => {
    if (!selectedEmployeeForLog) return [];
    let logs = rawRecords.filter((r) => r.employee_id === selectedEmployeeForLog.id);
    if (logFilterDate === "today") {
      logs = logs.filter((r) => r.date === todayStr);
    }
    return logs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [selectedEmployeeForLog, rawRecords, logFilterDate, todayStr]);

  const handleClickAttendance = (
    employeeId: string,
    employeeName: string,
    action: "check-in" | "check-out" = "check-in"
  ) => {
    if (!geoConfig) {
      toast.error("Admin must set the office Geo-Location first before marking attendance.");
      return;
    }

    const emp = rawEmployees.find((e) => e.id === employeeId);
    if (!emp) {
      toast.error("Employee record not found.");
      return;
    }

    setFaceCaptchaTarget({ employee: emp, action });
  };

  const handleUseCurrentLocationAndSave = async () => {
    setCapturingLocation(true);
    try {
      const coords = await getBrowserCoordinates();
      const lat = coords.latitude;
      const lng = coords.longitude;
      const rad = 60;

      setLatitude(lat.toFixed(6));
      setLongitude(lng.toFixed(6));

      pmsStore.setOfficeGeoConfig({
        location_name: locationName.trim() || "Linear Management Advisory — Chennai HQ",
        address: "",
        latitude: lat,
        longitude: lng,
        radius_meters: rad,
      });

      toast.success(
        `Current office location saved (${lat.toFixed(6)}, ${lng.toFixed(6)}) with ±60m radius!`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to capture current GPS location.");
    } finally {
      setCapturingLocation(false);
    }
  };

  const handleManualSaveCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latitude);
    const lng = Number(longitude);
    const rad = 60;

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      toast.error("Please provide a valid Latitude (-90 to +90).");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      toast.error("Please provide a valid Longitude (-180 to +180).");
      return;
    }

    pmsStore.setOfficeGeoConfig({
      location_name: locationName.trim() || "Linear Management Advisory — Chennai HQ",
      address: "",
      latitude: lat,
      longitude: lng,
      radius_meters: rad,
    });

    toast.success(`Office Geo-Fence coordinates saved successfully!`);
    setShowAdvancedGeo(false);
  };

  const handleParseAndApplyCoordinates = () => {
    const clean = coordPaste.trim();
    if (!clean) return;
    const parts = clean.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const lat = Number(parts[0]);
      const lng = Number(parts[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setLatitude(lat.toFixed(6));
        setLongitude(lng.toFixed(6));
        setCoordPaste("");
        toast.success(`Parsed coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        return;
      }
    }
    toast.error("Could not parse coordinates. Format: 13.082680, 80.270718");
  };

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const rows = dateFilteredLogs.map((r) => ({
      Date: r.date,
      "Employee Code": r.employee_code || "—",
      Employee: r.employee_name,
      Status: r.status,
      "Geo Match": r.matched ? "Matched" : "Out of Range",
      "Distance (m)": r.distance_meters,
      "Allowed Radius (m)": r.allowed_radius_meters,
      "Check-In Time": formatDateTime(r.check_in_at),
      "Check-Out Time": r.check_out_at ? formatDateTime(r.check_out_at) : "—",
      Coordinates: `${r.latitude.toFixed(6)}, ${r.longitude.toFixed(6)}`,
      Location: r.location_name || "Head Office",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Geo Attendance");
    XLSX.writeFile(wb, `Linear_Audit_Attendance_${selectedDate || "All"}.xlsx`);
    toast.success("Attendance register exported to Excel.");
  };

  return (
    <div className="space-y-6 pb-14 text-slate-900">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Employee Geo-Attendance
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge
            variant="outline"
            className="h-9 px-3.5 rounded-xl border-slate-200 bg-white text-slate-700 font-semibold text-xs gap-1.5 shadow-2xs"
          >
            Today: {formatDate(todayStr)}
          </Badge>
          {!isEmployee && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              className="h-9 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold gap-1.5 shadow-2xs"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Export Excel</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Metric Cards Row (4 Metric Cards matching reference) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL STAFF */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {isEmployee ? "My Status Today" : "TOTAL STAFF"}
            </span>
            <span className="text-3xl font-black text-slate-900 block leading-tight">
              {isEmployee
                ? myTodayRecord?.check_in_at
                  ? myTodayRecord.check_out_at
                    ? "Checked Out"
                    : "Checked In"
                  : "Pending"
                : employees.length}
            </span>
          </div>
          <div className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </div>

        {/* PRESENT TODAY */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              PRESENT TODAY
            </span>
            <span className="text-3xl font-black text-emerald-600 block leading-tight">
              {presentCount}
            </span>
          </div>
          <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>

        {/* YET TO MARK */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              YET TO MARK
            </span>
            <span className="text-3xl font-black text-amber-600 block leading-tight">
              {pendingCount}
            </span>
          </div>
          <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        {/* GEO-FENCE RADIUS */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              GEO-FENCE RADIUS
            </span>
            <span className="text-3xl font-black text-slate-900 block leading-tight">
              ±{geoConfig?.radius_meters || 60}m
            </span>
          </div>
          <div className="h-10 w-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Radar className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: All Employees List (approx 62% width on desktop) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                All Employees ({employees.length})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tap Click Attendance to check in from your current location. Click employee to view log.
              </p>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                type="search"
                placeholder="Search employee name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 rounded-xl border-slate-200 text-xs font-medium"
              />
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
              <span>{presentCount} of {employees.length} marked</span>
              <span>{formatDate(todayStr)}</span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{
                  width: `${employees.length > 0 ? (presentCount / employees.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Employee Rows List */}
          <div className="divide-y divide-slate-100 pt-1">
            {filteredEmployees.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No matching employee found.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const matchedToday = todayRecords.find(
                  (r) => r.employee_id === emp.id && r.matched
                );
                const lastAttempt = lastGeoResultByEmp[emp.id];
                const isBusy = markingEmployeeId === emp.id;

                const initials = emp.full_name
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase();

                const isPresent = matchedToday?.status === "Present";
                const isCheckedOut = matchedToday?.status === "Checked Out";

                return (
                  <div
                    key={emp.id}
                    onClick={() => setSelectedEmployeeForLog(emp)}
                    className="py-3 px-2 rounded-xl hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                    title="Click to view detailed attendance logs for this employee"
                  >
                    {/* Left: Avatar + Details */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-full bg-[#16172d] text-white flex items-center justify-center text-xs font-extrabold shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                          {emp.full_name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">
                          {emp.employee_code} &bull; {emp.designation_name || emp.role_code || "Staff"}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Status Badge & Subtitle */}
                    <div className="flex items-center gap-3 sm:gap-4 shrink-0 justify-between sm:justify-start">
                      <div className="flex flex-col sm:items-start">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold rounded-md border-none px-2 py-0.5 ${
                            isPresent
                              ? "bg-emerald-100 text-emerald-800"
                              : isCheckedOut
                              ? "bg-slate-100 text-slate-700"
                              : "bg-[#FDF3E7] text-[#9A6014]"
                          }`}
                        >
                          {isPresent
                            ? "Present"
                            : isCheckedOut
                            ? "Checked Out"
                            : "Not Marked"}
                        </Badge>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {matchedToday
                            ? `${formatDateTime(matchedToday.check_in_at).slice(-8)} • ${formatDistance(matchedToday.distance_meters)}`
                            : lastAttempt
                            ? lastAttempt.msg
                            : "Ready for GPS match"}
                        </span>
                      </div>

                      {/* Right: Click Attendance Button */}
                      <div onClick={(e) => e.stopPropagation()}>
                        {!matchedToday && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleClickAttendance(emp.id, emp.full_name, "check-in")}
                            disabled={isBusy || !geoConfig}
                            className="h-9 px-4 rounded-xl bg-[#16172d] hover:bg-black text-white text-xs font-bold gap-1.5 shadow-2xs transition-all active:scale-95"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5" />
                            )}
                            <span>{isBusy ? "Verifying..." : "Click Attendance"}</span>
                          </Button>
                        )}

                        {isPresent && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleClickAttendance(emp.id, emp.full_name, "check-out")}
                            disabled={isBusy || !geoConfig}
                            className="h-9 px-3.5 rounded-xl border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold gap-1.5 shadow-2xs transition-all active:scale-95"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <LogOut className="h-3.5 w-3.5 text-slate-500" />
                            )}
                            <span>{isBusy ? "Verifying..." : "Check Out (GPS)"}</span>
                          </Button>
                        )}

                        {isCheckedOut && (
                          <div className="h-8 px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Checked Out</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Office Geo-Fence & Verification Log (Admin Only) */}
        {!isEmployee && (
        <div className="lg:col-span-5 space-y-5">
          {/* Top Card: Office Geo-Fence */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Office Geo-Fence</h2>
              <Badge className="bg-slate-100 hover:bg-slate-200 text-slate-700 border-none text-[10px] font-bold px-2 py-0.5 rounded-full">
                Active • ±{geoConfig?.radius_meters || 60}m
              </Badge>
            </div>

            {/* Radar Circle Illustration Graphic */}
            <div className="rounded-2xl bg-[#EBEFFA]/60 p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-[170px] border border-indigo-100/60">
              {/* Outer Dashed Radius Circle */}
              <div className="relative w-36 h-36 rounded-full border-2 border-dashed border-indigo-400/70 flex items-center justify-center animate-in fade-in">
                {/* 60 m badge label on circle perimeter */}
                <div className="absolute top-1/2 -right-3 -translate-y-1/2 bg-white/90 backdrop-blur-xs text-indigo-900 text-[10px] font-black px-1.5 py-0.5 rounded shadow-2xs border border-indigo-100">
                  {geoConfig?.radius_meters || 60} m
                </div>

                {/* Inner Filled Concentric Circle */}
                <div className="w-24 h-24 rounded-full bg-indigo-200/50 flex items-center justify-center">
                  {/* Center Dot Target */}
                  <div className="w-6 h-6 rounded-full bg-[#16172d] flex items-center justify-center text-white shadow-xs">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Location Details Info */}
            <div className="space-y-1.5 pt-1">
              <div className="font-bold text-xs text-slate-900">
                {locationName}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-medium">
                  {Number(latitude).toFixed(6)}, {Number(longitude).toFixed(6)}
                </span>
                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                  Radius: ±{geoConfig?.radius_meters || 60} Meters
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Updated {geoConfig?.updated_at ? formatDateTime(geoConfig.updated_at) : "recently"} by {geoConfig?.updated_by_name || "System Administrator"}
              </p>
            </div>

            {/* Form to update Office Location */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                OFFICE / BRANCH NAME *
              </label>
              <Input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Linear Management Advisory — Chennai HQ"
                className="h-9 rounded-xl border-slate-200 text-xs font-semibold text-slate-800"
              />

              <Button
                type="button"
                onClick={handleUseCurrentLocationAndSave}
                disabled={capturingLocation}
                className="w-full h-10 rounded-xl bg-[#1E1E4F] hover:bg-[#272769] text-white text-xs font-bold shadow-xs gap-2 transition-all mt-2"
              >
                {capturingLocation ? (
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                ) : (
                  <Crosshair className="h-4 w-4 text-amber-300" />
                )}
                <span>
                  {capturingLocation ? "Detecting GPS Position..." : "Use My Current Location & Save"}
                </span>
              </Button>

              {/* Advanced Collapsible */}
              <button
                type="button"
                onClick={() => setShowAdvancedGeo(!showAdvancedGeo)}
                className="flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 pt-2 transition-colors cursor-pointer"
              >
                {showAdvancedGeo ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>Advanced: Manual Coordinates &amp; Paste Option</span>
              </button>

              {showAdvancedGeo && (
                <form onSubmit={handleManualSaveCoords} className="pt-2 space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">Latitude</label>
                      <Input
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                        placeholder="13.082680"
                        className="h-8 text-xs font-mono bg-white mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">Longitude</label>
                      <Input
                        value={longitude}
                        onChange={(e) => setLongitude(e.target.value)}
                        placeholder="80.270718"
                        className="h-8 text-xs font-mono bg-white mt-1"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Paste from Google Maps (Lat, Lng)</label>
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={coordPaste}
                        onChange={(e) => setCoordPaste(e.target.value)}
                        placeholder="13.082680, 80.270718"
                        className="h-8 text-xs font-mono bg-white flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleParseAndApplyCoordinates}
                        className="h-8 text-[11px] font-bold px-2.5"
                      >
                        Parse
                      </Button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    className="w-full h-8 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold"
                  >
                    Save Coordinates
                  </Button>
                </form>
              )}
            </div>
          </div>

          {/* Bottom Card: Geo-Verification Log */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Geo-Verification Log ({dateFilteredLogs.length})
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Immutable GPS check-in, check-out and out-of-range logs.
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayStr)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    selectedDate === todayStr
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {formatDate(todayStr)}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate("")}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    !selectedDate
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All Dates
                </button>
              </div>
            </div>

            {/* List of recent verification logs */}
            <div className="space-y-2 pt-1 max-h-[360px] overflow-y-auto pr-1">
              {dateFilteredLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No GPS verification logs found for this filter.
                </div>
              ) : (
                dateFilteredLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        {log.employee_name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {formatDateTime(log.check_in_at).slice(-8)} &bull; {formatDistance(log.distance_meters)} from HQ
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] font-bold px-2 py-0.5 rounded shrink-0 border-none ${
                        log.status === "Present"
                          ? "bg-emerald-100 text-emerald-800"
                          : log.status === "Checked Out"
                          ? "bg-slate-200 text-slate-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {log.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        )}
      </div>

      {/* POPUP / DIALOG: Individual Employee Attendance & Verification Log */}
      {selectedEmployeeForLog && (
        <Dialog
          open={!!selectedEmployeeForLog}
          onOpenChange={(open) => {
            if (!open) setSelectedEmployeeForLog(null);
          }}
        >
          <DialogContent className="max-w-3xl rounded-[24px] p-6 max-h-[90vh] overflow-y-auto">
            <DialogHeader className="pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-full bg-[#16172d] text-white flex items-center justify-center text-sm font-extrabold shadow-sm shrink-0">
                    {selectedEmployeeForLog.full_name
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <span>{selectedEmployeeForLog.full_name}</span>
                      <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-bold font-mono">
                        {selectedEmployeeForLog.employee_code}
                      </Badge>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500 mt-0.5">
                      {selectedEmployeeForLog.designation_name || selectedEmployeeForLog.role_code || "Staff"} &bull; {selectedEmployeeForLog.email}
                    </DialogDescription>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      todayRecords.find((r) => r.employee_id === selectedEmployeeForLog.id && r.matched)
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {todayRecords.find((r) => r.employee_id === selectedEmployeeForLog.id && r.matched)
                      ? "Present Today"
                      : "Not Marked Today"}
                  </Badge>
                </div>
              </div>
            </DialogHeader>

            {/* Quick Metrics for this Employee */}
            <div className="grid grid-cols-3 gap-3 my-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total Logged Days
                </span>
                <span className="text-xl font-black text-slate-900 mt-0.5 block">
                  {new Set(employeeSelectedLogs.map((r) => r.date)).size}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Geo Match Accuracy
                </span>
                <span className="text-xl font-black text-emerald-600 mt-0.5 block">
                  {employeeSelectedLogs.length > 0
                    ? `${Math.round(
                        (employeeSelectedLogs.filter((r) => r.matched).length / employeeSelectedLogs.length) * 100
                      )}%`
                    : "100%"}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Last Distance Recorded
                </span>
                <span className="text-xl font-black text-indigo-700 mt-0.5 block font-mono">
                  {employeeSelectedLogs[0] ? formatDistance(employeeSelectedLogs[0].distance_meters) : "—"}
                </span>
              </div>
            </div>

            {/* Filter Pills for this employee logs */}
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-bold text-slate-800">
                Attendance &amp; GPS Verification History ({employeeSelectedLogs.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLogFilterDate("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    logFilterDate === "all"
                      ? "bg-[#16172d] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All Logs
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilterDate("today")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    logFilterDate === "today"
                      ? "bg-[#16172d] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Today Only
                </button>
              </div>
            </div>

            {/* Detailed Table of Logs */}
            {employeeSelectedLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                No attendance or GPS records found for {selectedEmployeeForLog.full_name}.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Check-In</th>
                      <th className="py-2.5 px-3">Check-Out</th>
                      <th className="py-2.5 px-3">Distance / HQ</th>
                      <th className="py-2.5 px-3">Coordinates</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employeeSelectedLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{log.date}</td>
                        <td className="py-2.5 px-3 text-slate-700 font-mono">
                          {formatDateTime(log.check_in_at).slice(-8)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-mono">
                          {log.check_out_at ? formatDateTime(log.check_out_at).slice(-8) : "—"}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold">
                          <span className={log.matched ? "text-emerald-700" : "text-rose-600"}>
                            {formatDistance(log.distance_meters)}
                          </span>{" "}
                          <span className="text-slate-400 text-[10px]">/ ±{log.allowed_radius_meters}m</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                          {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge
                              variant="outline"
                              className={`text-[9px] font-bold px-2 py-0.5 rounded border-none ${
                                log.status === "Present"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : log.status === "Checked Out"
                                  ? "bg-slate-200 text-slate-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {log.status}
                            </Badge>
                            {log.face_verified && (
                              <Badge
                                variant="outline"
                                className="text-[8px] font-bold px-1.5 py-0 bg-indigo-50 text-indigo-700 border-indigo-200"
                              >
                                ✓ Face Verified ({log.blinks_count || 2} blinks)
                              </Badge>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <DialogFooter className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                variant="outline"
                onClick={() => setSelectedEmployeeForLog(null)}
                className="rounded-xl text-xs font-bold"
              >
                Close
              </Button>

              {(() => {
                const empTodayRec = allRecords.find(
                  (r) => r.employee_id === selectedEmployeeForLog.id && r.date === todayStr
                );
                if (empTodayRec && empTodayRec.check_out_at) {
                  return (
                    <Badge className="h-9 px-3.5 rounded-xl bg-emerald-100 text-emerald-800 border-emerald-200 text-xs font-bold">
                      ✓ Attendance Completed Today
                    </Badge>
                  );
                }
                const nextAction = empTodayRec && !empTodayRec.check_out_at ? "check-out" : "check-in";
                return (
                  <Button
                    onClick={() => {
                      handleClickAttendance(
                        selectedEmployeeForLog.id,
                        selectedEmployeeForLog.full_name,
                        nextAction
                      );
                    }}
                    disabled={markingEmployeeId === selectedEmployeeForLog.id}
                    className={`rounded-xl text-white text-xs font-bold gap-1.5 ${
                      nextAction === "check-out"
                        ? "bg-amber-600 hover:bg-amber-700"
                        : "bg-[#16172d] hover:bg-black"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {nextAction === "check-out"
                        ? `Check Out for ${selectedEmployeeForLog.full_name.split(" ")[0]}`
                        : `Mark Attendance for ${selectedEmployeeForLog.full_name.split(" ")[0]}`}
                    </span>
                  </Button>
                );
              })()}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Face Captcha & Geo-Fence Biometric Dialog */}
      {faceCaptchaTarget && geoConfig && (
        <FaceCaptchaDialog
          open={Boolean(faceCaptchaTarget)}
          onOpenChange={(open) => {
            if (!open) setFaceCaptchaTarget(null);
          }}
          employee={faceCaptchaTarget.employee}
          action={faceCaptchaTarget.action}
          officeGeo={geoConfig}
          onSuccess={() => {
            setFaceCaptchaTarget(null);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}
