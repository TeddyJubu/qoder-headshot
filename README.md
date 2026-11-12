# Headshot

Turn any photo into a professional headshot, right in the browser.

- **Six looks**: Corporate, Studio, Editorial, Outdoors, Creative and Executive. Each tile shows a real example, and every example comes from the same source photo.
- **Four shapes**: 2:3, 4:5, 1:1 or 3:2. The frame takes the picture's own shape, so a finished take is never cropped.
- **Fine-tune bench** (folded away until opened): framing, backdrop, retouch and wardrobe.
- **Before/after wipe**. Download opens a menu with PNG, JPG, copy, and use-as-input.
- **Takes persist** in IndexedDB, so a reload keeps your history.

Images are generated with GPT Image 2.6 Flare via [Pollinations](https://pollinations.ai). The app calls same-origin `/api/*`, and the server forwards that to `gen.pollinations.ai` with the API key added, so the key never reaches the browser.

In production the site sits behind a PIN. Caddy checks a `headshot_pin` cookie and, until it matches, answers every page with `public/pin.html` and every `/api` call with a 403. The PIN and the key live in `/config/headshot-secrets.caddy` inside the Caddy container (`/var/lib/docker/volumes/nbwc_caddy_config/_data/` on the host), not in git.

## Run it

```sh
npm install
echo 'POLLINATIONS_KEY=sk_...' > .env.local   # the dev server adds it to /api calls
npm run dev      # http://localhost:5180
npm run build    # type-check and build into dist/
npm run lint
```

No photo handy? Click **try a sample photo** on the empty frame.

## Layout

| Path | What lives there |
| --- | --- |
| `src/App.tsx` | The studio shell and the generate flow |
| `src/lib/looks.ts` | The six looks and their photography direction |
| `src/lib/prompt.ts` | Builds the model prompt from a look plus the fine-tune choices |
| `src/lib/pollinations.ts` | API client (same-origin `/api`) and error mapping |
| `public/pin.html` | The PIN page the server shows until the PIN cookie matches |
| `src/lib/history.ts` | IndexedDB storage for takes |
| `public/looks/` | 480×600 example image for each look |
