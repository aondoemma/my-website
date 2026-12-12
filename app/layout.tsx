import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";
import "./globals.css";

const ui = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const read = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-read",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Inkwell",
  description: "A chat assistant powered by Gemini.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Inkwell", statusBarStyle: "default" },
  icons: { icon: "/pwa-icon?size=192", apple: "/pwa-icon?size=180" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDF1F4" },
    { media: "(prefers-color-scheme: dark)", color: "#0F171D" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${ui.variable} ${read.variable}`}>
      <body>{children}</body>
    </html>
  );
}