import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AtlasVoice } from "@/components/atlas-voice";
import { BottomBlur } from "@/components/bottom-blur";
import { profile } from "@/lib/profile";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${profile.name} — ${profile.title}`,
  description: profile.about,
  openGraph: {
    title: `${profile.name} — ${profile.title}`,
    description: profile.about,
    type: "website",
  },
};

// Applies the saved theme before first paint, so dark mode never flashes light.
const themeScript = `(function(){try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-bg pb-28 font-sans text-fg sm:pb-36">
        {children}
        <BottomBlur />
        <AtlasVoice email={profile.contact.email} />
      </body>
    </html>
  );
}
