import "./globals.css";
import type { Metadata } from "next";
import IntroGate from "@/components/IntroGate";

export const metadata: Metadata = {
  title: "A New Home, A New Beginning",
  description: "Join us as we celebrate our housewarming.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <IntroGate>{children}</IntroGate>
      </body>
    </html>
  );
}
