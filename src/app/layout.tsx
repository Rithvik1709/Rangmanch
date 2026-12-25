import type { Metadata, Viewport } from "next";
import { Mukta, Noto_Sans_Kannada, Rozha_One, Tiro_Devanagari_Hindi, Tiro_Kannada } from "next/font/google";
import { UsageMeter } from "@/components/UsageMeter";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-display", display: "swap" });
const ui = Mukta({ weight: ["400", "500", "700"], subsets: ["latin", "devanagari"], variable: "--font-ui", display: "swap" });
const uiKannada = Noto_Sans_Kannada({ weight: ["400", "600"], subsets: ["kannada"], variable: "--font-ui-kn", display: "swap" });
const storyHindi = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-story-hi", display: "swap" });
const storyKannada = Tiro_Kannada({ weight: "400", subsets: ["kannada"], variable: "--font-story-kn", display: "swap" });

export const metadata: Metadata = {
  title: "Rangmanch",
  description: "A shadow-puppet theatre for Indian-language books: photograph a page, watch it performed, and talk to the characters.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#120b09",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [display, ui, uiKannada, storyHindi, storyKannada].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts}>
      <body>
        {children}
        <UsageMeter />
      </body>
    </html>
  );
}
