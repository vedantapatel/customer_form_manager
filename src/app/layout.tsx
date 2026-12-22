import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Umiya Forms — Dynamic Form Portal",
  description: "Premium dynamic form builder & submission management portal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f7fb] text-slate-900">
        {children}
      </body>
    </html>
  );
}
