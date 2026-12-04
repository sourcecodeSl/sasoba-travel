import { motion } from 'framer-motion';

/**
 * Official Sasoba Travels peacock mark (/public/brand).
 *   tone  — 'light' (brightened, for dark backgrounds) or 'color' (original, for light backgrounds)
 *   spin  — gentle, endless float (kept name for existing callers)
 *   hover — lifts slightly when a parent `.group` is hovered
 * The mark is taller than wide, so it is centred inside the given box.
 */
export default function PeacockLogo({ className = 'h-10 w-10', spin = false, hover = true, tone = 'light' }) {
  const src = tone === 'color' ? '/brand/sasoba-peacock.png' : '/brand/sasoba-peacock-light.png';
  return (
    <span className={`relative inline-grid shrink-0 place-items-center ${className}`}>
      <motion.img
        src={src}
        alt="Sasoba Travels"
        draggable={false}
        animate={spin ? { y: [0, -6, 0], rotate: [0, -2, 0] } : undefined}
        transition={spin ? { duration: 5, repeat: Infinity, ease: 'easeInOut' } : undefined}
        className={`h-full w-auto max-w-full object-contain select-none ${
          hover && !spin ? 'transition-transform duration-700 ease-out group-hover:-translate-y-0.5 group-hover:-rotate-3' : ''
        }`}
      />
    </span>
  );
}

/** "Sasoba Travels" wordmark, taken from the official logo. */
export function Wordmark({ size = 'md', className = '', tone = 'light' }) {
  const src = tone === 'color' ? '/brand/sasoba-wordmark.png' : '/brand/sasoba-wordmark-light.png';
  const h = size === 'lg' ? 'h-14' : 'h-9';
  return <img src={src} alt="Sasoba Travels" draggable={false} className={`w-auto select-none ${h} ${className}`} />;
}
