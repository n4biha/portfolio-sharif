import type { Metadata, Viewport } from "next";
import { DM_Mono, Geist, Grandstander } from "next/font/google";
import "./home.css";

// The redesigned home page has its own root layout, so it loads only its own
// three fonts and its own stylesheet. Projects and Experience keep theirs in
// src/app/(site). Moving between the two is a normal full page load.

// Small tracked capitals: the caption under the photo and the four links.
const dmMono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin"], weight: "400" });

// The page's plain default.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

// Everything on the About me screen: round and bouncy. Not preloaded, since
// the home page itself doesn't use it.
const grandstander = Grandstander({ variable: "--font-grandstander", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  title: "Nabiha Sharif",
  description:
    "Nabiha Sharif — product, data science and AI/ML. Data Science and Cognitive Science at UC Berkeley.",
};

// `viewport-fit=cover` lets the black run under the notch; `themeColor` keeps
// the phone's browser chrome black too.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#080808",
};

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmMono.variable} ${geist.variable} ${grandstander.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        {/* Without JavaScript nothing would run the entrance, so show the finished page. */}
        <noscript>
          <style>{`.nb-anim{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
