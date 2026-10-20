import { useEffect, useState } from 'react';

/** Seconds before an email or SMS can be sent again (Supabase rate-limits both). */
export const RESEND_COOLDOWN_SECONDS = 60;

/** A seconds countdown: `start()` begins it, `secondsLeft` reaches 0 when done. */
export function useCountdown(seconds = RESEND_COOLDOWN_SECONDS) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  return { secondsLeft, start: () => setSecondsLeft(seconds) };
}
