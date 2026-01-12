/**
 * Navigation sidebar animations
 * Animations for sidebar open/close and navigation items
 */

export const navAnimations = {
  // Sidebar container transition
  sidebar: 'transition-all duration-500 ease-in-out',

  // Sidebar width classes
  sidebarWidth: {
    collapsed: 'w-20',
    expanded: 'w-20 lg:w-64',
  },

  // Nav item container
  navItem: 'flex items-center py-2.5 rounded-lg transition-all duration-200 group gap-3 px-4',

  // Nav item active state
  navItemActive: 'bg-primary/10 border border-primary/30 iris-glow-sm',

  // Nav item hover state
  navItemHover: 'hover:bg-secondary/80',

  // Nav icon
  navIcon: 'w-5 h-5 flex-shrink-0 transition-all duration-200 group-hover:scale-110',

  // Nav text (fades out when collapsed)
  navText: (collapsed: boolean) =>
    `text-sm font-medium whitespace-nowrap transition-all duration-500 ${
      collapsed ? 'opacity-0 w-0' : 'opacity-100'
    }`,

  // Logo text animation
  logoText: (collapsed: boolean) =>
    `font-display text-xl font-bold text-gradient whitespace-nowrap transition-all duration-500 ${
      collapsed ? 'opacity-0 w-0 -translate-x-4' : 'opacity-100 w-auto translate-x-0'
    }`,

  // User profile info animation
  profileInfo: (collapsed: boolean) =>
    `flex-1 min-w-0 transition-all duration-500 ${
      collapsed ? 'opacity-0 w-0' : 'opacity-100 w-auto'
    }`,

  // Active indicator dot
  activeDot: 'ml-auto w-2 h-2 rounded-full bg-primary animate-pulse',

  // Nav group title
  groupTitle: (collapsed: boolean) =>
    `w-full flex items-center justify-between px-4 text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground transition-all duration-500 overflow-hidden ${
      collapsed ? 'h-0 opacity-0 p-0 mb-0' : 'h-auto opacity-100 py-2'
    }`,

  // Nav group items container
  groupItems: (collapsed: boolean, isOpen: boolean) =>
    `space-y-1 transition-all duration-500 ${
      collapsed
        ? 'max-h-none opacity-100'
        : isOpen
        ? 'max-h-[1000px] opacity-100'
        : 'max-h-0 opacity-0 overflow-hidden'
    }`,

  // Chevron rotation
  chevron: (isOpen: boolean) =>
    `w-3 h-3 transition-transform duration-300 ${isOpen ? 'rotate-0' : '-rotate-90'}`,
};

/**
 * Helper functions for navigation animations
 */
export const navHelpers = {
  // Get icon color based on active state
  getIconColor: (isActive: boolean) =>
    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',

  // Get text color based on active state
  getTextColor: (isActive: boolean) =>
    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',

  // Get nav item classes
  getNavItemClasses: (isActive: boolean) => {
    const baseClasses = navAnimations.navItem;
    const stateClasses = isActive
      ? navAnimations.navItemActive
      : navAnimations.navItemHover;
    return `${baseClasses} ${stateClasses}`;
  },
};
