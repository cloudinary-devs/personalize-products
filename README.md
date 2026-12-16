# Monogram T-Shirt Customizer

Monogram T-Shirt Customizer is a React 19 + Vite app that lets shoppers personalize a T-shirt with their own name, number and color in a live preview, built with Cloudinary `gen_recolor` (Generative Recolor), `l_text` text overlays with custom fonts, `c_fit` text fitting, `g_north` layer positioning, `c_fill` resizing, and `f_auto` / `q_auto` delivery optimization.

## Cloudinary features used

- `gen_recolor` — recolors a specific detected object (the shirt) without affecting the rest of the image; skipped when the shopper picks the mockup's native color, which saves an AI derivation
- `l_text` — renders the shopper's name and number as text layers directly on the product image, with no client-side canvas
- `l_text` custom fonts — uses a `.ttf` uploaded to the media library as an authenticated raw asset (`AlexBrush-Regular.ttf`) as the overlay font
- `co_` — sets the text color per shirt color (white on dark shirts, black on light ones) for contrast
- `c_fit` — shrinks long names to fit a fixed print-area box (`w_180,h_220`) so they never spill off the chest
- `fl_layer_apply` with `g_north`, `x_`, `y_` — places each text layer at an exact offset from the top-center of the canvas, scaled to the output size
- `c_fill` — crops and resizes the base mockup to a fixed square canvas so overlay coordinates are predictable
- `f_auto` — automatically serves WebP or AVIF based on the visitor's browser
- `q_auto` — picks the compression level that best balances file size and visual quality
- `@cloudinary/url-gen` — the JavaScript SDK that builds every transformation URL in code

## Use cases

- Sports team stores, school spirit shops or fan merch sites where every shirt carries a player name and jersey number.
- Print-on-demand and e-commerce product pages that need a "see it before you buy it" preview for monograms or custom text, without building a canvas renderer.
- Prototyping per-SKU color variants from a single product photo with generative AI, instead of photographing every colorway.

## Requirements

- Node.js 24 LTS (the minimum supported version is 22.12, which is what Vite 8 requires). The repository includes a `.nvmrc`, so `nvm use` picks the right version.
- npm 11 or newer (bundled with Node.js 24). npm 10.8 can fail with `Cannot read properties of null (reading 'edgesOut')` while installing this dependency tree.
- A Cloudinary account with Generative AI features available, for `gen_recolor`. The app works out of the box against the public demo cloud `unique-boutique`.

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | No | `unique-boutique` | Cloud name that hosts the shirt mockup and the custom font. |

No API key or secret is needed. The app only builds public delivery URLs.

## Setup

1. Clone the repository and enter the project folder:

   ```bash
   git clone https://github.com/cloudinary-devs/personalize-products.git
   cd personalize-products
   ```

2. Switch to the expected Node.js version (skip this if you already run Node.js 24):

   ```bash
   nvm use
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. (Optional) Use your own Cloudinary cloud instead of the demo cloud. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

   Then set `VITE_CLOUDINARY_CLOUD_NAME` in `.env` to the cloud name shown on your Cloudinary Console dashboard.

5. (Only if you did step 4) Upload the two assets the app expects to your cloud. The shirt mockup must have the public ID `shirt-06`. The font must be an authenticated raw file whose public ID is exactly `AlexBrush-Regular.ttf`. With the Cloudinary CLI (`pip install cloudinary-cli`, then set the `CLOUDINARY_URL` environment variable to the API environment variable value from your Console):

   ```bash
   cld uploader upload path/to/your-shirt.jpg public_id=shirt-06
   cld uploader upload path/to/AlexBrush-Regular.ttf resource_type=raw type=authenticated public_id=AlexBrush-Regular.ttf
   ```

   If you use a blue shirt photo, no other change is needed. For any other color, set `nativeColor` for the template in `src/config/products.ts` to that color.

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open `http://localhost:5173` in your browser.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with hot reload on port 5173. |
| `npm run build` | Type-checks with TypeScript, then writes a production build to `dist/`. |
| `npm run preview` | Serves the production build locally on port 4173. |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files. |
| `npm test` | Runs the Vitest unit tests for the URL builder. |

## How it works

1. The shopper types a name and number and picks a color, font and shadow.
2. Name and number changes are debounced (350 ms), so Cloudinary is asked for a new image only when typing pauses, not on every keystroke.
3. `buildPreviewUrl()` in `src/lib/preview.ts` builds one transformation URL from the canvas configuration: `c_fill` to the square canvas, then `gen_recolor` (unless the color is the mockup's native color), the number layer, any shadow layers and the name layer, then `f_auto` and `q_auto`.
4. `usePreloadedImage()` downloads and decodes the new image in the background while the previous preview stays on screen (dimmed, with an "Updating preview…" badge). Responses for URLs that have since changed are ignored.
5. Every loaded URL is kept in a small in-memory LRU cache (`src/lib/imageCache.ts`), so returning to a combination you have already seen, such as switching back to a previous color, swaps instantly.

## Product canvas configuration

All product templates, colors, fonts and print-area geometry live in `src/config/products.ts`. Positions are in design units on a 500 × 500 canvas and are scaled to the requested output size, so a 1000 px retina render places the text in exactly the same spot.

| Field | Meaning |
| --- | --- |
| `publicId` | Public ID of the base mockup in your media library. |
| `recolorTarget` | Object prompt passed to `gen_recolor` (for example `shirt` or `hoodie`). |
| `nativeColor` | Color of the uploaded photo. Selecting it skips `gen_recolor`. |
| `number.top`, `number.fontSize` | Top edge and font size of the number. |
| `name.top`, `name.maxWidth`, `name.maxHeight` | Top edge and `c_fit` box of the name. |
| `name.fontSize`, `name.minFontSize`, `name.shrinkAfterChars` | Base font size, and how it shrinks for long words. |
| `shadowOffsets` | Offsets of the black shadow copies drawn beneath the name. |

To add another mockup (for example a hoodie), upload it, add an entry to `PRODUCT_TEMPLATES`, and tune `top` and the `c_fit` box to its chest area. A **Product** selector appears in the UI automatically once more than one template exists.

## Project structure

```text
src/
├── App.tsx                    # UI: form controls and preview
├── main.tsx                   # React entry point
├── index.css                  # Tailwind CSS v4 entry
├── config/products.ts         # Templates, colors, fonts, print-area geometry
├── hooks/
│   ├── useDebouncedValue.ts   # Waits for a pause in typing
│   └── usePreloadedImage.ts   # Keeps the last preview visible while the next loads
└── lib/
    ├── preview.ts             # Cloudinary URL builder (url-gen)
    ├── preview.test.ts        # URL and positioning regression tests
    └── imageCache.ts          # LRU cache of loaded preview URLs
```

## Validation

- **Name**: required, up to 35 characters. Commas, slashes and `#` are escaped for Cloudinary text layers.
- **Number**: required, digits only, up to 3 digits.
- **Color**: one of the predefined colors. **Shadow** is only available on dark shirt colors (blue, maroon, purple and green).

## Tech stack

- React 19, TypeScript 7, Vite 8
- Tailwind CSS v4 (via `@tailwindcss/vite`)
- `@cloudinary/url-gen` 1.22
- Vitest 5
