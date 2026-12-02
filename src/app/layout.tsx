import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorkerRegistration";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stammify",
  description: "Menschen verbinden. Erinnerungen sichern. Herkunft belegen.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Stammify", statusBarStyle: "default" },
  icons: { apple: "/icons/icon-192.svg" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1a3a4a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
