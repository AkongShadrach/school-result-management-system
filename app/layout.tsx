import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "School Result Management System",
  description: "Secure online school result management and checking platform."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
