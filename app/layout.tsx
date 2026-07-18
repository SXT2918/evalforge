import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const imageUrl = `${protocol}://${host}/og.png`;
  const description =
    "Compare real AI models with your own API key, then inspect quality, safety, and speed.";

  return {
    title: {
      default: "EvalForge",
      template: "%s · EvalForge",
    },
    description,
    openGraph: {
      title: "EvalForge — Know when your AI gets worse",
      description,
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1733,
          height: 909,
          alt: "EvalForge release comparison card",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "EvalForge — Know when your AI gets worse",
      description,
      images: [imageUrl],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
