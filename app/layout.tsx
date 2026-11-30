import type { Metadata } from "next";
import { Cormorant_Garamond, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-display",
});

const body = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Voices of God",
  description: "Four-week spiritual growth and ministry development tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <head>
        {/* Always light + colorful; clear any old dark preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{localStorage.setItem("vog-theme","light");document.documentElement.classList.remove("dark");document.documentElement.classList.add("light");}catch(e){}`,
          }}
        />
      </head>
      <body className={`${display.variable} ${body.variable} font-body antialiased`}>
        {children}
      </body>
    </html>
  );
}
