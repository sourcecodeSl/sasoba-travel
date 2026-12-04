import { Play } from 'lucide-react';
import SmartImage from '../ui/SmartImage.jsx';
import Stars from '../ui/Stars.jsx';

/** Story card from the home-page carousel. Long quotes are clamped so the card never overflows. */
export default function TestimonialCard({ t, onPlay, focusable = true }) {
  return (
    <div className="gold-frame group relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-white shadow-luxe">
      <div className="relative m-2 mb-0 h-48 shrink-0 overflow-hidden rounded-[1.6rem] sm:h-52">
        <SmartImage src={t.image} alt="" className="absolute inset-0 h-full w-full transition-transform duration-1000 group-hover:scale-105" />
        <button
          type="button"
          tabIndex={focusable ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation();
            onPlay?.(t);
          }}
          aria-label={`Play story from ${t.name}`}
          className="absolute top-1/2 left-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-royal ring-1 ring-gold/60 backdrop-blur-md transition hover:scale-110 hover:bg-gold hover:text-white"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
          <Play className="relative ml-1 h-5 w-5 fill-current" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <Stars rating={t.rating ?? 5} className="h-4 w-4" />
        <p className="mt-3 line-clamp-4 font-display text-xl leading-snug break-words text-navy-900 sm:text-2xl">“{t.quote}”</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-gold/35 pt-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-navy-900">{t.name}</p>
            <p className="truncate text-xs text-navy-900/55">{t.trip}</p>
          </div>
          {(t.flag || t.country) && (
            <span className="max-w-[45%] shrink-0 truncate rounded-full border border-gold/40 bg-gold-pale px-3 py-1 text-xs text-navy-900">
              {t.flag} {t.country}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
