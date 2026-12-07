import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GymOS Portal de Socios",
    short_name: "GymOS",
    description:
      "Accede a tu credencial QR, reserva clases, consulta tus pagos y sigue tu progreso en GymOS.",
    start_url: "/portal",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#16a34a",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
