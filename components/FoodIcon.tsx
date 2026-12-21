import { cn } from '@/lib/format';
import type { FoodCategory } from '@/lib/fuzzy';

interface FoodIconProps {
  name: string;
  category: FoodCategory;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function FoodIcon({ name, category, size = 'md', className }: FoodIconProps) {
  const n = name.toLowerCase();
  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl text-lg'
      : size === 'lg'
        ? 'w-16 h-16 rounded-2xl text-3xl'
        : 'w-12 h-12 rounded-2xl text-2xl';

  // Pilih latar lembut dan emoji flat sesuai nama/kategori (konsisten & ringan)
  let bg = 'bg-hp-primary-light';
  let glyph = '🥗';

  if (n.includes('susu') || n.includes('milk')) {
    bg = 'bg-sky-50';
    glyph = '🥛';
  } else if (n.includes('yoghurt') || n.includes('yogurt')) {
    bg = 'bg-orange-50';
    glyph = '🥣';
  } else if (n.includes('telur')) {
    bg = 'bg-amber-50';
    glyph = '🥚';
  } else if (n.includes('roti') || n.includes('bread') || category === 'roti_bakery') {
    bg = 'bg-amber-50';
    glyph = '🍞';
  } else if (n.includes('pisang')) {
    bg = 'bg-yellow-50';
    glyph = '🍌';
  } else if (n.includes('bayam') || n.includes('sayur') || n.includes('kangkung')) {
    bg = 'bg-emerald-50';
    glyph = '🥬';
  } else if (n.includes('beri') || n.includes('berry')) {
    bg = 'bg-indigo-50';
    glyph = '🫐';
  } else if (n.includes('tomat')) {
    bg = 'bg-rose-50';
    glyph = '🍅';
  } else if (n.includes('wortel')) {
    bg = 'bg-orange-50';
    glyph = '🥕';
  } else if (n.includes('ayam')) {
    bg = 'bg-rose-50';
    glyph = '🍗';
  } else if (n.includes('ikan') || n.includes('dori') || n.includes('udang')) {
    bg = 'bg-cyan-50';
    glyph = '🐟';
  } else if (n.includes('kopi')) {
    bg = 'bg-stone-100';
    glyph = '☕';
  } else if (n.includes('tepung') || category === 'bahan_kering') {
    bg = 'bg-amber-50/80';
    glyph = '🌾';
  } else if (category === 'daging_seafood') {
    bg = 'bg-rose-50';
    glyph = '🥩';
  } else if (category === 'susu_telur') {
    bg = 'bg-sky-50';
    glyph = '🥛';
  } else if (category === 'minuman') {
    bg = 'bg-teal-50';
    glyph = '🥤';
  } else if (category === 'olahan') {
    bg = 'bg-orange-50';
    glyph = '🍱';
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center shrink-0 select-none border border-black/[0.04]',
        sizeClass,
        bg,
        className
      )}
      aria-hidden="true"
    >
      <span className="leading-none">{glyph}</span>
    </div>
  );
}
