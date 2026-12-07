import React from "react";
import { MemberForm } from "@/components/shared/forms/MemberForm";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader, Section } from "@/components/app";

export default function NewMemberPage() {
  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Nuevo Socio"
        description="Registra un nuevo miembro en el sistema y asigna su membresía inicial."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/members" className="gap-1.5">
              <ChevronLeft className="size-4" />
              <span>Volver a Socios</span>
            </Link>
          </Button>
        }
      />

      <Section>
        <MemberForm />
      </Section>
    </div>
  );
}
