import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Folio",
  description: "A quiet local-first workspace for notes, tasks and ideas.",
  applicationName: "Folio",
};

export const viewport: Viewport = {
  themeColor: "#181818",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="h-full font-sans text-ink-100 antialiased">
        {children}
        {/* Runs before hydration so the saved style and mode paint from the first frame.
            Old single values migrate: dark -> Default + Dark, glass -> Glass + Dark,
            light -> Default + Light. */}
        <Script id="folio-theme" strategy="beforeInteractive">
          {`try{var d=document.documentElement,s=localStorage.getItem("folio.style.v1"),m=localStorage.getItem("folio.mode.v1"),t=localStorage.getItem("folio.theme.v1");if(s===null&&m===null&&t){if(t==="glass"){s="glass";}else if(t==="light"){m="light";}}d.dataset.style=s==="glass"?"glass":"default";d.dataset.mode=m==="light"?"light":"dark";d.dataset.minimal=localStorage.getItem("folio.minimal.v1")==="1"?"true":"false";}catch(e){}`}
        </Script>
      </body>
    </html>
  );
}
