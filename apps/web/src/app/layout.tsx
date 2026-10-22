import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Code Off — Real-Time 1v1 Competitive Coding Arena',
  description: 'Head-to-head real-time competitive coding duels with fog-of-war HUD and dual-tier MMR ladder.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/icon.svg' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-[#07090E] text-slate-100 min-h-screen font-sans antialiased selection:bg-sky-500 selection:text-white ambient-glow" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
