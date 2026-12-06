import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Expand,
  Images,
  Phone,
  Receipt,
  X,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { AGENCY_CONTACT } from '../data/agencyData';
import type { ProjectRecord } from '../types/cms';
import { MediaImage } from '../components/MediaImage';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { QuoteProjectModal } from '../components/QuoteProjectModal';
import { Reveal } from '../components/Reveal';
import { FuturisticHeroCanvas } from '../components/FuturisticHeroCanvas';

interface CaseStudyDetailPageProps {
  slug: string;
}

export function CaseStudyDetailPage({ slug }: CaseStudyDetailPageProps) {
  const { projects } = usePublicContent();
  const project = projects.find((p) => p.slug === slug);
  const [quoteProject, setQuoteProject] = useState<ProjectRecord | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const gallery = project?.galleryImages?.filter(Boolean) || [];

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % gallery.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + gallery.length) % gallery.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, gallery.length]);

  if (!project) {
    return (
      <div className="min-h-[60vh] bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white flex items-center justify-center px-4 py-24">
        <div className="text-center space-y-5 max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
            Case Study Not Found
          </p>
          <h1 className="text-3xl font-extrabold">This project could not be located.</h1>
          <Link
            to="/work"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Case Studies
          </Link>
        </div>
      </div>
    );
  }

  const related = projects.filter((p) => p.slug !== project.slug).slice(0, 3);
  const hasBeforeAfter =
    (project.enableBeforeAfter ?? Boolean(project.beforeImage && project.afterImage)) &&
    Boolean(project.beforeImage && project.afterImage);

  const isWrap = project.category.toLowerCase().includes('wrap');
  const isWeb = project.category.toLowerCase().includes('web');
  const beforeLabel = isWrap
    ? 'Before Commercial Wrap'
    : isWeb
      ? 'Before Redesign'
      : 'Before ReachWick Identity';
  const afterLabel = isWrap
    ? 'After ReachWick Fleet Livery'
    : isWeb
      ? 'After ReachWick Platform'
      : 'After ReachWick Brand System';

  return (
    <article className="bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white">
      {/* Architectural Animated 3D Hero */}
      <section className="relative bg-[#07080C] text-white overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <MediaImage
            src={project.coverImage}
            alt={project.title}
            className="w-full h-full object-cover opacity-20 scale-105"
          />
        </div>
        <FuturisticHeroCanvas variant="subpage" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#07080C]/92 via-[#07080C]/72 to-[#07080C]/35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#07080C] via-transparent to-[#07080C]/45"
        />
        <div
          aria-hidden="true"
          className="relative z-10 h-1 w-full bg-gradient-to-r from-[#FF1935] via-[#FF1935]/40 to-transparent"
        />

        <div className="relative z-10 w-full px-4 sm:px-8 lg:px-14 xl:px-20 pt-10 pb-16 lg:pt-14 lg:pb-24">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/60 mb-8">
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            <Link to="/work" className="hover:text-white transition-colors">
              Case Studies
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            <span className="text-[#FF1935] truncate max-w-[260px] sm:max-w-md">
              {project.title}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-end">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1 rounded-full bg-[#FF1935] text-white text-[11px] font-bold uppercase tracking-[0.14em]">
                  {project.category}
                </span>
                <span className="px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-white/85 text-[11px] font-semibold">
                  {project.industry}
                </span>
                <span className="font-mono px-3 py-1 rounded-full bg-white/10 text-white/80 text-[11px] font-bold">
                  {project.year}
                </span>
                {hasBeforeAfter && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                    <Columns2 className="w-3 h-3" />
                    Interactive Drag Compare
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[3.5rem] font-extrabold tracking-tight leading-[1.05]">
                {project.title}
              </h1>

              <p className="text-base sm:text-lg text-white/75 max-w-2xl leading-relaxed">
                {project.summary}
              </p>

              {/* Quick action row */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteProject(project)}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#0B0D12] transition-colors shadow-lg shadow-[#FF1935]/25 cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  Request Bound Quote
                </button>
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/25 text-white text-sm font-semibold hover:border-white transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#FF1935]" />
                  {AGENCY_CONTACT.phoneDisplay}
                </a>
              </div>
            </div>

            {/* Right Hero Showcase Card + Cost Idea */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-white/15 bg-[#12151E] shadow-2xl">
                <MediaImage
                  src={project.coverImage}
                  alt={project.title}
                  className="w-full h-full object-cover"
                />
                {project.estimatedCost && (
                  <div className="absolute bottom-4 left-4 right-4 bg-[#0B0D12]/90 border border-white/15 rounded-2xl px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                        Typical Project Investment
                      </p>
                      <p className="font-mono text-lg font-extrabold text-white mt-0.5">
                        {project.estimatedCost}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuoteProject(project)}
                      className="px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors cursor-pointer shrink-0"
                    >
                      Quote This
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Commercial Sidebar */}
      <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Narrative & Results */}
          <div className="lg:col-span-8 space-y-10">
            <Reveal>
              <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-8 sm:p-10 space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  01 · Project Overview
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Commercial Context &amp; Strategic Execution
                </h2>
                <p className="text-base text-[#464D5B] dark:text-white/75 leading-[1.85]">
                  {project.overview}
                </p>
              </div>
            </Reveal>

            {project.results.length > 0 && (
              <Reveal delay={0.08}>
                <div className="space-y-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    02 · Key Highlights
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {project.results.map((res, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3.5 p-5 rounded-2xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10"
                      >
                        <CheckCircle2 className="w-5 h-5 text-[#FF1935] shrink-0 mt-0.5" />
                        <span className="text-sm font-bold leading-snug">{res}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* Interactive Before & After Slider */}
            {hasBeforeAfter && (
              <Reveal delay={0.1}>
                <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-6 sm:p-8">
                  <BeforeAfterSlider
                    beforeImage={project.beforeImage}
                    afterImage={project.afterImage}
                    beforeLabel={beforeLabel}
                    afterLabel={afterLabel}
                    title="Before & After Interactive Drag Showcase"
                    subtitle="Slide left or right to inspect how ReachWick transformed this project."
                  />
                </div>
              </Reveal>
            )}
          </div>

          {/* Right Sticky Commercial Quote Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
            <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-7 space-y-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  Project Specification
                </h3>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-[#F4F6FA] dark:bg-white/10">
                  {project.year}
                </span>
              </div>

              {/* Cost Idea Box */}
              <div className="p-4 rounded-2xl bg-[#0B0D14] text-white border border-white/10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                  Typical Project Investment
                </p>
                <p className="font-mono text-2xl font-extrabold text-white mt-1">
                  {project.estimatedCost || 'Tailored quotation'}
                </p>
                <p className="text-[11px] text-white/60 mt-1">
                  Tailored quotation issued following a short discovery call. Third-party software
                  or AI usage costs are outlined separately.
                </p>
              </div>

              <dl className="space-y-4 text-sm">
                <div className="pb-3.5 border-b border-[#E3E6EC] dark:border-white/10">
                  <dt className="text-xs text-[#586070] dark:text-white/55">Client</dt>
                  <dd className="font-bold mt-0.5">{project.client}</dd>
                </div>
                <div className="pb-3.5 border-b border-[#E3E6EC] dark:border-white/10">
                  <dt className="text-xs text-[#586070] dark:text-white/55">Industry</dt>
                  <dd className="font-bold mt-0.5">{project.industry}</dd>
                </div>
                <div className="pb-3.5 border-b border-[#E3E6EC] dark:border-white/10">
                  <dt className="text-xs text-[#586070] dark:text-white/55">Studio Locations</dt>
                  <dd className="font-semibold mt-0.5">{AGENCY_CONTACT.locationsShort}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586070] dark:text-white/55">Services Delivered</dt>
                  <dd className="flex flex-wrap gap-1.5 mt-2">
                    {project.services.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-full bg-[#F4F6FA] dark:bg-white/10 text-[11px] font-bold"
                      >
                        {s}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteProject(project)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  Get Quote for Similar Project
                </button>
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                  Call {AGENCY_CONTACT.phoneDisplay}
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Dark Deliverables Band */}
      {project.deliverables.length > 0 && (
        <section className="bg-[#0B0D14] text-white py-16 lg:py-20 border-y border-white/10">
          <div className="w-full px-4 sm:px-8 lg:px-14 xl:px-20">
            <Reveal>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                Scope Delivered
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold mt-2 mb-10">
                Key Deliverables Shipped
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {project.deliverables.map((item, idx) => (
                <Reveal key={idx} delay={(idx % 3) * 0.05}>
                  <div className="h-full bg-[#131622] border border-white/10 rounded-2xl p-6 flex items-start gap-4 hover:border-[#FF1935]/35 transition-colors">
                    <span className="font-mono text-sm font-extrabold text-[#FF1935] shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <p className="text-base font-bold text-white leading-snug">{item}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Challenge / Approach / Solution 3-Column Architecture */}
      {(project.challenge || project.approach || project.solution) && (
        <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-16 lg:py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {project.challenge && (
              <Reveal>
                <div className="h-full bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-8 space-y-3">
                  <p className="font-mono text-xs font-bold text-[#FF1935]">01 · CHALLENGE</p>
                  <h3 className="text-xl font-extrabold">The Commercial Bottleneck</h3>
                  <p className="text-sm text-[#586070] dark:text-white/70 leading-relaxed">
                    {project.challenge}
                  </p>
                </div>
              </Reveal>
            )}
            {project.approach && (
              <Reveal delay={0.07}>
                <div className="h-full bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-8 space-y-3">
                  <p className="font-mono text-xs font-bold text-[#FF1935]">02 · APPROACH</p>
                  <h3 className="text-xl font-extrabold">Our Strategic Blueprint</h3>
                  <p className="text-sm text-[#586070] dark:text-white/70 leading-relaxed">
                    {project.approach}
                  </p>
                </div>
              </Reveal>
            )}
            {project.solution && (
              <Reveal delay={0.14}>
                <div className="h-full bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-8 space-y-3">
                  <p className="font-mono text-xs font-bold text-[#FF1935]">03 · SOLUTION</p>
                  <h3 className="text-xl font-extrabold">Precision Delivery</h3>
                  <p className="text-sm text-[#586070] dark:text-white/70 leading-relaxed">
                    {project.solution}
                  </p>
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      {/* Interactive Multi-Image Project Gallery with Lightbox */}
      {gallery.length > 0 && (
        <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 pb-16 lg:pb-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935] inline-flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5" />
                  Multi-Angle Visual Showcase
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1.5">
                  Project Gallery ({gallery.length} Visuals)
                </h2>
              </div>
              <p className="text-xs text-[#586070] dark:text-white/55">
                Click any frame to open high-resolution lightbox
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {gallery.map((img, i) => (
              <Reveal key={`${img}-${i}`} delay={(i % 3) * 0.05}>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(i)}
                  className="group relative block w-full aspect-[16/10] rounded-3xl overflow-hidden border border-[#E3E6EC] dark:border-white/10 bg-[#0B0D12] cursor-pointer text-left"
                >
                  <MediaImage
                    src={img}
                    alt={`${project.title} gallery frame ${i + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B0D12]/90 text-white text-xs font-bold border border-white/20">
                      <Expand className="w-3.5 h-3.5 text-[#FF1935]" />
                      Inspect Full View
                    </span>
                  </div>
                  <span className="absolute bottom-3 right-3 font-mono text-[11px] font-bold text-white bg-[#0B0D12]/80 px-2.5 py-1 rounded-full">
                    {String(i + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 3-Column Related Case Studies */}
      {related.length > 0 && (
        <section className="bg-white dark:bg-[#0B0D14] border-t border-[#E3E6EC] dark:border-white/10 py-16 lg:py-20">
          <div className="w-full px-4 sm:px-8 lg:px-14 xl:px-20">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold">More ReachWick Case Studies</h2>
              <Link
                to="/work"
                className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935] hover:underline"
              >
                View All Projects →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
              {related.map((rel) => (
                <div
                  key={rel.id}
                  className="group bg-[#F4F6FA] dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl overflow-hidden flex flex-col hover:border-[#FF1935]/35 dark:hover:border-[#FF1935]/40 transition-colors"
                >
                  <Link
                    to={`/work/${rel.slug}`}
                    className="aspect-[16/10] bg-[#0B0D12] overflow-hidden relative block"
                  >
                    <MediaImage
                      src={rel.coverImage}
                      alt={rel.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {rel.estimatedCost && (
                      <span className="absolute bottom-3 left-3 font-mono text-[11px] font-bold text-white bg-[#0B0D12]/85 px-2.5 py-1 rounded-full">
                        Est. {rel.estimatedCost}
                      </span>
                    )}
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                        {rel.category}
                      </p>
                      <Link to={`/work/${rel.slug}`}>
                        <h3 className="text-base font-extrabold mt-1.5 group-hover:text-[#FF1935] transition-colors">
                          {rel.title}
                        </h3>
                      </Link>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#E3E6EC] dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setQuoteProject(rel)}
                        className="text-xs font-bold text-[#FF1935] hover:underline cursor-pointer"
                      >
                        Get Quote
                      </button>
                      <Link
                        to={`/work/${rel.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold hover:text-[#FF1935]"
                      >
                        Explore <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Full-Screen Gallery Lightbox */}
      {lightboxIndex !== null && gallery[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[80] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 p-3 rounded-full bg-white/10 text-white hover:bg-[#FF1935] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length);
                }}
                aria-label="Previous image"
                className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 text-white hover:bg-[#FF1935] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % gallery.length);
                }}
                aria-label="Next image"
                className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 text-white hover:bg-[#FF1935] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-6xl w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-3xl overflow-hidden border border-white/15 bg-[#0B0D12] max-h-[78vh] flex items-center justify-center">
              <MediaImage
                src={gallery[lightboxIndex]}
                alt={`${project.title} full view ${lightboxIndex + 1}`}
                className="w-full h-full max-h-[78vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-white/75 px-2">
              <span className="font-semibold">{project.title}</span>
              <span className="font-mono">
                Frame {lightboxIndex + 1} of {gallery.length}
              </span>
            </div>
          </div>
        </div>
      )}

      <QuoteProjectModal project={quoteProject} onClose={() => setQuoteProject(null)} />
    </article>
  );
}
