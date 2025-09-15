import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavBarClient from './NavBarClient'
import Footer from './Footer'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "xeno - Analytics",
  description: "Multi-tenant Shopify Data Ingestion & Insights Service",
};

export default async function RootLayout({ children }) {
  const session = await getServerSession(authOptions)
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}> 
        <NavBarClient user={session?.user} />
        {children}
        <Footer />
      </body>
    </html>
  );
}
