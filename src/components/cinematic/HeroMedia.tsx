'use client';

import SmartImg from '@/components/ui/SmartImg';
import { optimizedSrc } from '@/lib/img';
import { lightMedia } from './media';

export default function HeroMedia({
  src,
  lightSrc,
  wideSrc,
}: {
  src: string;
  lightSrc?: string;
  wideSrc?: string;
}) {
  const light = wideSrc ? null : lightSrc ? lightMedia(lightSrc) : lightMedia(src);
  const cls = 'cine-hero-media absolute inset-0 h-full w-full object-cover';
  const main = (
    <SmartImg
      src={src}
      width={1920}
      themed={!wideSrc}
      loading="eager"
      fetchPriority="high"
      className={`${cls} ${light || wideSrc ? 'hero-dark' : 'hero-filtered'} ${wideSrc ? 'hero-scene' : ''}`}
    />
  );
  return (
    <>
      {wideSrc ? (
        <picture>
          <source media="(min-width: 768px)" srcSet={optimizedSrc(wideSrc, 1920)} />
          {main}
        </picture>
      ) : (
        main
      )}
      {light && (
        <SmartImg
          src={light}
          width={1920}
          loading="lazy"
          fetchPriority="high"
          className={`${cls} hero-light`}
        />
      )}
    </>
  );
}
