/**
 * Animation Example Component
 * Demonstrates how to use all animations from the IRIS animation system
 *
 * This is a reference component showing best practices.
 * Copy patterns from here to use in your pages.
 */

import { useState } from 'react';
import {
  pageLoadAnimations,
  hoverAnimations,
  useScrollReveal,
  scrollRevealAnimations,
  navAnimations,
  commonAnimations,
  getDelayStyle,
  combineAnimations,
  withCardGlow,
} from '@/animations';
import { GlassCard } from '@/components/iris/GlassCard';
import { Button } from '@/components/ui/button';

export function AnimationExample() {
  const [collapsed, setCollapsed] = useState(false);

  // Scroll reveal hook
  const scrollSection1 = useScrollReveal({ threshold: 0.2, triggerOnce: false });
  const scrollSection2 = useScrollReveal({ threshold: 0.2, triggerOnce: false });

  // Mock data
  const cards = [1, 2, 3, 4];
  const listItems = ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'];

  return (
    <div className="min-h-screen p-8 space-y-16">
      {/* 1. Page Load Animations */}
      <section>
        <h1 className={pageLoadAnimations.header}>
          Page Load Animations
        </h1>
        <p className={pageLoadAnimations.fadeWithDelay(1)}>
          These animate when the page first loads
        </p>

        {/* Cards with staggered delays */}
        <div className="grid grid-cols-4 gap-6 mt-6">
          {cards.map((card, index) => {
            const { className, style } = pageLoadAnimations.gridItem(index);
            return (
              <GlassCard key={card} className={className} style={style}>
                <h3>Card {card}</h3>
                <p>Animated on load</p>
              </GlassCard>
            );
          })}
        </div>

        {/* List with individual delays */}
        <div className="mt-6 space-y-2">
          {listItems.map((item, index) => {
            const { className, style } = pageLoadAnimations.listItem(index);
            return (
              <div
                key={item}
                className={combineAnimations(className, 'p-4 rounded-lg bg-secondary')}
                style={style}
              >
                {item}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Hover Animations */}
      <section className={pageLoadAnimations.section(2)}>
        <h2 className={commonAnimations.pageHeader}>Hover Animations</h2>

        <div className="grid grid-cols-3 gap-6 mt-6">
          {/* Card with glow */}
          <GlassCard className={hoverAnimations.cardGlow}>
            <h3>Card Glow</h3>
            <p>Hover to see purple glow</p>
          </GlassCard>

          {/* Card with scale */}
          <GlassCard className={hoverAnimations.cardScale}>
            <h3>Card Scale</h3>
            <p>Hover to scale up</p>
          </GlassCard>

          {/* Card with helper function */}
          <div className={withCardGlow('p-6 rounded-lg bg-secondary')}>
            <h3>With Helper</h3>
            <p>Using withCardGlow()</p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-4 mt-6">
          <Button className={hoverAnimations.buttonScale}>
            Scale Button
          </Button>
          <Button className={hoverAnimations.buttonGlow}>
            Glow Button
          </Button>
          <Button className={commonAnimations.primaryButton}>
            Primary Button
          </Button>
        </div>
      </section>

      {/* 3. Scroll Reveal Animations */}
      <section
        ref={scrollSection1.elementRef}
        className={scrollRevealAnimations.slideUp(scrollSection1.isVisible)}
      >
        <h2>Scroll Reveal - Slide Up</h2>
        <p>This section animates when you scroll to it</p>
        <GlassCard className="mt-6 p-6">
          Content appears when scrolled into view and disappears when scrolled out
        </GlassCard>
      </section>

      <section
        ref={scrollSection2.elementRef}
        className={scrollRevealAnimations.scale(scrollSection2.isVisible)}
      >
        <h2>Scroll Reveal - Scale</h2>
        <p>This section scales in when you scroll to it</p>
        <div className="grid grid-cols-2 gap-6 mt-6">
          <GlassCard className="p-6">Card 1</GlassCard>
          <GlassCard className="p-6">Card 2</GlassCard>
        </div>
      </section>

      {/* 4. Navigation Animations Demo */}
      <section className={pageLoadAnimations.section(3)}>
        <h2 className={commonAnimations.pageHeader}>Navigation Animations</h2>
        <p>Toggle to see sidebar-style animations</p>

        <Button
          onClick={() => setCollapsed(!collapsed)}
          className="mt-4"
        >
          Toggle Collapsed: {collapsed ? 'Collapsed' : 'Expanded'}
        </Button>

        <div className="mt-6 space-y-4">
          {/* Nav item example */}
          <div className={navAnimations.navItem}>
            <span className="w-5 h-5 bg-primary rounded"></span>
            <span className={navAnimations.navText(collapsed)}>
              Navigation Item
            </span>
            <div className={navAnimations.activeDot}></div>
          </div>

          {/* Logo text example */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-full"></div>
            <span className={navAnimations.logoText(collapsed)}>
              IRIS Logo
            </span>
          </div>

          {/* Profile info example */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-full flex-shrink-0"></div>
            <div className={navAnimations.profileInfo(collapsed)}>
              <p className="text-sm font-medium">John Doe</p>
              <p className="text-xs text-muted-foreground">john@example.com</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Common Animation Combinations */}
      <section className={commonAnimations.pageSection}>
        <h2 className={commonAnimations.pageHeader}>Common Combinations</h2>
        <p>Pre-built animation combinations for common use cases</p>

        <div className="grid grid-cols-3 gap-6 mt-6">
          <div className={commonAnimations.interactiveCard}>
            <GlassCard>
              <h3>Interactive Card</h3>
              <p>Scale + Purple Glow</p>
            </GlassCard>
          </div>

          <div className="space-y-2">
            {['Item 1', 'Item 2', 'Item 3'].map(item => (
              <div key={item} className={commonAnimations.listItem}>
                {item}
              </div>
            ))}
          </div>

          <div className={commonAnimations.float}>
            <GlassCard>
              <h3>Floating Card</h3>
              <p>Gentle up/down motion</p>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Usage Guide */}
      <section className={pageLoadAnimations.section(4)}>
        <h2 className={commonAnimations.pageHeader}>Usage Guide</h2>
        <GlassCard className="p-6 mt-6">
          <h3 className="text-lg font-semibold mb-4">How to use these animations</h3>
          <ol className="space-y-2 list-decimal list-inside text-sm">
            <li>Import animations: <code className="bg-primary/10 px-2 py-1 rounded">import &#123; ... &#125; from '@/animations'</code></li>
            <li>Apply to className or use helper functions</li>
            <li>For scroll animations, use the useScrollReveal hook</li>
            <li>For lists, use getDelayStyle() for calculated delays</li>
            <li>See /src/animations/README.md for full documentation</li>
          </ol>
        </GlassCard>
      </section>
    </div>
  );
}
