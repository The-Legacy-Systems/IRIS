/**
 * Page load entrance animations
 * These animations play when a page first loads
 */

export const pageLoadAnimations = {
  // Header/Title animations
  header: 'animate-slide-up',
  headerWithDelay: (delay: number) => `animate-slide-up stagger-${delay}`,

  // Card entrance animations
  card: 'animate-scale-in',
  cardWithDelay: (delay: number) => `animate-scale-in stagger-${delay}`,

  // Fade in animations
  fade: 'animate-fade-in',
  fadeWithDelay: (delay: number) => `animate-fade-in stagger-${delay}`,

  // List item animations (with index-based delays)
  listItem: (index: number, baseDelay = 0.1, increment = 0.05) => ({
    className: 'animate-fade-in',
    style: { animationDelay: `${baseDelay + index * increment}s` }
  }),

  // Grid item animations
  gridItem: (index: number, baseDelay = 0.1, increment = 0.1) => ({
    className: 'animate-scale-in',
    style: { animationDelay: `${baseDelay + index * increment}s` }
  }),

  // Section animations
  section: (delay: number = 1) => `animate-fade-in stagger-${delay}`,
};

/**
 * Stagger delay classes (1-8)
 * Use these for sequential animations
 */
export const staggerDelays = {
  1: 'stagger-1', // 0.05s
  2: 'stagger-2', // 0.1s
  3: 'stagger-3', // 0.15s
  4: 'stagger-4', // 0.2s
  5: 'stagger-5', // 0.25s
  6: 'stagger-6', // 0.3s
  7: 'stagger-7', // 0.35s
  8: 'stagger-8', // 0.4s
} as const;

/**
 * Helper to get stagger class
 */
export const getStaggerClass = (index: number): string => {
  const validIndex = Math.min(Math.max(1, index), 8) as keyof typeof staggerDelays;
  return staggerDelays[validIndex];
};
