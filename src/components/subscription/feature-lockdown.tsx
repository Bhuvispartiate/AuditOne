import React from "react";
import {
  Lock,
  Cloud,
  MessageSquare,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Mail,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface FeatureLockdownProps {
  feature: "documents" | "whatsapp" | "reports" | "attendance";
}

export function FeatureLockdown({ feature }: FeatureLockdownProps) {
  const config =
    feature === "documents"
      ? {
          title: "Document Vault & Storing is Locked",
          subtitle: "AuditOne Pro Exclusive Feature",
          badge: "Pro Locked",
          description:
            "Cloud document uploads, private encrypted vault storage, custom folder hierarchies, and audit workpaper archives are available in AuditOne Pro.",
          icon: Cloud,
          perks: [
            "Unlimited Cloudflare R2 Cloud Storage",
            "AES-256 Zero-Knowledge Encryption",
            "Smart Client & Financial Year Folders",
            "25-Day Recycle Recovery & Audit Trail",
          ],
        }
      : feature === "reports"
      ? {
          title: "Reports & Financial Analytics is Locked",
          subtitle: "AuditOne Pro Exclusive Feature",
          badge: "Pro Locked",
          description:
            "Automated GST registers, client receivables ledgers, project delivery matrices, and 1-click Excel/CSV exports are available in AuditOne Pro.",
          icon: BarChart3,
          perks: [
            "GST Financial Registers (CGST / SGST / IGST)",
            "Client Receivables & Outstanding Ledger",
            "1-Click Auditor-Ready Excel & CSV Exports",
            "Practice Compliance & Performance Metrics",
          ],
        }
      : feature === "attendance"
      ? {
          title: "Attendance & Geofencing is Locked",
          subtitle: "AuditOne Pro Exclusive Feature",
          badge: "Pro Locked",
          description:
            "GPS-verified staff punch-ins, branch radius verification, automated shift timesheets, and payroll registers are available in AuditOne Pro.",
          icon: MapPin,
          perks: [
            "GPS Geofenced Branch Punch-in Verification",
            "Automated Staff Daily Shift Timesheets",
            "Real-Time Team Availability Status Board",
            "Monthly Payroll Attendance Registers",
          ],
        }
      : {
          title: "WhatsApp Automation is Locked",
          subtitle: "AuditOne Pro Exclusive Feature",
          badge: "Pro Locked",
          description:
            "Direct automated WhatsApp messaging, statutory filing reminders, milestone broadcasts, and 1-click client dispatches are available in AuditOne Pro.",
          icon: MessageSquare,
          perks: [
            "Automated Statutory Advance Reminders (GST/TDS/ITR)",
            "Official WhatsApp Business Number Pairing",
            "Dynamic Merge Variables ({client_name}, {due_date})",
            "Real-Time Delivery & Dispatch Audit Ledger",
          ],
        };

  const IconComponent = config.icon;

  return (
    <div className="w-full max-w-xl mx-auto rounded-2xl border border-[#E5E6F0] bg-white p-5 sm:p-6 shadow-[0_8px_30px_rgba(39,39,105,0.05)] flex flex-col items-center text-center">
      {/* Top Badges */}
      <div className="flex items-center gap-2 flex-wrap justify-center mb-3">
        <Badge className="bg-gradient-to-r from-[#16A6A1]/15 to-[#2DD4BF]/20 text-[#0F766E] border border-[#2DD4BF]/35 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
          AuditOne Free Edition
        </Badge>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5575D9]/15 border border-[#5575D9]/30 text-[#5575D9] text-[10px] font-extrabold uppercase tracking-wide">
          <Lock className="h-3 w-3" />
          <span>{config.badge}</span>
        </span>
      </div>

      {/* Central Icon */}
      <div className="relative mb-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1E1E56] text-white shadow-md">
          <IconComponent className="h-7 w-7 text-white" />
        </div>
        <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#2DD4BF] to-[#16A6A1] text-white shadow-[0_0_10px_rgba(45,212,191,0.5)] border-2 border-white">
          <Lock className="h-3 w-3" />
        </div>
      </div>

      {/* Headlines */}
      <h2 className="text-lg sm:text-xl font-extrabold text-[#252538] tracking-tight">
        {config.title}
      </h2>
      <p className="text-xs font-bold text-[#5575D9] mt-0.5">
        {config.subtitle}
      </p>
      <p className="text-[11px] sm:text-xs text-[#55557A] mt-1.5 max-w-md leading-relaxed">
        {config.description}
      </p>

      {/* Feature Perks Grid - Compact 2x2 */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 mb-3 text-left">
        {config.perks.map((perk, i) => (
          <div
            key={i}
            className="p-2 px-2.5 rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] shadow-2xs flex items-center gap-2"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
            <span className="text-[11px] font-semibold text-[#252538] leading-tight">
              {perk}
            </span>
          </div>
        ))}
      </div>

      {/* Reassurance Footer (No CTA Buttons as requested) */}
      <div className="w-full pt-3 border-t border-[#E5E6F0] flex items-center justify-center gap-4 text-[10.5px] text-[#55557A] flex-wrap">
        <div className="flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16A6A1]" />
          <span>AuditOne Pro Required</span>
        </div>
        <div className="flex items-center gap-1">
          <Mail className="h-3.5 w-3.5 text-[#1E1E56]" />
          <span>support@auditone.com</span>
        </div>
      </div>
    </div>
  );
}
