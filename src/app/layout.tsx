import type { Metadata, Viewport } from "next";
import { Anton, Geist } from "next/font/google";
import { Motion } from "@/components/motion";
import { profile } from "@/lib/profile";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const anton = Anton({
  weight: "400",
  variable: "--font-anton",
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

export const viewport: Viewport = {
  colorScheme: "dark",
  // Match --bg in globals.css.
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${anton.variable} h-full antialiased`}>
      <body className="flow-root min-h-full bg-bg font-sans text-fg">
        <div aria-hidden="true" className="backdrop">
          <span className="blob blob-1" />
          <span className="blob blob-2" />
          <span className="blob blob-3" />
          <span className="blob blob-4" />
        </div>
        <Motion />
        <div className="sheet">{children}</div>
      </body>
    </html>
  );
}
