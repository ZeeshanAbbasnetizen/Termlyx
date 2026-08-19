import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vendor & Contract Renewal Tracker | Enterprise Multi-Tenant Command Center",
  description:
    "Secure multi-tenant vendor and contract renewal management with automated notification schedules and strict organizational isolation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
        {children}
      </body>
    </html>
  );
}
