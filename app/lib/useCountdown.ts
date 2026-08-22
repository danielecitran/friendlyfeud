"use client";

import { useEffect, useState } from "react";

/** Seconds remaining until a device-local deadline. Null until the first tick. */
export function useCountdown(deadline: number | null | undefined): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (deadline == null) {
      setNow(null);
      return;
    }
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [deadline]);

  if (deadline == null || now === null) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
