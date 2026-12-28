import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { I18nProvider } from '@/lib/i18n';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://cloudstock.vercel.app'),
  title: 'CloudStock | Inventory Management',
  description: 'Cloud-based inventory management system',
  openGraph: {
    title: 'CloudStock | Cloud-Based Inventory Management System',
    description: 'Enterprise cloud inventory management platform with real-time tracking and automated stock alerts',
    siteName: 'CloudStock',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CloudStock | Inventory Management',
    description: 'Enterprise cloud inventory management platform with real-time tracking and automated stock alerts',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#F4F5F8] text-[#181B2C]">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
