'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Package,
  Tag,
  Recycle,
  BarChart3,
  Leaf,
  Bell,
  FlaskConical,
  X,
  AlertTriangle,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { cn, formatLongHeaderDate } from '@/lib/format';
import { ResetDemoButton } from './ResetDemoButton';

interface InAppNotification {
  id: string;
  severity: 'kritis' | 'kedaluwarsa' | 'segera' | 'info';
  message: string;
  href: string;
}

const NAV_ITEMS = [
  { href: '/', label: 'Beranda', Icon: Home },
  { href: '/inventaris', label: 'Inventaris', Icon: Package },
  { href: '/diskon', label: 'Diskon', Icon: Tag },
  { href: '/guna-ulang', label: 'Guna Ulang', Icon: Recycle },
  { href: '/wawasan', label: 'Wawasan', Icon: BarChart3 },
] as const;

export function AppShell({
  children,
  notifications,
  ownerName,
}: {
  children: React.ReactNode;
  notifications: InAppNotification[];
  ownerName: string;
}) {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const headerMeta = (() => {
    if (pathname.startsWith('/inventaris/')) {
      return { eyebrow: 'Detail stok', title: 'Rincian barang' };
    }
    if (pathname.startsWith('/inventaris')) {
      return { eyebrow: 'Dapur & stok', title: 'Inventarismu' };
    }
    if (pathname.startsWith('/diskon')) {
      return { eyebrow: 'Ruang kerja pemilik', title: 'Diskon cerdas' };
    }
    if (pathname.startsWith('/guna-ulang')) {
      return { eyebrow: 'Dapur guna ulang', title: 'Beri kesempatan kedua' };
    }
    if (pathname.startsWith('/wawasan')) {
      return { eyebrow: 'Ringkasan bulan ini', title: 'Wawasanmu' };
    }
    if (pathname.startsWith('/uji')) {
      return { eyebrow: 'Black Box Testing', title: 'Pengujian Fuzzy Mamdani' };
    }
    return {
      eyebrow: formatLongHeaderDate(),
      title: `Selamat datang, ${ownerName}`,
    };
  })();

  return (
    <div className="min-h-screen flex bg-hp-bg">
      {/* Sidebar Desktop (lg+) — improvisasi dari bottom tab bar mobile */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-hp-surface border-r border-hp-border px-4 py-6 z-30">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-hp-primary flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5 text-white" strokeWidth={2.4} />
          </div>
          <div>
            <p className="font-extrabold text-lg leading-tight text-hp-text">
              Hemat Pangan
            </p>
            <p className="text-[11px] font-semibold text-hp-text-muted">
              Fuzzy Mamdani · Mode Lokal
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1" aria-label="Navigasi utama">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            const isReuse = href === '/guna-ulang';
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all',
                  active
                    ? isReuse
                      ? 'bg-hp-reuse-bg text-hp-reuse'
                      : 'bg-hp-primary-light text-hp-primary'
                    : 'text-hp-text-secondary hover:bg-hp-surface-muted hover:text-hp-text'
                )}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.4 : 2} />
                <span>{label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-hp-border">
            <p className="px-3.5 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-hp-text-muted">
              Penelitian
            </p>
            <Link
              href="/uji"
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all',
                isActive('/uji')
                  ? 'bg-hp-reuse-soft text-hp-reuse'
                  : 'text-hp-text-secondary hover:bg-hp-surface-muted hover:text-hp-text'
              )}
            >
              <FlaskConical className="w-5 h-5 shrink-0" strokeWidth={2} />
              <span>Halaman /uji</span>
            </Link>
          </div>
        </nav>

        <div className="pt-4 border-t border-hp-border space-y-2">
          <ResetDemoButton className="w-full" />
          <p className="text-[11px] text-hp-text-muted text-center px-2">
            Bukan marketplace. Semua keputusan akhir di tangan pemilik.
          </p>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-hp-bg/90 backdrop-blur-md border-b border-hp-border/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/"
                className="lg:hidden w-9 h-9 rounded-xl bg-hp-primary flex items-center justify-center shrink-0"
                aria-label="Beranda Hemat Pangan"
              >
                <Leaf className="w-5 h-5 text-white" strokeWidth={2.4} />
              </Link>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-hp-text-muted truncate">
                  {headerMeta.eyebrow}
                </p>
                <h1 className="text-base sm:text-lg font-extrabold text-hp-text truncate leading-tight">
                  {headerMeta.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/uji"
                className="lg:hidden w-9 h-9 rounded-xl bg-hp-surface border border-hp-border flex items-center justify-center text-hp-text-secondary hover:bg-hp-surface-muted"
                aria-label="Halaman pengujian fuzzy"
                title="Halaman /uji"
              >
                <FlaskConical className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-hp-surface border border-hp-border flex items-center justify-center text-hp-text hover:bg-hp-surface-muted transition-colors"
                aria-label="Pesan pengingat dalam aplikasi"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-hp-critical ring-2 ring-hp-surface" />
                )}
              </button>
            </div>
          </div>

          {/* Panel Notifikasi Dalam Aplikasi (bukan push) */}
          {notifOpen && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">
              <div className="absolute right-4 sm:right-6 lg:right-8 top-2 w-[calc(100vw-2rem)] sm:w-96 rounded-card bg-hp-surface border border-hp-border shadow-card-hover p-4 z-40">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-extrabold text-sm text-hp-text">Pesan Aplikasi</p>
                    <p className="text-[11px] text-hp-text-muted">
                      Hanya tampil di dalam aplikasi (bukan push notification)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="p-1 rounded-lg hover:bg-hp-surface-muted text-hp-text-muted"
                    aria-label="Tutup pesan"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-sm text-hp-text-secondary py-4 text-center">
                    Semua barang dalam kondisi terpantau baik hari ini!
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {notifications.map((n) => (
                      <li key={n.id}>
                        <Link
                          href={n.href}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-hp-bg hover:bg-hp-surface-muted transition-colors"
                        >
                          {n.severity === 'kedaluwarsa' ? (
                            <AlertTriangle className="w-4 h-4 text-hp-expired shrink-0 mt-0.5" />
                          ) : n.severity === 'kritis' ? (
                            <AlertCircle className="w-4 h-4 text-hp-critical shrink-0 mt-0.5" />
                          ) : (
                            <Clock className="w-4 h-4 text-hp-warning-text shrink-0 mt-0.5" />
                          )}
                          <span className="text-xs font-semibold text-hp-text leading-relaxed">
                            {n.message}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Bottom Tab Bar Mobile (5 tab) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-hp-surface border-t border-hp-border shadow-nav"
      >
        <div className="grid grid-cols-5 h-16 max-w-xl mx-auto">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            const isReuse = href === '/guna-ulang';
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors',
                  active
                    ? isReuse
                      ? 'text-hp-reuse'
                      : 'text-hp-primary'
                    : 'text-hp-text-muted hover:text-hp-text'
                )}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.5 : 1.9}
                />
                <span className="truncate max-w-full px-1">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
