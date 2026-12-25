import { Urbanist } from 'next/font/google';

// One font for headlines and reading (--text).
// preload off, so a page only downloads the fonts it shows (as in lib/fonts.ts).
export const urbanist = Urbanist({ subsets: ['latin'], preload: false, variable: '--text' });
