import type { Metadata } from "next";
import { Inter, Fraunces, JetBrains_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";
import { ThemeProvider } from "@/components/layout/ThemeProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "Mathematical Optimization — First Principles of LP, ILP, MILP & NLP",
    template: "%s | Mathematical Optimization",
  },
  description:
    "A first-principles interactive university textbook teaching Linear, Integer, Mixed-Integer, and Nonlinear Programming from mathematical foundations to Python solvers and Optimization SaaS.",
  openGraph: {
    title: "Mathematical Optimization",
    description:
      "First Principles of Linear, Integer, Mixed-Integer and Nonlinear Programming — From Mathematical Foundations to Real-World Optimization SaaS.",
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
