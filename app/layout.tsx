import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Onest } from "next/font/google";
import "./globals.css";
import { storeConfig } from "@/config/store";
import { themeInitScript } from "@/lib/ui/theme";

const onest = Onest({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-onest"
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-instrument"
});

function getMetadataBase(): URL {
  try {
    return new URL(storeConfig.url);
  } catch {
    return new URL("https://elarisstore.com");
  }
}

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: storeConfig.name,
    template: `%s | ${storeConfig.name}`
  },
  description: storeConfig.description,
  openGraph: {
    title: storeConfig.name,
    description: storeConfig.description,
    type: "website",
    locale: storeConfig.locale
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F2EC" },
    { media: "(prefers-color-scheme: dark)", color: "#100E0C" }
  ]
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${onest.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Preconnect to critical third-party origins */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className={`${onest.className} font-sans`}>
        <noscript>
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: "12px 16px",
              textAlign: "center",
              backgroundColor: "#fef3c7",
              color: "#92400e",
              borderBottom: "1px solid #fde68a",
              fontSize: "14px",
              fontWeight: 500,
              fontFamily: "system-ui, -apple-system, sans-serif"
            }}
          >
            JavaScript is disabled in your browser. While catalog pages and static policies remain readable, interactive features like adding to cart and checkout require JavaScript.
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}

