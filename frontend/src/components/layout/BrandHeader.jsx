import { memo } from 'react';
import logo from '../../assets/logo.png'

export const BrandLogo = memo(({ className = 'h-8 w-auto object-contain', alt = 'GoCargo' }) => (
  <img
    src={logo}
    alt={alt}
    className={className}
    draggable={false}
  />
));
BrandLogo.displayName = 'BrandLogo';

export const BrandHeader = memo(({
  title,
  subtitle,
  className = '',
  textColor = 'text-grey-900',
  logoClassName = 'h-10 w-auto object-contain',
}) => (
  <div className={`flex flex-col items-center gap-1.5 ${className}`}>
    <BrandLogo className={logoClassName} />

    {/* Optional Page Headings */}
    {title && (
      <h2 className={` fontSize:heading fontWeight:medium tracking-tight mt-1.5 ${textColor}`}>
        {title}
      </h2>
    )}
    {subtitle && (
      <p className="text-sm text-neutral-400 text-center">
        {subtitle}
      </p>
    )}
  </div>
));

BrandHeader.displayName = 'BrandHeader';