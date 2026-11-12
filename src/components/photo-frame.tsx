import { useRef, type CSSProperties } from 'react'
import { Upload, X } from 'lucide-react'
import { CompareSlider } from '@/components/compare-slider'
import { badgeVariants } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type FramePhase = 'empty' | 'ready' | 'generating' | 'done'

const chip = cn(
  badgeVariants({ variant: 'glass' }),
  'pointer-events-auto transition-[transform,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-snap)] hover:-translate-y-0.5 hover:shadow-lift',
  'relative',
)

function clock(seconds: number) {
  const s = Math.floor(seconds)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function PhotoFrame({
  ratio,
  phase,
  sourceUrl,
  resultUrl,
  resultKey,
  elapsed,
  stageLabel,
  dropActive,
  busy,
  onFile,
  onSample,
  onClear,
}: {
  /** Width ÷ height of the picture shown, so a finished take is never cropped. */
  ratio: number
  phase: FramePhase
  sourceUrl: string | null
  resultUrl: string | null
  resultKey: string
  elapsed: number
  stageLabel: string
  dropActive: boolean
  busy: boolean
  onFile: (file: File) => void
  onSample: () => void
  onClear: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const pick = () => input.current?.click()

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        aria-label="Choose a photo of yourself"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onFile(file)
        }}
      />

      <div className="frame-box">
        <div
          style={{ '--ratio': ratio } as CSSProperties}
          className={cn(
            'frame-card relative w-full overflow-hidden rounded-xl bg-cream shadow-paper',
            'transition-[transform,box-shadow] duration-[var(--dur)] ease-[var(--ease-gentle)]',
            dropActive &&
              'scale-[1.01] ring-2 ring-blue-ink ring-offset-4 ring-offset-paper',
          )}
        >
          {phase === 'empty' && (
            <>
              <button
                type="button"
                onClick={pick}
                disabled={busy}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-3 rounded-[14px] border-2 border-dashed border-line-strong"
                />
                <Upload className="size-7 text-ink-muted [stroke-width:1.75]" />
                <span className="font-hand text-[30px] leading-none text-ink">
                  drop a photo here
                </span>
                <span className="text-[12.5px] text-ink-muted">
                  or click to browse · paste with ⌘V
                </span>
              </button>
              <button
                type="button"
                onClick={onSample}
                disabled={busy}
                className={cn(chip, 'tap-grow absolute bottom-5 left-1/2 -translate-x-1/2')}
              >
                try a sample photo →
              </button>
            </>
          )}

          {phase !== 'empty' && (
            <div className="frame-picture absolute inset-0 overflow-hidden rounded-xl">
              {(phase === 'ready' || phase === 'generating') && sourceUrl && (
                <img
                  src={sourceUrl}
                  alt="Your original photo"
                  draggable={false}
                  className={cn(
                    'absolute inset-0 size-full object-cover object-[50%_35%] transition-[filter,transform] duration-[var(--dur-slow)] ease-[var(--ease-gentle)]',
                    phase === 'generating' && 'scale-[1.03] blur-[6px] saturate-0',
                  )}
                />
              )}

              {phase === 'ready' && (
                <>
                  <button
                    type="button"
                    onClick={onClear}
                    aria-label="Remove photo"
                    className={cn(chip, 'tap-grow-box absolute top-3 right-3 size-9 justify-center p-0')}
                  >
                    <X className="size-3.5" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 flex justify-center p-3">
                    <button type="button" onClick={pick} className={cn(chip, 'tap-grow')}>
                      change photo
                    </button>
                  </div>
                </>
              )}

              {phase === 'generating' && (
                <div className="absolute inset-0 overflow-hidden bg-night/55">
                  <div
                    aria-hidden="true"
                    className="shimmer-sweep absolute inset-y-0 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-white/22 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="scan-travel absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#dcefff] to-transparent shadow-[0_0_20px_5px_rgba(31,138,214,0.55)]"
                  />
                  <div
                    role="status"
                    aria-live="polite"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-paper"
                  >
                    <span className="font-hand text-[34px] leading-none">
                      developing…
                    </span>
                    <span className="label-chip text-[13px] text-paper/85">
                      {clock(elapsed)}
                    </span>
                    <span className="text-[12.5px] text-paper/70">{stageLabel}</span>
                  </div>
                </div>
              )}

              {phase === 'done' && sourceUrl && resultUrl && (
                <>
                  <CompareSlider
                    before={sourceUrl}
                    after={resultUrl}
                    developKey={resultKey}
                  />
                  <span
                    className={cn(
                      badgeVariants({ variant: 'glass' }),
                      'pointer-events-none absolute top-3 left-3',
                    )}
                  >
                    before
                  </span>
                  <span
                    className={cn(
                      badgeVariants({ variant: 'glass' }),
                      'pointer-events-none absolute top-3 right-3',
                    )}
                  >
                    after
                  </span>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3">
                    <button
                      type="button"
                      onClick={pick}
                      className={cn(chip, 'tap-grow pointer-events-auto')}
                    >
                      change photo
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}