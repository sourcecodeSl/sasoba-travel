import { useEffect, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

// Seconds until the curtain starts lifting — entrance animations elsewhere wait for this.
export const INTRO_DELAY = 1.7;

const loadedAt = typeof performance !== 'undefined' ? performance.now() : 0;

/** Intro delay only applies to the very first page load, not later route changes. */
export function useIntroDelay() {
  const [delay] = useState(() => (performance.now() - loadedAt < (INTRO_DELAY + 0.5) * 1000 ? INTRO_DELAY : 0));
  return delay;
}

/** Brief intro: a peacock fan unfurls around the logo, then the curtain lifts. */
export default function Preloader() {
  // Build-time prerendering (scripts/prerender.mjs) snapshots the page without the intro.
  const [done, setDone] = useState(() => typeof navigator !== 'undefined' && navigator.userAgent.includes('SasobaPrerender'));

  useEffect(() => {
    const id = setTimeout(() => setDone(true), INTRO_DELAY * 1000);
    return () => clearTimeout(id);
  }, []);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          aria-hidden
          className="fixed inset-0 z-[100] grid place-items-center bg-navy-950"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          initial={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="relative grid place-items-center">
            <div className="relative h-52 w-52 sm:h-60 sm:w-60">
              <motion.img
                src="/brand/sasoba-peacock-light.png"
                alt=""
                className="absolute inset-0 h-full w-full object-contain"
                initial={{ scale: 0.6, y: 24, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.div
                className="absolute inset-0 rounded-full bg-sun/20 blur-3xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.4] }}
                transition={{ duration: 1.6 }}
                style={{ zIndex: -1 }}
              />
            </div>
            <motion.img
              src="/brand/sasoba-wordmark-light.png"
              alt="Sasoba Travels"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 h-16 w-auto"
            />
            <motion.span
              className="bg-feather mt-4 block h-px"
              initial={{ width: 0 }}
              animate={{ width: 160 }}
              transition={{ delay: 0.9, duration: 0.8, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
