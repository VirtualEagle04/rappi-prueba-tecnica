import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Sustituto gratuito más cercano a PP Object Sans (fuente comercial de Rappi). Solo los pesos de la guía.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Disponibilidad de tiendas",
  description: "Dashboard y chatbot sobre la disponibilidad histórica de tiendas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
