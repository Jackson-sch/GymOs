import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

const BUCKET_NAME = "gymos-media";

/**
 * Sube un archivo a Supabase Storage (bucket `gymos-media`).
 */
export async function uploadFile(file: File, folder = "uploads"): Promise<string> {
  const admin = createAdminClient();
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const safeOriginalName = file.name
    .replace(/[^a-zA-Z0-9.\-_]/g, "")
    .replace(/\.+/g, ".");
  const uniqueSuffix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const storagePath = `${cleanFolder}/${uniqueSuffix}-${safeOriginalName}`;

  const { error } = await admin.storage
    .from(BUCKET_NAME)
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) {
    console.error("[Storage] Supabase Upload Error:", error);
    throw new Error(error.message || "Error al subir archivo a Supabase Storage");
  }

  const { data: publicUrlData } = admin.storage
    .from(BUCKET_NAME)
    .getPublicUrl(storagePath);

  return publicUrlData.publicUrl;
}

export interface DeleteFileResult {
  success: boolean;
  notFound: boolean;
  error?: string;
}

/**
 * Elimina físicamente un archivo de Supabase Storage.
 * Tolerante con URLs antiguas (Cloudinary o rutas locales) para evitar fallos en registros previos.
 */
export async function deleteFile(
  url: string | null | undefined
): Promise<DeleteFileResult> {
  if (!url) {
    return { success: false, notFound: true, error: "URL no proporcionada" };
  }

  try {
    const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
    const markerIndex = url.indexOf(marker);

    if (markerIndex !== -1) {
      const storagePath = decodeURIComponent(
        url.slice(markerIndex + marker.length).split("?")[0]
      );

      if (!storagePath) {
        return { success: false, notFound: true, error: "Ruta de archivo inválida" };
      }

      const admin = createAdminClient();
      const { error } = await admin.storage.from(BUCKET_NAME).remove([storagePath]);

      if (error) {
        console.error("[Storage] Supabase Delete Error:", error);
        return { success: false, notFound: false, error: error.message };
      }

      return { success: true, notFound: false };
    }

    // Legacy URLs (Cloudinary o local): no bloquear eliminación del registro
    return { success: true, notFound: true };
  } catch (error: any) {
    console.error("[Storage] Error al eliminar archivo físico:", error);
    return {
      success: false,
      notFound: false,
      error: error?.message || "Error interno al eliminar archivo físico",
    };
  }
}
