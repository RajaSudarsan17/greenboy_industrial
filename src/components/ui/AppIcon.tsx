'use client';

import React from 'react';
import { OUTLINE, SOLID } from './iconRegistry';

const QuestionMarkCircleIcon = OUTLINE.QuestionMarkCircleIcon;

type IconVariant = 'outline' | 'solid';

interface IconProps {
  name: string;
  variant?: IconVariant;
  size?: number;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  [key: string]: any;
}

function Icon({
  name,
  variant = 'outline',
  size = 24,
  className = '',
  onClick,
  disabled = false,
  ...props
}: IconProps) {
  const IconComponent = ((variant === 'solid' && SOLID[name]) || OUTLINE[name]) as
    React.ComponentType<any> | undefined;
  if (!IconComponent && process.env.NODE_ENV !== 'production') {
    console.warn(`AppIcon: "${name}" is not in iconRegistry; run npm run icons`);
  }

  if (!IconComponent) {
    return (
      <QuestionMarkCircleIcon
        data-icon-missing={name}
        width={size}
        height={size}
        className={`text-gray-400 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        onClick={disabled ? undefined : onClick}
        {...props}
      />
    );
  }

  return (
    <IconComponent
      width={size}
      height={size}
      className={`${disabled ? 'opacity-50 cursor-not-allowed' : onClick ? 'cursor-pointer hover:opacity-80' : ''} ${className}`}
      onClick={disabled ? undefined : onClick}
      {...props}
    />
  );
}

export default Icon;
