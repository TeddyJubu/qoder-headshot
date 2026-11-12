import { LOOK_BY_ID, LOOKS, type LookId } from './looks'

export type Framing = 'head' | 'chest' | 'waist'
export type BackdropId = 'look' | 'gray' | 'white' | 'charcoal' | 'beige' | 'navy'
export type AspectId = '2:3' | '4:5' | '1:1' | '3:2'

export type Settings = {
  look: LookId
  aspect: AspectId
  framing: Framing
  backdrop: BackdropId
  retouch: number
  keepOutfit: boolean
  highQuality: boolean
  note: string
}

export const DEFAULT_SETTINGS: Settings = {
  look: 'corporate',
  aspect: '2:3',
  framing: 'head',
  backdrop: 'look',
  retouch: 35,
  keepOutfit: false,
  highQuality: true,
  note: '',
}

export type Aspect = {
  value: AspectId
  label: string
  /** WIDTHxHEIGHT sent to the model; both sides are multiples of 16. */
  size: string
  ratio: number
  prompt: string
}

export const ASPECT_OPTIONS: Aspect[] = [
  { value: '2:3', label: '2:3', size: '1024x1536', ratio: 2 / 3, prompt: 'Vertical 2:3 portrait.' },
  { value: '4:5', label: '4:5', size: '1024x1280', ratio: 4 / 5, prompt: 'Vertical 4:5 portrait.' },
  { value: '1:1', label: '1:1', size: '1024x1024', ratio: 1, prompt: 'Square 1:1 frame.' },
  {
    value: '3:2',
    label: '3:2',
    size: '1536x1024',
    ratio: 3 / 2,
    prompt: 'Horizontal 3:2 frame, subject centred with calm, even space on either side.',
  },
]

export const ASPECT_BY_ID = Object.fromEntries(
  ASPECT_OPTIONS.map((a) => [a.value, a]),
) as Record<AspectId, Aspect>

export const FRAMING_OPTIONS: { value: Framing; label: string }[] = [
  { value: 'head', label: 'Shoulders' },
  { value: 'chest', label: 'Chest' },
  { value: 'waist', label: 'Waist' },
]

export const BACKDROP_OPTIONS: { value: BackdropId; label: string }[] = [
  { value: 'look', label: "The look's own" },
  { value: 'gray', label: 'Studio gray' },
  { value: 'white', label: 'Clean white' },
  { value: 'charcoal', label: 'Charcoal' },
  { value: 'beige', label: 'Warm beige' },
  { value: 'navy', label: 'Midnight navy' },
]

const FRAMING_TEXT: Record<Framing, string> = {
  head: 'Tight head-and-shoulders crop. Top of the head near the upper edge with modest headroom, bottom edge across mid-chest. The face fills roughly 55–65% of the frame height.',
  chest:
    'Chest-up crop. Comfortable headroom above the hair, bottom edge just below the chest. The face fills roughly 40–50% of the frame height.',
  waist:
    'Waist-up three-quarter-length crop. Full head with headroom, bottom edge at the waist, shoulders relaxed and squared to the camera.',
}

const BACKDROP_TEXT: Record<Exclude<BackdropId, 'look'>, string> = {
  gray: 'Seamless neutral mid-gray studio backdrop with a soft graduated falloff, gently out of focus.',
  white:
    'Pure seamless white backdrop, evenly lit to near 255 white with no gradient and no cast shadow.',
  charcoal:
    'Deep charcoal-to-near-black studio backdrop with a subtle pool of light behind the shoulders.',
  beige:
    'Warm sand-beige painted backdrop with a soft, even gradient and gentle falloff.',
  navy: 'Deep midnight-navy backdrop, richly saturated but dark, with a soft graduated glow behind the head.',
}

export const RETOUCH_BANDS: { max: number; label: string; text: string }[] = [
  {
    max: 20,
    label: 'None',
    text: 'No retouching. Preserve every natural skin detail exactly as captured — pores, fine lines, freckles, moles and texture all remain fully visible.',
  },
  {
    max: 45,
    label: 'Light',
    text: 'Very light retouching only: remove temporary blemishes and stray shine. Keep all permanent features, pores, fine lines and natural skin texture intact.',
  },
  {
    max: 70,
    label: 'Natural',
    text: 'Moderate professional retouching: even out skin tone, soften temporary blemishes and under-eye shadows, but retain clearly visible pores and real skin texture. Never plastic or airbrushed.',
  },
  {
    max: 100,
    label: 'Polished',
    text: 'Polished editorial retouching: clean, even skin with softened blemishes and controlled shine, while remaining photographic with genuine texture. Absolutely no waxy, plastic or over-smoothed skin.',
  },
]

export function retouchBand(value: number) {
  return RETOUCH_BANDS.find((b) => value <= b.max) ?? RETOUCH_BANDS[3]
}

/** Older builds stored `preset` and `background`; everything else is new. */
const LEGACY_LOOK: Record<string, LookId> = {
  cinematic: 'executive',
  golden: 'outdoors',
  startup: 'studio',
  monochrome: 'editorial',
  highkey: 'studio',
  gel: 'creative',
}

function isLookId(value: unknown): value is LookId {
  return typeof value === 'string' && LOOKS.some((l) => l.id === value)
}

function isFraming(value: unknown): value is Framing {
  return FRAMING_OPTIONS.some((o) => o.value === value)
}

function isAspect(value: unknown): value is AspectId {
  return ASPECT_OPTIONS.some((o) => o.value === value)
}

function isBackdrop(value: unknown): value is BackdropId {
  return BACKDROP_OPTIONS.some((o) => o.value === value)
}

function field(raw: object, key: string): unknown {
  return Reflect.get(raw, key)
}

export function normalizeSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return DEFAULT_SETTINGS

  const look = field(raw, 'look')
  const preset = field(raw, 'preset')
  const legacy = typeof preset === 'string' ? LEGACY_LOOK[preset] : undefined
  const aspect = field(raw, 'aspect')
  const framing = field(raw, 'framing')
  const backdrop = field(raw, 'backdrop')
  const background = field(raw, 'background')
  const note = field(raw, 'note')
  const retouch = Number(field(raw, 'retouch'))

  return {
    look: isLookId(look)
      ? look
      : isLookId(preset)
        ? preset
        : (legacy ?? DEFAULT_SETTINGS.look),
    aspect: isAspect(aspect) ? aspect : DEFAULT_SETTINGS.aspect,
    framing: isFraming(framing) ? framing : DEFAULT_SETTINGS.framing,
    backdrop: isBackdrop(backdrop)
      ? backdrop
      : isBackdrop(background)
        ? background
        : DEFAULT_SETTINGS.backdrop,
    retouch: Number.isFinite(retouch)
      ? Math.min(100, Math.max(0, Math.round(retouch)))
      : DEFAULT_SETTINGS.retouch,
    keepOutfit: field(raw, 'keepOutfit') === true,
    highQuality: field(raw, 'highQuality') !== false,
    note: typeof note === 'string' ? note.slice(0, 400) : '',
  }
}

export function buildPrompt(settings: Settings): string {
  const look = LOOK_BY_ID[settings.look]

  const background =
    settings.backdrop === 'look'
      ? look.background
      : BACKDROP_TEXT[settings.backdrop]

  const wardrobe = settings.keepOutfit
    ? 'Keep the exact clothing the person is wearing in the source photo, including its colour and style. Only improve how it is lit and how it sits in frame.'
    : look.wardrobe

  const parts = [
    'Convert the supplied photograph into a professional photographic headshot of the very same person.',
    [
      'IDENTITY LOCK — highest priority, overrides every styling instruction below:',
      '- This must remain recognisably the identical individual from the source photo.',
      '- Preserve the exact face shape, bone structure, jawline, cheekbones, forehead and hairline.',
      '- Preserve the exact eye shape, spacing and colour, eyebrow shape, nose, lips, mouth and ears.',
      '- Preserve their skin tone, apparent age, gender presentation and ethnicity.',
      '- Preserve distinguishing marks: moles, freckles, scars, dimples, birthmarks.',
      '- Keep facial hair exactly as it appears in the source. If they wear glasses, keep the same frame style and keep their eyes clearly visible through the lenses.',
      '- Do not beautify, slim, symmetrise, de-age or otherwise reshape their features.',
    ].join('\n'),
    `POSE & FRAMING: Head upright and level, not tilted. Shoulders squared, face turned to camera, eyes looking straight into the lens with sharp focus and a natural catchlight in each eye. ${FRAMING_TEXT[settings.framing]} Subject centred horizontally. ${ASPECT_BY_ID[settings.aspect].prompt}`,
    `LIGHTING & GRADE — "${look.name}" look: ${look.look}`,
    `BACKGROUND: ${background}`,
    `WARDROBE: ${wardrobe}`,
    `SKIN: ${retouchBand(settings.retouch).text}`,
    'TECHNICAL: Full-frame camera, 85mm f/2.8 prime, shallow depth of field with the eyes tack-sharp, professional colour grade, high dynamic range, fine natural detail, realistic lighting physics and consistent shadow direction.',
    'OUTPUT: One single photorealistic person, one frame. No text, no captions, no watermark, no logo, no border, no collage, no split screen, no added people.',
  ]

  const note = settings.note.trim()
  if (note) {
    parts.push(
      `ADDITIONAL DIRECTION from the subject (apply only where it does not conflict with the identity lock): ${note}`,
    )
  }

  return parts.join('\n\n')
}