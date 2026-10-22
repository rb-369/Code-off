import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Code Off — Real-Time 1v1 Competitive Coding Arena',
  description: 'Head-to-head real-time competitive coding duels with fog-of-war HUD and dual-tier MMR ladder.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#FAF7EE] text-black min-h-screen font-sans antialiased selection:bg-[#DFFF4F] selection:text-black">
        {children}
      </body>
    </html>
  );
}
