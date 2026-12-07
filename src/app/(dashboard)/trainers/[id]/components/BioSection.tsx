"use client";

import React from "react";
import { Textarea } from "@/components/ui/textarea";
import { UserCheck } from "lucide-react";
import { Section } from "@/components/app";

interface BioSectionProps {
  isEditing: boolean;
  bio: string;
  dispatch: React.Dispatch<any>;
}

export function BioSection({ isEditing, bio, dispatch }: BioSectionProps) {
  return (
    <div className="lg:col-span-4">
      <Section
        title="Biografía Profesional"
        action={<UserCheck className="size-4 text-primary" />}
      >
        {isEditing ? (
          <Textarea
            value={bio}
            onChange={(e) => dispatch({ type: "UPDATE_FORM", payload: { bio: e.target.value } })}
            placeholder="Escriba la reseña o biografía del entrenador..."
            rows={8}
            className="bg-background border-border resize-none rounded-lg text-sm leading-relaxed"
          />
        ) : (
          <p className="text-muted-foreground leading-relaxed text-sm whitespace-pre-wrap">
            {bio || "No hay información biográfica registrada para este instructor."}
          </p>
        )}
      </Section>
    </div>
  );
}
