import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
}

export function Button({ asChild = false, variant = 'primary', style, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    paddingInline: '14px',
    paddingBlock: '8px',
    borderRadius: 'var(--ffapp-radius-md, 10px)',
    border: variant === 'secondary' ? '1px solid var(--ffapp-border-default, #cbd5e1)' : 'none',
    backgroundColor:
      variant === 'primary'
        ? 'var(--ffapp-accent-primary, #4338ca)'
        : variant === 'secondary'
          ? 'var(--ffapp-bg-surface, #ffffff)'
          : 'transparent',
    color:
      variant === 'primary'
        ? 'var(--ffapp-accent-text, #ffffff)'
        : 'var(--ffapp-text-primary, #0f172a)',
    fontWeight: 600,
    fontSize: '14px',
    cursor: 'pointer',
    ...style,
  };

  return <Comp style={baseStyle} {...props} />;
}
