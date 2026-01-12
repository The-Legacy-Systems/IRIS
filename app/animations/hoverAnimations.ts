/**
 * Hover animation utilities
 * Reusable hover effects for cards, buttons, and interactive elements
 */

export const hoverAnimations = {
  // Card hover with purple glow effect
  cardGlow: 'transition-all duration-300 ease-out hover:-translate-y-1 hover:iris-purple-glow-sm',

  // Card hover with scale and glow
  cardScale: 'transition-all duration-300 ease-out hover:scale-105 hover:iris-purple-glow-sm',

  // Button hover with scale
  buttonScale: 'transition-all duration-300 ease-out hover:scale-105 active:scale-95',

  // Button hover with glow
  buttonGlow: 'transition-all duration-300 ease-out hover:scale-105 hover:iris-glow-sm active:scale-95',

  // Icon hover with rotation and scale
  iconRotate: 'transition-all duration-300 ease-out hover:rotate-12 hover:scale-110',

  // Icon hover with scale only
  iconScale: 'transition-all duration-300 ease-out hover:scale-110',

  // Link hover with underline
  linkUnderline: 'transition-colors duration-200 hover:text-primary border-b border-transparent hover:border-primary',

  // Glow pulse effect
  glowPulse: 'transition-all duration-300 hover-glow',
};

/**
 * Interactive element classes
 * Combine with hover animations for complete interactive experience
 */
export const interactiveClasses = {
  // Clickable card
  card: 'cursor-pointer transition-all duration-300',

  // Clickable button
  button: 'cursor-pointer transition-all duration-300 btn-animated',

  // List item
  listItem: 'cursor-pointer transition-all duration-200 hover:bg-secondary/50 hover:translate-x-1',

  // Icon button
  iconButton: 'cursor-pointer transition-all duration-200 hover:scale-110 active:scale-95',
};

/**
 * Purple glow effect for cards on hover
 * This creates the signature IRIS purple glow around card edges
 */
export const cardPurpleGlowEffect = {
  default: 'relative overflow-hidden group',
  before: `before:absolute before:inset-0 before:rounded-lg before:p-[1px]
           before:bg-gradient-to-br before:from-iris-purple/0 before:via-iris-purple/0 before:to-iris-purple/0
           before:transition-all before:duration-500
           group-hover:before:from-iris-purple/50 group-hover:before:via-iris-purple/30 group-hover:before:to-iris-purple/50
           before:-z-10`,
  content: 'relative z-10',
};

/**
 * Helper function to apply purple glow to cards
 */
export const withCardGlow = (baseClasses: string = '') => {
  return `${baseClasses} ${cardPurpleGlowEffect.default} ${hoverAnimations.cardGlow}`.trim();
};
