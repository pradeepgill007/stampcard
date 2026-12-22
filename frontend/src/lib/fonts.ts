import { Alfa_Slab_One, Baloo_2, Cormorant_Garamond, Fraunces, Fredoka, Oswald, Pacifico, Playfair_Display } from 'next/font/google';

// Master card display fonts; preload off so a page only downloads the one it shows.
const fraunces = Fraunces({ subsets: ['latin'], weight: '600', preload: false });
const playfair = Playfair_Display({ subsets: ['latin'], weight: '700', preload: false });
const oswald = Oswald({ subsets: ['latin'], weight: '600', preload: false });
const pacifico = Pacifico({ subsets: ['latin'], weight: '400', preload: false });
const alfa = Alfa_Slab_One({ subsets: ['latin'], weight: '400', preload: false });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: '700', preload: false });
const baloo = Baloo_2({ subsets: ['latin'], weight: '700', preload: false });
const fredoka = Fredoka({ subsets: ['latin'], weight: '600', preload: false });
const FONTS: Record<string, { className: string }> = { fraunces, playfair, oswald, pacifico, alfa, cormorant, baloo, fredoka };

export const fontClass = (key: string) => FONTS[key]?.className ?? '';
