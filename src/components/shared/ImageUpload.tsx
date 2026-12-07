"use client"

import * as React from "react"
import { Upload, X, Image as ImageIcon, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import Image from "next/image"

const handleDragOver = (e: React.DragEvent) => {
  e.preventDefault();
  e.stopPropagation();
}

interface ImageUploadProps {
  value?: string
  onChange: (value: string) => void
  onRemove: () => void
  disabled?: boolean
  className?: string
  fit?: "cover" | "contain"
}

export function ImageUpload({
  value,
  onChange,
  onRemove,
  disabled: externalDisabled,
  className,
  fit = "cover",
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const disabled = externalDisabled || isUploading

  const uploadFile = async (file: File) => {
    setIsUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Error en el servidor al subir la imagen")
      }

      const data = await response.json()

      if (data.url) {
        onChange(data.url)
        toast.success("Imagen subida correctamente")
      } else {
        throw new Error(data.error || "Error al subir la imagen")
      }
    } catch (error: any) {
      console.error("Upload error:", error)
      toast.error(error.message || "No se pudo subir la imagen")
    } finally {
      setIsUploading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("El archivo debe ser una imagen")
        return
      }
      uploadFile(file)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (disabled) return

    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      uploadFile(file)
    }
  }

  return (
    <div className={cn("space-y-3 w-full flex flex-col items-center justify-center", className)}>
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
        onClick={() => !disabled && fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          "relative group cursor-pointer flex flex-col items-center justify-center gap-3 transition-colors",
          "w-48 h-48 rounded-xl overflow-hidden border-2 border-dashed",
          value
            ? "border-primary/50 bg-primary/5"
            : "border-border bg-surface hover:border-primary/50 hover:bg-surface-2",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileChange}
          disabled={disabled}
        />

        {isUploading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/85">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs font-semibold mt-2 text-primary text-center px-4">Subiendo...</p>
          </div>
        )}

        {value ? (
          <>
            <Image
              src={value}
              alt="Preview"
              fill
              sizes="(max-width: 768px) 100vw, 300px"
              unoptimized
              className={cn(
                fit === "contain" ? "object-contain p-2" : "object-cover"
              )}
            />
            <div className="absolute inset-0 bg-popover/75 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Upload className="w-7 h-7 text-foreground" />
            </div>
            <Button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onRemove()
                if (fileInputRef.current) fileInputRef.current.value = ""
              }}
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2 w-8 h-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              disabled={isUploading}
            >
              <X className="w-4 h-4" />
            </Button>
          </>
        ) : (
          !isUploading && (
            <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground group-hover:text-primary transition-colors">
              <div className="p-3.5 bg-surface-2 rounded-xl border border-border group-hover:bg-primary/10 transition-colors">
                <ImageIcon className="w-8 h-8" />
              </div>
              <span className="text-xs font-semibold">Subir Imagen</span>
            </div>
          )
        )}
      </div>
      <p className="text-xs text-muted-foreground font-medium">
        PNG, JPG, WEBP (Máx. 4MB)
      </p>
    </div>
  )
}
