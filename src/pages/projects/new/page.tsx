import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CreateProjectModal } from "@/components/projects/create-project-modal";
import ProjectsPage from "../page";

export default function NewProjectPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get("clientId") || undefined;
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <ProjectsPage />
      <CreateProjectModal
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) {
            navigate("/projects");
          }
        }}
        initialClientId={initialClientId}
        onSuccess={(newProj) => {
          navigate(`/projects/${newProj.id}`);
        }}
      />
    </>
  );
}
