'use client';

import { themedSrc } from '@/lib/theme';
import { useIsLight } from '@/hooks/useIsLight';
import React, { useEffect, useState } from 'react';
import Image, { type ImageLoader } from 'next/image';
import { optimizedSrc, widthFor } from '@/lib/img';

interface AppImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  quality?: number;
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  fill?: boolean;
  sizes?: string;
  onClick?: () => void;
  fallbackSrc?: string;
  [key: string]: any;
}

const isMedia = (src: string) => src.startsWith('/media/') && src.endsWith('.webp');

const mediaLoader: ImageLoader = ({ src, width }) =>
  optimizedSrc(src, width <= 640 ? 640 : width <= 1080 ? 1080 : 1920);

function AppImage({
  src,
  alt,
  width,
  height,
  className = '',
  priority = false,
  quality = 75,
  placeholder = 'empty',
  blurDataURL,
  fill = false,
  sizes,
  onClick,
  fallbackSrc = '/assets/images/mx-fallback.svg',
  ...props
}: AppImageProps) {
  const light = useIsLight();
  const [imageSrc, setImageSrc] = useState(() => themedSrc(src, true));
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    setImageSrc(themedSrc(src, light));
  }, [src, light]);

  const isExternal = imageSrc.startsWith('http://') || imageSrc.startsWith('https://');
  const isLocal =
    imageSrc.startsWith('/') || imageSrc.startsWith('./') || imageSrc.startsWith('data:');

  const handleError = () => {
    if (!hasError && imageSrc !== fallbackSrc) {
      setImageSrc(fallbackSrc);
      setHasError(true);
    }
    setIsLoading(false);
  };

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const commonClassName = `${className} ${isLoading ? 'bg-muted' : ''} ${onClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`;

  if (isExternal && !isLocal) {
    const imgStyle: React.CSSProperties = {};
    const optimised = optimizedSrc(imageSrc, widthFor(width));
    const loadHints = {
      loading: priority ? ('eager' as const) : ('lazy' as const),
      decoding: 'async' as const,
      ...(priority ? { fetchPriority: 'high' as const } : {}),
    };

    if (width) imgStyle.width = width;
    if (height) imgStyle.height = height;

    if (fill) {
      return (
        <div
          className={`relative ${className}`}
          style={{ width: width || '100%', height: height || '100%' }}
        >
          <img
            {...loadHints}
            src={optimised}
            alt={alt}
            className={`${commonClassName} absolute inset-0 w-full h-full object-cover`}
            onError={handleError}
            onLoad={handleLoad}
            onClick={onClick}
            style={imgStyle}
            {...props}
          />
        </div>
      );
    }

    return (
      <img
        {...loadHints}
        src={optimised}
        alt={alt}
        className={commonClassName}
        onError={handleError}
        onLoad={handleLoad}
        onClick={onClick}
        style={imgStyle}
        {...props}
      />
    );
  }

  const media = isMedia(imageSrc);
  const autoSizes = media && !priority ? 'auto, 100vw' : '100vw';
  const imageProps = {
    src: imageSrc,
    alt,
    className: commonClassName,
    priority,
    quality,
    placeholder,
    blurDataURL,
    unoptimized: !media,
    ...(media ? { loader: mediaLoader } : {}),
    onError: handleError,
    onLoad: handleLoad,
    onClick,
    ...props,
  };

  if (fill) {
    return (
      <div className={`relative ${className}`}>
        <Image
          {...imageProps}
          alt={alt}
          fill
          sizes={sizes || autoSizes}
          style={{ objectFit: 'cover' }}
        />
      </div>
    );
  }

  return (
    <Image
      {...imageProps}
      alt={alt}
      width={width || 400}
      height={height || 300}
      {...(media ? { sizes: sizes || autoSizes } : {})}
    />
  );
}

export default AppImage;
