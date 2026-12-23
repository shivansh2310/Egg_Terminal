import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import Terminal from '@/components/Terminal';
export const metadata: Metadata = {
  title: 'Egg Terminal · Indian Egg Market',
  description: 'Indian egg prices, market benchmarks and research from NECC daily reports.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Terminal>{children}</Terminal>
      </body>
    </html>
  );
}
