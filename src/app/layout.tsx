import type { Metadata } from "next";
import { Anton, Archivo, Caveat, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const caveat = Caveat({ variable: "--font-caveat", weight: "700", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Hatable: your AI-built app, brutally roasted",
    template: "%s · Hatable",
  },
  description:
    "Paste your vibe-coded app. Hatable screenshots it, reads every word, sniffs out the template, and tells you exactly why people bounce. Free.",
  openGraph: { siteName: "Hatable", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${archivo.variable} ${jetbrains.variable} ${caveat.variable} h-full antialiased`}>
      <body className="grain flex min-h-full flex-col">{children}</body>
    </html>
  );
}
