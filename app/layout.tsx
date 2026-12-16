import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crystal People (Lite)",
  description: "Crystal Group's monthly performance review and development workspace.",
  icons: { icon: "/crystal.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
