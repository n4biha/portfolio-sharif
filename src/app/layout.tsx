import type { Metadata, Viewport } from "next";
import "./globals.css";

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
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
