# Modernization report — personalize-products (December 2026)

## Target stack

| Layer | Before | Target (now) |
| --- | --- | --- |
| Runtime | unspecified (Node 20 locally, now end-of-life) | Node.js 24 LTS (`.nvmrc`); `engines.node >= 22.12` |
| Package manager | npm 10.8 | npm 11 (bundled with Node 24) |
| Build tool | Vite 6.0.11, no React plugin, no tsconfig | Vite 8.4 + `@vitejs/plugin-react` 6 |
| UI | React 19.0.0 | React 19.3 |
| Language | `.tsx` files with no TypeScript install or type-checking | TypeScript 7.0, `strict`, type-checked in `npm run build` |
| Styling | Tailwind classes in the markup but Tailwind never installed, plus a `body { transform: scale(0.6) }` workaround | Tailwind CSS v4 via `@tailwindcss/vite` |
| Cloudinary | `@cloudinary/url-gen` 1.21.0, `@cloudinary/react` 1.14.1 | `@cloudinary/url-gen` 1.22.1 (`@cloudinary/react` removed, see below) |
| Tests | none | Vitest 5 |

## Audit findings (before)

`npm audit`: 6 vulnerabilities (5 high, 1 moderate), all in the Vite 6.0 dev/build toolchain:

| Package | Severity | Advisory |
| --- | --- | --- |
| rollup 4.0–4.58 | high | GHSA-mw96-cpmx-2vgc: arbitrary file write via path traversal |
| postcss ≤ 8.5.22 | high | GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849 |
| source-map-js 1.0–1.2.1 | high | GHSA-68fv-2mgg-jv7q: event-loop DoS |
| nanoid ≤ 3.3.17 | high | GHSA-xwg4-73v4-xw9w: integer overflow |
| vite ≤ 6.4.3 (via esbuild) | high | depends on vulnerable esbuild |
| esbuild ≤ 0.24.2 | moderate | GHSA-67mh-4wv8-2f99: any website can read dev-server responses |

`npm outdated`: `@cloudinary/react`, `@cloudinary/url-gen`, `react`, `react-dom`, `vite` (two major versions behind).

**After:** `npm audit` reports 0 vulnerabilities and `npm outdated` reports nothing.

## Cloudinary SDK review

- Neither `@cloudinary/url-gen` 1.22 nor `@cloudinary/react` 1.14 marks any API as `@deprecated`, so no deprecated methods were in use.
- `import { Cloudinary } from '@cloudinary/url-gen/index'` used a non-public deep path; it now uses the documented `@cloudinary/url-gen` entry point.
- **Bug fixed:** url-gen escapes commas and slashes in text layers but leaves `#` unencoded. A name such as `#1 Fan` turned the rest of the URL into a fragment and broke the preview. Text is now pre-escaped (`escapeOverlayText`) and covered by a test.
- Added `f_auto` and `q_auto` (they were missing, so every preview was served as JPEG).
- `@cloudinary/react`'s `<AdvancedImage>` was replaced with a plain `<img>`, because the preview needs control over preloading (see below). The package is no longer a dependency.

## Canvas configuration

The three hard-coded lists (colors, colors that get white text, colors that disallow a shadow) and the pixel offsets inside the JSX were merged into `src/config/products.ts`. Positions are in design units on a 500 px canvas and scale to any output size. `src/lib/preview.test.ts` checks that the new builder produces the same overlay URLs as the pre-refactor code.

## Preview caching

- Name and number input is debounced (350 ms) before a new URL is built, so typing no longer requests a new derivative (each one a `gen_recolor` run on non-native colors) on every keystroke.
- The next preview is downloaded and decoded off-screen while the current one stays visible. Responses for URLs that have since changed are ignored.
- An in-memory LRU cache (60 entries) of loaded URLs makes revisiting a combination instant.
- `gen_recolor` is skipped for the mockup's native color.
- Not done: Cloudinary fetch delivery is restricted on the `unique-boutique` cloud (HTTP 401), so caching the recolored base once per color and layering text over it with `l_fetch` is not possible without changing the account's security settings.

## Mockup assets: open item

Only `shirt-06` is publicly deliverable on `unique-boutique`. New base mockups (for example a cleaner studio-lit crew neck or a hoodie) have to be uploaded to the Cloudinary account, which needs account credentials. The template registry is ready for them: add an entry to `PRODUCT_TEMPLATES`, and the Product selector appears automatically.
