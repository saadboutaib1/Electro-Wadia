import { memo, useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Lightweight vector illustrations used for demo products (`art:<kind>` URLs)
 * and as a fallback when a product has no photo. Pure SVG: zero network cost.
 */
const PALETTES: Record<string, [string, string, string]> = {
  laptop: ['#e8f0ff', '#cfe0ff', '#2563eb'],
  desktop: ['#eef2f7', '#dbe4ef', '#0b1f3a'],
  gaming: ['#f0e9ff', '#ddd0ff', '#7c3aed'],
  cpu: ['#e7f8ff', '#c9efff', '#0284c7'],
  gpu: ['#eceffd', '#d5dbfb', '#1e293b'],
  motherboard: ['#e8f7ef', '#ccefdc', '#15803d'],
  ram: ['#e9f3ff', '#cfe4ff', '#1d4ed8'],
  ssd: ['#eef1f6', '#d9dfe9', '#0f172a'],
  monitor: ['#e8f4ff', '#d0e8ff', '#0b2a5b'],
  charger: ['#fff2e8', '#ffe0cc', '#c2410c'],
  keyboard: ['#eef2f7', '#dce3ee', '#1e293b'],
  mouse: ['#f1ecff', '#e1d7ff', '#6d28d9'],
  headset: ['#e9f6ff', '#d0ecff', '#0369a1'],
  cable: ['#eef2f7', '#dce3ee', '#334155'],
  router: ['#e9f7f4', '#cdeee6', '#0f766e'],
  camera: ['#edf1f6', '#d7dee9', '#0b1f3a'],
  alarm: ['#fff0ee', '#ffd9d3', '#b91c1c'],
  electric: ['#fff8e6', '#ffedbf', '#b45309'],
}

function Shape({ kind, c }: { kind: string; c: string }) {
  const dark = '#0b1726'
  const screen = '#0f2747'
  const glow = '#00bfff'
  const shapes: Record<string, ReactNode> = {
    laptop: (
      <>
        <rect x="110" y="62" width="180" height="118" rx="10" fill={dark} />
        <rect x="118" y="70" width="164" height="102" rx="5" fill={screen} />
        <path d="M118 150 L200 92 L282 130 V172 H118Z" fill={c} opacity=".55" />
        <circle cx="240" cy="98" r="14" fill={glow} opacity=".7" />
        <path d="M86 184 H314 L300 204 H100Z" fill="#cbd5e1" />
        <rect x="178" y="186" width="44" height="5" rx="2.5" fill="#94a3b8" />
      </>
    ),
    gaming: (
      <>
        <rect x="104" y="58" width="192" height="124" rx="10" fill={dark} />
        <rect x="112" y="66" width="176" height="108" rx="5" fill="#140a2e" />
        <path d="M112 160 L170 110 L210 140 L250 96 L288 128 V174 H112Z" fill={c} opacity=".75" />
        <path d="M80 186 H320 L304 210 H96Z" fill="#1e1b2e" />
        <rect x="104" y="192" width="192" height="4" rx="2" fill={glow} />
        <rect x="104" y="192" width="96" height="4" rx="2" fill="#f0abfc" />
      </>
    ),
    desktop: (
      <>
        <rect x="150" y="48" width="100" height="170" rx="12" fill={dark} />
        <rect x="160" y="60" width="80" height="96" rx="6" fill="#13253f" />
        <circle cx="200" cy="96" r="22" fill="none" stroke={glow} strokeWidth="5" opacity=".8" />
        <circle cx="200" cy="96" r="7" fill={glow} />
        <rect x="166" y="170" width="68" height="6" rx="3" fill="#334155" />
        <rect x="166" y="182" width="68" height="6" rx="3" fill="#334155" />
        <circle cx="200" cy="202" r="5" fill={c} />
      </>
    ),
    cpu: (
      <>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} fill="#94a3b8">
            <rect x={146 + i * 20} y="70" width="6" height="18" rx="2" />
            <rect x={146 + i * 20} y="192" width="6" height="18" rx="2" />
            <rect x="122" y={96 + i * 16} width="18" height="6" rx="2" />
            <rect x="260" y={96 + i * 16} width="18" height="6" rx="2" />
          </g>
        ))}
        <rect x="138" y="86" width="124" height="110" rx="12" fill={dark} />
        <rect x="160" y="106" width="80" height="70" rx="8" fill={c} />
        <rect x="172" y="118" width="56" height="46" rx="5" fill="#e0f2fe" opacity=".25" />
      </>
    ),
    gpu: (
      <>
        <rect x="70" y="92" width="260" height="104" rx="14" fill={dark} />
        <circle cx="140" cy="144" r="38" fill="#1f2a3d" stroke="#334155" strokeWidth="4" />
        <circle cx="260" cy="144" r="38" fill="#1f2a3d" stroke="#334155" strokeWidth="4" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a}>
            <path d="M140 144 L140 114 Q152 124 146 144Z" fill="#475569" transform={`rotate(${a} 140 144)`} />
            <path d="M260 144 L260 114 Q272 124 266 144Z" fill="#475569" transform={`rotate(${a} 260 144)`} />
          </g>
        ))}
        <rect x="70" y="92" width="260" height="8" rx="4" fill={glow} opacity=".8" />
        <rect x="96" y="196" width="120" height="10" rx="2" fill="#d4a017" />
      </>
    ),
    motherboard: (
      <>
        <rect x="100" y="50" width="200" height="190" rx="10" fill="#0f3a2a" />
        <rect x="160" y="80" width="64" height="64" rx="6" fill="#cbd5e1" />
        <rect x="172" y="92" width="40" height="40" rx="4" fill={dark} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={240 + i * 12} y="70" width="6" height="90" rx="2" fill="#94a3b8" />
        ))}
        <rect x="120" y="170" width="160" height="10" rx="2" fill="#1e293b" />
        <rect x="120" y="196" width="160" height="10" rx="2" fill="#1e293b" />
        <path d="M116 70 H150 M116 90 H150 M116 110 H150" stroke={glow} strokeWidth="3" opacity=".6" />
      </>
    ),
    ram: (
      <>
        <rect x="70" y="104" width="260" height="70" rx="6" fill={c} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={84 + i * 30} y="116" width="22" height="34" rx="3" fill={dark} />
        ))}
        {Array.from({ length: 28 }, (_, i) => (
          <rect key={i} x={76 + i * 9} y="176" width="5" height="12" fill="#d4a017" />
        ))}
        <rect x="196" y="174" width="8" height="16" fill="#f1f5f9" />
      </>
    ),
    ssd: (
      <>
        <rect x="80" y="112" width="240" height="64" rx="8" fill={dark} />
        <rect x="110" y="124" width="70" height="40" rx="4" fill="#1e293b" />
        <rect x="192" y="124" width="70" height="40" rx="4" fill="#1e293b" />
        <rect x="120" y="134" width="50" height="6" rx="3" fill={glow} opacity=".7" />
        <rect x="300" y="128" width="14" height="32" fill="#d4a017" />
        <circle cx="94" cy="144" r="6" fill="#94a3b8" />
      </>
    ),
    monitor: (
      <>
        <rect x="84" y="50" width="232" height="146" rx="10" fill={dark} />
        <rect x="92" y="58" width="216" height="126" rx="5" fill={screen} />
        <path d="M92 160 Q160 96 220 132 T308 104 V184 H92Z" fill={c} opacity=".6" />
        <circle cx="130" cy="90" r="12" fill={glow} opacity=".7" />
        <rect x="186" y="196" width="28" height="30" fill="#94a3b8" />
        <rect x="150" y="224" width="100" height="10" rx="5" fill="#64748b" />
      </>
    ),
    charger: (
      <>
        <rect x="150" y="86" width="100" height="70" rx="12" fill={dark} />
        <rect x="166" y="104" width="40" height="6" rx="3" fill="#475569" />
        <circle cx="228" cy="107" r="5" fill="#22c55e" />
        <path
          d="M250 121 C300 121 300 190 250 196 L180 200 C140 202 130 230 110 236"
          fill="none"
          stroke={dark}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="94" y="226" width="26" height="16" rx="4" fill="#334155" />
        <path d="M188 128 l-8 14 h8 l-4 12 12-16 h-8 l4-10Z" fill={c} />
      </>
    ),
    keyboard: (
      <>
        <rect x="60" y="104" width="280" height="96" rx="12" fill={dark} />
        {Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 12 }, (_, i) => (
            <rect
              key={`${r}-${i}`}
              x={72 + i * 21.5}
              y={116 + r * 19}
              width="17"
              height="14"
              rx="3"
              fill={r === 3 && i > 3 && i < 8 ? '#334155' : '#1f2b3d'}
            />
          )),
        )}
        <rect x="158" y="173" width="84" height="14" rx="3" fill="#334155" />
        <rect x="60" y="196" width="280" height="4" rx="2" fill={glow} opacity=".6" />
      </>
    ),
    mouse: (
      <>
        <path
          d="M200 60 C250 60 266 110 266 160 C266 210 240 236 200 236 C160 236 134 210 134 160 C134 110 150 60 200 60Z"
          fill={dark}
        />
        <path d="M200 60 V128" stroke="#334155" strokeWidth="3" />
        <rect x="194" y="86" width="12" height="26" rx="6" fill={c} />
        <path d="M150 190 Q200 214 250 190" stroke={glow} strokeWidth="4" fill="none" opacity=".8" />
      </>
    ),
    headset: (
      <>
        <path
          d="M120 170 V140 A80 80 0 0 1 280 140 V170"
          fill="none"
          stroke={dark}
          strokeWidth="14"
          strokeLinecap="round"
        />
        <rect x="96" y="150" width="50" height="80" rx="18" fill={dark} />
        <rect x="254" y="150" width="50" height="80" rx="18" fill={dark} />
        <rect x="106" y="166" width="30" height="48" rx="12" fill={c} opacity=".8" />
        <rect x="264" y="166" width="30" height="48" rx="12" fill={c} opacity=".8" />
        <path d="M120 222 Q130 250 170 252" stroke={dark} strokeWidth="5" fill="none" strokeLinecap="round" />
      </>
    ),
    cable: (
      <>
        <rect x="140" y="104" width="120" height="70" rx="14" fill="#cbd5e1" />
        <rect x="156" y="122" width="22" height="12" rx="2" fill={dark} />
        <rect x="186" y="122" width="22" height="12" rx="2" fill={dark} />
        <rect x="216" y="122" width="28" height="12" rx="3" fill={dark} />
        <rect x="160" y="146" width="80" height="10" rx="5" fill="#94a3b8" />
        <path
          d="M140 140 C100 140 100 210 70 214"
          stroke={dark}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        <rect x="52" y="204" width="24" height="20" rx="4" fill="#334155" />
      </>
    ),
    router: (
      <>
        <rect x="90" y="140" width="220" height="60" rx="14" fill={dark} />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={124 + i * 22} cy="170" r="4" fill={i < 3 ? '#22c55e' : glow} />
        ))}
        <rect x="118" y="70" width="8" height="74" rx="4" fill={dark} />
        <rect x="274" y="70" width="8" height="74" rx="4" fill={dark} />
        <path
          d="M200 112 a28 28 0 0 1 28 -10 M200 112 a28 28 0 0 0 -28 -10"
          stroke={c}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M200 96 a50 50 0 0 1 46 -14 M200 96 a50 50 0 0 0 -46 -14"
          stroke={c}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          opacity=".6"
        />
      </>
    ),
    camera: (
      <>
        <rect x="218" y="58" width="22" height="50" rx="4" fill="#94a3b8" />
        <rect x="192" y="48" width="74" height="14" rx="4" fill="#64748b" />
        <path
          d="M110 104 H270 A26 26 0 0 1 270 156 H110 A12 12 0 0 1 98 144 V116 A12 12 0 0 1 110 104Z"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="3"
        />
        <rect x="248" y="110" width="40" height="40" rx="20" fill={dark} />
        <circle cx="268" cy="130" r="12" fill="#1e3a5f" />
        <circle cx="268" cy="130" r="5" fill={glow} />
        <circle cx="126" cy="118" r="4" fill="#ef4444" />
      </>
    ),
    alarm: (
      <>
        <path d="M150 190 V140 A50 50 0 0 1 250 140 V190Z" fill={c} />
        <path
          d="M168 150 A32 32 0 0 1 200 118"
          stroke="#ffffff"
          strokeWidth="6"
          fill="none"
          opacity=".6"
          strokeLinecap="round"
        />
        <rect x="132" y="188" width="136" height="24" rx="8" fill={dark} />
        <path
          d="M110 110 L128 122 M290 110 L272 122 M200 60 V82 M140 72 L152 92 M260 72 L248 92"
          stroke={c}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
    electric: (
      <>
        <rect
          x="70"
          y="128"
          width="260"
          height="56"
          rx="16"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="3"
        />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <circle cx={112 + i * 46} cy="156" r="16" fill="#e2e8f0" />
            <circle cx={106 + i * 46} cy="156" r="3" fill={dark} />
            <circle cx={118 + i * 46} cy="156" r="3" fill={dark} />
          </g>
        ))}
        <rect x="290" y="146" width="24" height="20" rx="4" fill="#ef4444" />
        <path
          d="M70 156 C40 156 40 220 90 224"
          stroke={dark}
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M200 70 l-16 30 h16 l-8 26 26-34 h-16 l8-22Z" fill={c} />
      </>
    ),
  }
  return <>{shapes[kind] ?? shapes.laptop}</>
}

export const ProductArt = memo(function ProductArt({
  src,
  className,
  label,
}: {
  src: string
  className?: string
  label?: string
}) {
  const id = useId()
  const [kindPart, query] = src.replace(/^art:/, '').split('?')
  const kind = kindPart && PALETTES[kindPart] ? kindPart : 'laptop'
  const [bg1, bg2, accent] = PALETTES[kind] as [string, string, string]
  const variant = query?.includes('v=2')
  return (
    <svg
      viewBox="0 0 400 300"
      role="img"
      aria-label={label}
      className={cn('h-full w-full', className)}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id={`${id}-bg`} cx={variant ? '30%' : '70%'} cy="20%" r="90%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".5" stopColor={bg1} />
          <stop offset="1" stopColor={bg2} />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      <ellipse cx="200" cy="252" rx="130" ry="12" fill="#0b1726" opacity=".08" />
      <g transform={variant ? 'translate(200 150) scale(1.12) rotate(-6) translate(-200 -150)' : undefined}>
        <Shape kind={kind} c={accent} />
      </g>
    </svg>
  )
})
