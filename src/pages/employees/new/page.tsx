import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { OnboardEmployeeModal } from "@/components/employees/onboard-employee-modal";

export default function NewEmployeePage() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);

  return (
    <OnboardEmployeeModal
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          navigate("/administration?tab=employees");
        }
      }}
      onSuccess={(newEmp) => {
        navigate(`/employees/${newEmp.id}`);
      }}
    />
  );
}
