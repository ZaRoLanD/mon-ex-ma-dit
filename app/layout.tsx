import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: "Mon Ex M'a Dit — confessions anonymes",
  description: 'Regrets, aveux, honte et coups durs. Un petit journal de confessions anonymes.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const setThemeScript = `(() => {
    try {
      const t = localStorage.getItem('memd-theme');
      if (t === 'dark' || t === 'light') {
        document.documentElement.setAttribute('data-theme', t);
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch (e) { /* ignore */ }
  })();`;

  return (
    <html lang="fr">
      <body>
        <script dangerouslySetInnerHTML={{ __html: setThemeScript }} />
        {children}
      </body>
    </html>
  );
}
