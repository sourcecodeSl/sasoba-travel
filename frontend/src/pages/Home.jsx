import { useState } from 'react';
import Hero from '../components/hero/Hero.jsx';
import DestinationsMarquee from '../components/DestinationsMarquee.jsx';
import WhyUs from '../components/WhyUs.jsx';
import Packages from '../components/packages/Packages.jsx';
import TripBuilder from '../components/builder/TripBuilder.jsx';
import Testimonials from '../components/social/Testimonials.jsx';
import InstagramGrid from '../components/social/InstagramGrid.jsx';
import { useSeo } from '../lib/seo.js';
import { MARKET_ALTERNATES } from '../data/markets.js';

export default function Home() {
  useSeo({ path: '/', alternates: MARKET_ALTERNATES });
  const [search, setSearch] = useState(null);

  const handleSearch = (query) => {
    setSearch(query);
    requestAnimationFrame(() => document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth' }));
  };

  return (
    <>
      <Hero onSearch={handleSearch} />
      <DestinationsMarquee />
      <WhyUs />
      <Packages search={search} onClearSearch={() => setSearch(null)} />
      <TripBuilder />
      <Testimonials />
      <InstagramGrid />
    </>
  );
}
