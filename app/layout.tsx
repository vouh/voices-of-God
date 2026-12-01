import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voices of God",
  description: "Four-week spiritual growth and ministry development tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <head>
        {/* Load fonts via CSS links — next/font/google can crash Vercel builds when the font API returns null. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Source+Sans+3:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        {/* Always light + colorful; clear any old dark preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{localStorage.setItem("vog-theme","light");document.documentElement.classList.remove("dark");document.documentElement.classList.add("light");}catch(e){}`,
          }}
        />
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
