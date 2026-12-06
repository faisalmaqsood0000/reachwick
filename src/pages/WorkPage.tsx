import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  Columns2,
  LayoutGrid,
  List,
  Phone,
  Receipt,
  Search,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { AGENCY_CONTACT } from '../data/agencyData';
import type { ProjectRecord } from '../types/cms';
import { MediaImage } from '../components/MediaImage';
import { QuoteProjectModal } from '../components/QuoteProjectModal';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';
import { ThemeSelect } from '../components/ThemeSelect';

export function WorkPage() {
  const { projects } = usePublicContent();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quoteProject, setQuoteProject] = useState<ProjectRecord | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return catOk && textOk;
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  }, [projects, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white">
      {/* Animated 3D Sub-Page Hero */}
      <AnimatedSubPageHero innerClassName="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-14 lg:py-18">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Portfolio &amp; Case Studies</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Selected Work &amp; Concept Demonstrations · {projects.length} Published Entries
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-white mt-2.5 leading-[1.06]">
              Good ideas. Thoughtful execution.
            </h1>
          </div>
          <div className="lg:col-span-5 space-y-4">
            <p className="text-base text-white/75 leading-relaxed">
              Explore concept demonstrations and selected showcases spanning commercial vehicle
              wraps, agentic AI workflows, custom software, small business websites, and brand
              systems — with transparent investment guidance and direct scoping requests.
            </p>
          </div>
        </div>
      </AnimatedSubPageHero>

      {/* Main Full-Width Archive with Sleek Filter Bar + 3-Column Grid */}
      <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-10 lg:py-14 space-y-8">
        {/* Top Filter & Search Console */}
        <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 shadow-sm">
          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#FF1935] text-white'
                  : 'bg-[#F4F6FA] dark:bg-white/5 text-[#4B5260] dark:text-white/75 hover:bg-[#0B0D12] hover:text-white dark:hover:bg-white/15'
              }`}
            >
              All Projects
              <span className="font-mono text-[11px] opacity-80">{projects.length}</span>
            </button>
            {categories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#FF1935] text-white'
                    : 'bg-[#F4F6FA] dark:bg-white/5 text-[#4B5260] dark:text-white/75 hover:bg-[#0B0D12] hover:text-white dark:hover:bg-white/15'
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono text-[11px] opacity-75">{count}</span>
              </button>
            ))}
          </div>

          {/* Search, Sort & View Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="w-4 h-4 text-[#586070] dark:text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, clients..."
                className="w-full pl-10 pr-3.5 py-2 text-xs font-medium rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
              />
            </div>

            <ThemeSelect
              ariaLabel="Sort case studies"
              value={sortBy}
              onChange={(val) => setSortBy(val as 'newest' | 'title')}
              size="sm"
              className="w-44"
              options={[
                { value: 'newest', label: 'Newest First' },
                { value: 'title', label: 'Alphabetical (A–Z)' },
              ]}
            />

            <div className="inline-flex bg-[#F8F9FB] dark:bg-white/5 border border-[#E3E6EC] dark:border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="3-Column Grid view"
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white'
                    : 'text-[#586070] dark:text-white/60 hover:text-[#0E1015] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#0B0D12] dark:bg-[#FF1935] text-white'
                    : 'text-[#586070] dark:text-white/60 hover:text-[#0E1015] dark:hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Result Count */}
        <div className="flex items-center justify-between text-xs text-[#586070] dark:text-white/60">
          <p>
            Showing{' '}
            <span className="font-bold text-[#0E1015] dark:text-white tabular-nums">
              {filtered.length}
            </span>{' '}
            {filtered.length === 1 ? 'case study' : 'case studies'}
          </p>
          <a
            href={`tel:${AGENCY_CONTACT.phoneHref}`}
            className="hidden sm:inline-flex items-center gap-1.5 font-semibold hover:text-[#FF1935] transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
            Instant Quote Desk: {AGENCY_CONTACT.phoneDisplay}
          </a>
        </div>

        {/* 3-Column Grid or List */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-14 text-center space-y-3">
            <p className="text-xl font-extrabold">No matching case studies found</p>
            <p className="text-sm text-[#586070] dark:text-white/65">
              Try clearing your search term or selecting All Projects.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
            {filtered.map((project, idx) => {
              const hasBA =
                (project.enableBeforeAfter ?? Boolean(project.beforeImage && project.afterImage)) &&
                Boolean(project.beforeImage && project.afterImage);

              return (
                <Reveal key={project.id} delay={(idx % 3) * 0.06}>
                  <article className="group h-full bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl overflow-hidden flex flex-col hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
                    <Link
                      to={`/work/${project.slug}`}
                      className="relative block aspect-[16/10] bg-[#0B0D12] overflow-hidden"
                    >
                      <MediaImage
                        src={project.coverImage}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-3.5 right-3.5 font-mono text-[11px] font-bold text-white bg-[#0B0D12]/85 border border-white/15 px-2.5 py-1 rounded-full">
                        {project.year}
                      </span>
                      {hasBA && (
                        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white bg-[#FF1935] px-2.5 py-1 rounded-full shadow">
                          <Columns2 className="w-3 h-3" />
                          Before / After
                        </span>
                      )}
                      {project.estimatedCost && (
                        <span className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-white bg-[#0B0D12]/90 border border-white/15 px-3 py-1 rounded-full">
                          <Receipt className="w-3 h-3 text-[#FF1935]" />
                          Est. {project.estimatedCost}
                        </span>
                      )}
                    </Link>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                          {project.category} · {project.industry}
                        </p>
                        <Link to={`/work/${project.slug}`}>
                          <h2 className="text-lg font-extrabold mt-2 group-hover:text-[#FF1935] transition-colors leading-snug">
                            {project.title}
                          </h2>
                        </Link>
                        <p className="text-sm text-[#586070] dark:text-white/65 mt-2 line-clamp-2 leading-relaxed">
                          {project.summary}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E3E6EC] dark:border-white/10 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#586070] dark:text-white/55">
                            Typical Project Investment
                          </span>
                          <span className="font-mono font-bold text-[#0E1015] dark:text-white">
                            {project.estimatedCost || 'Tailored quotation'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setQuoteProject(project)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Request Similar Scope
                          </button>
                          <Link
                            to={`/work/${project.slug}`}
                            className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 hover:text-[#FF1935] transition-colors"
                          >
                            Details
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((project) => (
              <article
                key={project.id}
                className="group bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 transition-colors"
              >
                <Link
                  to={`/work/${project.slug}`}
                  className="md:col-span-4 aspect-[16/10] md:aspect-auto bg-[#0B0D12] overflow-hidden relative"
                >
                  <MediaImage
                    src={project.coverImage}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>
                <div className="md:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                        {project.category} · {project.industry}
                      </p>
                      <span className="font-mono text-xs font-bold text-[#0E1015] dark:text-white bg-[#F4F6FA] dark:bg-white/10 px-3 py-1 rounded-full">
                        Est. {project.estimatedCost || 'Tailored'}
                      </span>
                    </div>
                    <Link to={`/work/${project.slug}`}>
                      <h2 className="text-xl sm:text-2xl font-extrabold mt-2 group-hover:text-[#FF1935] transition-colors">
                        {project.title}
                      </h2>
                    </Link>
                    <p className="text-sm text-[#586070] dark:text-white/65 mt-2 leading-relaxed">
                      {project.summary}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#E3E6EC] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs text-[#586070] dark:text-white/55">
                      Client: <strong className="text-[#0E1015] dark:text-white">{project.client}</strong>
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuoteProject(project)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Get Quote
                      </button>
                      <Link
                        to={`/work/${project.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold hover:text-[#FF1935]"
                      >
                        View Case Study
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Bottom Audit CTA Strip */}
        <Reveal>
          <div className="bg-[#0B0D14] text-white border border-white/10 rounded-3xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                Tailored AI, Software, Creative &amp; Fleet Quotations
              </p>
              <h3 className="text-2xl sm:text-3xl font-extrabold mt-1.5">
                Want a custom scope tailored to your business?
              </h3>
              <p className="text-sm text-white/70 mt-1.5">
                Reach our {AGENCY_CONTACT.locationsFull} team directly on{' '}
                {AGENCY_CONTACT.phoneDisplay}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={`tel:${AGENCY_CONTACT.phoneHref}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/20 text-white text-xs font-bold hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40"
              >
                <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                {AGENCY_CONTACT.phoneDisplay}
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors"
              >
                Start Custom Brief
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <QuoteProjectModal project={quoteProject} onClose={() => setQuoteProject(null)} />
    </div>
  );
}
