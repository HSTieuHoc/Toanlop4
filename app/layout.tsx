import type {Metadata} from 'next';
import { Inter, Montserrat, Itim } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-display',
});

const itim = Itim({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-friendly',
});

export const metadata: Metadata = {
  title: 'Gemi - Trợ lý Toán học Thân thiện',
  description: 'Ôn tập Toán lớp 4 cùng Gemi!',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="vi" className={`${inter.variable} ${montserrat.variable} ${itim.variable}`}>
      <body suppressHydrationWarning className="bg-[#FFFDF5] text-[#2D2D2D] font-sans">
        {children}
      </body>
    </html>
  );
}
