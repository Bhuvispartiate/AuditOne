import React from "react";
import { FeatureLockdown } from "@/components/subscription/feature-lockdown";

export default function WhatsAppPage() {
  return (
    <div className="h-[calc(100dvh-7.5rem)] flex items-center justify-center overflow-hidden">
      <FeatureLockdown feature="whatsapp" />
    </div>
  );
}
