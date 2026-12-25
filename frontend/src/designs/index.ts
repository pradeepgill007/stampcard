import { urbanist } from './fonts';
import './base.css';
import './01-stickrahmen.css';
import './themes.css';
import './public.css';

/** The designs, by the number in /owner1 to /owner4. All share one layout and font. */
export const designs: Record<string, string> = {
  1: 'Stickrahmen',
  2: 'Minze',
  3: 'Tanne',
  4: 'Salbei',
};

export const themeClass = (n: string) => `o ${n === '1' ? '' : 'th'} d${n} ${urbanist.variable}`;
