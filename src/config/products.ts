/**
 * Product canvas configuration.
 *
 * Every position and size below is expressed in "design units" on a square
 * canvas of `designSize` (500). The preview builder scales them to whatever
 * output size is requested, so the name and number land in the same place on
 * the shirt at 500px, 1000px (retina) or any other render size.
 */

export interface TextPlacement {
  /** Distance from the top edge of the canvas to the top of the text box. */
  top: number;
  /** Horizontal shift from the centre line (positive = right). */
  offsetX: number;
  /** Default font size in design units. */
  fontSize: number;
}

export interface NamePlacement extends TextPlacement {
  /** The name is fitted (c_fit) into this box so long names never overflow the print area. */
  maxWidth: number;
  maxHeight: number;
  /** Floor for the auto-shrinking font size. */
  minFontSize: number;
  /** Words longer than this many characters start shrinking the font. */
  shrinkAfterChars: number;
}

export interface ProductTemplate {
  id: string;
  label: string;
  /** Public ID of the base mockup in the Cloudinary media library. */
  publicId: string;
  /** Object prompt passed to gen_recolor, e.g. "shirt". */
  recolorTarget: string;
  /** Colour the mockup was photographed in; choosing it skips gen_recolor entirely. */
  nativeColor: string;
  designSize: number;
  number: TextPlacement;
  name: NamePlacement;
  /** Drop-shadow copies of the name, drawn beneath it at these offsets. */
  shadowOffsets: ReadonlyArray<{ x: number; y: number }>;
}

export const PRODUCT_TEMPLATES: readonly ProductTemplate[] = [
  {
    id: 'crew-tee',
    label: 'Crew-neck T-shirt',
    publicId: 'shirt-06',
    recolorTarget: 'shirt',
    nativeColor: 'blue',
    designSize: 500,
    number: { top: 140, offsetX: 0, fontSize: 60 },
    name: {
      top: 200,
      offsetX: 0,
      fontSize: 40,
      minFontSize: 20,
      shrinkAfterChars: 8,
      maxWidth: 180,
      maxHeight: 220,
    },
    shadowOffsets: [
      { x: 4, y: 4 },
      { x: 8, y: 8 },
    ],
  },
];

export interface ShirtColor {
  value: string;
  label: string;
  /** Text colour with enough contrast against this shirt colour. */
  textColor: 'white' | 'black';
  /** A black drop shadow only reads well on dark shirts. */
  allowShadow: boolean;
}

export const SHIRT_COLORS: readonly ShirtColor[] = [
  { value: 'blue', label: 'Blue', textColor: 'white', allowShadow: true },
  { value: 'maroon', label: 'Maroon', textColor: 'white', allowShadow: true },
  { value: 'lightblue', label: 'Light blue', textColor: 'black', allowShadow: false },
  { value: 'purple', label: 'Purple', textColor: 'white', allowShadow: true },
  { value: 'green', label: 'Green', textColor: 'white', allowShadow: true },
  { value: 'black', label: 'Black', textColor: 'white', allowShadow: false },
  { value: 'white', label: 'White', textColor: 'black', allowShadow: false },
  { value: 'orange', label: 'Orange', textColor: 'black', allowShadow: false },
  { value: 'red', label: 'Red', textColor: 'black', allowShadow: false },
  { value: 'beige', label: 'Beige', textColor: 'black', allowShadow: false },
];

export const FONTS = [
  { label: 'Arial (default)', value: 'Arial' },
  // Custom fonts must be uploaded to Cloudinary as authenticated raw files.
  { label: 'Alex Brush', value: 'AlexBrush-Regular.ttf' },
] as const;

export type ShadowStyle = 'none' | 'black';

export const SHADOW_OPTIONS: ReadonlyArray<{ label: string; value: ShadowStyle }> = [
  { label: 'None', value: 'none' },
  { label: 'Black', value: 'black' },
];

export const NAME_MAX_LENGTH = 35;
export const NUMBER_MAX_LENGTH = 3;
