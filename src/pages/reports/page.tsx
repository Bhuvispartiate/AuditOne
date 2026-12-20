import React, { useState } from "react";
import { FeatureLockdown } from "@/components/subscription/feature-lockdown";
import { BusinessPulseReportSlide } from "@/components/reports/business-pulse-report-slide";
import { BarChart3, FileSpreadsheet } from "lucide-react";

type ReportSlide = "business_pulse" | "overview";

export default function ReportsPage() {
  const [activeSlide, setActiveSlide] = useState<ReportSlide>("business_pulse");

  return (
    <div className="space-y-6">
      {/* Slide Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveSlide("business_pulse")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            activeSlide === "business_pulse"
              ? "bg-[#0d1a2b] text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Business Pulse Report
        </button>
        <button
          type="button"
          onClick={() => setActiveSlide("overview")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            activeSlide === "overview"
              ? "bg-[#0d1a2b] text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Analytics &amp; Overview
        </button>
      </div>

      {activeSlide === "business_pulse" ? (
        <BusinessPulseReportSlide />
      ) : (
        <div className="h-[calc(100dvh-11rem)] flex items-center justify-center overflow-hidden">
          <FeatureLockdown feature="reports" />
        </div>
      )}
    </div>
  );
}
