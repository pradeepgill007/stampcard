import { Alfa_Slab_One, Baloo_2, Cormorant_Garamond, Fraunces, Fredoka, Oswald, Pacifico, Playfair_Display } from 'next/font/google';

// Master card display fonts; preload off so a page only downloads the one it shows.
const FONTS: Record<string, { className: string }> = {
  fraunces: Fraunces({ subsets: ['latin'], weight: '600', preload: false }),
  playfair: Playfair_Display({ subsets: ['latin'], weight: '700', preload: false }),
  oswald: Oswald({ subsets: ['latin'], weight: '600', preload: false }),
  pacifico: Pacifico({ subsets: ['latin'], weight: '400', preload: false }),
  alfa: Alfa_Slab_One({ subsets: ['latin'], weight: '400', preload: false }),
  cormorant: Cormorant_Garamond({ subsets: ['latin'], weight: '700', preload: false }),
  baloo: Baloo_2({ subsets: ['latin'], weight: '700', preload: false }),
  fredoka: Fredoka({ subsets: ['latin'], weight: '600', preload: false }),
};

export const fontClass = (key: string) => FONTS[key]?.className ?? '';
