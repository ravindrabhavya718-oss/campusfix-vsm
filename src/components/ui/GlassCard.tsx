import { motion, type HTMLMotionProps } from 'framer-motion';
import React from 'react';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  variant?: 'default' | 'strong' | 'subtle';
  interactive?: boolean;
  sheen?: boolean;
  className?: string;
}

export function GlassCard({
  children,
  variant = 'default',
  interactive = false,
  sheen = false,
  className = '',
  ...rest
}: GlassCardProps) {
  const surfaceClass =
    variant === 'strong'
      ? 'glass-panel-strong'
      : variant === 'subtle'
        ? 'glass-subtle'
        : 'glass-panel';

  return (
    <motion.div
      whileHover={interactive ? { y: -3, transition: { duration: 0.2 } } : undefined}
      className={`glass-edge rounded-2xl ${surfaceClass} ${sheen ? 'gloss-sheen' : ''} ${
        interactive ? 'transition-colors hover:border-[var(--glass-border-strong)]' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
