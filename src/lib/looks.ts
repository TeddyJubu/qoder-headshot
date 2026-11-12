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
  },
]

export const LOOK_BY_ID = Object.fromEntries(
  LOOKS.map((l) => [l.id, l]),
) as Record<LookId, Look>