import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GenerateInvoiceModal } from "@/components/invoices/generate-invoice-modal";
import InvoicesListPage from "../page";

export default function NewInvoicePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get("clientId") || undefined;
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <InvoicesListPage />
      <GenerateInvoiceModal
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) {
            navigate("/invoices");
          }
        }}
        initialClientId={initialClientId}
        onSuccess={(inv) => {
          navigate(`/invoices/${inv.id}`);
        }}
      />
    </>
  );
}
