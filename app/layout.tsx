import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Friendly Feud",
  description: "Team-Buzzer-Trivia: schneller buzzern, klauen, Sterne kassieren.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
