import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Radar,
  Save,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { getBrowserCoordinates } from "@/lib/geo";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

interface GeoLocationSetupCardProps {
  showOpenAttendanceLink?: boolean;
  onSaved?: () => void;
}

export function GeoLocationSetupCard({
  showOpenAttendanceLink = false,
  onSaved,
}: GeoLocationSetupCardProps) {
  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const existing = pmsStore.getOfficeGeoConfig();

  const [locationName, setLocationName] = useState(
    existing?.location_name || "Linear Management Advisory — Chennai HQ"
  );
  const [latitude, setLatitude] = useState(
    existing?.latitude !== undefined ? String(existing.latitude) : ""
  );
  const [longitude, setLongitude] = useState(
    existing?.longitude !== undefined ? String(existing.longitude) : ""
  );
  const [capturing, setCapturing] = useState(false);
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [coordPaste, setCoordPaste] = useState("");

  useEffect(() => {
    return pmsStore.subscribe(() => {
      const latest = pmsStore.getOfficeGeoConfig();
      if (latest) {
        setLocationName(latest.location_name);
        setLatitude(String(latest.latitude));
        setLongitude(String(latest.longitude));
      }
    });
  }, []);

  // One-click: capture GPS coordinates and immediately auto-save with ±60m radius
  const handleUseCurrentLocationAndSave = async () => {
    setCapturing(true);
    try {
      const coords = await getBrowserCoordinates();
      const lat = coords.latitude;
      const lng = coords.longitude;
      const rad = 60; // Fixed ±60 meters as requested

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
        `Current office location automatically saved (${lat.toFixed(6)}, ${lng.toFixed(6)}) with ±60m radius!`
      );
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to capture current GPS location.");
    } finally {
      setCapturing(false);
    }
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latitude);
    const lng = Number(longitude);
    const rad = 60; // Always ±60 meters

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      toast.error("Please click 'Use My Current Location & Save Location' or provide a valid Latitude.");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      toast.error("Please enter a valid Longitude between -180 and 180.");
      return;
    }

    pmsStore.setOfficeGeoConfig({
      location_name: locationName.trim() || "Linear Management Advisory — Chennai HQ",
      address: "",
      latitude: lat,
      longitude: lng,
      radius_meters: rad,
    });

    toast.success(`Office Geo-Location saved (${lat.toFixed(6)}, ${lng.toFixed(6)}) within ±60m.`);
    onSaved?.();
  };

  const handlePasteCoordinates = (val: string) => {
    setCoordPaste(val);
    const match = val.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
    if (match) {
      setLatitude(match[1]);
      setLongitude(match[2]);
    }
  };

  if (isEmployee) return null;

  return (
    <div className="rounded-[24px] bg-white border-[1.5px] border-slate-300 p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-[#E3E2F5] text-[#272769] flex items-center justify-center">
              <Radar className="h-4 w-4" />
            </div>
            <h2 className="text-base font-extrabold text-[#16172d]">
              Admin Geo-Attendance Location Setup
            </h2>
            {existing ? (
              <Badge variant="success" className="text-[10px] rounded-full gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Active &bull; ±{existing.radius_meters || 60}m
              </Badge>
            ) : (
              <Badge variant="warning" className="text-[10px] rounded-full">
                Location Not Set
              </Badge>
            )}
          </div>
          <p className="text-xs text-[#6b7280]">
            Attendance matches within a fixed geofence radius of{" "}
            <strong className="text-[#16172d]">±60 meters</strong>. Click below to automatically capture and save your office location.
          </p>
        </div>

        {showOpenAttendanceLink && (
          <Link to="/attendance" className="shrink-0">
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold gap-1.5"
            >
              <span>Attendance Page</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        )}
      </div>

      {/* Main Office Info & Automated One-Click Save */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-8 space-y-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Office / Branch Name *
          </label>
          <Input
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="e.g. Linear Management Advisory — Chennai HQ"
            className="h-10 rounded-xl border-slate-300 text-xs font-semibold"
          />
        </div>

        <div className="md:col-span-4">
          <Button
            type="button"
            onClick={handleUseCurrentLocationAndSave}
            disabled={capturing}
            className="w-full h-10 rounded-xl bg-[#191971] hover:bg-[#272769] text-white text-xs font-extrabold gap-2 shadow-sm transition-all active:scale-[0.98]"
          >
            {capturing ? (
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            ) : (
              <Crosshair className="h-4 w-4 text-white" />
            )}
            <span>
              {capturing
                ? "Detecting & Saving..."
                : "Use My Current Location & Save"}
            </span>
          </Button>
        </div>
      </div>

      {/* Geofence & Location Status Card */}
      {existing ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-600 animate-pulse" />
              <span className="text-xs font-bold text-slate-900">
                {existing.location_name}
              </span>
              <Badge variant="outline" className="text-[11px] font-mono border-slate-300 bg-white text-slate-700">
                {existing.latitude.toFixed(6)}, {existing.longitude.toFixed(6)}
              </Badge>
              <Badge className="bg-indigo-100 text-[#191971] hover:bg-indigo-100 border-none text-[11px] font-bold">
                Radius: ±60 Meters
              </Badge>
            </div>

            <span className="text-[11px] text-slate-400">
              Updated {formatDateTime(existing.updated_at)} by {existing.updated_by_name || "Admin"}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/60 p-4 text-xs text-amber-900 flex items-center justify-between">
          <span className="font-medium">
            Office location not configured yet. Stand at your office premise and click <strong>"Use My Current Location & Save"</strong> to automatically set the office geofence.
          </span>
          <Badge className="bg-amber-100 text-amber-900 border-none font-bold text-[11px]">
            ±60m Ready
          </Badge>
        </div>
      )}

      {/* Collapsible Manual Coordinates Entry (Optional Fallback) */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowManualCoords(!showManualCoords)}
          className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 transition-colors"
        >
          {showManualCoords ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          <span>Advanced: Manual Coordinates & Paste Option</span>
        </button>

        {showManualCoords && (
          <form
            onSubmit={handleManualSave}
            className="mt-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end animate-in fade-in duration-200"
          >
            <div className="md:col-span-3 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Latitude
              </label>
              <Input
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="13.082680"
                className="h-8 rounded-xl border-slate-300 text-xs font-mono"
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Longitude
              </label>
              <Input
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="80.270718"
                className="h-8 rounded-xl border-slate-300 text-xs font-mono"
              />
            </div>

            <div className="md:col-span-4 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Quick Paste (e.g. 13.0827, 80.2707)
              </label>
              <Input
                value={coordPaste}
                onChange={(e) => handlePasteCoordinates(e.target.value)}
                placeholder="Paste lat, lng..."
                className="h-8 rounded-xl border-slate-300 text-xs font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full h-8 rounded-xl border-slate-300 text-xs font-bold gap-1 bg-white hover:bg-slate-100"
              >
                <Save className="h-3 w-3" />
                <span>Save</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
