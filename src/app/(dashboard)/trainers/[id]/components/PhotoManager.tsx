"use client";

import React from "react";
import Image from "next/image";
import { Camera, Trash2, Move, Check, X, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "boring-avatars";

interface PhotoManagerProps {
  formData: any;
  isUploading: boolean;
  photoControlsVisible: boolean;
  dragReposition: any;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  dispatch: React.Dispatch<any>;
  fullName: string;
  deletePhoto: () => void;
  uploadPhoto: (file: File) => void;
}

export function PhotoManager({
  formData,
  isUploading,
  photoControlsVisible,
  dragReposition,
  fileInputRef,
  dispatch,
  fullName,
  deletePhoto,
  uploadPhoto,
}: PhotoManagerProps) {
  const hasPhoto = !!formData.photo;
  const displayPosition = dragReposition.isRepositioning
    ? dragReposition.position
    : (formData.photoPosition ?? 50);

  const handleMouseEnter = () => {
    if (!dragReposition.isRepositioning && formData.photo) {
      dispatch({ type: "SET_PHOTO_CONTROLS", payload: true });
    }
  };

  const handleMouseLeave = () => {
    if (!dragReposition.isRepositioning) {
      dispatch({ type: "SET_PHOTO_CONTROLS", payload: false });
    }
  };

  return (
    <div
      className="relative group shrink-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        ref={dragReposition.containerRef}
        role="region"
        aria-label="Foto de perfil del entrenador"
        className={cn(
          "size-36 rounded-full border-2 shadow-xs transition-colors relative overflow-hidden bg-surface",
          dragReposition.isRepositioning
            ? "border-primary ring-2 ring-primary/25"
            : "border-primary/40 hover:border-primary",
        )}
        onMouseDown={dragReposition.onMouseDown}
        onTouchStart={dragReposition.onTouchStart}
        onTouchMove={dragReposition.onTouchMove}
        onTouchEnd={dragReposition.onTouchEnd}
      >
        {isUploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/90">
            <Activity className="size-7 text-primary animate-spin" />
          </div>
        ) : hasPhoto ? (
          <Image
            src={formData.photo}
            alt={fullName}
            fill
            className="object-cover select-none pointer-events-none"
            draggable={false}
            style={{ objectPosition: `50% ${displayPosition}%` }}
            sizes="144px"
          />
        ) : (
          <Avatar
            size={144}
            name={fullName}
            variant="beam"
            colors={["#22c55e", "#10b981", "#059669", "#064e3b", "#0f172a"]}
          />
        )}

        {!dragReposition.isRepositioning && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 bg-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer z-10"
            aria-label="Cambiar foto de perfil"
          >
            <Camera className="size-7 text-background" />
          </button>
        )}

        {dragReposition.isRepositioning && (
          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center pointer-events-none">
            <Move className="size-7 text-primary-foreground animate-pulse" />
          </div>
        )}
      </div>

      {(dragReposition.isRepositioning || (hasPhoto && photoControlsVisible)) && (
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-popover border border-border rounded-full p-1 shadow-sm z-20">
          {dragReposition.isRepositioning ? (
            <>
              <button
                type="button"
                onClick={dragReposition.confirmReposition}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
                title="Guardar"
              >
                <Check className="size-4" />
              </button>
              <div className="w-px h-3 bg-border mx-0.5" />
              <button
                type="button"
                onClick={dragReposition.cancelReposition}
                className="p-1.5 hover:bg-danger-subtle rounded-full text-danger transition-colors cursor-pointer"
                title="Cancelar"
              >
                <X className="size-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
                title="Cambiar foto"
              >
                <Camera className="size-4" />
              </button>
              <button
                type="button"
                onClick={dragReposition.enterReposition}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
                title="Ajustar posición"
              >
                <Move className="size-4" />
              </button>
              <button
                type="button"
                onClick={deletePhoto}
                className="p-1.5 hover:bg-danger-subtle rounded-full text-danger transition-colors cursor-pointer"
                title="Eliminar"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      )}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) uploadPhoto(file);
        }}
      />
    </div>
  );
}
