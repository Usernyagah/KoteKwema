import { ImgHTMLAttributes } from 'react';
import { getOptimizedImageUrl, getResponsiveSrcSet } from '@/utils/cloudinary';

interface LazyImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  placeholder?: string;
  threshold?: number;
  widthHint?: number;
  responsiveWidths?: number[];
  priority?: boolean;
}

const LazyImage = ({
  src,
  alt,
  placeholder: _placeholder,
  threshold: _threshold,
  widthHint = 1200,
  responsiveWidths = [400, 800, 1200],
  priority = false,
  className = '',
  sizes,
  ...props
}: LazyImageProps) => {
  const optimizedSrc = getOptimizedImageUrl(src, {
    width: widthHint,
    crop: 'limit',
    quality: 'auto',
    format: 'auto',
  });
  const srcSet = getResponsiveSrcSet(src, responsiveWidths);

  return (
    <img
      src={optimizedSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes || '(max-width: 768px) 100vw, 1200px' : undefined}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      {...props}
    />
  );
};

export default LazyImage;
