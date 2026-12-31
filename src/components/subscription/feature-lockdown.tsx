import React, { useState } from "react";
import {
  Lock,
  Cloud,
  MessageSquare,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Mail,
  MapPin,
  FileSpreadsheet,
  KeyRound,
  Settings,
  CreditCard,
  Sparkles,
  LayoutGrid,
  Users2,
  CheckSquare,
  Briefcase,
  GitBranch,
  UserCheck,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrialFeatureKey } from "@/types";
import { getFeatureMeta } from "@/lib/subscription";
import { pmsStore } from "@/lib/data/store";
import { UpgradeModal } from "./upgrade-modal";

export interface FeatureLockdownProps {
  feature: TrialFeatureKey;
  showUpgradeButton?: boolean;
}

const FEATURE_ICONS: Record<TrialFeatureKey, React.ElementType> = {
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
};

export function FeatureLockdown({
  feature,
  showUpgradeButton = true,
}: FeatureLockdownProps) {
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const meta = getFeatureMeta(feature);
  const trialSettings = pmsStore.getTrialSettings();
  const IconComponent = FEATURE_ICONS[feature] || Lock;

  return (
    <div className="w-full flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-xl mx-auto rounded-2xl border border-[#E5E6F0] bg-white p-6 sm:p-7 shadow-[0_8px_30px_rgba(39,39,105,0.05)] flex flex-col items-center text-center">
        {/* Top Badges */}
        <div className="flex items-center gap-2 flex-wrap justify-center mb-3">
          <Badge className="bg-gradient-to-r from-[#16A6A1]/15 to-[#2DD4BF]/20 text-[#0F766E] border border-[#2DD4BF]/35 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            {trialSettings.plan_name || "AuditOne Free Edition"}
          </Badge>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5575D9]/15 border border-[#5575D9]/30 text-[#5575D9] text-[10px] font-extrabold uppercase tracking-wide">
            <Lock className="h-3 w-3" />
            <span>Pro Locked</span>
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
          {meta.title}
        </h2>
        <p className="text-xs font-bold text-[#5575D9] mt-0.5">{meta.subtitle}</p>
        <p className="text-[11px] sm:text-xs text-[#55557A] mt-1.5 max-w-md leading-relaxed">
          {meta.description}
        </p>

        {/* Feature Perks Grid - Compact 2x2 */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 mb-4 text-left">
          {meta.perks.map((perk, i) => (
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

        {showUpgradeButton && (
          <Button
            type="button"
            onClick={() => setUpgradeOpen(true)}
            className="mb-4 h-10 px-6 rounded-xl bg-[#1E1E56] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-2 shadow-xs cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" />
            <span>Request AuditOne Pro Activation</span>
          </Button>
        )}

        {/* Reassurance Footer */}
        <div className="w-full pt-3 border-t border-[#E5E6F0] flex items-center justify-center gap-4 text-[10.5px] text-[#55557A] flex-wrap">
          <div className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A6A1]" />
            <span>AuditOne Pro Required</span>
          </div>
          <div className="flex items-center gap-1">
            <Mail className="h-3.5 w-3.5 text-[#1E1E56]" />
            <span>{trialSettings.contact_email || "support@auditone.com"}</span>
          </div>
        </div>
      </div>

      <UpgradeModal
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature={feature}
      />
    </div>
  );
}
