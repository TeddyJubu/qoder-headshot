import { useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * The wipe is driven by a real range input stretched over the frame, so
 * pointer, touch and arrow keys all move the same value.
 */
export function CompareSlider({
  before,
  after,
  developKey,
}: {
  before: string
  after: string
  developKey: string
}) {
  const [position, setPosition] = useState(50)

  return (
    <div className="group/cmp relative size-full">
      <img
        src={before}
        alt="Your original photo"
        draggable={false}
        className="absolute inset-0 size-full object-cover object-[50%_35%]"
      />

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 0 0 ${position}%)` }}
      >
        <img
          key={developKey}
          src={after}
          alt="Your finished headshot"
          draggable={false}
          className="develop absolute inset-0 size-full object-cover object-[50%_35%]"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-paper/90 shadow-[0_0_12px_rgba(11,11,10,0.45)]"
        style={{ left: `${position}%` }}
      />

      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center',
          'rounded-full bg-paper text-ink shadow-[0_6px_18px_-6px_rgba(11,11,10,0.6)]',
          'transition-shadow duration-[var(--dur-fast)]',
          'group-has-[input:focus-visible]/cmp:ring-2 group-has-[input:focus-visible]/cmp:ring-blue-ink group-has-[input:focus-visible]/cmp:ring-offset-2',
        )}
        style={{ left: `clamp(1.75rem, ${position}%, calc(100% - 1.75rem))` }}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 8l-4 4 4 4M14 8l4 4-4 4" />
        </svg>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label="Drag to compare before and after"
        aria-valuetext={`${Math.round(position)} percent original photo`}
        className={cn(
          'absolute inset-0 size-full cursor-ew-resize appearance-none bg-transparent opacity-0 touch-pan-y',
          '[&::-webkit-slider-runnable-track]:h-full',
          '[&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:appearance-none',
          '[&::-moz-range-track]:h-full [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-0 [&::-moz-range-thumb]:border-0',
        )}
      />
    </div>
  )
}