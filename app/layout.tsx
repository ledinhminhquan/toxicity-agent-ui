import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toxicity Moderation Agent",
  description: "Production-style web UI for the Hate Speech & Toxicity Detection System"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
