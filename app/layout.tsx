import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Disponibilidad de tiendas",
  description: "Dashboard y chatbot sobre la disponibilidad histórica de tiendas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
