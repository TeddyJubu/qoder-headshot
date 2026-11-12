import { useId, useRef, useState } from 'react'
import { ChevronDown, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  ASPECT_OPTIONS,
  BACKDROP_OPTIONS,
  FRAMING_OPTIONS,
  buildPrompt,
  retouchBand,
  type Settings,
} from '@/lib/prompt'
import { cn } from '@/lib/utils'

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const labelId = useId()

  const move = (from: number, delta: number) => {
    const next = (from + delta + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div className="space-y-1.5">
      <Label id={labelId} className="text-[12.5px]">
        {label}
      </Label>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex flex-wrap gap-1.5"
      >
        {options.map((option, i) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault()
                  move(i, 1)
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  move(i, -1)
                }
              }}
              className={cn(
                'min-h-8 rounded-full border px-3 py-1 text-[12px]',
                'transition-[background-color,border-color] duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
                'disabled:pointer-events-none disabled:opacity-50',
                selected
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line-strong text-ink hover:bg-cream',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-[12.5px]">
          {label}
        </Label>
        <p className="text-[11px] leading-snug text-ink-muted">{hint}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
      />
    </div>
  )
}

export function Darkroom({
  settings,
  onChange,
  disabled,
}: {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  disabled?: boolean
}) {
  const [showPrompt, setShowPrompt] = useState(false)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const noteId = useId()
  const backdropId = useId()
  const retouchId = useId()
  const band = retouchBand(settings.retouch)
  const prompt = buildPrompt(settings)

  return (
    <div className="border-t border-line pt-2">
      <div className="flex flex-wrap items-center gap-x-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="-ml-1 flex items-baseline gap-2 rounded-full px-1 py-1 transition-colors duration-[var(--dur-fast)] hover:bg-cream"
        >
          <span className="font-display text-[15px]">Fine-tune</span>
          <span className="label-chip text-ink-muted">optional</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-3.5 self-center text-ink-muted transition-transform duration-[var(--dur-fast)]',
              open && 'rotate-180',
            )}
          />
        </button>
        <button
          type="button"
          onClick={() => setShowPrompt(true)}
          className="tap-grow relative ml-auto rounded-full text-[12.5px] text-blue-ink underline-offset-4 hover:underline"
        >
          Read the direction →
        </button>
      </div>

      {/* Always shown: the shape matters for every take, unlike the extras below. */}
      <div className="mt-1.5">
        <ChoiceGroup
          label="Aspect ratio"
          options={ASPECT_OPTIONS}
          value={settings.aspect}
          onChange={(aspect) => onChange({ aspect })}
          disabled={disabled}
        />
      </div>

      <div
        id={panelId}
        hidden={!open}
        className="mt-2 grid gap-x-5 gap-y-1.5 sm:grid-cols-2"
      >
        <ChoiceGroup
          label="Framing"
          options={FRAMING_OPTIONS}
          value={settings.framing}
          onChange={(framing) => onChange({ framing })}
          disabled={disabled}
        />

        <div className="space-y-1.5">
          <Label htmlFor={backdropId} className="text-[12.5px]">
            Backdrop
          </Label>
          <Select
            id={backdropId}
            value={settings.backdrop}
            disabled={disabled}
            onChange={(e) => {
              const next = BACKDROP_OPTIONS.find(
                (o) => o.value === e.target.value,
              )
              if (next) onChange({ backdrop: next.value })
            }}
          >
            {BACKDROP_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <Label id={retouchId} className="text-[12.5px]">
              Retouch
            </Label>
            <span className="label-chip text-ink-muted">{band.label}</span>
          </div>
          <Slider
            min={0}
            max={100}
            step={5}
            value={[settings.retouch]}
            onValueChange={(values) =>
              onChange({ retouch: values[0] ?? settings.retouch })
            }
            disabled={disabled}
            aria-labelledby={retouchId}
            className="py-2"
          />
          <p className="text-[11px] leading-snug text-ink-muted">
            Skin stays photographic. Your face is never reshaped.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={noteId} className="text-[12.5px]">
            Anything else?
          </Label>
          <textarea
            id={noteId}
            rows={2}
            maxLength={400}
            disabled={disabled}
            value={settings.note}
            onChange={(e) => onChange({ note: e.target.value })}
            placeholder="Keep my earrings. Slightly warmer, please."
            className={cn(
              'w-full resize-none rounded-md border border-line-strong bg-paper px-3.5 py-1.5',
              'text-[13px] leading-relaxed text-ink placeholder:text-ink-muted',
              'transition-colors duration-[var(--dur-fast)] hover:border-ink/40',
            )}
          />
        </div>

        <Toggle
          label="Keep my outfit"
          hint="Keep the clothes from your photo."
          checked={settings.keepOutfit}
          onChange={(keepOutfit) => onChange({ keepOutfit })}
          disabled={disabled}
        />
        <Toggle
          label="Extra detail"
          hint="Slower, costs more Pollen."
          checked={settings.highQuality}
          onChange={(highQuality) => onChange({ highQuality })}
          disabled={disabled}
        />
      </div>

      <Dialog
        open={showPrompt}
        onOpenChange={setShowPrompt}
        aria-label="The direction sent to the model"
        className="w-[min(42rem,calc(100vw-2rem))]"
      >
        <div className="p-6">
          <DialogTitle>The direction</DialogTitle>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
            Exactly what gets sent with your photo, rebuilt from every control
            above.
          </p>
          <pre className="mt-4 max-h-[52dvh] overflow-auto rounded-md bg-cream p-3.5 font-mono text-[11px] leading-[1.6] whitespace-pre-wrap text-ink">
            {prompt}
          </pre>
          <div className="mt-5 flex items-center gap-3">
            <Button
              data-autofocus
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(prompt)
                  toast.success('Direction copied')
                } catch {
                  toast.error('Your browser blocked clipboard access')
                }
              }}
            >
              <Copy /> Copy it
            </Button>
            <Button variant="ghost" onClick={() => setShowPrompt(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}