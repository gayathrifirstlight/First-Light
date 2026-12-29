import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  weight: ["400", "500", "600"],
  subsets: ["latin", "latin-ext"], // latin-ext has the ₹ sign
});

export const metadata: Metadata = {
  title: "First Light",
  description: "Wake up to your whole shop in one place: Instagram, WhatsApp and Shopify orders with your ads, and what to do next.",
};

export const viewport: Viewport = { themeColor: "#ecdccf", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
