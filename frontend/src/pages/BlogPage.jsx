import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { POSTS } from '../data/blogData.js';
import { PAGE_IMAGES } from '../data/pagesData.js';
import { useSeo } from '../lib/seo.js';
import PageHero from '../components/layout/PageHero.jsx';
import CtaBand from '../components/layout/CtaBand.jsx';
import SmartImage from '../components/ui/SmartImage.jsx';

export const formatPostDate = (d) => {
  const date = d ? new Date(`${d}T00:00:00`) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
};

export const sortedPosts = () => [...POSTS].sort((a, b) => String(b.publishedOn).localeCompare(String(a.publishedOn)));

export function PostCard({ post, featured = false }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`group h-full overflow-hidden rounded-3xl bg-white ring-1 ring-navy-900/5 transition-shadow hover:shadow-luxe ${featured ? 'lg:col-span-2 lg:grid lg:grid-cols-2' : ''}`}
    >
      <Link to={`/blog/${post.slug}`} className="block h-full">
        <div className={`overflow-hidden ${featured ? 'aspect-[16/10] lg:aspect-auto lg:h-full' : 'aspect-[16/10]'}`}>
          <SmartImage src={post.image} alt={post.title} className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
        </div>
        <div className="flex flex-col p-6 sm:p-7">
          <p className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-teal">
            {post.category}
            {post.publishedOn && (
              <span className="flex items-center gap-1.5 font-medium tracking-normal text-navy-800/50 normal-case">
                <CalendarDays className="h-3.5 w-3.5" /> {formatPostDate(post.publishedOn)}
              </span>
            )}
          </p>
          <h2 className={`mt-3 font-display font-semibold text-balance text-navy-900 ${featured ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{post.title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-navy-800/65">{post.excerpt}</p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy-900 group-hover:text-teal">
            Read article <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}

export default function BlogPage() {
  const [category, setCategory] = useState('All');
  const posts = useMemo(() => sortedPosts(), []);
  const categories = useMemo(() => ['All', ...new Set(posts.map((p) => p.category).filter(Boolean))], [posts]);
  const shown = category === 'All' ? posts : posts.filter((p) => p.category === category);

  useSeo({
    title: 'Sri Lanka Travel Blog: Guides, Itineraries & Tips',
    description:
      'Sri Lanka travel guides from the Sasoba Travels team: the best time to visit, safari tips, beach guides and tailor-made itinerary ideas.',
    path: '/blog',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Sasoba Travels Blog',
      url: `${window.location.origin}/blog`,
      blogPost: posts.map((p) => ({
        '@type': 'BlogPosting',
        headline: p.title,
        url: `${window.location.origin}/blog/${p.slug}`,
        datePublished: p.publishedOn || undefined,
      })),
    },
  });

  return (
    <>
      <PageHero
        image={PAGE_IMAGES.journeys}
        eyebrow="The Sasoba Journal"
        title="Sri Lanka travel"
        accent="guides & stories"
        text="Insider advice from our travel designers: when to go, where to stay, and how to see the island the way we do."
        crumbs={[{ label: 'Blog' }]}
      />

      <section className="bg-porcelain py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {categories.length > 2 && (
            <div className="no-scrollbar mb-10 flex gap-2 overflow-x-auto">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                    category === c ? 'bg-navy-900 text-white' : 'bg-white text-navy-800/70 ring-1 ring-navy-900/10 hover:text-navy-900'
                  }`}
                >
                  {c === 'All' ? 'All articles' : c}
                </button>
              ))}
            </div>
          )}

          {shown.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((p, i) => (
                <PostCard key={p.slug} post={p} featured={i === 0 && category === 'All'} />
              ))}
            </div>
          ) : (
            <p className="py-16 text-center text-navy-800/60">New articles are on their way. Check back soon.</p>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
