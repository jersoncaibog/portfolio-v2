import type { Metadata, Viewport } from "next";
import { Anton, Geist } from "next/font/google";
import { Motion } from "@/components/motion";
import { ThemeProvider } from "@/components/theme";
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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes sets the theme class before React hydrates.
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${anton.variable} h-full antialiased`}>
      <body className="flow-root min-h-full bg-bg font-sans text-fg">
        <div aria-hidden="true" className="backdrop">
          <span className="blob blob-1" />
          <span className="blob blob-2" />
          <span className="blob blob-3" />
          <span className="blob blob-4" />
        </div>
        <ThemeProvider>
          <Motion />
          <div className="sheet">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
