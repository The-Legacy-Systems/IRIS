import { cn } from "../../lib/utils";

interface AnimatedBackgroundProps {
  className?: string;
}

export function AnimatedBackground({ className }: AnimatedBackgroundProps) {
  return (
    <>
      {/* Static gradient backgrounds */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" style={{ zIndex: 0 }} />
      <div className="fixed bottom-0 right-0 w-[600px] h-[400px] bg-accent/5 rounded-full blur-3xl pointer-events-none" style={{ zIndex: 0 }} />

      {/* Animated orbs - same as landing page */}
      <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
        <div className="absolute top-[20%] left-[15%] w-[600px] h-[600px] bg-primary/30 rounded-full blur-3xl animate-orb-1" />
        <div className="absolute top-[25%] right-[15%] w-[700px] h-[700px] bg-accent/30 rounded-full blur-3xl animate-orb-2" />
        <div className="absolute bottom-[25%] left-[25%] w-[550px] h-[550px] bg-primary/25 rounded-full blur-3xl animate-orb-3" />
        <div className="absolute bottom-[30%] right-[25%] w-[500px] h-[500px] bg-accent/25 rounded-full blur-3xl animate-orb-4" />
      </div>
    </>
  );
}