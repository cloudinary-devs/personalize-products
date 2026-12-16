import { useMemo, useState, type ChangeEvent } from 'react';

import {
  FONTS,
  NAME_MAX_LENGTH,
  NUMBER_MAX_LENGTH,
  PRODUCT_TEMPLATES,
  SHADOW_OPTIONS,
  SHIRT_COLORS,
  type ShadowStyle,
} from './config/products';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { usePreloadedImage } from './hooks/usePreloadedImage';
import { buildPreviewUrl, createCloudinary } from './lib/preview';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'unique-boutique';
const PREVIEW_SIZE = 500;
/** Wait for a pause in typing before requesting a new derivative from Cloudinary. */
const TEXT_DEBOUNCE_MS = 350;

const cld = createCloudinary(CLOUD_NAME);

const fieldClass =
  'w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400';
const labelClass = 'mb-1 block text-sm font-semibold text-gray-900';

export default function App() {
  const [templateId, setTemplateId] = useState(PRODUCT_TEMPLATES[0].id);
  const [name, setName] = useState('John');
  const [number, setNumber] = useState('10');
  const [colorValue, setColorValue] = useState(PRODUCT_TEMPLATES[0].nativeColor);
  const [font, setFont] = useState<string>(FONTS[0].value);
  const [shadow, setShadow] = useState<ShadowStyle>('none');

  const template = PRODUCT_TEMPLATES.find((t) => t.id === templateId) ?? PRODUCT_TEMPLATES[0];
  const color = SHIRT_COLORS.find((c) => c.value === colorValue) ?? SHIRT_COLORS[0];
  const effectiveShadow: ShadowStyle = color.allowShadow ? shadow : 'none';

  const errors = {
    name: name.trim() ? '' : 'Name cannot be empty.',
    number: number.trim() ? '' : 'Number cannot be empty.',
  };

  const debouncedName = useDebouncedValue(name.trim(), TEXT_DEBOUNCE_MS);
  const debouncedNumber = useDebouncedValue(number.trim(), TEXT_DEBOUNCE_MS);

  const previewUrl = useMemo(() => {
    if (!debouncedName || !debouncedNumber) return null;
    return buildPreviewUrl(cld, {
      template,
      color,
      name: debouncedName,
      number: debouncedNumber,
      font,
      shadow: effectiveShadow,
      size: PREVIEW_SIZE,
    });
  }, [template, color, debouncedName, debouncedNumber, font, effectiveShadow]);

  const preview = usePreloadedImage(previewUrl);
  const hasErrors = Boolean(errors.name || errors.number);

  const handleNumberChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNumber(e.target.value.replace(/\D/g, '').slice(0, NUMBER_MAX_LENGTH));
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-bold text-gray-900">Customize Your T-Shirt</h1>

      <div className="relative flex aspect-square w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
        {hasErrors ? (
          <p className="px-6 text-center text-gray-500">
            Please enter valid details to generate the T-shirt preview.
          </p>
        ) : preview.src ? (
          <img
            src={preview.src}
            width={PREVIEW_SIZE}
            height={PREVIEW_SIZE}
            alt={`${color.label} ${template.label.toLowerCase()} printed with number ${debouncedNumber} and name ${debouncedName}`}
            className={`h-full w-full object-contain transition-opacity duration-200 ${preview.isUpdating ? 'opacity-60' : 'opacity-100'}`}
          />
        ) : (
          <div className="h-full w-full animate-pulse bg-gray-100" aria-hidden="true" />
        )}

        {!hasErrors && preview.isUpdating && (
          <span
            role="status"
            className="absolute bottom-3 right-3 rounded-full bg-gray-900/80 px-3 py-1 text-xs font-medium text-white"
          >
            Updating preview…
          </span>
        )}
      </div>
      {preview.error && !hasErrors && (
        <p role="alert" className="text-sm text-red-600">
          {preview.error}
        </p>
      )}

      <form className="flex w-full flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
        {PRODUCT_TEMPLATES.length > 1 && (
          <div>
            <label htmlFor="template" className={labelClass}>
              Product
            </label>
            <select
              id="template"
              value={template.id}
              onChange={(e) => setTemplateId(e.target.value)}
              className={fieldClass}
            >
              {PRODUCT_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="name" className={labelClass}>
            Name (max {NAME_MAX_LENGTH} characters)
          </label>
          <input
            id="name"
            type="text"
            value={name}
            maxLength={NAME_MAX_LENGTH}
            onChange={(e) => setName(e.target.value.slice(0, NAME_MAX_LENGTH))}
            aria-invalid={Boolean(errors.name)}
            className={fieldClass}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="number" className={labelClass}>
            Number
          </label>
          <input
            id="number"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={number}
            onChange={handleNumberChange}
            aria-invalid={Boolean(errors.number)}
            className={fieldClass}
          />
          {errors.number && <p className="mt-1 text-sm text-red-600">{errors.number}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="color" className={labelClass}>
              Color
            </label>
            <select
              id="color"
              value={color.value}
              onChange={(e) => setColorValue(e.target.value)}
              className={fieldClass}
            >
              {SHIRT_COLORS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="font" className={labelClass}>
              Font
            </label>
            <select id="font" value={font} onChange={(e) => setFont(e.target.value)} className={fieldClass}>
              {FONTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="shadow" className={labelClass}>
              Shadow
            </label>
            <select
              id="shadow"
              value={effectiveShadow}
              onChange={(e) => setShadow(e.target.value as ShadowStyle)}
              disabled={!color.allowShadow}
              title={color.allowShadow ? undefined : 'Shadows are only available on dark shirt colors'}
              className={fieldClass}
            >
              {SHADOW_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </main>
  );
}
