import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { Shell } from "@/components/layout/shell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Meghdoot Playground",
    template: "%s | Meghdoot Playground",
  },
  description:
    "Enterprise CRM productivity workspace for SOQL generation, ticket formatting, Excel automation, templates, history, and analytics.",
  applicationName: "Meghdoot Playground",
  openGraph: {
    title: "Meghdoot Playground",
    description:
      "Enterprise CRM productivity workspace for Salesforce-focused workflows.",
    type: "website",
    siteName: "Meghdoot Playground",
  },
  twitter: {
    card: "summary",
    title: "Meghdoot Playground",
    description:
      "Enterprise CRM productivity workspace for Salesforce-focused workflows.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#030305",
};

// Runs before the first paint, so people on the light theme no longer get a dark flash while the app starts
const APPLY_SAVED_THEME = `try{if(localStorage.getItem("meghdoot-theme-v2")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    // data-scroll-behavior: a new page starts at its top at once, while in-page jumps still glide
    <html lang="en" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${inter.variable} bg-background font-sans text-foreground antialiased`}
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: APPLY_SAVED_THEME }} />
        <AppProviders>
          <Shell>{children}</Shell>
        </AppProviders>
      </body>
    </html>
  );
}
