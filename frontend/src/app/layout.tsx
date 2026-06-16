import type { Metadata } from 'next';
import { IM_Fell_English_SC, EB_Garamond, Cutive_Mono } from 'next/font/google';
import './globals.css';

const display = IM_Fell_English_SC({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const body = EB_Garamond({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const mono = Cutive_Mono({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CARTOGRAPHER - a shared antique map the crowd charts outward',
  description:
    'A living antique world map on GenLayer. Scout an unexplored square at the charted frontier, and an on-chain AI Cartographer inks the terrain that actually lies there under validator consensus. The map grows one connected tile at a time.',
  openGraph: {
    title: 'CARTOGRAPHER',
    description:
      'Chart the edge of the known world. An on-chain AI Cartographer generates each new biome tile under validator consensus on GenLayer Bradbury Testnet.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CARTOGRAPHER',
    description:
      'A shared antique map the crowd charts outward, one AI-inked biome tile at a time, under consensus.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${mono.variable}`}>{children}</body>
    </html>
  );
}
