import type { Metadata } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta-sans" })

export const metadata: Metadata = {
  title: "ShifaCare Family Clinic",
  description: "Book, move or cancel clinic appointments by chatting with an assistant.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="login-page-background flex min-h-full flex-col bg-fixed">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  )
}
