import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import { cn } from '@/lib/format';
import type { SafetyLevel, UrgencyStatus } from '@/lib/fuzzy';

export function UrgencyBadge({
  status,
  className,
}: {
  status: UrgencyStatus;
  className?: string;
}) {
  const styles: Record<
    UrgencyStatus,
    { label: string; classes: string; Icon: typeof CheckCircle2 }
  > = {
    aman: {
      label: 'Aman',
      classes: 'bg-hp-safe-bg text-hp-safe border-hp-safe-border',
      Icon: CheckCircle2,
    },
    segera: {
      label: 'Segera',
      classes: 'bg-hp-warning-bg text-hp-warning-text border-hp-warning-border',
      Icon: Clock,
    },
    kritis: {
      label: 'Kritis',
      classes: 'bg-hp-critical-bg text-hp-critical border-hp-critical-border',
      Icon: AlertCircle,
    },
    kedaluwarsa: {
      label: 'Kedaluwarsa',
      classes: 'bg-hp-expired-bg text-hp-expired border-hp-expired-border',
      Icon: AlertTriangle,
    },
  };

  const { label, classes, Icon } = styles[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border',
        classes,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
      <span>{label}</span>
    </span>
  );
}

export function SafetyBadge({
  level,
  label,
  className,
}: {
  level: SafetyLevel;
  label?: string;
  className?: string;
}) {
  const map: Record<
    SafetyLevel,
    { defaultLabel: string; classes: string; Icon: typeof ShieldCheck }
  > = {
    hijau: {
      defaultLabel: 'Boleh diolah ulang (sesuai panduan)',
      classes: 'bg-hp-safe-bg text-hp-safe border-hp-safe-border',
      Icon: ShieldCheck,
    },
    kuning: {
      defaultLabel: 'Hanya non-konsumsi (kompos/tanaman)',
      classes: 'bg-hp-warning-bg text-hp-warning-text border-hp-warning-border',
      Icon: ShieldAlert,
    },
    merah: {
      defaultLabel: 'Jangan dikonsumsi/diolah ulang, buang sesuai prosedur',
      classes: 'bg-hp-expired-bg text-hp-expired border-hp-expired-border',
      Icon: ShieldX,
    },
  };

  const { defaultLabel, classes, Icon } = map[level];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border leading-snug',
        classes,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
      <span>{label ?? defaultLabel}</span>
    </span>
  );
}
