import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Lock,
  Sparkles,
  MessageSquare,
  Cloud,
  Check,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";

export interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: "whatsapp" | "documents" | "reports" | "attendance" | "general";
}

export function UpgradeModal({ open, onOpenChange, feature = "general" }: UpgradeModalProps) {
  const getFeatureDetails = () => {
    switch (feature) {
      case "attendance":
        return {
          title: "Attendance & Geofencing is Locked",
          subtitle: "Buy AuditOne Pro for GPS-Geofenced Attendance & Timesheets",
          description:
            "GPS-verified employee punching, branch geofencing radius checks, shift tracking, and monthly attendance registers are exclusive to AuditOne Pro. Buy AuditOne Pro to unlock full practice attendance management.",
          icon: MapPin,
          highlight: "Geofenced Attendance Suite",
        };
      case "reports":
        return {
          title: "Reports & Financial Analytics is Locked",
          subtitle: "Buy AuditOne Pro to Access Financial Registers & Executive Analytics",
          description:
            "Automated GST reports, financial ledger exports, multi-format client audit reports, and partner executive summaries are exclusive to AuditOne Pro. Buy AuditOne Pro to unlock instant Excel/CSV generation and advanced reporting analytics.",
          icon: BarChart3,
          highlight: "Advanced Reporting & Analytics",
        };
      case "whatsapp":
        return {
          title: "WhatsApp Automation is Locked",
          subtitle: "Buy AuditOne Pro to Access Automated Client Messaging & Broadcasts",
          description:
            "Automated statutory compliance reminders, workflow milestone updates, and 1-click client WhatsApp dispatches require AuditOne Pro. Buy AuditOne Pro to connect your firm's official WhatsApp Business number and automate communications.",
          icon: MessageSquare,
          highlight: "WhatsApp Automation Engine",
        };
      case "documents":
        return {
          title: "Document Vault & Storing is Locked",
          subtitle: "Buy AuditOne Pro to Access Cloudflare R2 Encrypted Document Storing",
          description:
            "Document storing and folder creation require AuditOne Pro. Buy AuditOne Pro to unlock unlimited Cloudflare R2 encrypted document storage, client vault archives, audit workpaper attachments, and multi-version history.",
          icon: Cloud,
          highlight: "Encrypted Document Storing",
        };
      default:
        return {
          title: "Buy AuditOne Pro for Full Suite Access",
          subtitle: "Unlock Enterprise Grade Practice Management for Your Firm",
          description:
            "This capability is exclusive to AuditOne Pro. Buy AuditOne Pro to access automated WhatsApp notifications, GPS attendance geofencing, advanced financial reporting, and unlimited cloud document storage.",
          icon: Lock,
          highlight: "Full Suite Access",
        };
    }
  };

  const details = getFeatureDetails();
  const IconComponent = details.icon;

  const handleUpgradeClick = () => {
    toast.success("Upgrade inquiry submitted for AuditOne Pro! Our activation team will reach out shortly with your Pro license key.", {
      duration: 5000,
      description: "Confirmation sent to your registered firm email.",
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[28px] border border-[#E5E6F0] bg-white p-6 sm:p-7 shadow-2xl">
        <DialogHeader className="text-left space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E1E56] text-white shadow-xs">
              <IconComponent className="h-6 w-6" />
            </div>
            <Badge className="bg-[#16A6A1]/15 text-[#16A6A1] border border-[#16A6A1]/30 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
              AuditOne Pro Exclusive
            </Badge>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5575D9]/15 border border-[#5575D9]/30 text-[#5575D9] text-[11px] font-extrabold uppercase tracking-wide mb-1.5">
              <Lock className="h-3 w-3" />
              <span>AuditOne Pro Required</span>
            </div>
            <DialogTitle className="text-xl sm:text-2xl font-extrabold text-[#252538] tracking-tight">
              {details.title}
            </DialogTitle>
            <p className="text-xs sm:text-sm font-semibold text-[#5575D9] mt-0.5">
              {details.subtitle}
            </p>
          </div>

          <DialogDescription className="text-xs sm:text-sm text-[#55557A] leading-relaxed">
            {details.description}
          </DialogDescription>
        </DialogHeader>

        {/* Plan Highlights */}
        <div className="rounded-2xl bg-[#F4F5FA] border border-[#E5E6F0] p-4 space-y-2.5 my-2">
          <span className="text-[11px] font-bold text-[#252538] uppercase tracking-wider block">
            Included with AuditOne Pro:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-[#252538]">
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>WhatsApp Automation Engine</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>GPS Geofenced Attendance</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>GST & Financial Reporting</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>Unlimited R2 Document Vault</span>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2 sm:justify-between items-center">
          <div className="flex items-center gap-1 text-[11px] text-[#55557A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A6A1]" />
            <span>Instant activation available</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 sm:flex-initial h-10 rounded-xl border-[#E5E6F0] text-xs font-bold text-[#55557A] hover:bg-[#F4F5FA]"
            >
              Maybe Later
            </Button>
            <Button
              type="button"
              onClick={handleUpgradeClick}
              className="flex-1 sm:flex-initial h-10 px-6 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-2 shadow-xs cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#16A6A1]" />
              <span>Buy AuditOne Pro</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
