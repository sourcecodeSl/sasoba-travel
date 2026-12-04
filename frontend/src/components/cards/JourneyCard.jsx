import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { useLocale } from '../../context/CurrencyContext.jsx';
import SmartImage from '../ui/SmartImage.jsx';
import Stars from '../ui/Stars.jsx';

const BADGE = {
  Trending: 'bg-royal text-white',
  Exclusive: 'bg-gold-sheen text-white',
  'Eco-Certified': 'bg-cyan text-white',
};

export default function JourneyCard({ pkg }) {
  const { formatPrice } = useLocale();
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="group h-full"
    >
      <Link
        to={`/journeys/${pkg.id}`}
        className="flex h-full flex-col overflow-hidden gold-frame rounded-[1.75rem] bg-white text-navy-900 shadow-luxe"
      >
        <div className="relative m-2 mb-0 h-64 overflow-hidden rounded-[1.4rem]">
          <SmartImage src={pkg.image} alt={pkg.title} className="h-full w-full transition-transform duration-[1.2s] ease-out group-hover:scale-110" />
          <span className={`absolute top-4 left-4 rounded-full px-3 py-1 text-xs font-semibold ${BADGE[pkg.badge] || BADGE.Exclusive}`}>{pkg.badge}</span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-900/75">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-gold" /> {pkg.days} days</span>
            {pkg.route.length > 0 && <span className="flex min-w-0 items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-gold" /> <span className="truncate">{pkg.route.join(' · ')}</span></span>}
          </div>
          <h3 className="mt-3 line-clamp-2 font-display text-2xl leading-tight font-semibold break-words uppercase">{pkg.title}</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pkg.styles.slice(0, 3).map((s) => (
              <span key={s} className="rounded-full bg-gold-pale/60 px-2.5 py-1 text-[11px]">{s}</span>
            ))}
          </div>
          <div className="mt-auto flex items-end justify-between gap-4 border-t border-gold/35 pt-5">
            <div>
              <Stars rating={pkg.rating} className="h-3.5 w-3.5" />
              <p className="mt-1 text-xs text-navy-900/60">
                {pkg.priceFrom > 0 ? (
                  <>
                    From <span className="font-display text-2xl font-semibold text-navy-900">{formatPrice(pkg.priceFrom)}</span> pp
                  </>
                ) : (
                  <span className="text-sm font-semibold text-navy-900/85">Price on request</span>
                )}
              </p>
            </div>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-gold">
              Details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
