"use client";

import React from "react";
import Image from "next/image";
import { Camera, Trash2, Move, Check, X, Crown, Activity } from "lucide-react";
import Avatar from "boring-avatars";
import { cn } from "@/lib/utils";

interface MemberPhotoSectionProps {
  member: any;
  photo: string;
  photoPosition: number;
  photoControlsVisible: boolean;
  isUploading: boolean;
  tier: "vip" | "standard" | "basic" | "none";
  displayPosition: number;
  dragReposition: any;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onPhotoControlsToggle: (visible: boolean) => void;
  onUpload: (file: File) => void;
  onDelete: () => void;
}

export function MemberPhotoSection({
  member,
  photo,
  photoControlsVisible,
  isUploading,
  tier,
  displayPosition,
  dragReposition,
  fileInputRef,
  onPhotoControlsToggle,
  onUpload,
  onDelete,
}: MemberPhotoSectionProps) {
  return (
    <div
      className="relative group shrink-0"
      onMouseEnter={() => photo && !dragReposition.isRepositioning && onPhotoControlsToggle(true)}
      onMouseLeave={() => !dragReposition.isRepositioning && onPhotoControlsToggle(false)}
    >
      <div
        role="button"
        tabIndex={0}
        className={cn(
          "size-36 rounded-full border-2 shadow-xs transition-colors relative overflow-hidden bg-surface z-10",
          dragReposition.isRepositioning
            ? "border-primary ring-2 ring-primary/25"
            : tier === "vip"
              ? "border-warning ring-2 ring-warning/20"
              : tier === "standard"
                ? "border-primary/70 ring-2 ring-primary/15"
                : "border-border hover:border-primary/40",
        )}
        onMouseDown={dragReposition.onMouseDown}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
          }
        }}
        onTouchStart={dragReposition.onTouchStart}
        onTouchMove={dragReposition.onTouchMove}
        onTouchEnd={dragReposition.onTouchEnd}
      >
        {isUploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/90">
            <Activity className="size-7 text-primary animate-spin" />
          </div>
        ) : photo ? (
          <Image
            src={photo}
            alt={member.fullName}
            fill
            className="object-cover select-none pointer-events-none"
            style={{ objectPosition: `50% ${displayPosition}%` }}
            sizes="144px"
          />
        ) : (
          <Avatar
            size={144}
            name={member.fullName}
            variant="beam"
            colors={["#22c55e", "#10b981", "#059669", "#064e3b", "#0f172a"]}
          />
        )}
        {dragReposition.isRepositioning && (
          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center pointer-events-none">
            <Move className="size-7 text-primary-foreground animate-pulse" />
          </div>
        )}
      </div>

      {!dragReposition.isRepositioning && (
        <button
          type="button"
          aria-label="Upload photo"
          onClick={() => fileInputRef.current?.click()}
          className="absolute inset-0 bg-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full z-20 cursor-pointer"
        >
          <Camera className="size-7 text-background" />
        </button>
      )}

      {/* VIP Crown Badge */}
      {tier === "vip" && !dragReposition.isRepositioning && (
        <div className="absolute -top-1 -right-1 z-30 bg-warning text-warning-foreground rounded-full p-1.5 shadow-xs border-2 border-card">
          <Crown className="size-3.5" />
        </div>
      )}

      {(dragReposition.isRepositioning || (photo && photoControlsVisible)) && (
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-popover border border-border rounded-full p-1 shadow-sm z-20">
          {dragReposition.isRepositioning ? (
            <>
              <button
                type="button"
                aria-label="Confirm reposition"
                onClick={dragReposition.confirmReposition}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
              >
                <Check className="size-4" />
              </button>
              <div className="w-px h-3 bg-border mx-0.5" />
              <button
                type="button"
                aria-label="Cancel reposition"
                onClick={dragReposition.cancelReposition}
                className="p-1.5 hover:bg-danger-subtle rounded-full text-danger transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label="Upload photo"
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
              >
                <Camera className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Reposition photo"
                onClick={dragReposition.enterReposition}
                className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors cursor-pointer"
              >
                <Move className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Delete photo"
                onClick={onDelete}
                className="p-1.5 hover:bg-danger-subtle rounded-full text-danger transition-colors cursor-pointer"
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
          const f = e.target.files?.[0];
          if (f) onUpload(f);
        }}
      />
    </div>
  );
}
