import { useEffect, useState } from 'react'
import { ClipboardPaste, ExternalLink, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { KEYS_URL, MODEL_LABEL } from '@/lib/pollinations'
import { OUTPUT_SIZE } from '@/lib/prompt'

export function SettingsDialog({
  open,
  onOpenChange,
  apiKey,
  balance,
  onSave,
  onRemove,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  apiKey: string
  balance: number | null
  onSave: (key: string) => void
  onRemove: () => void
}) {
  const [draft, setDraft] = useState(apiKey)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (open) {
      setDraft(apiKey)
      setShown(false)
    }
  }, [open, apiKey])

  const save = () => {
    const key = draft.trim()
    if (!key) {
      toast.error('Paste your key first', {
        description: 'It starts with sk_ and comes from enter.pollinations.ai.',
      })
      return
    }
    onSave(key)
    onOpenChange(false)
    toast.success('Key saved in this browser')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="settings-title">
      <form
        className="p-6 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <DialogTitle id="settings-title">Settings.</DialogTitle>
        <p className="mt-2 text-[14px] leading-[1.6] text-ink-muted">
          Headshot sends your photo straight to Pollinations using your own key.
          The key never leaves this browser.
        </p>

        <div className="mt-5 space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="api-key">Pollinations API key</Label>
            <button
              type="button"
              onClick={async () => {
                try {
                  const text = await navigator.clipboard.readText()
                  if (text.trim()) setDraft(text.trim())
                  else toast.error('Nothing on the clipboard to paste')
                } catch {
                  toast.error('Your browser blocked clipboard access', {
                    description: 'Paste into the field with ⌘V instead.',
                  })
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] text-blue-ink transition-colors hover:bg-cream"
            >
              <ClipboardPaste className="size-3.5 [stroke-width:1.75]" />
              Paste
            </button>
          </div>

          <div className="relative">
            <Input
              id="api-key"
              data-autofocus
              type={shown ? 'text' : 'password'}
              value={draft}
              spellCheck={false}
              autoComplete="off"
              placeholder="sk_…"
              onChange={(e) => setDraft(e.target.value)}
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShown((s) => !s)}
              aria-label={shown ? 'Hide the key' : 'Show the key'}
              className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-ink"
            >
              {shown ? (
                <EyeOff className="size-4 [stroke-width:1.75]" />
              ) : (
                <Eye className="size-4 [stroke-width:1.75]" />
              )}
            </button>
          </div>

          <p className="text-[12.5px] text-ink-muted">
            {apiKey && balance !== null ? (
              <>
                Pollen balance{' '}
                <span className="font-mono text-ink">{balance.toFixed(2)}</span>
                {' · '}
              </>
            ) : null}
            {MODEL_LABEL} · {OUTPUT_SIZE.replace('x', ' × ')}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button type="submit">
            Save key <span data-arrow="right">→</span>
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {apiKey && (
            <Button
              variant="link"
              className="ml-auto text-danger"
              onClick={() => {
                onRemove()
                setDraft('')
                toast.success('Key removed from this browser')
              }}
            >
              Remove key
            </Button>
          )}
        </div>

        <a
          href={KEYS_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex items-center gap-1.5 text-[13px] text-blue-ink underline-offset-4 hover:underline"
        >
          Get a key at enter.pollinations.ai
          <ExternalLink className="size-3.5 [stroke-width:1.75]" />
        </a>
      </form>
    </Dialog>
  )
}