import { Alfa_Slab_One, Baloo_2, Fredoka, Oswald, Pacifico } from 'next/font/google';

// Master card display fonts; preload off so a page only downloads the one it shows.
const oswald = Oswald({ subsets: ['latin'], weight: '600', preload: false });
const pacifico = Pacifico({ subsets: ['latin'], weight: '400', preload: false });
const alfa = Alfa_Slab_One({ subsets: ['latin'], weight: '400', preload: false });
const baloo = Baloo_2({ subsets: ['latin'], weight: '700', preload: false });
const fredoka = Fredoka({ subsets: ['latin'], weight: '600', preload: false });
const FONTS: Record<string, { className: string }> = { oswald, pacifico, alfa, baloo, fredoka };

export const fontClass = (key: string) => FONTS[key]?.className ?? '';
