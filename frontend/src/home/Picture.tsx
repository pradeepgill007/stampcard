/** A picture that only decorates. The files are small and already have the right size, so next/image has nothing to do. */
export function Picture({ src, className, lazy }: { src: string; className?: string; lazy?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element -- see above
  return <img src={src} alt="" className={className} loading={lazy ? 'lazy' : undefined} />;
}
