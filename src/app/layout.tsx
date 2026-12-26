import type { Metadata, Viewport } from "next";
import {
  Mukta,
  Noto_Sans_Bengali,
  Noto_Sans_Gujarati,
  Noto_Sans_Gurmukhi,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Oriya,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Serif_Gujarati,
  Noto_Serif_Malayalam,
  Noto_Serif_Oriya,
  Rozha_One,
  Tiro_Bangla,
  Tiro_Devanagari_Hindi,
  Tiro_Gurmukhi,
  Tiro_Kannada,
  Tiro_Tamil,
  Tiro_Telugu,
} from "next/font/google";
import { UsageMeter } from "@/components/UsageMeter";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-display", display: "swap" });
const ui = Mukta({ weight: ["400", "500", "700"], subsets: ["latin", "devanagari"], variable: "--font-ui", display: "swap" });
const uiKannada = Noto_Sans_Kannada({ weight: ["400", "600"], subsets: ["kannada"], variable: "--font-ui-kn", display: "swap" });
const storyHindi = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-story-hi", display: "swap" });
const storyKannada = Tiro_Kannada({ weight: "400", subsets: ["kannada"], variable: "--font-story-kn", display: "swap" });
const uiBengali = Noto_Sans_Bengali({ weight: "400", subsets: ["bengali"], variable: "--font-ui-bn", display: "swap", preload: false });
const uiGujarati = Noto_Sans_Gujarati({ weight: "400", subsets: ["gujarati"], variable: "--font-ui-gu", display: "swap", preload: false });
const uiGurmukhi = Noto_Sans_Gurmukhi({ weight: "400", subsets: ["gurmukhi"], variable: "--font-ui-pa", display: "swap", preload: false });
const uiMalayalam = Noto_Sans_Malayalam({ weight: "400", subsets: ["malayalam"], variable: "--font-ui-ml", display: "swap", preload: false });
const uiOdia = Noto_Sans_Oriya({ weight: "400", subsets: ["oriya"], variable: "--font-ui-or", display: "swap", preload: false });
const uiTamil = Noto_Sans_Tamil({ weight: "400", subsets: ["tamil"], variable: "--font-ui-ta", display: "swap", preload: false });
const uiTelugu = Noto_Sans_Telugu({ weight: "400", subsets: ["telugu"], variable: "--font-ui-te", display: "swap", preload: false });
const storyBengali = Tiro_Bangla({ weight: "400", subsets: ["bengali"], variable: "--font-story-bn", display: "swap", preload: false });
const storyGujarati = Noto_Serif_Gujarati({ weight: "400", subsets: ["gujarati"], variable: "--font-story-gu", display: "swap", preload: false });
const storyGurmukhi = Tiro_Gurmukhi({ weight: "400", subsets: ["gurmukhi"], variable: "--font-story-pa", display: "swap", preload: false });
const storyMalayalam = Noto_Serif_Malayalam({ weight: "400", subsets: ["malayalam"], variable: "--font-story-ml", display: "swap", preload: false });
const storyOdia = Noto_Serif_Oriya({ weight: "400", subsets: ["oriya"], variable: "--font-story-or", display: "swap", preload: false });
const storyTamil = Tiro_Tamil({ weight: "400", subsets: ["tamil"], variable: "--font-story-ta", display: "swap", preload: false });
const storyTelugu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--font-story-te", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Rangmanch",
  description: "A shadow-puppet theatre for books in ten Indian languages: photograph a page, watch it performed, and talk to the characters.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#120b09",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [
    display,
    ui,
    uiKannada,
    storyHindi,
    storyKannada,
    uiBengali,
    uiGujarati,
    uiGurmukhi,
    uiMalayalam,
    uiOdia,
    uiTamil,
    uiTelugu,
    storyBengali,
    storyGujarati,
    storyGurmukhi,
    storyMalayalam,
    storyOdia,
    storyTamil,
    storyTelugu,
  ]
    .map((f) => f.variable)
    .join(" ");
  return (
    <html lang="en" className={fonts}>
      <body>
        {children}
        <UsageMeter />
      </body>
    </html>
  );
}
