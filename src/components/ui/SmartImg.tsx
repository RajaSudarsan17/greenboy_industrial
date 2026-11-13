'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import { FALLBACK_IMG, optimizedSrc, type ImgWidth } from '@/lib/img';
import { themedSrc } from '@/lib/theme';
import { useIsLight } from '@/hooks/useIsLight';

interface SmartImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  width?: ImgWidth;
  loadedClassName?: string;
  themed?: boolean;
}

export default function SmartImg({
  src,
  width = 828,
  loadedClassName = 'in',
  themed = true,
  className = '',
  alt = '',
  onLoad,
  onError,
  ...rest
}: SmartImgProps) {
  const ref = useRef<HTMLImageElement>(null);
  const light = useIsLight();
  const [current, setCurrent] = useState(() => optimizedSrc(themedSrc(src, themed), width));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setCurrent(optimizedSrc(themedSrc(src, themed && light), width));
    setLoaded(false);
  }, [src, width, light, themed]);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) setLoaded(true);
      else if (current !== FALLBACK_IMG) setCurrent(FALLBACK_IMG);
    }
  }, [current]);

  return (
    <img
      ref={ref}
      src={current}
      alt={alt}
      decoding="async"
      className={`${className} ${loaded ? loadedClassName : ''}`.trim()}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        if (current !== FALLBACK_IMG) setCurrent(FALLBACK_IMG);
        onError?.(e);
      }}
      {...rest}
    />
  );
}
