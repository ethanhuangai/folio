import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import "./design-refresh.css";
import "./motion.css";
import { folioWordmark } from "./fonts";

export const metadata: Metadata = {
  title: "Folio",
  description: "A local-first workspace for notes, tasks and ideas.",
  applicationName: "Folio",
};

export const viewport: Viewport = {
  themeColor: "#0F1115",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={folioWordmark.variable} suppressHydrationWarning>
      <body className="h-full font-sans antialiased">
        {children}
        {/* Runs before hydration so the saved style, mode and tone paint from the first frame.
            Old single values migrate: dark -> Default + Dark, glass -> Glass + Dark,
            light -> Default + Light. Tone defaults to the Forma blue tone. */}
        <Script id="folio-theme" strategy="beforeInteractive">
          {`try{var d=document.documentElement,s=localStorage.getItem("folio.style.v1"),m=localStorage.getItem("folio.mode.v1"),t=localStorage.getItem("folio.theme.v1"),c=localStorage.getItem("folio.tone.v1");if(s===null&&m===null&&t){if(t==="glass"){s="glass";}else if(t==="light"){m="light";}}d.dataset.style=s==="glass"?"glass":"default";d.dataset.mode=m==="light"?"light":"dark";d.dataset.tone=c==="green"||c==="amber"||c==="rose"||c==="neutral"?c:"default";}catch(e){}`}
        </Script>
      </body>
    </html>
  );
}
