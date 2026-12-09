import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GymOS — Gestión y Portal de Socios",
    short_name: "GymOS",
    description:
      "Accede a tu credencial QR, reserva clases, consulta tus pagos y gestiona la operación del gimnasio en tiempo real.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "portrait",
    background_color: "#08090C",
    theme_color: "#08090C",
    categories: ["fitness", "health", "business", "productivity"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Pase QR",
        short_name: "Mi QR",
        description: "Mostrar pase de ingreso rápido",
        url: "/portal/qr",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Mis Clases",
        short_name: "Clases",
        description: "Ver y reservar sesiones grupales",
        url: "/portal/classes",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Socios",
        short_name: "Socios",
        description: "Directorio operativo de socios",
        url: "/members",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Modo Kiosco",
        short_name: "Kiosco",
        description: "Terminal de check-in rápido",
        url: "/kiosk",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
