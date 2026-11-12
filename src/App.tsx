import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { DropdownMenu } from 'radix-ui'
import { ChoiceGroup, Darkroom } from '@/components/darkroom'
import { PhotoFrame, type FramePhase } from '@/components/photo-frame'
import { PresetPicker } from '@/components/preset-picker'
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
  ASPECT_BY_ID,
  ASPECT_OPTIONS,
  buildPrompt,
  type Settings,
} from '@/lib/prompt'
import { loadSettings, saveSettings } from '@/lib/storage'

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

type Failure = { message: string; action: 'pin' | 'retry' | null }

function toFailure(err: unknown): Failure {
  if (err instanceof ApiError) {
    switch (err.code) {
      case 'PIN_REQUIRED':
        return { message: err.message, action: 'pin' }
      case 'UNAUTHORIZED':
      case 'PAYMENT_REQUIRED':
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

  const abortRef = useRef<AbortController | null>(null)
  const dragDepth = useRef(0)
  const frameRef = useRef<HTMLDivElement>(null)

  const sourceUrl = useObjectUrl(source?.blob ?? null)
  const resultUrl = useObjectUrl(result?.blob ?? null)

  const look = LOOK_BY_ID[settings.look]
  const aspect = ASPECT_BY_ID[settings.aspect]
  const busy = generating || loadingSample

  const phase: FramePhase = generating
    ? 'generating'
    : result
      ? 'done'
      : source
        ? 'ready'
        : 'empty'

  useEffect(() => saveSettings(settings), [settings])

  const refreshBalance = useCallback(async () => {
    try {
      setBalance(await fetchBalance())
    } catch {
      setBalance(null)
    }
  }, [])

  useEffect(() => {
    void refreshBalance()
  }, [refreshBalance])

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
        prompt: buildPrompt(settings),
        imageDataUrl: source.dataUrl,
        size: aspect.size,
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
      void refreshBalance()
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
  }, [aspect.size, generating, look.name, refreshBalance, settings, showFrameOnPhone, source])

  const download = useCallback(async (format: 'png' | 'jpg') => {
    if (!result) return
    const type = format === 'png' ? 'image/png' : 'image/jpeg'
    try {
      const blob = await transcode(result.blob, type)
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      downloadBlob(blob, `headshot-${result.lookId}-${stamp}.${format}`)
    } catch {
      toast.error('Could not prepare that download')
    }
  }, [result])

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
        <div className="mx-auto flex h-14 max-w-[1152px] lg:max-w-none items-center gap-4 px-4 lg:px-16">
          <span className="font-display text-[22px] leading-none">
            ✶ Headshot
          </span>
          <div className="ml-auto flex items-center gap-4">
            {balance !== null && (
              <span className="label-chip hidden text-ink-muted sm:inline">
                pollen {balance.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1152px] lg:max-w-none flex-1 flex-col px-4 pt-5 pb-3 lg:min-h-0 lg:px-16 lg:pt-4">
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
              className="rise order-1 mx-auto w-full max-w-[256px] scroll-mt-16 sm:max-w-[320px] lg:order-none lg:flex lg:min-h-0 lg:max-w-none lg:flex-1 lg:flex-col"
              style={{ animationDelay: '120ms' }}
            >
              <PhotoFrame
                ratio={result ? result.width / result.height : aspect.ratio}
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
              <ChoiceGroup
                label="Aspect ratio"
                options={ASPECT_OPTIONS}
                value={settings.aspect}
                onChange={(next) => patch({ aspect: next })}
                disabled={generating}
              />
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
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <Button variant="outline" className="h-10 w-full px-4">
                      Download <span data-arrow="down">↓</span>
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      side="top"
                      align="center"
                      sideOffset={8}
                      className="z-50 w-[var(--radix-dropdown-menu-trigger-width)] rounded-xl border border-line bg-paper p-1.5 text-ink shadow-paper"
                    >
                      {(
                        [
                          ['png', 'PNG', 'Full quality'],
                          ['jpg', 'JPG', 'Smaller file'],
                        ] as const
                      ).map(([f, name, hint]) => (
                        <DropdownMenu.Item
                          key={f}
                          onSelect={() => void download(f)}
                          className="flex cursor-pointer items-baseline justify-between rounded-lg px-3 py-2.5 outline-none data-[highlighted]:bg-cream"
                        >
                          <span className="label-button">{name}</span>
                          <span className="text-[12px] text-ink-muted">{hint}</span>
                        </DropdownMenu.Item>
                      ))}
                      <DropdownMenu.Separator className="mx-2 my-1 h-px bg-line" />
                      <div className="flex">
                        {(
                          [
                            ['Copy', copyResult],
                            ['Use as input', useAsInput],
                          ] as const
                        ).map(([name, run]) => (
                          <DropdownMenu.Item
                            key={name}
                            onSelect={() => void run()}
                            className="flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-center text-[12.5px] text-blue-ink outline-none data-[highlighted]:bg-cream"
                          >
                            {name}
                          </DropdownMenu.Item>
                        ))}
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              ) : (
                <p className="text-center text-[12.5px] text-ink-muted">
                  {source
                    ? `${look.name} · ${aspect.size.replace('x', ' × ')}`
                    : 'Add a photo to start.'}
                </p>
              )}

              {failure && (
                <Alert variant="destructive">
                  <AlertTitle>That didn't work.</AlertTitle>
                  <AlertDescription>
                    {failure.message}{' '}
                    {failure.action === 'pin' && (
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="text-blue-ink underline-offset-4 hover:underline"
                      >
                        Enter the PIN →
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
          Your photo passes through this server to Pollinations and back —
          nothing is stored here, and your takes stay in this browser. Paste with ⌘V · make it
          with ⌘↵.
        </footer>
      </main>
    </div>
  )
}