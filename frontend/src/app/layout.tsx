import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ForenX — Forensic AI Investigation Platform',
  description:
    'AI-powered forensic investigation platform. Analyze autopsy reports, correlate digital evidence, detect anomalies, and generate investigation timelines.',
  keywords: ['forensic', 'AI', 'autopsy', 'investigation', 'postmortem', 'evidence'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
