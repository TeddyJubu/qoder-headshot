import { useRef } from 'react'
import { Check } from 'lucide-react'
import { LOOKS, type Look } from '@/lib/looks'
import { cn } from '@/lib/utils'

function mix(a: string, b: string, t: number): string {
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  const [r1, g1, b1] = parse(a)
  const [r2, g2, b2] = parse(b)
  const to = (n: number) =>
    Math.round(n)
      .toString(16)
      .padStart(2, '0')
  return `#${to(r1 + (r2 - r1) * t)}${to(g1 + (g2 - g1) * t)}${to(b1 + (b2 - b1) * t)}`
}

/** A tiny lighting diagram: the same silhouette, lit the way the look lights it. */
function LookSwatch({ look }: { look: Look }) {
  const { from, to, subject, light, key, scene, mono } = look.swatch
  const id = look.id
  const keyX = key === 'left' ? '24%' : key === 'right' ? '76%' : '50%'
  const lit = mix(subject, light, 0.42)
  const shade = mix(subject, '#000000', 0.4)
  const gradFrom = key === 'right' ? lit : shade
  const gradTo = key === 'right' ? shade : lit
  const rimSweep = key === 'right' ? 0 : 1

  return (
    <svg
      viewBox="0 0 100 125"
      className={cn('size-full', mono && 'grayscale')}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`${id}-key`} cx={keyX} cy="24%" r="78%">
          <stop offset="0" stopColor={light} stopOpacity="0.5" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sub`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor={gradFrom} />
          <stop offset="0.5" stopColor={subject} />
          <stop offset="1" stopColor={gradTo} />
        </linearGradient>
        <radialGradient id={`${id}-pool`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={light} stopOpacity="0.22" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <rect width="100" height="125" fill={`url(#${id}-bg)`} />

      {scene === 'foliage' && (
        <g fill={light} opacity="0.45" filter={`url(#${id}-soft)`}>
          <circle cx="18" cy="26" r="11" />
          <circle cx="76" cy="18" r="8" />
          <circle cx="88" cy="52" r="13" />
          <circle cx="10" cy="66" r="9" />
          <circle cx="52" cy="12" r="6" />
        </g>
      )}
      {scene === 'pool' && (
        <ellipse cx="50" cy="98" rx="48" ry="34" fill={`url(#${id}-pool)`} />
      )}

      <rect width="100" height="125" fill={`url(#${id}-key)`} />

      <g
        className="transition-transform duration-[var(--dur)] ease-[var(--ease-snap)] group-hover/tile:scale-[1.06] group-focus-visible/tile:scale-[1.06]"
        style={{ transformBox: 'view-box', transformOrigin: '50% 64%' }}
      >
        <path
          d="M6 125 C8 100 26 91 50 91 C74 91 92 100 94 125 Z"
          fill={`url(#${id}-sub)`}
        />
        <rect x="43" y="68" width="14" height="26" fill={mix(subject, '#000000', 0.22)} />
        <ellipse cx="50" cy="51" rx="17.5" ry="21.5" fill={`url(#${id}-sub)`} />
        {key !== 'front' && (
          <g
            fill="none"
            stroke={light}
            strokeOpacity="0.75"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path
              d={`M50 29.5 A17.5 21.5 0 0 ${rimSweep} 50 72.5`}
              transform={key === 'right' ? undefined : 'translate(0.6 0)'}
            />
            <path
              d={
                key === 'right'
                  ? 'M6 125 C8 100 26 91 50 91'
                  : 'M94 125 C92 100 74 91 50 91'
              }
              strokeOpacity="0.45"
            />
          </g>
        )}
      </g>
    </svg>
  )
}

export function PresetPicker({
  value,
  onChange,
  disabled,
}: {
  value: Look['id']
  onChange: (id: Look['id']) => void
  disabled?: boolean
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (from: number, delta: number) => {
    const next = (from + delta + LOOKS.length) % LOOKS.length
    onChange(LOOKS[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Pick a look"
      className={cn(
        'scroll-fade-x -mx-1 flex gap-2 overflow-x-auto px-1 pt-1.5 pb-1',
        'lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-2.5 lg:overflow-visible lg:px-0 lg:pb-0',
      )}
    >
      {LOOKS.map((look, i) => {
        const selected = look.id === value
        return (
          <button
            key={look.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(look.id)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault()
                move(i, 1)
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault()
                move(i, -1)
              } else if (e.key === 'Home') {
                e.preventDefault()
                move(i, -i)
              } else if (e.key === 'End') {
                e.preventDefault()
                move(i, LOOKS.length - 1 - i)
              }
            }}
            style={{ animationDelay: `${140 + i * 60}ms` }}
            className={cn(
              'group/tile rise relative flex w-[176px] shrink-0 items-center gap-2.5 rounded-lg border p-1.5 text-left',
              'transition-[background-color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
              'disabled:pointer-events-none disabled:opacity-60 lg:w-auto',
              selected
                ? 'border-ink bg-cream'
                : 'border-line hover:border-line-strong hover:bg-cream/60',
            )}
          >
            <span
              className="relative block w-[42px] shrink-0 overflow-hidden rounded-[7px]"
              style={{ aspectRatio: '4 / 5' }}
            >
              <LookSwatch look={look} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate font-display text-[16px] leading-none">
                  {look.name}
                </span>
                {selected && (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-ink [stroke-width:2.5] lg:hidden"
                  />
                )}
              </span>
              <span className="mt-1 line-clamp-2 block text-[11.5px] leading-[1.35] text-ink-muted">
                {look.line}
              </span>
            </span>
            {selected && (
              <span className="badge-pop absolute -top-1.5 -right-1.5 hidden size-[18px] place-items-center rounded-full bg-ink text-paper ring-2 ring-paper lg:grid">
                <Check className="size-2.5 [stroke-width:3]" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}