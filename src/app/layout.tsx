import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { KaamNearProvider } from "@/context/KaamNearContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "KaamNear — Local Blue-Collar Worker Availability Platform",
  description:
    "Find skilled local electricians, plumbers, carpenters, painters, cleaners and more who are available to work today near you.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-slate-900 font-sans">
        <KaamNearProvider>
          <Suspense
            fallback={
              <header className="h-16 border-b border-slate-200 bg-white" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </KaamNearProvider>
      </body>
    </html>
  );
}
