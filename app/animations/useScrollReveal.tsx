import { useEffect, useRef, useState } from 'react';

interface ScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

/**
 * Hook for scroll-based reveal animations
 * Elements animate in when scrolled into view and animate out when scrolled out
 */
export function useScrollReveal(options: ScrollRevealOptions = {}) {
  const {
    threshold = 0.1,
    rootMargin = '0px',
    triggerOnce = false,
  } = options;

  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, triggerOnce]);

  return { elementRef, isVisible };
}

/**
 * Animation class names for scroll reveal
 */
export const scrollRevealAnimations = {
  // Slide up from bottom
  slideUp: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 translate-y-0 transition-all duration-700 ease-out'
      : 'opacity-0 translate-y-10 transition-all duration-700 ease-out',

  // Slide down from top
  slideDown: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 translate-y-0 transition-all duration-700 ease-out'
      : 'opacity-0 -translate-y-10 transition-all duration-700 ease-out',

  // Slide in from left
  slideLeft: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 translate-x-0 transition-all duration-700 ease-out'
      : 'opacity-0 -translate-x-10 transition-all duration-700 ease-out',

  // Slide in from right
  slideRight: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 translate-x-0 transition-all duration-700 ease-out'
      : 'opacity-0 translate-x-10 transition-all duration-700 ease-out',

  // Fade in
  fade: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 transition-opacity duration-700 ease-out'
      : 'opacity-0 transition-opacity duration-700 ease-out',

  // Scale in
  scale: (isVisible: boolean) =>
    isVisible
      ? 'opacity-100 scale-100 transition-all duration-700 ease-out'
      : 'opacity-0 scale-95 transition-all duration-700 ease-out',
};
