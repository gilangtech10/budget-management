import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"

import { ServiceWorker } from "@/components/service-worker"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

// Inter hanya cadangan; perangkat Apple memakai SF Pro bawaan sistem.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  // Optical size: judul besar otomatis lebih rapat, mirip SF Pro Display.
  axes: ["opsz"],
})

export const metadata: Metadata = {
  title: { default: "Dompetku", template: "%s · Dompetku" },
  description: "Aplikasi pengelola keuangan pribadi",
  applicationName: "Dompetku",
  appleWebApp: { capable: true, title: "Dompetku", statusBarStyle: "default" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  )
}
