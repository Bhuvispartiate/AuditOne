import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClientOnboardingModal } from "@/components/clients/client-onboarding-modal";
import { Button } from "@/components/ui/button";
import { ArrowLeft, UserPlus } from "lucide-react";

export default function NewClientOnboardingPage() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);

  return (
    <div className="py-12 px-4 max-w-xl mx-auto text-center space-y-6 animate-in fade-in-50 duration-200">
      <div className="mx-auto h-16 w-16 rounded-3xl bg-[#EAEFFD] text-[#1E1E56] flex items-center justify-center shadow-sm">
        <UserPlus className="h-8 w-8 text-[#1E1E56]" />
      </div>
      <div>
        <h1 className="text-2xl font-black text-[#1E1E4F]">
          Client Onboarding Portal
        </h1>
        <p className="text-xs text-[#55557A] mt-1.5 max-w-md mx-auto">
          Client registration is conducted via the step-by-step onboarding pop-up dialog.
        </p>
      </div>

      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          onClick={() => navigate("/clients")}
          className="rounded-2xl border-slate-300 gap-1.5 font-bold text-xs cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Directory</span>
        </Button>
        <Button
          onClick={() => setOpen(true)}
          className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-2xl gap-1.5 font-bold text-xs cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>Open Onboarding Pop-up</span>
        </Button>
      </div>

      <ClientOnboardingModal
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            navigate("/clients");
          }
        }}
        onSuccess={(client) => {
          navigate(`/clients/${client.id}`);
        }}
      />
    </div>
  );
}
