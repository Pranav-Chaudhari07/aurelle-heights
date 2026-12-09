import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aurelle Heights — Luxury Residences, Financial District Hyderabad",
  description: "Explore Aurelle Heights in interactive 3D: pick a floor, view apartments and floor plans, take a 360° tour and book a viewing.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
