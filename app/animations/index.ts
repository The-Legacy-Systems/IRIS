/**
 * IRIS Animation System
 * Centralized animation utilities for the entire application
 *
 * This file exports all animation utilities from a single location.
 * Import animations from here instead of individual files.
 *
 * @example
 * import { pageLoadAnimations, hoverAnimations, useScrollReveal } from '@/animations';
 */

// Page load animations
export * from './pageLoadAnimations';

// Hover animations
export * from './hoverAnimations';

// Navigation animations
export * from './navAnimations';

// Scroll reveal hook and animations
export * from './useScrollReveal';

/**
 * Background animation classes
 * These are defined in index.css and used by the AnimatedBackground component
 */
export const backgroundAnimations = {
  // Animated orb classes
  orb1: 'animate-orb-1',
  orb2: 'animate-orb-2',
  orb3: 'animate-orb-3',
  orb4: 'animate-orb-4',

  // Orb base styles
  orbBase: 'absolute rounded-full blur-3xl',

  // Orb positioning and sizing
  orbs: {
    1: {
      className: 'absolute top-[20%] left-[15%] w-[600px] h-[600px] bg-primary/30 rounded-full blur-3xl animate-orb-1',
    },
    2: {
      className: 'absolute top-[25%] right-[15%] w-[700px] h-[700px] bg-accent/30 rounded-full blur-3xl animate-orb-2',
    },
    3: {
      className: 'absolute bottom-[25%] left-[25%] w-[550px] h-[550px] bg-primary/25 rounded-full blur-3xl animate-orb-3',
    },
    4: {
      className: 'absolute bottom-[30%] right-[25%] w-[500px] h-[500px] bg-accent/25 rounded-full blur-3xl animate-orb-4',
    },
  },

  // Container for background
  container: 'fixed inset-0 w-full h-full overflow-hidden pointer-events-none',
};

/**
 * Common animation combinations
 * Pre-built animation class combinations for common use cases
 */
export const commonAnimations = {
  // Animated card that scales on hover with purple glow
  interactiveCard: 'animate-scale-in transition-all duration-300 hover:scale-105 hover:iris-purple-glow-sm cursor-pointer',

  // Animated button with glow
  primaryButton: 'btn-animated hover-glow iris-glow-sm',

  // Page section entrance
  pageSection: 'animate-fade-in',

  // List item entrance
  listItem: 'animate-fade-in hover:bg-secondary/50 transition-all duration-200',

  // Header entrance
  pageHeader: 'animate-slide-up',

  // Floating animation
  float: 'animate-float',

  // Pulse glow
  pulseGlow: 'animate-pulse-glow',
};

/**
 * Utility function to combine animation classes
 */
export const combineAnimations = (...classes: (string | undefined | false)[]): string => {
  return classes.filter(Boolean).join(' ');
};

/**
 * Get delay style for staggered animations
 */
export const getDelayStyle = (index: number, baseDelay = 0.1, increment = 0.05): React.CSSProperties => {
  return { animationDelay: `${baseDelay + index * increment}s` };
};
