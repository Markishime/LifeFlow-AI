import type { Metadata } from "next";
import { GeistMono, GeistSans, instrumentSerif } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeFlow AI — Life admin, automated, Manila",
  description:
    "LifeFlow AI, built in Manila: an atlas of sixteen everyday workflows turning documents and obligations into reviewable tasks, persistent reminders and traceable history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
