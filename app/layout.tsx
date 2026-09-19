import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: "Mon Ex M'a Dit — confessions anonymes",
  description: 'Regrets, aveux, honte et coups durs. Un petit journal de confessions anonymes.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
