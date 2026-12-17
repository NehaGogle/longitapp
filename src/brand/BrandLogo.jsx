import React from 'react';

const FULL_LOGO = `${import.meta.env.BASE_URL}brand/longitapp-mark.png`;
const ICON_LOGO = `${import.meta.env.BASE_URL}brand/longitapp-mark-small.png`;

/**
 * The full logo and compact icon use the same approved artwork at two sizes.
 */
export default function BrandLogo({
  variant = 'full',
  surface = 'dark',
  className = '',
  alt = 'Longitapp logo',
  ...rest
}){
  const src = variant === 'icon' ? ICON_LOGO : FULL_LOGO;
  return <img
    src={src}
    alt={alt}
    className={`lt-brand-logo lt-brand-logo--${variant} lt-brand-logo--${surface} ${className}`.trim()}
    decoding="async"
    {...rest}
  />;
}
