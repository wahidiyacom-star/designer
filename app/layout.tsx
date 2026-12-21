import type { Metadata } from 'next';
import { Hind_Siliguri } from 'next/font/google';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

const font = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['400', '500', '600', '700'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'জুনিয়র কালার গ্রাফিক্স — ইনভয়েস সিস্টেম', template: '%s | জুনিয়র কালার গ্রাফিক্স' },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className={font.className}>{children}</body>
    </html>
  );
}
