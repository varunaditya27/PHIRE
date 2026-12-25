import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { Shell } from "@/components/shell";
import "./globals.css";

// Both faces are committed, so neither the build nor the browser asks another server for them.
const ysabeau = localFont({ src: "./fonts/ysabeau-office.woff2", variable: "--font-ysabeau", weight: "1 1000" });
const atkinson = localFont({
  src: "./fonts/atkinson-hyperlegible-next.woff2",
  variable: "--font-atkinson",
  weight: "200 800",
});

export const metadata: Metadata = {
  title: { default: "PHIRE", template: "%s, PHIRE" },
  description: "Your health record on one timeline. Every answer with its source.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c7dce9" },
    { media: "(prefers-color-scheme: dark)", color: "#0c3859" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${ysabeau.variable} ${atkinson.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Shell>{children}</Shell>
        </ThemeProvider>
      </body>
    </html>
  );
}
