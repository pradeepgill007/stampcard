'use client';

import Link from 'next/link';
import { type ComponentType, type CSSProperties, type MouseEvent, useEffect, useRef, useState } from 'react';
import { headline, reading } from './fonts';
import './home.css';
import { calm } from './motion';
import { Bubbles } from './sections/Bubbles';
import { CardMaker } from './sections/CardMaker';
import { Closing } from './sections/Closing';
import { Faq } from './sections/Faq';
import { Hero } from './sections/Hero';
import { Price } from './sections/Price';
import { ShopPath } from './sections/ShopPath';
import { ShopPhone } from './sections/ShopPhone';
import { Steps } from './sections/Steps';
import { Toys } from './sections/Toys';
import { Wallet } from './sections/Wallet';
import { useTexts } from './useTexts';

interface Section {
  /** The class for its styles in home.css, and the target for links in the header. */
  name: string;
  Content: ComponentType;
  color: string;
  /** Color of the header above it, where it differs from `color`. */
  header?: string;
}

/** The page from top to bottom. To move or remove a section, change this list: the hills between the sections and the
 *  color of the header follow. */
const SECTIONS: Section[] = [
  { name: 'hero', Content: Hero, color: '#e6f7cd' },
  { name: 'steps', Content: Steps, color: '#fff' },
  { name: 'toys', Content: Toys, color: '#fff6cb', header: '#fff9d9' },
  { name: 'path', Content: ShopPath, color: '#e6f7cd' },
  { name: 'phone-shops', Content: ShopPhone, color: '#fff3b8' },
  { name: 'bubbles', Content: Bubbles, color: '#cbecff' },
  { name: 'wallet', Content: Wallet, color: '#e6f7cd' },
  { name: 'maker', Content: CardMaker, color: '#fff' },
  { name: 'price', Content: Price, color: '#d3efff' },
  { name: 'faq', Content: Faq, color: '#e6f7cd' },
  { name: 'closing', Content: Closing, color: '#fff3b8' },
];
const FOOTER = '#fff3b8';

/** The public homepage for shop owners. */
export function HomePage() {
  const { lang, t } = useTexts();
  const main = useRef<HTMLElement>(null);
  const [top, setTop] = useState(SECTIONS[0]);

  // The header takes the color of the section under it.
  useEffect(() => {
    const sections = [...main.current!.children];
    let frame = 0;
    const look = () => {
      frame = 0;
      const passed = sections.filter((s) => s.getBoundingClientRect().top <= 34);
      setTop(SECTIONS[Math.max(0, passed.length - 1)]);
    };
    const go = () => {
      frame ||= requestAnimationFrame(look);
    };
    go();
    addEventListener('scroll', go, { passive: true });
    addEventListener('resize', go);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', go);
      removeEventListener('resize', go);
    };
  }, []);

  return (
    <div className={`home ${headline.variable} ${reading.variable}`} lang={lang}>
      <Header color={top.header ?? top.color} />
      <main ref={main}>
        {SECTIONS.map(({ name, Content, color }, i) => (
          <section
            key={name}
            id={name}
            className={name}
            style={{ '--here': color, '--next': SECTIONS[i + 1]?.color ?? FOOTER } as CSSProperties}
          >
            <Content />
            <span className="hill" />
          </section>
        ))}
      </main>
      <footer style={{ background: FOOTER }}>
        <span>© 2026 Stammstempel</span>
        <Link href="/login">{t.login}</Link>
      </footer>
    </div>
  );
}

const LINKS = [
  ['steps', 'steps'],
  ['toys', 'shops'],
  ['price', 'price'],
  ['faq', 'faq'],
] as const;

function Header({ color }: { color: string }) {
  const { lang, setLang, t } = useTexts();

  /** Glides to the target of a link on this page. */
  function glide(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const behavior = calm() ? 'auto' : 'smooth';
    const target = document.getElementById(e.currentTarget.hash.slice(1));
    if (target) target.scrollIntoView({ behavior });
    else scrollTo({ top: 0, behavior });
  }

  return (
    <header style={{ '--header': color } as CSSProperties}>
      <a href="#top" className="logo" onClick={glide}>
        {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing to optimize */}
        <img src="/logo.svg" alt="Stammstempel" width={135} height={40} />
      </a>
      <nav>
        {LINKS.map(([section, word]) => (
          <a key={section} href={`#${section}`} onClick={glide}>
            {t.nav[word]}
          </a>
        ))}
      </nav>
      <Link href="/login" className="login">
        {t.login}
      </Link>
      <div className="languages" role="group" aria-label={t.language}>
        {(['de', 'en'] as const).map((l) => (
          <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  );
}
