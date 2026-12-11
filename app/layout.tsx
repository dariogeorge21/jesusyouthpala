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
      className={`${fraunces.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-warm-off-white text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary">
        <SmoothScrollProvider>
          <ScrollProgressBar />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
