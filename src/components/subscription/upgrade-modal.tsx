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
  FileSpreadsheet,
  KeyRound,
  Settings,
  CreditCard,
  AlertTriangle,
  LayoutGrid,
  Users2,
  CheckSquare,
  Briefcase,
  GitBranch,
  UserCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { TrialFeatureKey } from "@/types";
import { getFeatureMeta } from "@/lib/subscription";
import { pmsStore } from "@/lib/data/store";

export interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: TrialFeatureKey | "limit" | "general";
  limitMessage?: string;
}

const FEATURE_ICONS: Record<string, React.ElementType> = {
  dashboard: LayoutGrid,
  clients: Users2,
  vault: KeyRound,
  tasks: CheckSquare,
  services: Briefcase,
  workflows: GitBranch,
  billing: CreditCard,
  employees: UserCheck,
  attendance: MapPin,
  trackers: FileSpreadsheet,
  documents: Cloud,
  reports: BarChart3,
  recycle_bin: Trash2,
  whatsapp: MessageSquare,
  settings: Settings,
  limit: AlertTriangle,
  general: Lock,
};

export function UpgradeModal({
  open,
  onOpenChange,
  feature = "general",
  limitMessage,
}: UpgradeModalProps) {
  const trialSettings = pmsStore.getTrialSettings();
  const IconComponent = FEATURE_ICONS[feature] || Lock;

  const details =
    feature === "limit"
      ? {
          title: "Free Trial Record Limit Reached",
          subtitle: "Upgrade to AuditOne Pro for Unlimited Practice Records",
          description:
            limitMessage ||
            "You have reached the maximum number of records allowed in your Free Trial plan. Upgrade to AuditOne Pro to remove all limits.",
        }
      : feature === "general"
      ? {
          title: "Buy AuditOne Pro for Full Suite Access",
          subtitle: "Unlock Enterprise-Grade Practice Management for Your Firm",
          description:
            "This capability is exclusive to AuditOne Pro. Upgrade to access Tracker Hub, Credential Vault, GST Financial Reports, Cloud Documents, WhatsApp Automation, and unlimited records.",
        }
      : {
          title: getFeatureMeta(feature).title,
          subtitle: getFeatureMeta(feature).subtitle,
          description: getFeatureMeta(feature).description,
        };

  const [submitting, setSubmitting] = React.useState(false);

  const handleUpgradeClick = async () => {
    setSubmitting(true);
    try {
      await pmsStore.submitUpgradeRequest({
        requestedFeature: feature,
      });
      toast.success("Upgrade request sent to Super Admin!", {
        duration: 5000,
        description: `Our activation team (${trialSettings.contact_email || "support@auditone.com"}) has received your Pro upgrade notification.`,
      });
      onOpenChange(false);
    } catch {
      toast.error("Could not send upgrade request. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
              <span>Encrypted Credential Vault</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>GST &amp; Financial Reporting</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
              <span>Unlimited Cloud Docs &amp; Trackers</span>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2 sm:justify-between items-center">
          <div className="flex items-center gap-1 text-[11px] text-[#55557A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A6A1]" />
            <span>{trialSettings.contact_email || "support@auditone.com"}</span>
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
              disabled={submitting}
              onClick={handleUpgradeClick}
              className="flex-1 sm:flex-initial h-10 px-6 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-2 shadow-xs cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#16A6A1]" />
              <span>{submitting ? "Sending..." : "Buy AuditOne Pro"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
