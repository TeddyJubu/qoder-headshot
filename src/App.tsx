import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Darkroom } from '@/components/darkroom'
import { PhotoFrame, type FramePhase } from '@/components/photo-frame'
import { PresetPicker } from '@/components/preset-picker'
import { SettingsDialog } from '@/components/settings-dialog'
import { TakesStrip } from '@/components/takes-strip'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useObjectUrl } from '@/hooks/use-object-url'
import {
  addShot,
  clearShots,
  deleteShot,
  getShotBlobs,
  listShots,
  makeThumb,
  type ShotMeta,
} from '@/lib/history'
import {
  copyBlobToClipboard,
  downloadBlob,
  measureBlob,
  readImageFile,
  readImageUrl,
  transcode,
  type SourceImage,
} from '@/lib/image'
import { LOOK_BY_ID, type LookId } from '@/lib/looks'
import { ApiError, fetchBalance, generateHeadshot, randomSeed } from '@/lib/pollinations'
import {
  OUTPUT_SIZE,
  buildPrompt,
  type Settings,
} from '@/lib/prompt'
import { loadApiKey, loadSettings, saveApiKey, saveSettings } from '@/lib/storage'
import { cn } from '@/lib/utils'

const TIMEOUT_MS = 240_000

const STAGES: [number, string][] = [
  [0, 'Reading your photo'],
  [4, 'Keeping your likeness'],
  [12, 'Setting up the lights'],
  [30, 'Making the headshot'],
  [65, 'Finishing the details'],
  [110, 'Nearly there'],
]

function stageLabel(seconds: number) {
  let label = STAGES[0][1]
  for (const [at, text] of STAGES) if (seconds >= at) label = text
  return label
}

type Failure = { message: string; action: 'key' | 'retry' | null }

function toFailure(err: unknown): Failure {
  if (err instanceof ApiError) {
    switch (err.code) {
      case 'UNAUTHORIZED':
      case 'PAYMENT_REQUIRED':
        return { message: err.message, action: 'key' }
      case 'CONTENT_BLOCKED':
      case 'IMAGE_TOO_LARGE':
      case 'BAD_IMAGE':
        return { message: err.message, action: null }
      default:
        return { message: err.message, action: 'retry' }
    }
  }
  return {
    message:
      err instanceof Error
        ? err.message
        : 'Something unexpected happened. Try again.',
    action: 'retry',
  }
}

type Result = {
  id: string
  blob: Blob
  lookId: LookId
  width: number
  height: number
  elapsedMs: number
}

function Blobs() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      <div
        className="soft-blob size-[20rem] opacity-35 lg:size-[34rem] lg:opacity-55"
        style={{
          top: '-9rem',
          right: '-7rem',
          background: 'var(--lilac)',
        }}
      />
      <div
        className="soft-blob size-[17rem] opacity-25 lg:size-[30rem] lg:opacity-50"
        style={{
          top: '36%',
          right: '-11rem',
          background: 'var(--mint)',
          animationDelay: '-7s',
        }}
      />
    </div>
  )
}

export default function App() {
  const [apiKey, setApiKey] = useState(loadApiKey)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [balance, setBalance] = useState<number | null>(null)

  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [source, setSource] = useState<SourceImage | null>(null)
  const [result, setResult] = useState<Result | null>(null)

  const [generating, setGenerating] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const [shots, setShots] = useState<ShotMeta[]>([])
  const [activeShotId, setActiveShotId] = useState<string | null>(null)
  const [loadingSample, setLoadingSample] = useState(false)
  const [dropActive, setDropActive] = useState(false)
  const [format, setFormat] = useState<'png' | 'jpg'>('png')

  const abortRef = useRef<AbortController | null>(null)
  const dragDepth = useRef(0)
  const frameRef = useRef<HTMLDivElement>(null)

  const sourceUrl = useObjectUrl(source?.blob ?? null)
  const resultUrl = useObjectUrl(result?.blob ?? null)

  const look = LOOK_BY_ID[settings.look]
  const busy = generating || loadingSample

  const phase: FramePhase = generating
    ? 'generating'
    : result
      ? 'done'
      : source
        ? 'ready'
        : 'empty'

  useEffect(() => saveSettings(settings), [settings])

  const refreshBalance = useCallback(async (key: string) => {
    if (!key) {
      setBalance(null)
      return
    }
    try {
      setBalance(await fetchBalance(key))
    } catch {
      setBalance(null)
    }
  }, [])

  useEffect(() => {
    void refreshBalance(apiKey)
  }, [apiKey, refreshBalance])

  useEffect(() => {
    listShots()
      .then(setShots)
      .catch(() => setShots([]))
  }, [])

  useEffect(() => {
    if (!generating) return
    const started = performance.now()
    const id = setInterval(
      () => setElapsed((performance.now() - started) / 1000),
      200,
    )
    return () => clearInterval(id)
  }, [generating])

  const patch = useCallback((next: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...next }))
  }, [])

  const showFrameOnPhone = useCallback(() => {
    if (!window.matchMedia('(max-width: 1023px)').matches) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    frameRef.current?.scrollIntoView({
      behavior: still ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [])

  const acceptFile = useCallback(async (file: File) => {
    try {
      const next = await readImageFile(file)
      abortRef.current?.abort()
      setSource(next)
      setResult(null)
      setFailure(null)
      setActiveShotId(null)
    } catch (err) {
      setFailure(toFailure(err))
    }
  }, [])

  const loadSample = useCallback(async () => {
    setLoadingSample(true)
    try {
      const next = await readImageUrl('/sample.webp', 'sample-photo')
      setSource(next)
      setResult(null)
      setFailure(null)
      setActiveShotId(null)
    } catch (err) {
      setFailure(toFailure(err))
    } finally {
      setLoadingSample(false)
    }
  }, [])

  const generate = useCallback(async () => {
    if (generating || !source) return
    if (!apiKey) {
      setSettingsOpen(true)
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    const timeout = setTimeout(() => controller.abort('timeout'), TIMEOUT_MS)

    setGenerating(true)
    setFailure(null)
    setElapsed(0)
    showFrameOnPhone()

    const seed = randomSeed()
    const started = performance.now()

    try {
      const output = await generateHeadshot({
        apiKey,
        prompt: buildPrompt(settings),
        imageDataUrl: source.dataUrl,
        size: OUTPUT_SIZE,
        quality: settings.highQuality ? 'high' : 'medium',
        seed,
        signal: controller.signal,
      })

      const { width, height } = await measureBlob(output.blob)
      const id = crypto.randomUUID()
      const elapsedMs = performance.now() - started

      setResult({ id, blob: output.blob, lookId: settings.look, width, height, elapsedMs })
      setActiveShotId(id)
      showFrameOnPhone()

      try {
        const thumb = await makeThumb(output.blob)
        await addShot(
          {
            id,
            createdAt: Date.now(),
            lookId: settings.look,
            lookName: look.name,
            settings,
            seed,
            width,
            height,
            sourceName: source.name,
            thumb,
          },
          { blob: output.blob, sourceBlob: source.blob },
        )
        setShots(await listShots())
      } catch {
        toast.warning('Saved for this session only', {
          description: 'Browser storage is full or blocked, so takes will not persist.',
        })
      }

      toast.success('Your headshot is ready', {
        description: `${look.name} · ${width} × ${height} · ${(elapsedMs / 1000).toFixed(1)}s`,
      })
      void refreshBalance(apiKey)
    } catch (err) {
      const timedOut =
        controller.signal.aborted && controller.signal.reason === 'timeout'
      if (controller.signal.aborted && !timedOut) {
        toast.info('Stopped. That take was not saved.')
      } else {
        const mapped = timedOut
          ? {
              message:
                'That took longer than four minutes. Try again, or turn off Extra detail for a faster take.',
              action: 'retry' as const,
            }
          : toFailure(err)
        setFailure(mapped)
        toast.error("That didn't work.", { description: mapped.message })
      }
    } finally {
      clearTimeout(timeout)
      abortRef.current = null
      setGenerating(false)
    }
  }, [apiKey, generating, look.name, refreshBalance, settings, showFrameOnPhone, source])

  const download = useCallback(async () => {
    if (!result) return
    const type = format === 'png' ? 'image/png' : 'image/jpeg'
    try {
      const blob = await transcode(result.blob, type)
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      downloadBlob(blob, `headshot-${result.lookId}-${stamp}.${format}`)
    } catch {
      toast.error('Could not prepare that download')
    }
  }, [format, result])

  const copyResult = useCallback(async () => {
    if (!result) return
    try {
      await copyBlobToClipboard(result.blob)
      toast.success('Headshot copied')
    } catch {
      toast.error('Your browser blocked image copy', {
        description: 'Use Download instead.',
      })
    }
  }, [result])

  const useAsInput = useCallback(async () => {
    if (!result) return
    try {
      const next = await readImageFile(
        new File([result.blob], `${result.lookId}-headshot`, {
          type: result.blob.type,
        }),
      )
      setSource(next)
      setResult(null)
      setActiveShotId(null)
      setFailure(null)
      toast.success('That headshot is now your photo', {
        description: 'Pick another look to restyle it.',
      })
    } catch {
      toast.error('Could not reuse that headshot')
    }
  }, [result])

  const restoreShot = useCallback(
    async (shot: ShotMeta) => {
      try {
        const blobs = await getShotBlobs(shot.id)
        if (!blobs) {
          toast.error('That take is no longer stored')
          return
        }
        const restored = await readImageFile(
          new File([blobs.sourceBlob], `${shot.sourceName}.jpg`, {
            type: blobs.sourceBlob.type,
          }),
        )
        setSource(restored)
        setSettings(shot.settings)
        setResult({
          id: shot.id,
          blob: blobs.blob,
          lookId: shot.lookId,
          width: shot.width,
          height: shot.height,
          elapsedMs: 0,
        })
        setActiveShotId(shot.id)
        setFailure(null)
        showFrameOnPhone()
      } catch {
        toast.error('Could not open that take')
      }
    },
    [showFrameOnPhone],
  )

  const removeShot = useCallback(
    async (shot: ShotMeta) => {
      try {
        const blobs = await getShotBlobs(shot.id)
        await deleteShot(shot.id)
        setShots(await listShots())
        if (activeShotId === shot.id) setActiveShotId(null)
        toast.success('Take deleted', {
          action: blobs
            ? {
                label: 'Undo',
                onClick: async () => {
                  await addShot(shot, {
                    blob: blobs.blob,
                    sourceBlob: blobs.sourceBlob,
                  })
                  setShots(await listShots())
                  setActiveShotId(shot.id)
                },
              }
            : undefined,
        })
      } catch {
        toast.error('Could not delete that take')
      }
    },
    [activeShotId],
  )

  const clearHistory = useCallback(async () => {
    try {
      await clearShots()
      setShots([])
      setActiveShotId(null)
      toast.success('Takes cleared')
    } catch {
      toast.error('Could not clear your takes')
    }
  }, [])

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) =>
        i.type.startsWith('image/'),
      )
      const file = item?.getAsFile()
      if (file) {
        e.preventDefault()
        void acceptFile(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [acceptFile])

  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files')

    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      dragDepth.current += 1
      setDropActive(true)
    }
    const onLeave = () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1)
      if (dragDepth.current === 0) setDropActive(false)
    }
    const onOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault()
    }
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      dragDepth.current = 0
      setDropActive(false)
      const file = e.dataTransfer?.files?.[0]
      if (file) void acceptFile(file)
    }

    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('dragover', onOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [acceptFile])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        void generate()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [generate])

  useEffect(() => () => abortRef.current?.abort(), [])

  const mainLabel = generating
    ? 'Developing …'
    : result
      ? result.lookId === settings.look
        ? 'Make another take'
        : `Try ${look.name.toLowerCase()}`
      : 'Make my headshot'

  const note = generating
    ? null
    : result
      ? '← drag to compare →'
      : source
        ? 'looking good already'
        : 'nothing is sent until you press the button'

  return (
    <div className="relative flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <Blobs />

      <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-paper/85 backdrop-blur-md lg:static">
        <div className="mx-auto flex h-14 max-w-[1152px] items-center gap-4 px-4 lg:px-16">
          <span className="font-display text-[22px] leading-none">
            ✶ Headshot
          </span>
          <div className="ml-auto flex items-center gap-4">
            {apiKey && balance !== null && (
              <span className="label-chip hidden text-ink-muted sm:inline">
                pollen {balance.toFixed(2)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={apiKey ? 'Settings' : 'Settings — API key needed'}
              className="relative rounded-full px-3 py-2.5 transition-colors duration-[var(--dur-fast)] hover:bg-cream"
            >
              <span className="label-button text-[13px]">Settings</span>
              {!apiKey && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1 size-2 rounded-full bg-blue"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1152px] flex-1 flex-col px-4 pt-5 pb-3 lg:min-h-0 lg:px-16 lg:pt-4">
        <div className="flex flex-col gap-4 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_var(--bench-w)] lg:gap-12">
          <section className="contents lg:order-1 lg:block lg:min-h-0 lg:overflow-y-auto lg:pr-2">
            <div className="order-2 lg:order-none">
              <p className="rise font-hand text-[24px] leading-none text-blue">
                pick a look
              </p>
              <h1
                className="title-page rise mt-1"
                style={{ animationDelay: '60ms' }}
              >
                A headshot you'll actually use.
              </h1>
              <p
                className="rise mt-2 max-w-[46ch] text-[14px] leading-[1.55] text-pretty text-ink-muted lg:max-w-none"
                style={{ animationDelay: '100ms' }}
              >
                Any photo of you. We change the light, backdrop and clothes —
                never your face.
              </p>

              <div className="mt-3">
                <PresetPicker
                  value={settings.look}
                  onChange={(id) => patch({ look: id })}
                  disabled={generating}
                />
              </div>
            </div>

            <div className="order-4 lg:order-none lg:mt-3">
              <Darkroom
                settings={settings}
                onChange={patch}
                disabled={generating}
              />
            </div>
          </section>

          <div className="contents lg:order-2 lg:flex lg:min-h-0 lg:flex-col lg:gap-2.5 lg:overflow-y-auto">
            <div
              ref={frameRef}
              className="rise order-1 mx-auto w-full max-w-[256px] scroll-mt-16 sm:max-w-[320px] lg:order-none lg:w-[var(--frame-w)] lg:max-w-none"
              style={{ animationDelay: '120ms' }}
            >
              <PhotoFrame
                phase={phase}
                sourceUrl={sourceUrl}
                resultUrl={resultUrl}
                resultKey={result?.id ?? 'none'}
                elapsed={elapsed}
                stageLabel={stageLabel(elapsed)}
                dropActive={dropActive}
                busy={busy}
                onFile={acceptFile}
                onSample={loadSample}
                onClear={() => {
                  setSource(null)
                  setResult(null)
                  setFailure(null)
                  setActiveShotId(null)
                }}
              />
              <p
                className="mt-2 min-h-[1.7rem] text-center font-hand text-[22px] leading-tight text-ink-muted"
                aria-live="polite"
              >
                {dropActive ? 'let go — we’ve got it' : note}
              </p>
            </div>

            <div
              className="rise order-3 space-y-2.5 lg:order-none"
              style={{ animationDelay: '180ms' }}
            >
              <Button
                size="lg"
                className="h-13 w-full"
                onClick={generate}
                disabled={busy || !source}
              >
                {mainLabel}
                {!generating && <span data-arrow="right">→</span>}
              </Button>

              {generating ? (
                <div className="text-center">
                  <Button variant="link" onClick={() => abortRef.current?.abort()}>
                    Cancel
                  </Button>
                </div>
              ) : result ? (
                <>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      className="h-10 flex-1 px-4"
                      onClick={download}
                    >
                      Download <span data-arrow="down">↓</span>
                    </Button>
                    <div
                      role="radiogroup"
                      aria-label="Download format"
                      className="flex h-10 shrink-0 items-center rounded-full border border-line-strong p-1"
                    >
                      {(['png', 'jpg'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          role="radio"
                          aria-checked={format === f}
                          onClick={() => setFormat(f)}
                          className={cn(
                            'label-chip grid h-8 place-items-center rounded-full px-3 transition-colors duration-[var(--dur-fast)]',
                            format === f
                              ? 'bg-ink text-paper'
                              : 'text-ink-muted hover:bg-cream hover:text-ink',
                          )}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-4 text-[12.5px]">
                    <button
                      type="button"
                      onClick={copyResult}
                      className="tap-grow relative rounded-full px-2 py-1 text-blue-ink underline-offset-4 hover:underline"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={useAsInput}
                      className="tap-grow relative rounded-full px-2 py-1 text-blue-ink underline-offset-4 hover:underline"
                    >
                      Use as input
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-center text-[12.5px] text-ink-muted">
                  {source
                    ? `${look.name} · ${OUTPUT_SIZE.replace('x', ' × ')}`
                    : 'Add a photo to start.'}
                </p>
              )}

              {!apiKey && (
                <Alert>
                  <AlertTitle>One more thing.</AlertTitle>
                  <AlertDescription>
                    Headshot needs your Pollinations API key.{' '}
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="text-blue-ink underline-offset-4 hover:underline"
                    >
                      Open settings →
                    </button>
                  </AlertDescription>
                </Alert>
              )}

              {failure && (
                <Alert variant="destructive">
                  <AlertTitle>That didn't work.</AlertTitle>
                  <AlertDescription>
                    {failure.message}{' '}
                    {failure.action === 'key' && (
                      <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="text-blue-ink underline-offset-4 hover:underline"
                      >
                        Open settings →
                      </button>
                    )}
                    {failure.action === 'retry' && source && (
                      <button
                        type="button"
                        onClick={generate}
                        className="text-blue-ink underline-offset-4 hover:underline"
                      >
                        Try again →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFailure(null)}
                      className="ml-2 text-ink-muted underline-offset-4 hover:underline"
                    >
                      Dismiss
                    </button>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        </div>

        <TakesStrip
          shots={shots}
          activeId={activeShotId}
          busy={busy}
          onSelect={restoreShot}
          onDelete={removeShot}
          onClear={clearHistory}
        />

        <footer className="mt-2 shrink-0 text-[11.5px] leading-[1.5] text-ink-muted">
          Your photo goes straight to Pollinations and back — nothing is stored
          here, and your takes stay in this browser. Paste with ⌘V · make it
          with ⌘↵.
        </footer>
      </main>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        apiKey={apiKey}
        balance={balance}
        onSave={(key) => {
          saveApiKey(key)
          setApiKey(key)
        }}
        onRemove={() => {
          saveApiKey('')
          setApiKey('')
          setBalance(null)
        }}
      />
    </div>
  )
}