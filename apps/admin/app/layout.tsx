import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeFlow AI - Automation Operations Console",
  description:
    "Automate the busywork. Observe everything. Document, task and notification workflows in one clear operations console.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-screen antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
