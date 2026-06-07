import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hevy Workout Exporter",
  description: "Export your Hevy workout history to Excel (.xlsx) spreadsheets",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
