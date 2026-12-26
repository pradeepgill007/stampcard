import { Baloo_2, Fredoka, Titan_One } from 'next/font/google';

export const headline = Titan_One({ weight: '400', subsets: ['latin'], variable: '--home-head' });
export const reading = Baloo_2({ subsets: ['latin'], variable: '--home-text' });
/** The round letters of the logo. Only the pictures on phones and cards use them, so they are not loaded ahead. */
export const round = Fredoka({ subsets: ['latin'], preload: false });

/**
 * Loads fonts before a canvas draws with them, given as '600 20px Fredoka, spare font'. Only the
 * first name counts: the spare one is a local font that Android and Linux don't have.
 */
export const fontsReady = (...fonts: string[]) =>
  Promise.allSettled(fonts.map((font) => document.fonts.load(font.split(',')[0])));
