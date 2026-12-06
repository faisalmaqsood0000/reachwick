import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronRight, Search } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { formatRecordDate } from '../lib/cmsService';
import { MediaImage } from '../components/MediaImage';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

export function InsightsPage() {
  const { blogs } = usePublicContent();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    blogs.forEach((b) => set.add(b.category));
    return ['All', ...Array.from(set)];
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      const catOk = selectedCategory === 'All' || b.category === selectedCategory;
      const textOk =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.excerpt.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [blogs, selectedCategory, searchQuery]);

  const featuredPost =
    selectedCategory === 'All' && !searchQuery
      ? filtered.find((p) => p.featured) || filtered[0]
      : null;

  const restPosts = featuredPost
    ? filtered.filter((p) => p.id !== featuredPost.id)
    : filtered;

  return (
    <div className="bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white min-h-screen">
      <AnimatedSubPageHero innerClassName="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-14 lg:py-18">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Insights &amp; Editorial</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
          ReachWick Insights
        </p>
        <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-white mt-2.5 leading-[1.06] max-w-4xl">
          Ideas for smarter business.
        </h1>
        <p className="text-base text-white/75 mt-4 max-w-2xl leading-relaxed">
          Practical guides on commercial fleet design, agentic AI adoption, business automation,
          software, connected commerce, and branding from the ReachWick team.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#FF1935] text-white'
                    : 'bg-white/10 border border-white/15 text-white/80 hover:bg-white/20 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search insights..."
              className="w-full pl-10 pr-3.5 py-2.5 text-xs font-medium rounded-xl border border-white/15 bg-white/10 text-white placeholder:text-white/50 focus:outline-none focus:border-[#FF1935]"
            />
          </div>
        </div>
      </AnimatedSubPageHero>

      <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-12 lg:py-16 space-y-10">
        {featuredPost && (
          <Reveal>
            <Link
              to={`/insights/${featuredPost.slug}`}
              className="group bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-colors"
            >
              <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-[#0B0D12] overflow-hidden">
                <MediaImage
                  src={featuredPost.coverImage}
                  alt={featuredPost.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#586070] dark:text-white/60">
                    <span className="text-[#FF1935]">Featured</span> · {featuredPost.category} ·{' '}
                    {featuredPost.readTime}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 group-hover:text-[#FF1935] transition-colors leading-tight">
                    {featuredPost.title}
                  </h2>
                  <p className="text-base text-[#586070] dark:text-white/70 mt-4 leading-relaxed">
                    {featuredPost.excerpt}
                  </p>
                </div>
                <div className="pt-6 mt-6 border-t border-[#E3E6EC] dark:border-white/10 flex items-center justify-between text-xs text-[#586070] dark:text-white/60">
                  <span>
                    {featuredPost.authorName} · {formatRecordDate(featuredPost.createdAt)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#0E1015] dark:text-white group-hover:text-[#FF1935]">
                    Read Article
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>
        )}

        {restPosts.length === 0 && !featuredPost ? (
          <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-12 text-center space-y-3">
            <p className="text-lg font-extrabold">No matching articles found</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
            {restPosts.map((post, idx) => (
              <Reveal key={post.id} delay={(idx % 3) * 0.06}>
                <Link
                  to={`/insights/${post.slug}`}
                  className="group h-full bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 rounded-3xl overflow-hidden flex flex-col transition-colors"
                >
                  <div className="aspect-[16/10] bg-[#0B0D12] overflow-hidden">
                    <MediaImage
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#586070] dark:text-white/55">
                        <span className="text-[#FF1935]">{post.category}</span> · {post.readTime}
                      </p>
                      <h3 className="text-lg font-extrabold mt-2 group-hover:text-[#FF1935] transition-colors leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-sm text-[#586070] dark:text-white/65 mt-2.5 line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="pt-5 mt-5 border-t border-[#E3E6EC] dark:border-white/10 flex items-center justify-between text-xs text-[#586070] dark:text-white/55">
                      <span>{post.authorName}</span>
                      <span>{formatRecordDate(post.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
