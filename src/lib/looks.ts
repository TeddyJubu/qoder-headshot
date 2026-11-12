export type LookId =
  | 'corporate'
  | 'studio'
  | 'editorial'
  | 'outdoors'
  | 'creative'
  | 'executive'

export type Look = {
  id: LookId
  name: string
  /** The single line printed on the tile. */
  line: string
  /** Photography direction handed to the model. */
  look: string
  wardrobe: string
  background: string
  /** Swatch colours: backdrop falloff, subject, and the light that shapes them. */
  swatch: {
    from: string
    to: string
    subject: string
    light: string
    /** Which side the key light falls from, in the swatch's own geometry. */
    key: 'left' | 'right' | 'front'
    /** Outdoor bokeh, studio pool, or nothing. */
    scene: 'seamless' | 'foliage' | 'pool'
    mono?: boolean
  }
}

export const LOOKS: Look[] = [
  {
    id: 'corporate',
    name: 'Corporate',
    line: 'Tailored suit, soft grey backdrop.',
    look: 'Classic corporate studio portrait. A large softbox key sits 45° camera-left and slightly above eye level, with white bounce fill camera-right at about a 1:3 ratio and a subtle hair light. Even, true-to-life colour and neutral white balance. Calm, confident, approachable expression.',
    wardrobe:
      'Well-fitted navy or charcoal suit jacket over a crisp light shirt or blouse. Tidy and professional, no loud patterns or logos.',
    background:
      'Seamless soft mid-grey studio backdrop with a gentle graduated falloff behind the shoulders, slightly out of focus.',
    swatch: {
      from: '#c3c6ca',
      to: '#8b9096',
      subject: '#2c3547',
      light: '#ffffff',
      key: 'left',
      scene: 'seamless',
    },
  },
  {
    id: 'studio',
    name: 'Studio',
    line: 'Bright, clean and evenly lit.',
    look: 'High-key studio portrait. Broad frontal softbox with two background lights lifting the backdrop to clean white, minimal shadow, bright even exposure and crisp neutral colour. Friendly, open expression with a natural catchlight in each eye.',
    wardrobe:
      'Simple neutral top in a mid or warm tone that separates cleanly from a white backdrop. No white-on-white.',
    background:
      'Pure seamless off-white backdrop, evenly lit with no visible gradient and no cast shadow.',
    swatch: {
      from: '#ffffff',
      to: '#eeeae2',
      subject: '#b9ad9c',
      light: '#ffffff',
      key: 'front',
      scene: 'seamless',
    },
  },
  {
    id: 'editorial',
    name: 'Editorial',
    line: 'Black and white, with drama.',
    look: 'Black-and-white editorial portrait. One directional light high camera-left carves a defined cheekbone shadow, deep rich blacks and clean specular highlights, silver-gelatin tonality and visible fine film grain. Composed, self-assured expression. No colour anywhere in the frame.',
    wardrobe:
      'Dark, simply cut clothing with clean lines so tonality, not outfit, carries the picture.',
    background:
      'Deep grey painted studio canvas falling to near-black at the edges, rendered entirely in grayscale.',
    swatch: {
      from: '#6a6a6a',
      to: '#141414',
      subject: '#0e0e0e',
      light: '#f6f6f6',
      key: 'left',
      scene: 'seamless',
      mono: true,
    },
  },
  {
    id: 'outdoors',
    name: 'Outdoors',
    line: 'Natural light, soft greenery.',
    look: 'Outdoor portrait in late golden-hour light. Low sun behind and camera-left rims the hair with warmth while open shade and bounced fill keep the face soft and evenly exposed. Warm honeyed grade, creamy bokeh, relaxed genuine expression.',
    wardrobe:
      'Relaxed smart-casual: open-collar shirt, light knit or soft neutral jacket suited to being outside.',
    background:
      'Sunlit greenery rendered as large creamy bokeh in warm greens and golds, far out of focus.',
    swatch: {
      from: '#a8c07a',
      to: '#5c7346',
      subject: '#7d8794',
      light: '#ffd79a',
      key: 'left',
      scene: 'foliage',
    },
  },
  {
    id: 'creative',
    name: 'Creative',
    line: 'Warm colour, relaxed style.',
    look: 'Warm creative portrait. Soft window-style key from camera-right with a warm bounce, gentle contrast and a rich ochre grade that still keeps skin tones honest. Easy, characterful expression, slightly relaxed posture.',
    wardrobe:
      'Textured knit or open-collar shirt in warm earth tones — rust, oat, olive or clay.',
    background:
      'Muted ochre painted backdrop with a soft warm gradient and a little visible canvas texture.',
    swatch: {
      from: '#d9a865',
      to: '#8d6236',
      subject: '#a9603f',
      light: '#ffe4bd',
      key: 'right',
      scene: 'seamless',
    },
  },
  {
    id: 'executive',
    name: 'Executive',
    line: 'Dark backdrop, quiet confidence.',
    look: 'Low-key executive portrait. Controlled soft key from camera-left, deep shadows that keep detail, a faint hair light separating the shoulders from the set, and a rich neutral grade. Composed, quiet confidence; direct eye contact.',
    wardrobe:
      'Dark tailored jacket over a dark shirt or fine-knit top. Understated and precise.',
    background:
      'Near-black gradient backdrop with a faint pool of light behind the shoulders.',
    swatch: {
      from: '#2a2a2c',
      to: '#050505',
      subject: '#15171c',
      light: '#cfd6e0',
      key: 'left',
      scene: 'pool',
    },
  },
]

export const LOOK_BY_ID = Object.fromEntries(
  LOOKS.map((l) => [l.id, l]),
) as Record<LookId, Look>