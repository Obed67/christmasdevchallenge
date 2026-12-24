import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, Playfair_Display, Roboto_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AuthSuccessToast } from "@/components/auth/auth-success-toast";
import { Toaster } from "@/components/ui/toast";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteTitle = "Christmas Dev Challenge 2026";
const siteDescription =
  "Inscriptions le 21 décembre, défi du 22 au 24 décembre, résultats le 25 décembre. Un défi pour créer une plateforme qui présente un sapin de Noël.";

export const metadata: Metadata = {
  metadataBase: new URL("https://christmasdevchallenge.vercel.app"),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    locale: "fr_FR",
    type: "website",
    siteName: "Christmas Dev Challenge",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={cn("h-full antialiased", inter.variable, playfair.variable, robotoMono.variable)}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Suspense fallback={null}>
          <AuthSuccessToast />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
