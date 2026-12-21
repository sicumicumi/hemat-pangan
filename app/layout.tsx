import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';
import { getDashboardSummary } from '@/lib/data';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Hemat Pangan — Buku Catatan Stok & Fuzzy Mamdani',
  description:
    'Prototipe buku catatan stok dan penjualan usaha kuliner kecil dengan saran diskon, guna ulang, dan info penyimpanan berbasis logika Fuzzy Mamdani.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let notifications: Awaited<ReturnType<typeof getDashboardSummary>>['inAppNotifications'] = [];
  let ownerName = 'Pemilik Warung';
  try {
    const summary = await getDashboardSummary();
    notifications = summary.inAppNotifications;
    ownerName = summary.ownerName;
  } catch {
    // Biarkan shell tetap render saat build awal sebelum database di-seed
  }

  return (
    <html lang="id" className={nunito.variable}>
      <body className="font-sans bg-hp-bg text-hp-text min-h-screen">
        <AppShell notifications={notifications} ownerName={ownerName}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
