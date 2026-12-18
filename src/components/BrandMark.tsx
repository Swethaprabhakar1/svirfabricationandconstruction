import { LOGO_IMAGE } from '../data/company';

export type BrandMarkSize = 'sm' | 'md' | 'lg';
export type BrandMarkSurface = 'light' | 'dark';

interface BrandMarkProps {
  size?: BrandMarkSize;
  surface?: BrandMarkSurface;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}

const SIZE_CLASSES: Record<BrandMarkSize, string> = {
  sm: 'w-[96px] h-[44px]',
  md: 'w-[170px] h-[78px]',
  lg: 'w-[228px] sm:w-[262px] h-[104px] sm:h-[120px]',
};

const SURFACE_CLASSES: Record<BrandMarkSurface, string> = {
  light: 'border-[#E5E7EB]',
  dark: 'border-white/15',
};

export function BrandMark({
  size = 'sm',
  surface = 'dark',
  className = '',
  decorative = false,
  priority = false,
}: BrandMarkProps) {
  return (
    <span
      className={`inline-block bg-white rounded-sm border overflow-hidden shrink-0 ${SIZE_CLASSES[size]} ${SURFACE_CLASSES[surface]} ${className}`.trim()}
    >
      <img
        src={LOGO_IMAGE}
        alt={decorative ? '' : 'SVIR Fabrication And Construction logo'}
        aria-hidden={decorative || undefined}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain object-center"
      />
    </span>
  );
}
