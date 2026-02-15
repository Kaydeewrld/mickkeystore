import type { Metadata } from "next";
import { Inter, Nunito, Archivo, Nunito_Sans } from "next/font/google";
import "./globals.css";
import QueryProvider from "@/components/provider";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/next-theme";
import { Loader2 } from "lucide-react";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

const nunito_sans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
});
export const metadata: Metadata = {
  title: "Mickkey Store",
  description: "Mickkey Store is a platform for managing stores and inventory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <QueryProvider>
        <body
          className={`${nunito.variable} ${inter.variable} ${archivo.variable} ${nunito_sans.variable} antialiased`}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {/* <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-white" />
              <p className="text-white text-2xl font-bold">Waiting for balance...</p>
            </div> */}
            {children}
          </ThemeProvider>
          <Toaster richColors />
        </body>
      </QueryProvider>
    </html>
  );
}
