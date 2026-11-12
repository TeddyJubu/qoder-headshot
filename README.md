# Headshot

Turn any photo into a professional headshot, right in the browser.

- **Six looks**: Corporate, Studio, Editorial, Outdoors, Creative and Executive. Each tile shows a real example, and every example comes from the same source photo.
- **Fine-tune bench**: framing, backdrop, retouch and wardrobe, all optional.
- **Before/after wipe** with PNG or JPEG export.
- **Takes persist** in IndexedDB, so a reload keeps your history.

Images are generated with GPT Image 2.6 Flare via [Pollinations](https://pollinations.ai), using your own key ([get one here](https://enter.pollinations.ai/keys)). The photo goes straight from the browser to Pollinations, and the key is stored only in this browser.

## Run it

```sh
npm install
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
| `src/lib/pollinations.ts` | API client and error mapping |
| `src/lib/history.ts` | IndexedDB storage for takes |
| `public/looks/` | 480×600 example image for each look |
