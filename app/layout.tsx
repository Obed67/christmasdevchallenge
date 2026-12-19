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

export const metadata: Metadata = {
  title: "Christmas Dev Challenge",
  description:
    "Un défi tranquille et fun entre développeurs du Bénin : créer une plateforme pour présenter un sapin de Noël.",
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
