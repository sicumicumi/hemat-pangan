'use client';

export function GroceryBagIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 150 130"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Lingkaran latar lembut */}
      <circle cx="88" cy="70" r="46" fill="#CDE7CE" />
      {/* Wortel */}
      <g transform="rotate(28 106 42)">
        <path d="M101 26 L106 16 L111 26 Z" fill="#2E7D32" />
        <path d="M98 26 Q106 23 114 26 L109 64 Q106 68 103 64 Z" fill="#EF6C00" />
        <path d="M101 34 H108 M102 44 H110 M103 53 H108" stroke="#FFB74D" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      {/* Brokoli */}
      <g>
        <rect x="81" y="42" width="10" height="22" rx="4" fill="#81C784" />
        <circle cx="79" cy="36" r="9" fill="#2E7D32" />
        <circle cx="92" cy="36" r="9" fill="#388E3C" />
        <circle cx="86" cy="29" r="10" fill="#43A047" />
      </g>
      {/* Roti / Batang kuning */}
      <g transform="rotate(-22 65 44)">
        <rect x="57" y="25" width="16" height="40" rx="8" fill="#FBC02D" />
        <path d="M61 36 H69 M61 45 H69" stroke="#FFF59D" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* Kantong belanja kraft */}
      <rect x="44" y="54" width="84" height="68" rx="14" fill="#D5B285" />
      <rect x="44" y="54" width="84" height="14" rx="7" fill="#C49E6E" />
      {/* Emblem daun di kantong */}
      <circle cx="86" cy="89" r="16" fill="#F2EAD3" />
      <path
        d="M80 96 C80 84 89 80 94 80 C94 89 88 97 80 96 Z"
        fill="#2E7D32"
      />
      <path
        d="M80 96 C83 91 87 87 91 84"
        stroke="#E8F5E9"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Daun melayang */}
      <g transform="rotate(-18 134 95)">
        <path
          d="M126 102 C128 88 138 82 146 84 C144 96 136 104 126 102 Z"
          fill="#43A047"
        />
        <path
          d="M127 101 L142 87"
          stroke="#A5D6A7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
