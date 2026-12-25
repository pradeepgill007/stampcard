import type { ReactNode } from 'react';

// The flat pictures of themes 2, 3 and 4, on a 440×440 canvas. The scan label sits on top (--y in themes.css).
const B = 'var(--brand)';
const A = 'var(--accent)';

const times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const spin = (n: number, i: number) => `rotate(${(360 / n) * i} 220 220)`;
const LEAF = 'M0 0C-20 -14 -20 -44 0 -62C20 -44 20 -14 0 0Z';

const Pic = ({ children }: { children: ReactNode }) => (
  <svg className="pic" viewBox="0 0 440 440" overflow="visible" aria-hidden="true">
    {children}
  </svg>
);

/** 2 Minze: a scoop of ice cream. */
export const IceCream = () => (
  <Pic>
    <path d="M100 285H340L236 432Q220 450 204 432Z" fill={B} />
    <circle cx="220" cy="26" r="24" fill={B} />
    <circle cx="220" cy="182" r="148" fill={A} />
    {[116, 168, 220, 272, 324].map((x, i) => (
      <circle key={x} cx={x} cy={i % 2 ? 300 : 272} r="32" fill={A} />
    ))}
  </Pic>
);

/** 6 Tanne: an arch with two branches. */
export const Arch = () => (
  <Pic>
    <path d="M60 440V180a160 160 0 0 1 320 0V440Z" fill={B} />
    <path d="M76 440V180a144 144 0 0 1 288 0V440" fill="none" stroke={A} strokeWidth="3" />
    <circle cx="220" cy="92" r="24" fill={A} />
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${220 + s * 62} 440) scale(${s} 1) rotate(24)`} fill={A}>
        <path d="M0 0V-118" stroke={A} strokeWidth="4" />
        <path d={LEAF} transform="translate(0 -104) scale(.7)" />
        {[-24, -56, -88].map((y) => (
          <g key={y} transform={`translate(0 ${y}) scale(.68)`}>
            <path d={LEAF} transform="rotate(56)" />
            <path d={LEAF} transform="rotate(-56)" />
          </g>
        ))}
      </g>
    ))}
  </Pic>
);

/** 9 Salbei: a wreath. */
export const Wreath = () => (
  <Pic>
    <circle cx="220" cy="220" r="172" fill="none" stroke={B} strokeWidth="4" />
    {times(18, (i) => (
      <g key={i} transform={spin(18, i)}>
        <path d={LEAF} fill={B} transform="translate(220 48) rotate(52) scale(.95)" />
        <path d={LEAF} fill={i % 3 ? B : A} transform="translate(220 48) rotate(128) scale(.8)" />
        {i % 3 === 1 && <circle cx="232" cy="24" r="9" fill={A} />}
      </g>
    ))}
  </Pic>
);
