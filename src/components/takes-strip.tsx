import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { badgeVariants } from '@/components/ui/badge'
import { useObjectUrl } from '@/hooks/use-object-url'
import type { ShotMeta } from '@/lib/history'
import { cn } from '@/lib/utils'

function Thumb({ shot }: { shot: ShotMeta }) {
  const url = useObjectUrl(shot.thumb)
  if (!url) return null
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      className="size-full object-cover"
    />
  )
}

function when(ts: number) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function clockOf(ts: number) {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function TakesStrip({
  shots,
  activeId,
  busy,
  onSelect,
  onDelete,
  onClear,
}: {
  shots: ShotMeta[]
  activeId: string | null
  busy: boolean
  onSelect: (shot: ShotMeta) => void
  onDelete: (shot: ShotMeta) => void
  onClear: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  if (shots.length === 0) return null

  return (
    <section
      aria-label="Your takes"
      className="mt-6 shrink-0 border-t border-line pt-3 lg:mt-3"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:flex-nowrap">
        <div className="flex shrink-0 items-baseline gap-2.5 lg:flex-col lg:items-start lg:gap-0.5">
          <h2 className="font-hand text-[24px] leading-none text-ink">
            your takes
          </h2>
          <span className="label-chip text-ink-muted">
            {shots.length} saved here
          </span>
        </div>

        <ul className="scroll-fade-x order-3 -mx-1 flex w-full min-w-0 gap-2 overflow-x-auto px-1 py-1 lg:order-none lg:w-auto lg:flex-1">
          {shots.map((shot) => {
            const active = shot.id === activeId
            return (
              <li key={shot.id} className="group/take relative shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSelect(shot)}
                  aria-current={active}
                  title={`${shot.lookName} · ${when(shot.createdAt)}`}
                  className={cn(
                    'block w-[58px] overflow-hidden rounded-lg border p-1 text-left',
                    'transition-[border-color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
                    'hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60',
                    active ? 'border-ink bg-cream' : 'border-line hover:bg-cream/60',
                  )}
                >
                  <span
                    className="block overflow-hidden rounded-[6px] bg-cream"
                    style={{ aspectRatio: '2 / 3' }}
                  >
                    <Thumb shot={shot} />
                  </span>
                  <span className="mt-1 block truncate font-display text-[11.5px] leading-none">
                    {shot.lookName}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] leading-none text-ink-muted">
                    {clockOf(shot.createdAt)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(shot)}
                  aria-label={`Delete the ${shot.lookName} take from ${when(shot.createdAt)}`}
                  className={cn(
                    'absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full',
                    'bg-paper/85 text-ink opacity-0 shadow-sm backdrop-blur-md',
                    'transition-opacity duration-[var(--dur-fast)]',
                    'group-hover/take:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
                    'tap-grow-box',
                  )}
                >
                  <X className="size-2.5 [stroke-width:2.5]" />
                </button>
              </li>
            )
          })}
        </ul>

        <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
          {confirming ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false)
                  if (timer.current) clearTimeout(timer.current)
                  onClear()
                }}
                className={cn(
                  badgeVariants({ variant: 'outline' }),
                  'border-[color-mix(in_srgb,var(--danger)_40%,transparent)] text-danger hover:bg-[color-mix(in_srgb,var(--danger)_8%,transparent)]',
                )}
              >
                delete all
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false)
                  if (timer.current) clearTimeout(timer.current)
                }}
                className={cn(badgeVariants({ variant: 'secondary' }))}
              >
                keep
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirming(true)
                timer.current = setTimeout(() => setConfirming(false), 4000)
              }}
              className="tap-grow relative rounded-full px-2 py-1 text-[12.5px] text-ink-muted transition-colors hover:bg-cream hover:text-ink"
            >
              Clear all
            </button>
          )}
        </div>
      </div>
    </section>
  )
}