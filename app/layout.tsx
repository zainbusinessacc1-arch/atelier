import type { Metadata, Viewport } from "next";
import "./globals.css";
import "highlight.js/styles/github-dark.css";

export const metadata: Metadata = {
  title: "Atelier — local-first creative AI workspace",
  description:
    "A local-first creative AI workspace powered by Claude. Chat + Canvas, streaming, local history, zero cloud dependency.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="h-full bg-bg text-fg antialiased">{children}</body>
    </html>
  );
}
