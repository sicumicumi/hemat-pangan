'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Check } from 'lucide-react';
import { cn } from '@/lib/format';

export function ResetDemoButton({
  className,
  variant = 'outline',
}: {
  className?: string;
  variant?: 'outline' | 'subtle';
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleReset() {
    if (!window.confirm('Reset seluruh data ke data demo awal? Perubahan yang sudah dicatat akan diganti.')) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        setDone(true);
        router.refresh();
        setTimeout(() => setDone(false), 2500);
      } else {
        alert('Gagal mereset data demo.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleReset}
      disabled={loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-60',
        variant === 'outline'
          ? 'px-3 py-2 border border-hp-border bg-hp-surface text-hp-text-secondary hover:bg-hp-surface-muted hover:text-hp-text'
          : 'px-2.5 py-1.5 text-hp-text-muted hover:text-hp-text hover:bg-hp-surface-muted',
        className
      )}
    >
      {done ? (
        <>
          <Check className="w-3.5 h-3.5 text-hp-primary" />
          Data demo direset
        </>
      ) : (
        <>
          <RotateCcw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          {loading ? 'Mereset...' : 'Reset data demo'}
        </>
      )}
    </button>
  );
}
