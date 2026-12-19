import type { Metadata, Viewport } from 'next';
import { Cinzel, Inter, Rajdhani } from 'next/font/google';
import { BookmarksProvider } from '@/components/BookmarksProvider';
import './globals.css';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const rajdhani = Rajdhani({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-tech',
});

export const metadata: Metadata = {
  title: {
    default: 'Game Guide // Full-Stack Codex Library',
    template: '%s — Game Guide Codex',
  },
  description:
    'Interactive multi-game reference archive covering Digimon Card Battle, Octopath Traveler 0, and Bravely Default II with server search, fusion tools, SEO routes, and account sync.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0c1220' },
    { media: '(prefers-color-scheme: light)', color: '#f1f5f9' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${cinzel.variable} ${inter.variable} ${rajdhani.variable}`}
    >
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <BookmarksProvider>{children}</BookmarksProvider>
        <footer className="site-footer">
          Game Guide Codex Library · Digimon Card Battle · Octopath Traveler 0 · Bravely Default II
        </footer>
      </body>
    </html>
  );
}
