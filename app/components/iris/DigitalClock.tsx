import { useEffect, useState } from "react";

export function DigitalClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours24 = time.getHours();
  const hours12 = hours24 % 12 || 12;
  const ampm = hours24 >= 12 ? "PM" : "AM";
  const hours = hours12.toString().padStart(2, "0");
  const minutes = time.getMinutes().toString().padStart(2, "0");
  const seconds = time.getSeconds().toString().padStart(2, "0");

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="flex flex-col items-center justify-center w-full">
      <div className="flex items-baseline justify-center gap-0.5 sm:gap-1 font-display font-bold tracking-wider text-3xl sm:text-5xl md:text-6xl lg:text-[3.5rem] xl:text-[5rem] 2xl:text-[5rem]">
        {/* Hours */}
        <div className="flex justify-end min-w-[2.2ch] text-right">
          <span className="text-gradient tabular-nums leading-none">{hours}</span>
        </div>

        <span className="text-primary animate-glow-pulse leading-none pb-[0.1em]">:</span>

        {/* Minutes */}
        <div className="flex justify-center min-w-[2.2ch] text-center">
          <span className="text-gradient tabular-nums leading-none">{minutes}</span>
        </div>

        <span className="text-primary animate-glow-pulse leading-none pb-[0.1em]">:</span>

        {/* Seconds */}
        <div className="flex justify-start min-w-[2.2ch] text-left">
          <span className="text-muted-foreground tabular-nums leading-none">{seconds}</span>
        </div>

        {/* AM/PM */}
        <span className="text-lg sm:text-2xl md:text-3xl lg:text-4xl text-muted-foreground ml-1 sm:ml-2 font-medium">{ampm}</span>
      </div>
      <p className="text-muted-foreground mt-2 text-sm sm:text-base md:text-lg">{formatDate(time)}</p>
    </div>
  );
}
