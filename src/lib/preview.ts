import { Cloudinary, type CloudinaryImage } from '@cloudinary/url-gen';
import { format, quality } from '@cloudinary/url-gen/actions/delivery';
import { generativeRecolor } from '@cloudinary/url-gen/actions/effect';
import { source } from '@cloudinary/url-gen/actions/overlay';
import { fill } from '@cloudinary/url-gen/actions/resize';
import { Position, TextAlignment } from '@cloudinary/url-gen/qualifiers';
import { auto as autoFormat } from '@cloudinary/url-gen/qualifiers/format';
import { compass } from '@cloudinary/url-gen/qualifiers/gravity';
import { auto as autoQuality } from '@cloudinary/url-gen/qualifiers/quality';
import { text } from '@cloudinary/url-gen/qualifiers/source';
import { TextFit } from '@cloudinary/url-gen/qualifiers/textFit';
import { TextStyle } from '@cloudinary/url-gen/qualifiers/textStyle';

import type { NamePlacement, ProductTemplate, ShadowStyle, ShirtColor } from '../config/products';

export interface PreviewOptions {
  template: ProductTemplate;
  color: ShirtColor;
  name: string;
  number: string;
  font: string;
  shadow: ShadowStyle;
  /** Output edge length in pixels. Overlay positions scale with it. */
  size: number;
}

export function createCloudinary(cloudName: string): Cloudinary {
  return new Cloudinary({ cloud: { cloudName } });
}

/**
 * url-gen escapes commas, slashes and most reserved characters in text layers,
 * but leaves `#` untouched, which the browser then treats as the start of a URL
 * fragment, so the rest of the transformation is dropped. Pre-escaping it to
 * `%23` makes url-gen emit `%2523`, the double-encoded form Cloudinary expects
 * (the same form it uses for commas).
 */
export function escapeOverlayText(value: string): string {
  return value.replace(/#/g, '%23');
}

/** Shrinks the name font when any single word is too long to sit comfortably on the chest. */
export function nameFontSize(name: string, placement: NamePlacement): number {
  const longestWord = name
    .split(/\s+/)
    .reduce((longest, word) => (word.length > longest.length ? word : longest), '');
  const excess = longestWord.length - placement.shrinkAfterChars;
  if (excess <= 0) return placement.fontSize;
  const reduction = Math.floor(excess / 2) * 7;
  return Math.max(placement.minFontSize, placement.fontSize - reduction);
}

function textLayer(value: string, font: string, fontSize: number, color: string) {
  return text(
    escapeOverlayText(value),
    new TextStyle(font, fontSize).fontWeight('bold').textAlignment(TextAlignment.center())
  ).textColor(color);
}

function northPosition(x: number, y: number) {
  const position = new Position().gravity(compass('north')).offsetY(y);
  return x === 0 ? position : position.offsetX(x);
}

export function buildPreviewImage(cld: Cloudinary, options: PreviewOptions): CloudinaryImage {
  const { template, color, name, number, font, shadow, size } = options;
  const scale = size / template.designSize;
  const px = (units: number) => Math.round(units * scale);

  let img = cld.image(template.publicId).resize(fill().width(size).height(size));

  if (color.value !== template.nativeColor) {
    img = img.effect(generativeRecolor(template.recolorTarget, color.value));
  }

  const num = template.number;
  img = img.overlay(
    source(textLayer(number, 'Arial', px(num.fontSize), color.textColor)).position(
      northPosition(px(num.offsetX), px(num.top))
    )
  );

  const placement = template.name;
  const fontSize = px(nameFontSize(name, placement));
  const fit = TextFit.size(px(placement.maxWidth), px(placement.maxHeight));
  const shadowOffsets = shadow === 'black' && color.allowShadow ? template.shadowOffsets : [];

  // Shadows first so the coloured name is drawn on top of them.
  for (const offset of shadowOffsets) {
    img = img.overlay(
      source(textLayer(name, font, fontSize, 'black').textFit(fit)).position(
        northPosition(px(placement.offsetX + offset.x), px(placement.top + offset.y))
      )
    );
  }

  img = img.overlay(
    source(textLayer(name, font, fontSize, color.textColor).textFit(fit)).position(
      northPosition(px(placement.offsetX), px(placement.top))
    )
  );

  // f_auto + q_auto: WebP/AVIF where supported, and the smallest file that still looks right.
  return img.delivery(format(autoFormat())).delivery(quality(autoQuality()));
}

export function buildPreviewUrl(cld: Cloudinary, options: PreviewOptions): string {
  return buildPreviewImage(cld, options).toURL();
}
