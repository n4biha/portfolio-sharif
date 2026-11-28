import type { Metadata, Viewport } from "next";
import { Caveat } from "next/font/google";
import "./globals.css";

// Handwriting — the name on the first screen, and hand-lettered labels later.
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Nabiha Sharif",
  description:
    "Nabiha Sharif — product, data, and tech. Data Science and Cognitive Science at UC Berkeley.",
};

// `viewport-fit=cover` lets the black run under the notch; `themeColor` keeps
// the phone's browser chrome black too.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${caveat.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
