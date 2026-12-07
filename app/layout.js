import './globals.css';
import { Noto_Sans_Thai } from 'next/font/google';

const font = Noto_Sans_Thai({ subsets: ['thai', 'latin'], weight: ['400', '500', '700'] });

export const metadata = { title: 'สั่งอาหารตามสั่ง', description: 'Food Ordering Web Application' };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body className={font.className}>{children}</body>
    </html>
  );
}
