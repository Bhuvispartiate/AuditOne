import React, { useState } from "react";
import { Clock, Sparkles, ShieldAlert } from "lucide-react";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdmin } from "@/lib/access";
import { getTrialDaysRemaining } from "@/lib/subscription";
import { UpgradeModal } from "./upgrade-modal";
import { Link } from "react-router-dom";

export function TrialBanner() {
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const currentUser = pmsStore.getCurrentUser();
  const settings = pmsStore.getTrialSettings();
  const activeAccount = pmsStore.getActiveUserTrialAccount();
  const isSuper = isSuperAdmin(currentUser);

  // If converted to Pro, don't show banner
  if (activeAccount?.status === "converted") return null;

  // If no active trial account and global trial is OFF, don't show banner
  if (!activeAccount && !settings.is_trial_enabled) return null;

  const expiresAt = activeAccount?.trial_expires_at || settings.trial_expires_at;
  const daysLeft = getTrialDaysRemaining(expiresAt);
  const planName = activeAccount
    ? `${activeAccount.firm_name} • Trial`
    : settings.plan_name || "Free Trial Version";

  if (isSuper) {
    return null;
  }

  return (
    <>
      <div className="mb-3 rounded-2xl border border-[#E6E4F0] bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDF1D6] border border-[#F3DFA6] text-[#7A3B00] font-extrabold text-[10px] uppercase tracking-wider">
            <Clock className="h-3 w-3 text-[#B45309]" />
            {daysLeft} {daysLeft === 1 ? "Day" : "Days"} Left
          </span>
          <span className="font-bold text-[#1E1E4F]">
            {planName}
          </span>
          <span className="hidden sm:inline text-[#55557A] font-medium">
            — Some Pro modules are locked during evaluation.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setUpgradeOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-[11px] font-bold transition-colors shadow-2xs cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#E0A95C]" />
          <span>Upgrade to Pro</span>
        </button>
      </div>
      <UpgradeModal
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        feature="general"
      />
    </>
  );
}
