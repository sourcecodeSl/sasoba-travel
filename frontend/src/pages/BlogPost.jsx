import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, UserRound } from 'lucide-react';
import { POSTS } from '../data/blogData.js';
import { snippet, useSeo } from '../lib/seo.js';
import PageHero from '../components/layout/PageHero.jsx';
import CtaBand from '../components/layout/CtaBand.jsx';
import { PostCard, formatPostDate, sortedPosts } from './BlogPage.jsx';
import NotFound from './NotFound.jsx';

/** Turns the simple body format into blocks: "## " heading, "- " bullets, blank line between paragraphs. */
function parseBody(body = '') {
  const blocks = [];
  for (const chunk of body.replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    let para = [];
    let list = [];
    const flush = () => {
      if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
      if (list.length) blocks.push({ type: 'ul', items: list });
      para = [];
      list = [];
    };
    for (const line of lines) {
      if (line.startsWith('## ')) {
        flush();
        blocks.push({ type: 'h2', text: line.slice(3) });
      } else if (/^[-*] /.test(line)) {
        if (para.length) flush();
        list.push(line.slice(2));
      } else {
        if (list.length) flush();
        para.push(line);
      }
    }
    flush();
  }
  return blocks;
}

export default function BlogPost() {
  const { slug } = useParams();
  const post = POSTS.find((p) => p.slug === slug);
  const origin = window.location.origin;

  useSeo(
    post
      ? {
          title: post.title,
          description: snippet(post.excerpt || post.body),
          path: `/blog/${post.slug}`,
          image: post.image,
          type: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: snippet(post.excerpt || post.body),
            image: post.image ? new URL(post.image, origin).href : undefined,
            datePublished: post.publishedOn || undefined,
            author: { '@type': 'Organization', name: post.author || 'Sasoba Travels' },
            publisher: { '@type': 'Organization', name: 'Sasoba Travels', logo: { '@type': 'ImageObject', url: `${origin}/brand/icon-512.png` } },
            mainEntityOfPage: `${origin}/blog/${post.slug}`,
          },
        }
      : { title: 'Article not found', noindex: true }
  );

  if (!post) return <NotFound />;

  const related = sortedPosts().filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <>
      <PageHero
        image={post.image}
        eyebrow={post.category}
        title={post.title}
        crumbs={[{ label: 'Blog', to: '/blog' }, { label: post.title }]}
      >
        <p className="flex flex-wrap items-center gap-5 text-sm text-white/70">
          {post.publishedOn && (
            <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-sun" /> {formatPostDate(post.publishedOn)}</span>
          )}
          <span className="flex items-center gap-2"><UserRound className="h-4 w-4 text-sun" /> {post.author}</span>
        </p>
      </PageHero>

      <article className="bg-porcelain py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {post.excerpt && <p className="font-display text-2xl leading-snug text-navy-900 sm:text-3xl">{post.excerpt}</p>}
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-navy-800/80">
            {parseBody(post.body).map((b, i) => {
              if (b.type === 'h2') return <h2 key={i} className="pt-6 font-display text-3xl font-semibold text-navy-900">{b.text}</h2>;
              if (b.type === 'ul')
                return (
                  <ul key={i} className="list-disc space-y-2 pl-6 marker:text-teal">
                    {b.items.map((it) => <li key={it}>{it}</li>)}
                  </ul>
                );
              return <p key={i}>{b.text}</p>;
            })}
          </div>
          {post.tags.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <li key={t} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-800/70 ring-1 ring-navy-900/10">#{t}</li>
              ))}
            </ul>
          )}
          <Link to="/blog" className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-teal hover:underline">
            <ArrowLeft className="h-4 w-4" /> All articles
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section className="bg-cream py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-4xl font-semibold text-navy-900">Keep reading</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => <PostCard key={p.slug} post={p} />)}
            </div>
          </div>
        </section>
      )}

      <CtaBand title="Inspired to visit Sri Lanka?" />
    </>
  );
}
