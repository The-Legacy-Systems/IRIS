"use client"

import { useRef, useState, useEffect, ReactNode, CSSProperties } from 'react';

interface GlowBorderCardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function GlowBorderCard({ children, className = '', style }: GlowBorderCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [glowEffect, setGlowEffect] = useState({ opacity: 0, x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const animationFrameRef = useRef<number | undefined>(undefined);

  // Set mounted to true only on client
  useEffect(() => {
    setMounted(true);
  }, []);

  const supportsHover = mounted && typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  useEffect(() => {
    if (!supportsHover) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);

      animationFrameRef.current = requestAnimationFrame(() => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;

        const closestX = Math.max(rect.left, Math.min(e.clientX, rect.right));
        const closestY = Math.max(rect.top, Math.min(e.clientY, rect.bottom));
        const distance = Math.sqrt(Math.pow(e.clientX - closestX, 2) + Math.pow(e.clientY - closestY, 2));

        const maxDistance = 600;
        if (distance < maxDistance) {
          const intensity = Math.pow(1 - distance / maxDistance, 1.2);
          setGlowEffect({ opacity: intensity, x: localX, y: localY });
        } else {
          setGlowEffect(prev => ({ ...prev, opacity: 0 }));
        }
      });
    };

    document.addEventListener('mousemove', handleGlobalMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [supportsHover]);

  return (
    <div
      ref={cardRef}
      className={`relative group w-full ${className}`}
      style={{
        willChange: 'transform',
        transition: 'transform 300ms ease-out',
        transform: supportsHover && isHovered ? 'scale(1.02)' : 'scale(1)',
        ...style
      }}
      onMouseEnter={() => supportsHover && setIsHovered(true)}
      onMouseLeave={() => supportsHover && setIsHovered(false)}
    >
      {supportsHover && (
        <div
          className="absolute -inset-[3px] rounded-xl pointer-events-none z-0"
          style={{
            opacity: glowEffect.opacity,
            background: `radial-gradient(300px circle at ${glowEffect.x}px ${glowEffect.y}px, rgba(132, 0, 255, 1), rgba(180, 60, 255, 0.8) 25%, transparent 50%)`,
          }}
        />
      )}

      {/* Solid background to prevent glow from leaking through content */}
      <div className="absolute inset-0 rounded-xl bg-background z-[1]" />

      {supportsHover && (
        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none z-[2]">
          <div
            className="absolute inset-0"
            style={{
              opacity: glowEffect.opacity * 0.3,
              background: `radial-gradient(200px circle at ${glowEffect.x}px ${glowEffect.y}px, rgba(132, 0, 255, 0.2), transparent 50%)`,
              filter: 'blur(20px)',
            }}
          />
        </div>
      )}

      <div className="relative z-[3] h-full">
        {children}
      </div>
    </div>
  );
}