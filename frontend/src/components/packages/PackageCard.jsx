import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight, CalendarDays, Flame, Gem, Leaf, MapPin } from 'lucide-react';
import { useLocale } from '../../context/CurrencyContext.jsx';
import SmartImage from '../ui/SmartImage.jsx';
import Stars from '../ui/Stars.jsx';

const reveal = {
  hidden: { clipPath: 'inset(18% 10% 18% 10% round 2rem)', opacity: 0, y: 40 },
  show: {
    clipPath: 'inset(0% 0% 0% 0% round 2rem)',
    opacity: 1,
    y: 0,
    transition: { duration: 1.1, ease: [0.76, 0, 0.24, 1] },
  },
};

const BADGES = {
  Trending: { icon: Flame, className: 'bg-royal text-white' },
  Exclusive: { icon: Gem, className: 'bg-gold-sheen text-white' },
  'Eco-Certified': { icon: Leaf, className: 'bg-cyan text-white' },
};

export default function PackageCard({ pkg, featured = false, matched = false, onOpen }) {
  const { formatPrice } = useLocale();
  const badge = BADGES[pkg.badge] || BADGES.Exclusive;

  // Subtle parallax: image drifts opposite the cursor.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 20 });
  const sy = useSpring(my, { stiffness: 120, damping: 20 });
  const imgX = useTransform(sx, [-0.5, 0.5], ['3%', '-3%']);
  const imgY = useTransform(sy, [-0.5, 0.5], ['3%', '-3%']);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.article
      variants={reveal}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`gold-frame group relative isolate flex flex-col overflow-hidden rounded-[2rem] bg-white shadow-luxe ${
        featured ? 'lg:row-span-2' : ''
      } ${matched ? 'ring-2 ring-gold ring-offset-4 ring-offset-white' : ''}`}
    >
      {/* Photo */}
      <div className={`relative m-2 mb-0 overflow-hidden rounded-[1.6rem] ${featured ? 'min-h-[18rem] flex-1 lg:min-h-[22rem]' : 'h-56 sm:h-60'}`}>
        <motion.div style={{ x: imgX, y: imgY }} className="absolute -inset-[4%]">
          <SmartImage
            src={pkg.image}
            alt={pkg.title}
            className="h-full w-full transition-transform duration-[1.4s] ease-out group-hover:scale-110"
          />
        </motion.div>
        <div className="absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-lg ${badge.className}`}>
            <badge.icon className="h-3.5 w-3.5" />
            {pkg.badge}
          </span>
          {matched && (
            <span className="rounded-full border border-gold/50 bg-white/95 px-3 py-1.5 text-xs font-semibold text-navy-900">Matches your search</span>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-navy-900/70">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-gold" />
            {pkg.days} days / {pkg.days - 1} nights
          </span>
          {pkg.route.length > 0 && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span className="truncate">{pkg.route.join(' · ')}</span>
            </span>
          )}
        </div>

        <h3 className={`mt-3 line-clamp-3 font-display leading-[1.05] font-semibold break-words text-navy-900 uppercase ${featured ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>
          {pkg.title}
        </h3>

        <ul className="mt-4 space-y-1.5 text-sm text-navy-800/75">
          {pkg.highlights.slice(0, featured ? 4 : 2).map((h) => (
            <li key={h} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rotate-45 bg-gold" />
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-gold/35 pt-5">
          <div>
            <div className="flex items-center gap-2">
              <Stars rating={pkg.rating} className="h-3.5 w-3.5" />
              <span className="text-xs text-navy-900/60">
                {pkg.rating.toFixed(1)}
                {pkg.reviews > 0 && ` · ${pkg.reviews} reviews`}
              </span>
            </div>
            <p className="mt-1.5 text-xs uppercase tracking-widest text-navy-900/50">
              {pkg.priceFrom > 0 ? (
                <>
                  From <span className="font-display text-2xl font-semibold tracking-normal text-navy-900 normal-case">{formatPrice(pkg.priceFrom)}</span> pp
                </>
              ) : (
                'Price on request'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpen(pkg)}
            className="bg-feather inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-gold/60 transition hover:brightness-110"
          >
            View Itinerary
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
