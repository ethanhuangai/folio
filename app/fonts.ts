import localFont from "next/font/local";

/**
 * Folio wordmark only: Schibsted Grotesk Bold (SIL Open Font License 1.1).
 * Bundled with the app; UI text keeps the native system stack.
 */
export const folioWordmark = localFont({
  src: "./fonts/SchibstedGrotesk-Variable.ttf",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-wordmark",
});
