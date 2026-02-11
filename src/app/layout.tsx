import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ERR Converter — Enhanced Reporting Requirements",
  description:
    "Transform spreadsheets into signed, compliant Revenue ERR submissions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
