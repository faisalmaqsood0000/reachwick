import React from 'react';
import { ArrowLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { formatRecordDate } from '../lib/cmsService';
import { MediaImage } from '../components/MediaImage';
import { EditorialRenderer } from '../components/EditorialRenderer';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

interface BlogDetailPageProps {
  slug: string;
}

export function BlogDetailPage({ slug }: BlogDetailPageProps) {
  const { blogs } = usePublicContent();
  const post = blogs.find((b) => b.slug === slug);

  if (!post) {
    return (
      <div className="min-h-[60vh] bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white flex items-center justify-center px-4 py-24">
        <div className="text-center space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
            Article Not Found
          </p>
          <h1 className="text-3xl font-extrabold">This insight could not be located.</h1>
          <Link
            to="/insights"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Insights
          </Link>
        </div>
      </div>
    );
  }

  const related = blogs.filter((b) => b.slug !== post.slug).slice(0, 3);

  return (
    <article className="bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white">
      <AnimatedSubPageHero innerClassName="max-w-5xl mx-auto px-4 sm:px-8 pt-12 pb-12">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-6">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <Link to="/insights" className="hover:text-[#FF1935] transition-colors">
            Insights
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935] truncate max-w-[260px]">{post.title}</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/65">
          <span className="text-[#FF1935]">{post.category}</span> · {post.readTime} ·{' '}
          {formatRecordDate(post.createdAt)}
        </p>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-3 leading-[1.08]">
          {post.title}
        </h1>
        <p className="text-lg text-white/75 mt-5 leading-relaxed">{post.excerpt}</p>

        <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-white">{post.authorName}</p>
            <p className="text-xs text-white/60">{post.authorRole}</p>
          </div>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/85 text-xs font-semibold"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </AnimatedSubPageHero>

      <section className="max-w-5xl mx-auto px-4 sm:px-8 pt-10">
        <div className="aspect-[16/9] rounded-3xl overflow-hidden border border-[#E3E6EC] dark:border-white/15 bg-[#0B0D12] shadow-xl">
          <MediaImage
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
        <EditorialRenderer content={post.content} />

        <div className="mt-14 bg-[#0B0D14] text-white border border-white/10 rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
              Work With ReachWick
            </p>
            <h3 className="text-xl font-extrabold mt-1">
              Want to apply this strategy to your business?
            </h3>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors shrink-0"
          >
            Book a Call
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-white dark:bg-[#0B0D14] border-t border-[#E3E6EC] dark:border-white/10 py-16">
          <div className="w-full px-4 sm:px-8 lg:px-14 xl:px-20">
            <h2 className="text-2xl font-extrabold mb-6">Continue Reading</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/insights/${item.slug}`}
                  className="group bg-[#F4F6FA] dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 rounded-2xl p-6 transition-colors"
                >
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                    {item.category} · {item.readTime}
                  </p>
                  <h3 className="text-lg font-extrabold mt-2 group-hover:text-[#FF1935]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#586070] dark:text-white/65 mt-2 line-clamp-2">
                    {item.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
