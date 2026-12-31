import React from "react";
import { Lock, Mail, Phone, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { createClient } from "@/lib/supabase/client";

export function TrialExpiredScreen() {
  const settings = pmsStore.getTrialSettings();
  const activeAccount = pmsStore.getActiveUserTrialAccount();
  const isSuspended = activeAccount?.status === "suspended";

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen w-full bg-[#F6F5FB] flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#E5E6F0] bg-white p-7 sm:p-9 shadow-[0_12px_40px_rgba(30,30,86,0.08)] text-center flex flex-col items-center">
        <Badge className="mb-4 bg-rose-100 text-rose-700 border border-rose-200 font-extrabold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider">
          {isSuspended ? "Trial Account Suspended" : "Trial Period Expired"}
        </Badge>

        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1E1E56] text-white shadow-md mb-4">
          {isSuspended ? (
            <ShieldAlert className="h-8 w-8 text-amber-300" />
          ) : (
            <Lock className="h-8 w-8 text-[#2DD4BF]" />
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-[#252538] tracking-tight">
          {isSuspended
            ? "Your Trial Access Has Been Suspended"
            : "Your Free Trial Has Expired"}
        </h1>
        <p className="text-xs sm:text-sm text-[#55557A] mt-2 leading-relaxed max-w-md">
          {isSuspended
            ? "This evaluation workspace has been paused by the administrator. Contact your account representative to reactivate or upgrade to AuditOne Pro."
            : "Your AuditOne evaluation window has ended. All your practice data is safely preserved—upgrade to AuditOne Pro or request a trial extension to continue."}
        </p>

        <div className="w-full rounded-2xl bg-[#F8FAFD] border border-[#E2E8F0] p-4 mt-5 space-y-2 text-xs text-[#252538]">
          <div className="font-bold text-[11px] uppercase tracking-wider text-[#55557A]">
            Contact for Pro Activation or Extension
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Mail className="h-3.5 w-3.5 text-[#1E1E56]" />
              {settings.contact_email || "support@auditone.com"}
            </span>
            {settings.contact_phone && (
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Phone className="h-3.5 w-3.5 text-[#16A6A1]" />
                {settings.contact_phone}
              </span>
            )}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleSignOut}
          className="mt-6 h-10 px-6 rounded-xl border-[#E5E6F0] text-xs font-bold text-[#55557A] hover:bg-[#F4F5FA] gap-2 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
}
