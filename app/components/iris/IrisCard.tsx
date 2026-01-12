import { ReactNode, CSSProperties } from 'react';
import { GlassCard } from './GlassCard';
import { GlowBorderCard } from './GlowBorderCard';
import { pageLoadAnimations } from '../../animations';
import { cn } from '../../lib/utils';

interface IrisCardProps {
    children: ReactNode;
    /** Optional title to display in standard header style */
    title?: ReactNode;
    /** Additional classes for the outer wrapper */
    className?: string;
    /** Additional classes for the inner GlassCard */
    contentClassName?: string;
    /** Inline styles */
    style?: CSSProperties;
    /** Whether to show the mouse-following glow border. Default: true */
    glow?: boolean;
    /** Whether to show hover effects (lift/border). Default: true */
    hover?: boolean;
    /** Visual variant of the card. Default: 'glass' */
    variant?: 'primary' | 'secondary' | 'glass';
    /** Entrance animation type. Default: 'scale' */
    animation?: 'fade' | 'scale' | 'none';
    /** Stagger delay index (1-8) or raw seconds. Default: 0 */
    delay?: number;
    /** Whether the card should force 100% height. Default: true. Set to false for content-fit. */
    fullHeight?: boolean;
    /** Click handler */
    onClick?: () => void;
}

/**
 * IrisCard
 * 
 * The unified card component for the IRIS design system.
 * Combines GlowBorderCard (mouse effects), GlassCard (visuals), 
 * and standard entrance animations into a single easy-to-use component.
 */
export function IrisCard({
    children,
    title,
    className,
    contentClassName,
    style,
    glow = true,
    hover = true,
    variant = 'glass',
    animation = 'scale',
    delay = 0,
    fullHeight = true,
    onClick
}: IrisCardProps) {
    // Determine entrance animation class
    let animationClass = '';
    if (animation === 'scale') {
        animationClass = delay > 0 ? pageLoadAnimations.cardWithDelay(delay) : pageLoadAnimations.card;
    } else if (animation === 'fade') {
        animationClass = delay > 0 ? pageLoadAnimations.fadeWithDelay(delay) : pageLoadAnimations.fade;
    }

    // Common glass card props
    const glassProps = {
        className: cn(
            // Ensure height fills container if wrapper stretches
            fullHeight ? "h-full" : "h-auto",
            "flex flex-col",
            contentClassName
        ),
        hover,
        onClick,
        glowColor: variant === 'primary' ? 'primary' : variant === 'secondary' ? 'accent' : 'none'
    } as const;

    const content = (
        <GlassCard {...glassProps}>
            {title && (
                <div className="mb-4">
                    {typeof title === 'string' ? (
                        <h3 className="font-semibold text-lg">{title}</h3>
                    ) : (
                        title
                    )}
                </div>
            )}
            {children}
        </GlassCard>
    );

    // If glow is enabled, wrap in GlowBorderCard
    if (glow) {
        return (
            <div
                className={cn("relative w-full", fullHeight ? "h-full" : "h-auto", animationClass, className)}
                style={style}
            >
                <GlowBorderCard className={fullHeight ? "h-full" : "h-auto"}>
                    {content}
                </GlowBorderCard>
            </div>
        );
    }

    // Otherwise just return the animated GlassCard container 
    return (
        <div className={cn("w-full relative", fullHeight ? "h-full" : "h-auto", animationClass, className)} style={style}>
            {content}
        </div>
    );
}
