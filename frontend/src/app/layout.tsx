import type { Metadata } from "next";
import "./globals.css";

import { AuthProvider } from "@/contexts/auth-context";

export const metadata: Metadata = {
  title: "RedSalud Andina",
  description: "Gestión de teleconsulta para la red rural andina",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
