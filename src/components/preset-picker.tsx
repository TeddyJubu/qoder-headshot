import { useRef, useState } from 'react'
import { Check, Maximize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTitle } from '@/components/ui/dialog'
import { LOOKS, type Look } from '@/lib/looks'
import { cn } from '@/lib/utils'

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
  const [preview, setPreview] = useState<Look | null>(null)

  const move = (from: number, delta: number) => {
    const next = (from + delta + LOOKS.length) % LOOKS.length
    onChange(LOOKS[next].id)
    refs.current[next]?.focus()
  }

  return (
    <>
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
            <div
              key={look.id}
              className="group/tile rise relative w-[176px] shrink-0 lg:w-auto"
              style={{ animationDelay: `${140 + i * 60}ms` }}
            >
              <button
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
                className={cn(
                  'relative flex w-full items-center gap-2.5 rounded-lg border p-1.5 text-left',
                  'transition-[background-color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
                  'disabled:pointer-events-none disabled:opacity-60',
                  selected
                    ? 'border-ink bg-cream'
                    : 'border-line hover:border-line-strong hover:bg-cream/60',
                )}
              >
                <span
                  className="relative block w-12 shrink-0 overflow-hidden rounded-[7px]"
                  style={{ aspectRatio: '4 / 5' }}
                >
                  <img
                    src={`/looks/look-${look.id}.webp`}
                    alt=""
                    width={480}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-[var(--dur)] ease-[var(--ease-snap)] group-hover/tile:scale-[1.06]"
                  />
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
              <button
                type="button"
                onClick={() => setPreview(look)}
                aria-label={`See the ${look.name} example full size`}
                title="See the example full size"
                className={cn(
                  'tap-grow-box absolute bottom-2.5 left-2.5 grid size-6 place-items-center rounded-full',
                  'bg-paper/85 text-ink shadow-sm backdrop-blur-sm',
                  'opacity-0 transition-opacity duration-[var(--dur-fast)]',
                  'group-hover/tile:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
                )}
              >
                <Maximize2 className="size-3 [stroke-width:2]" />
              </button>
            </div>
          )
        })}
      </div>

      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null)
        }}
        aria-label={preview ? `${preview.name} look example` : 'Look example'}
        className="w-[min(24rem,calc(100vw-2rem))]"
      >
        {preview && (
          <div className="p-4">
            <img
              src={`/looks/look-${preview.id}.webp`}
              alt={`The ${preview.name} look applied to a real photo`}
              width={480}
              height={600}
              className="w-full rounded-lg"
            />
            <DialogTitle className="mt-4">{preview.name}</DialogTitle>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
              {preview.line} Every example is made from the same source photo,
              so only the light, backdrop and wardrobe change.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Button
                data-autofocus
                onClick={() => {
                  onChange(preview.id)
                  setPreview(null)
                }}
              >
                Use this look <span data-arrow="right">→</span>
              </Button>
              <Button variant="ghost" onClick={() => setPreview(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}