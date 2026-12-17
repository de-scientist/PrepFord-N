// This is the root layout
import './globals.css';
import { Outfit } from 'next/font/google';
import type { Metadata, Viewport } from 'next';
import { SITE_URL } from '@/lib/config/siteLinks';
import { LeftSidebarProvider } from '@/lib/contexts/panel/layout/includes/sidebar/LeftSidebarContext';
import { RightSidebarProvider } from '@/lib/contexts/panel/layout/includes/sidebar/RightSidebarContext';
import { ThemeProvider } from '@/lib/contexts/panel/layout/theme/PanelThemeContext';
import { PwaInstallProvider } from '@/components/pwa/PwaInstallProvider';

const outfit = Outfit({ subsets: ['latin'] });

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#142B4A' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1220' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'PrepFord NCLEX | NCLEX-RN & NCLEX-PN Exam Preparation',
    template: 'PrepFord NCLEX | %s',
  },
  description:
    'PrepFord NCLEX is a focused examination preparation platform for NCLEX-RN and NCLEX-PN candidates, built with clinical accuracy and transparent assessment at its core.',
  applicationName: 'PrepFord NCLEX',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/prepford-logo.png', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=JSON.parse(localStorage.getItem('theme')||'{}');var g=t.global;var dark=g==='dark'||(g==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var cls=dark?'dark':'light';document.documentElement.classList.add(cls);document.documentElement.classList.remove(dark?'light':'dark');document.documentElement.style.colorScheme=cls;}catch(e){document.documentElement.classList.add('light');document.documentElement.style.colorScheme='light';}})()`,
          }}
        />
      </head>
      <body
        className={`${outfit.className} bg-background text-foreground transition-colors duration-200`}
      >
        <ThemeProvider>
          <LeftSidebarProvider>
            <RightSidebarProvider>
              <PwaInstallProvider>{children}</PwaInstallProvider>
            </RightSidebarProvider>
          </LeftSidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
