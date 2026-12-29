import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { ScrollProgressBar } from "@/components/motion/ScrollProgressBar";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Jesus Youth Pala — An International Catholic Movement",
  description:
    "A worldwide missionary movement, discovering the joy of Christ in the hearts of the youth in Pala.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} antialiased`}
    >
      <head>
        <meta name="apple-mobile-web-app-title" content="JY Pala" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-screen bg-warm-off-white text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary">
        <SmoothScrollProvider>
          <ScrollProgressBar />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
