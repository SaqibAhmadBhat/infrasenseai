import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono, Noto_Sans_Tamil } from "next/font/google";
import "@/styles/globals-compiled.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-tamil",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://infrasenseai.online"),
  title: {
    template: "%s | InfraSense AI",
    default: "InfraSense AI | AI Road Survey & Wheel-Path Inspection Intelligence",
  },
  description:
    "Interactive road survey workbench, wheel-path fusion rule, and benchmark evidence for low-cost pavement inspection.",
  icons: {
    icon: "/brand/favicon/favicon.svg",
    apple: "/brand/favicon/favicon.svg",
  },
  openGraph: {
    title: "InfraSense AI | Road Survey & Inspection Workbench",
    description:
      "If you could inspect only three stretches of road today, which would you choose? Replay the corridor survey and export GeoJSON, KML, KMZ, and PDF.",
    url: "https://infrasenseai.online/demo",
    siteName: "InfraSense AI",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/brand/social/og-image.png",
        width: 1280,
        height: 640,
        alt: "InfraSense AI Road Survey Workbench",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "InfraSense AI | Road Survey & Inspection Workbench",
    description:
      "Interactive road survey workbench and verified benchmark evidence.",
    images: ["/brand/social/og-image.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased scroll-smooth ${plusJakarta.variable} ${jetbrainsMono.variable} ${notoTamil.variable}`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-accent/20 selection:text-accent">
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
