import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "GymOS | Sistema Operativo Integral para Gimnasios y Boxes",
  description:
    "Plataforma todo-en-uno para gestionar membresías, check-in QR, clases grupales, punto de venta, portal PWA móvil y notificaciones push en tiempo real.",
};

export default function HomePage() {
  return <LandingPage />;
}
