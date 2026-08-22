import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Friendly Feud",
  description: "Zwei Tische, ein Schiedsrichter. Schneller buzzern, klauen, gewinnen.",
};

export const viewport: Viewport = {
  themeColor: "#60c6c2",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
