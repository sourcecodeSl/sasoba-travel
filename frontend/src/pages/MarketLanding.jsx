import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Sparkles } from 'lucide-react';
import { MARKET_ALTERNATES, MARKETS, findMarket } from '../data/markets.js';
import { PACKAGES, whatsappLink } from '../data/siteData.js';
import { DESTINATIONS } from '../data/destinations.js';
import { PAGE_IMAGES } from '../data/pagesData.js';
import { useLocale } from '../context/CurrencyContext.jsx';
import { useSeo } from '../lib/seo.js';
import PageHero from '../components/layout/PageHero.jsx';
import JourneyCard from '../components/cards/JourneyCard.jsx';
import DestinationCard from '../components/cards/DestinationCard.jsx';
import EnquiryForm from '../components/enquiry/EnquiryForm.jsx';
import Reveal, { fadeUp, stagger } from '../components/ui/Reveal.jsx';
import { WhatsAppIcon } from '../components/ui/BrandIcons.jsx';
import { getIcon } from '../components/ui/icons.js';

const FEATURED_DESTINATIONS = ['sigiriya', 'kandy', 'ella', 'yala', 'galle', 'mirissa'];

/** Landing page for one international market, e.g. /de/ or /de-ch/. */
export default function MarketLanding({ code }) {
  const m = findMarket(code);
  const { setLanguage, setCurrency, currencies } = useLocale();

  // Match the navbar language and price currency to the market.
  useEffect(() => {
    setLanguage(m.ui);
    if (currencies[m.currency]) setCurrency(m.currency);
  }, [m, setLanguage, setCurrency, currencies]);

  useSeo({
    title: m.title,
    description: m.description,
    path: m.path,
    lang: m.hreflang,
    alternates: MARKET_ALTERNATES,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: m.title,
      description: m.description,
      inLanguage: m.hreflang,
      url: window.location.origin + m.path,
      isPartOf: { '@type': 'WebSite', name: 'Sasoba Travels', url: window.location.origin + '/' },
    },
  });

  const journeys = PACKAGES.slice(0, 3);
  const destinations = FEATURED_DESTINATIONS.map((s) => DESTINATIONS.find((d) => d.slug === s)).filter(Boolean);
  const scrollToQuote = (e) => {
    e.preventDefault();
    document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div lang={m.hreflang}>
      <PageHero
        tall
        image={PAGE_IMAGES.about}
        credit={DESTINATIONS.find((d) => d.slug === 'sigiriya')?.credit}
        eyebrow={m.eyebrow}
        title={m.heroTitle}
        accent={m.heroAccent}
        text={m.heroText}
        crumbs={[{ label: m.label }]}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="#quote"
            onClick={scrollToQuote}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-sunset px-7 py-4 text-sm font-semibold text-navy-900 shadow-glow transition hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" /> {m.ctaQuote}
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-7 py-4 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <WhatsAppIcon className="h-4 w-4" /> {m.ctaWhatsApp}
          </a>
        </div>
      </PageHero>

      {/* Why us */}
      <section className="bg-cream py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-center font-display text-4xl font-semibold text-balance text-navy-900 sm:text-5xl">{m.whyTitle}</h2>
          </Reveal>
          <motion.div
            variants={stagger(0.08)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5"
          >
            {m.features.map((f) => {
              const Icon = getIcon(f.icon);
              return (
                <motion.div key={f.title} variants={fadeUp} className="rounded-3xl bg-white p-6 ring-1 ring-navy-900/5 transition-shadow hover:shadow-luxe">
                  <span className="bg-feather grid h-11 w-11 place-items-center rounded-2xl text-white"><Icon className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-display text-xl font-semibold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-800/65">{f.text}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Journeys */}
      <section className="bg-navy-950 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-4xl font-semibold text-balance text-white sm:text-5xl">{m.journeysTitle}</h2>
            <Link to="/journeys" className="inline-flex items-center gap-2 text-sm font-semibold text-sun hover:underline">
              {m.journeysLink} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {journeys.map((p) => (
              <JourneyCard key={p.id} pkg={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="bg-porcelain py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-4xl font-semibold text-balance text-navy-900 sm:text-5xl">{m.destinationsTitle}</h2>
            <Link to="/destinations" className="inline-flex items-center gap-2 text-sm font-semibold text-teal hover:underline">
              {m.destinationsLink} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((d) => (
              <DestinationCard key={d.slug} d={d} />
            ))}
          </div>
        </div>
      </section>

      {/* Season + quote */}
      <section id="quote" className="scroll-mt-24 bg-cream py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
          <Reveal>
            <h2 className="font-display text-4xl font-semibold text-balance text-navy-900 sm:text-5xl">{m.quoteTitle}</h2>
            <p className="mt-4 text-lg leading-relaxed text-navy-800/70">{m.quoteText}</p>
            <div className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-navy-900/5">
              <h3 className="flex items-center gap-2 font-display text-2xl font-semibold text-navy-900">
                <CalendarDays className="h-5 w-5 text-teal" /> {m.seasonTitle}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-navy-800/70">{m.seasonText}</p>
            </div>
          </Reveal>
          <EnquiryForm source={`Landing page /${m.code}/`} />
        </div>
      </section>

      {/* Other markets: internal links between the language versions */}
      <section className="bg-navy-950 py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sun">{m.otherMarkets}</p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {MARKETS.map((o) => (
              <li key={o.code}>
                <Link
                  to={o.path}
                  hrefLang={o.hreflang}
                  aria-current={o.code === m.code ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition ${
                    o.code === m.code ? 'bg-sun text-navy-900' : 'border border-white/15 text-white/75 hover:border-sun hover:text-sun'
                  }`}
                >
                  <span aria-hidden>{o.flag}</span> {o.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
