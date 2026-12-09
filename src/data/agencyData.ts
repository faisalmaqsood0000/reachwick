import type { BlogPostRecord, ProjectRecord } from '../types/cms';

export const AGENCY_CONTACT = {
  phoneDisplay: '+44 7723 122581',
  phoneRaw: '447723122581',
  phoneHref: '+447723122581',
  email: 'hello@reachwick.co.uk',
  locationsShort: 'Dagenham, London, UK · Lahore, Pakistan',
  locationsFull: 'Dagenham, London, UK & Lahore, Pakistan',
  tagline: 'Technology. Creativity. Growth.',
  positioning: 'AI · Technology · Creative · Growth',
};

export const BRAND_ASSETS = {
  appIcon: '/assets/aistudio/Bold_Red_RW_Monogram_on_Black__1__24cd2c01.png',
  logoTransparent: '/assets/reachwick-logo-transparent.png',
  logoLightBg: '/assets/reachwick-logo-transparent.png',
  logoDarkBg: '/assets/reachwick-logo-transparent.png',
  heroStudio: '/src/assets/images/hero_agency_studio_1796422697852.jpg',
  wrapBefore: '/src/assets/images/case_wrap_before_1796422698203.jpg',
  wrapAfter: '/src/assets/images/case_wrap_after_1796422699694.jpg',
  webPlatform: '/src/assets/images/case_web_platform_1796422700698.jpg',
  brandIdentity: '/src/assets/images/case_brand_identity_1796422702143.jpg',
  blogGrowth: '/src/assets/images/blog_editorial_growth_1796422701111.jpg',
};

export const CURATED_STUDIO_ASSETS = [
  {
    id: 'curated-hero',
    title: 'ReachWick Technology & Creative Workspace',
    url: BRAND_ASSETS.heroStudio,
    aspectRatio: '16:9',
  },
  {
    id: 'curated-wrap-after',
    title: 'Commercial Van Fleet Livery Concept (After)',
    url: BRAND_ASSETS.wrapAfter,
    aspectRatio: '16:9',
  },
  {
    id: 'curated-wrap-before',
    title: 'Commercial Panel Van Base (Before)',
    url: BRAND_ASSETS.wrapBefore,
    aspectRatio: '16:9',
  },
  {
    id: 'curated-web',
    title: 'Business Software & Web Platform Interface',
    url: BRAND_ASSETS.webPlatform,
    aspectRatio: '4:3',
  },
  {
    id: 'curated-brand',
    title: 'Brand Identity & Print System Presentation',
    url: BRAND_ASSETS.brandIdentity,
    aspectRatio: '4:3',
  },
  {
    id: 'curated-blog',
    title: 'Business Growth & Strategy Desk',
    url: BRAND_ASSETS.blogGrowth,
    aspectRatio: '4:3',
  },
];

export type ServiceGroup = 'Technology' | 'Creative' | 'Growth';

export interface ServiceSubitem {
  name: string;
  detail: string;
}

export interface ServiceDefinition {
  number: string;
  slug: string;
  group: ServiceGroup;
  title: string;
  shortTitle: string;
  headline: string;
  tagline: string;
  description: string;
  problemStatement: string;
  heroImage: string;
  categoryMatch: string;
  accentLabel: string;
  startingEstimate: string;
  turnaround: string;
  primaryCta: string;
  secondaryCta?: { label: string; to: string };
  subservices: ServiceSubitem[];
  deliverables: string[];
  outcomes: string[];
  idealFor: string[];
  processSteps: { title: string; detail: string }[];
  faqs: { q: string; a: string }[];
}

export const LEGACY_SERVICE_SLUG_MAP: Record<string, string> = {
  'vehicle-wrap-design': 'vehicle-wrap-fleet-design',
  'white-label-vehicle-wrap-design': 'vehicle-wrap-fleet-design',
  'website-creation': 'small-business-websites',
  'white-label-website-creation': 'small-business-websites',
  'graphics-brand-design': 'branding-creative-design',
  'digital-marketing-advertising': 'business-growth-marketing',
  'web-software': 'software-mobile-apps',
  'design-branding': 'branding-creative-design',
  'marketing-advertising': 'business-growth-marketing',
  'seo-local-growth': 'business-growth-marketing',
};

export const REACHWICK_SERVICES: ServiceDefinition[] = [
  {
    number: '01',
    slug: 'vehicle-wrap-fleet-design',
    group: 'Creative',
    title: 'Vehicle Wrap & Fleet Design',
    shortTitle: 'Vehicle Wrap & Fleet',
    headline: 'Make every vehicle an extension of your brand.',
    tagline:
      'Commercial vehicle wrap design, fleet livery systems, 3D visual proofs, and white-label design support for wrap shops.',
    description:
      'Our flagship vehicle graphics studio focuses strictly on commercial wrap design, 3D visualisations, and production-ready artwork. Every layout is engineered around vehicle blueprints, panel seams, and road legibility — for both direct UK fleet operators and wrap installers seeking reliable white-label design capacity.',
    problemStatement:
      'Cluttered van graphics, misaligned seams, and poorly prepared artwork cause costly reprint delays and make commercial fleets forgettable on the road.',
    heroImage: BRAND_ASSETS.wrapAfter,
    categoryMatch: 'Vehicle Wrap & Fleet',
    accentLabel: 'Specialist Creative Service',
    startingEstimate: 'From £450 / vehicle',
    turnaround: 'Initial concept proofs in 48 hours',
    primaryCta: 'Get a Vehicle Wrap Quote',
    secondaryCta: {
      label: 'Become a White-Label Partner',
      to: '/contact?service=White-Label+Wrap+Design+Partnership',
    },
    subservices: [
      { name: 'Commercial Van Wrap Design', detail: 'Full, half, and partial wraps built for road legibility.' },
      { name: 'Fleet Livery Systems', detail: 'Consistent multi-vehicle layouts across mixed van models.' },
      { name: 'White-Label Wrap Design', detail: 'Confidential design capacity for vehicle wrap shops and installers.' },
      { name: 'Vehicle Signage Design', detail: 'Clean cut-vinyl and partial signage layouts for trade fleets.' },
      { name: '3D Vehicle Visualisation', detail: 'Clear visual proofs so clients can review before print.' },
      { name: 'Vehicle Mockups', detail: 'Multi-angle presentation mockups for stakeholder approval.' },
      { name: 'Production-Ready Artwork', detail: 'Scaled CMYK files with bleed margins and seam consideration.' },
    ],
    deliverables: [
      'Exact Make, Model & Wheelbase Blueprint Mapping',
      'Commercial Road-Legibility Layout Concepts',
      'Multi-Angle Client Approval Proofs',
      'Scaled Production-Ready CMYK Print Files',
      'Bleed, Seam & Window Alignment Considerations',
      'Multi-Vehicle Fleet Adaptation Files',
    ],
    outcomes: [
      'Clear, recognisable fleet branding readable at typical road speeds',
      'Cleaner handoff to your chosen print and installation partner with properly prepared files',
      'Reliable overflow design capacity for wrap shops without hiring full-time in-house designers',
    ],
    idealFor: [
      'Trades, contractors, and commercial fleet operators across the UK',
      'Vehicle wrap shops and signmakers needing white-label design support',
      'Multi-vehicle businesses unifying vans, pickups, and service vehicles',
    ],
    processSteps: [
      {
        title: 'Vehicle Blueprint Verification',
        detail: 'Confirm exact vehicle make, model, year, wheelbase, and roof height before designing.',
      },
      {
        title: 'Initial Design Concept',
        detail: 'Develop clear, high-contrast commercial layouts prioritising readability and brand balance.',
      },
      {
        title: 'Visual Proof Approval',
        detail: 'Review multi-angle vehicle mockups and refine details before preparing final artwork.',
      },
      {
        title: 'Print-Ready Artwork Handover',
        detail: 'Deliver scaled, production-ready artwork files ready for your chosen printer and installer.',
      },
    ],
    faqs: [
      {
        q: 'Do you provide physical vinyl printing and installation, or design only?',
        a: 'ReachWick specialises in vehicle wrap design, visual mockups, and production-ready print artwork. Physical vinyl printing and installation are carried out by your chosen local wrap installer or partner shop.',
      },
      {
        q: 'Do you partner with wrap installers on a white-label basis?',
        a: 'Yes. We provide confidential white-label wrap design and production-ready artwork for wrap shops looking to increase capacity without adding fixed studio overhead.',
      },
      {
        q: 'What does the 48-hour turnaround cover?',
        a: 'Our 48-hour turnaround applies to initial design concepts once we receive your brief, brand assets, and confirmed vehicle model details.',
      },
    ],
  },
  {
    number: '02',
    slug: 'agentic-ai-automation',
    group: 'Technology',
    title: 'Agentic AI & Business Automation',
    shortTitle: 'Agentic AI & Automation',
    headline: 'Put intelligent AI agents to work for your business.',
    tagline:
      'Connected AI agents, voice receptionists, and automated business workflows built with clear permissions and human oversight.',
    description:
      'Move beyond basic chatbots. We design and integrate practical AI agents and automation systems that handle enquiries, organise business information, work with your existing software, and carry out approved tasks while keeping your team firmly in control.',
    problemStatement:
      'Growing teams lose hours every week copying enquiries between emails, phones, spreadsheets, and CRMs — or missing leads entirely when staff are on site or busy with customers.',
    heroImage: BRAND_ASSETS.webPlatform,
    categoryMatch: 'AI & Automation',
    accentLabel: 'AI & Automation Service',
    startingEstimate: 'Tailored quotation',
    turnaround: 'Discovery-led rollout',
    primaryCta: 'Book an AI Consultation',
    secondaryCta: { label: 'Explore AI Solutions', to: '/solutions' },
    subservices: [
      {
        name: 'Custom AI Agents',
        detail: 'Task-specific agents that plan and execute approved multi-step workflows.',
      },
      {
        name: 'AI Voice Receptionists',
        detail: 'Handle inbound calls, capture enquiry details, and assist with appointment booking.',
      },
      {
        name: 'AI Customer Support',
        detail: 'Answer common questions across web, email, and supported messaging channels.',
      },
      {
        name: 'AI Sales Assistants',
        detail: 'Qualify incoming leads, draft timely follow-ups, and keep CRM records organised.',
      },
      {
        name: 'Workflow Automation',
        detail: 'Connect repetitive admin steps across forms, email, spreadsheets, and operations tools.',
      },
      {
        name: 'AI Knowledge Assistants',
        detail: 'Assistants grounded in approved company documents, pricing guides, and FAQs.',
      },
      {
        name: 'E-commerce Automation',
        detail: 'Streamline order status checks, tracking notifications, and customer support flows.',
      },
      {
        name: 'Document Automation',
        detail: 'Structured data extraction, invoice triage, and internal operational summaries.',
      },
      {
        name: 'AI Copilots',
        detail: 'Internal staff productivity assistants for drafting proposals, emails, and briefs.',
      },
      {
        name: 'AI Integration & Consulting',
        detail: 'Practical readiness audits and safe integration with your existing business software.',
      },
      {
        name: 'Private AI Solutions',
        detail: 'Private or locally hosted deployments where organisational data governance requires it.',
      },
      {
        name: 'Multi-Agent Systems',
        detail: 'Specialised agents collaborating across structured, auditable business workflows.',
      },
    ],
    deliverables: [
      'Workflow & Automation Opportunity Mapping',
      'Custom AI Agent & Prompt Architecture',
      'CRM, Calendar, Email & API Tool Integrations',
      'Role-Based Permissions & Human Approval Gates',
      'Activity Logging, Testing & Failure Escalation',
      'Team Handover & Ongoing Monitoring Plan',
    ],
    outcomes: [
      'Faster responses to inbound customer enquiries inside and outside office hours',
      'Reduced repetitive manual data entry across sales, support, and admin teams',
      'Clear audit trails, access boundaries, and human sign-off for sensitive actions',
    ],
    idealFor: [
      'SMEs losing time to repetitive enquiry handling and manual admin',
      'Appointment-based clinics, trades, and service companies missing inbound calls',
      'E-commerce and operations teams wanting connected CRM and order workflows',
    ],
    processSteps: [
      {
        title: 'Discovery & Data Review',
        detail:
          'Map your real bottlenecks, software tools, data boundaries, and which actions must remain human-approved.',
      },
      {
        title: 'Agent & Rule Architecture',
        detail:
          'Define allowed tools, knowledge sources, escalation triggers, and clear fallback behaviour.',
      },
      {
        title: 'Build, Connect & Evaluate',
        detail:
          'Integrate APIs, CRM fields, and notifications, then test thoroughly across edge cases before live use.',
      },
      {
        title: 'Controlled Launch & Oversight',
        detail:
          'Deploy with activity logging, monitoring, and structured human review so accuracy stays reliable.',
      },
    ],
    faqs: [
      {
        q: 'How is an agentic AI system different from a basic website chatbot?',
        a: 'A basic chatbot only answers scripted questions in a chat box. An agentic system can retrieve approved business data, decide the appropriate next step within your rules, update your CRM or booking tool, and escalate anything uncertain to a person.',
      },
      {
        q: 'Can we control what the AI is allowed to do without human approval?',
        a: 'Yes. Every deployment is built with scoped permissions, activity logs, and explicit human approval gates for sensitive actions such as pricing commitments, refunds, or outbound communications.',
      },
      {
        q: 'Do third-party AI usage costs apply separately?',
        a: 'Yes. Model API usage, telephony minutes, and any third-party software subscriptions are billed transparently and discussed upfront during scoping.',
      },
    ],
  },
  {
    number: '03',
    slug: 'software-mobile-apps',
    group: 'Technology',
    title: 'Software & Mobile App Development',
    shortTitle: 'Software & Mobile Apps',
    headline: 'Software built around the way your business works.',
    tagline:
      'Custom software, iOS & Android mobile applications, SaaS platforms, and internal business systems.',
    description:
      'From mobile applications and early-stage SaaS products to internal dashboards, customer portals, and connected business management systems, we develop practical software designed around your operations, customers, and growth plans.',
    problemStatement:
      'Off-the-shelf tools rarely match real operational workflows, leaving teams juggling disconnected spreadsheets, workarounds, and manual handoffs.',
    heroImage: BRAND_ASSETS.webPlatform,
    categoryMatch: 'Software & SaaS',
    accentLabel: 'Core Technology Service',
    startingEstimate: 'Tailored quotation',
    turnaround: 'Milestone-based sprints',
    primaryCta: 'Discuss Your Software Project',
    subservices: [
      { name: 'Custom Software', detail: 'Bespoke web applications engineered for your exact processes.' },
      { name: 'Mobile App Development', detail: 'iOS and Android apps built for customers or field teams.' },
      { name: 'SaaS Development', detail: 'Multi-tenant subscription platforms built for scalability.' },
      { name: 'MVP Development', detail: 'Focused first releases to validate product ideas responsibly.' },
      { name: 'CRM Systems', detail: 'Tailored customer, pipeline, and enquiry management tools.' },
      { name: 'ERP & Operations Tools', detail: 'Connected scheduling, job tracking, and internal workflows.' },
      { name: 'Booking Systems', detail: 'Custom appointment, consultation, and resource scheduling.' },
      { name: 'Customer Portals', detail: 'Self-service client dashboards for quotes, files, and updates.' },
      { name: 'API Development', detail: 'Reliable integrations connecting existing third-party software.' },
      { name: 'Legacy Modernisation', detail: 'Upgrading ageing business applications safely and incrementally.' },
      { name: 'Business Dashboards', detail: 'Clear operational visibility and commercial reporting.' },
      { name: 'Product UI/UX', detail: 'Structured interface design, user flows, and interactive prototypes.' },
    ],
    deliverables: [
      'Product Scope, User Flows & Technical Architecture',
      'Interactive UI/UX Design System & Prototypes',
      'Full-Stack Web, Mobile, or SaaS Engineering',
      'Secure Authentication, Role Controls & APIs',
      'Quality Assurance, Deployment & Documentation',
      'Post-Launch Maintenance & Feature Roadmap Support',
    ],
    outcomes: [
      'Software tailored to how your team actually delivers work rather than rigid workarounds',
      'Cleaner handoffs between customers, office staff, and field operations',
      'Full ownership of your codebase, architecture documentation, and cloud infrastructure',
    ],
    idealFor: [
      'Growing companies outgrowing spreadsheets and disconnected tools',
      'Founders building a focused SaaS product or early-stage MVP',
      'Service and logistics firms needing custom client portals or mobile apps',
    ],
    processSteps: [
      {
        title: 'Technical Discovery & Scope',
        detail: 'Clarify core user roles, operational requirements, integrations, and release priorities.',
      },
      {
        title: 'UX Wireframes & Interface Design',
        detail: 'Prototype key screens and workflows so stakeholders validate usability before build.',
      },
      {
        title: 'Iterative Engineering',
        detail: 'Develop backend APIs, databases, and responsive web or mobile interfaces in reviewable milestones.',
      },
      {
        title: 'Testing, Launch & Support',
        detail: 'Complete QA testing, production deployment, team onboarding, and structured ongoing support.',
      },
    ],
    faqs: [
      {
        q: 'Should we build custom software or buy an off-the-shelf platform?',
        a: 'If an existing off-the-shelf tool fits 85% of your process cleanly, we will recommend configuring and integrating it first. Custom software makes sense when unique workflows, client portals, or proprietary products create real operational advantage.',
      },
      {
        q: 'Do we retain full ownership of the code and intellectual property?',
        a: 'Yes. Upon project completion, you retain full ownership of the custom codebase, repositories, and design assets.',
      },
    ],
  },
  {
    number: '04',
    slug: 'small-business-websites',
    group: 'Technology',
    title: 'Small Business Websites',
    shortTitle: 'Small Business Websites',
    headline: 'Your business deserves more than just a website.',
    tagline:
      'Professional, accessible, and easy-to-manage websites built to help local and growing businesses win enquiries.',
    description:
      'A clear, trustworthy website makes it easier for customers to understand your services, see your work, and get in touch from any device. We build practical business websites with strong structure, mobile usability, enquiry forms, and simple content control.',
    problemStatement:
      'Many capable local and growing businesses lose enquiries to less experienced competitors simply because their website looks dated, loads poorly on mobile, or makes contacting them difficult.',
    heroImage: BRAND_ASSETS.heroStudio,
    categoryMatch: 'Business Websites',
    accentLabel: 'SME-Focused Service',
    startingEstimate: 'Tailored quotation',
    turnaround: 'Structured 3–5 week build',
    primaryCta: 'Get a Website Quote',
    subservices: [
      { name: 'Small Business Websites', detail: 'Clear, credible online presence for established SMEs.' },
      { name: 'Tradesman Websites', detail: 'Practical enquiry sites for builders, plumbers, electricians, and contractors.' },
      { name: 'Local Service Websites', detail: 'Location-focused pages built around local customer search.' },
      { name: 'Startup Websites', detail: 'Clean, confident launch sites ready to grow with your business.' },
      { name: 'Booking Websites', detail: 'Integrated appointment scheduling and structured quotation forms.' },
      { name: 'Website Modernisation', detail: 'Refreshing ageing websites without losing existing search equity.' },
      { name: 'Website Care Plans', detail: 'Ongoing updates, backups, security checks, and content support.' },
    ],
    deliverables: [
      'Clear Page Structure & Conversion-Focused Copy Layout',
      'Mobile-First Responsive Design & Accessibility Basics',
      'Service Pages, Project Showcase & Enquiry Forms',
      'On-Page Technical SEO & Local Schema Foundations',
      'Easy-to-Use CMS for Updating Text, Photos & News',
      'Launch Checklist, Analytics Setup & Handover Guide',
    ],
    outcomes: [
      'Customers immediately understand what you offer, where you operate, and how to contact you',
      'Clean mobile browsing experience for customers searching on the go',
      'Simple content management without waiting on developers for everyday edits',
    ],
    idealFor: [
      'UK small businesses and local service providers',
      'Tradespeople, contractors, and regional specialists',
      'Startups launching their first professional web presence',
    ],
    processSteps: [
      {
        title: 'Discovery & Content Plan',
        detail: 'Clarify your core services, service areas, customer questions, and enquiry goals.',
      },
      {
        title: 'Design & Page Structure',
        detail: 'Create a clean, branded layout that puts your services and contact options front and centre.',
      },
      {
        title: 'Build & Form Integration',
        detail: 'Develop a fast, mobile-friendly site connected to your email inbox or booking calendar.',
      },
      {
        title: 'Launch & Care Options',
        detail: 'Test across devices, configure redirects and analytics, and provide ongoing care if needed.',
      },
    ],
    faqs: [
      {
        q: 'Will we be able to update text, photos, and projects ourselves?',
        a: 'Yes. We set up a clean editing workflow so your team can add projects, insights, or service updates easily, or you can opt into a Business Essentials care plan.',
      },
      {
        q: 'Can you modernise our existing website without losing our current Google rankings?',
        a: 'Yes. We map existing URLs carefully and implement proper redirects so your established search visibility is protected during transition.',
      },
    ],
  },
  {
    number: '05',
    slug: 'business-growth-marketing',
    group: 'Growth',
    title: 'Business Growth & Digital Marketing',
    shortTitle: 'Business Growth & Marketing',
    headline: 'Turn visibility into valuable business.',
    tagline:
      'Connected search visibility, paid advertising, conversion optimisation, and CRM marketing built around commercial goals.',
    description:
      'Marketing works best when search, advertising, landing pages, and follow-up systems operate together. We plan and manage focused customer acquisition programmes with honest reporting and clear attribution — never vanity metrics or empty ranking guarantees.',
    problemStatement:
      'Disconnected ad campaigns, inconsistent SEO work, and slow lead follow-up waste budget and make it hard to see what is actually generating profitable enquiries.',
    heroImage: BRAND_ASSETS.blogGrowth,
    categoryMatch: 'Business Growth',
    accentLabel: 'Growth Service',
    startingEstimate: 'Tailored quotation',
    turnaround: 'Structured sprint launch',
    primaryCta: 'Discuss Your Growth Strategy',
    subservices: [
      { name: 'Business Growth Strategy', detail: 'Commercial channel planning aligned with margin and capacity.' },
      { name: 'Lead Generation', detail: 'Structured campaigns focused on qualified customer enquiries.' },
      { name: 'Google Ads', detail: 'Intent-driven Search and local campaigns with clean tracking.' },
      { name: 'Meta & Social Advertising', detail: 'Targeted Facebook and Instagram campaigns with clear creative.' },
      { name: 'Local SEO', detail: 'Service-area structure and local search visibility improvements.' },
      { name: 'Google Business Profile', detail: 'Profile governance, categories, updates, and local trust signals.' },
      { name: 'Search Engine Optimisation', detail: 'Technical foundations, site structure, and useful commercial content.' },
      { name: 'AI Search Visibility', detail: 'Clear, structured content designed for modern search and AI discovery.' },
      { name: 'Conversion Optimisation', detail: 'Refining landing pages and enquiry journeys to reduce friction.' },
      { name: 'Sales Funnels', detail: 'Focused lead capture, qualification, and call booking paths.' },
      { name: 'CRM & Marketing Automation', detail: 'Timely follow-up workflows connected to your pipeline.' },
      { name: 'Analytics & Reporting', detail: 'Transparent measurement tied to enquiries rather than vanity clicks.' },
    ],
    deliverables: [
      'Channel, Search & Conversion Audit',
      'Google Ads & Meta Campaign Structure',
      'Technical & Local SEO Implementation Plan',
      'Dedicated Service & Campaign Landing Pages',
      'Form, Call & Conversion Event Tracking',
      'Plain-English Monthly Performance Review',
    ],
    outcomes: [
      'Better alignment between what customers search for and the pages they land on',
      'Clearer visibility into which channels and keywords generate genuine enquiries',
      'Reduced wasted ad spend through tighter targeting and ongoing refinement',
    ],
    idealFor: [
      'Local and regional UK service businesses seeking consistent enquiry flow',
      'B2B and professional service firms improving search and paid acquisition',
      'Businesses wanting SEO, paid media, and landing pages managed together',
    ],
    processSteps: [
      {
        title: 'Commercial & Channel Audit',
        detail: 'Review current traffic, ad accounts, search health, and where enquiries drop off.',
      },
      {
        title: 'Tracking & Landing Readiness',
        detail: 'Ensure enquiry forms, call tracking, and landing pages are ready before scaling spend.',
      },
      {
        title: 'Campaign & SEO Execution',
        detail: 'Launch structured search, paid media, and local visibility improvements.',
      },
      {
        title: 'Review & Continuous Refinement',
        detail: 'Analyse enquiry quality regularly and refine targeting, messaging, and pages.',
      },
    ],
    faqs: [
      {
        q: 'Do you guarantee #1 Google rankings or specific ROAS figures?',
        a: 'No honest agency can guarantee search rankings or advertising returns, because auctions and algorithms change continuously. What we commit to is transparent tracking, disciplined optimisation, and commercial reporting.',
      },
      {
        q: 'Do we keep full ownership of our Google Ads, Meta, and Analytics accounts?',
        a: 'Always. Every advertising and analytics account stays in your company name with full administrative ownership.',
      },
    ],
  },
  {
    number: '06',
    slug: 'ecommerce-connected-commerce',
    group: 'Technology',
    title: 'E-commerce & Connected Commerce',
    shortTitle: 'E-commerce Solutions',
    headline: 'Commerce that connects every part of your business.',
    tagline:
      'Shopify and WooCommerce stores connected cleanly to orders, inventory, couriers, CRM, and customer retention workflows.',
    description:
      'Modern online retail is about more than a storefront theme. We build fast, customer-friendly online stores and connect checkout, stock management, order processing, courier workflows, and post-purchase communication so operations scale smoothly.',
    problemStatement:
      'Manual order checks, disconnected stock levels, high checkout friction, and repetitive "where is my order?" tickets slow down growing online retailers.',
    heroImage: BRAND_ASSETS.webPlatform,
    categoryMatch: 'E-commerce',
    accentLabel: 'Commerce Technology',
    startingEstimate: 'Tailored quotation',
    turnaround: 'Milestone-based rollout',
    primaryCta: 'Discuss Your E-commerce Project',
    subservices: [
      { name: 'Shopify Solutions', detail: 'Customised, maintainable Shopify storefronts and integrations.' },
      { name: 'WooCommerce Solutions', detail: 'Flexible WordPress commerce tailored to your catalogue.' },
      { name: 'Checkout Optimisation', detail: 'Cleaner product, basket, and checkout experiences on mobile.' },
      { name: 'Order Management', detail: 'Connected order routing, confirmation, and status workflows.' },
      { name: 'Inventory Integration', detail: 'Synchronising stock across storefront and operational systems.' },
      { name: 'Courier Integration', detail: 'Streamlined dispatch, tracking, and fulfilment updates.' },
      { name: 'CRM Integration', detail: 'Unified customer purchase history and segmentation.' },
      { name: 'Conversion Tracking', detail: 'Accurate analytics and advertising attribution setup.' },
      { name: 'AI Shopping Assistants', detail: 'Helpful product discovery and order-status assistance.' },
      { name: 'Customer Retention', detail: 'Automated post-purchase follow-ups and repeat-order workflows.' },
    ],
    deliverables: [
      'Storefront UX, Category Architecture & Mobile Checkout',
      'Shopify or WooCommerce Build & Theme Engineering',
      'Payment, Shipping, Inventory & Courier Integrations',
      'Order Notification & Customer Support Automation',
      'Analytics & Conversion Event Configuration',
      'Launch QA & Operational Handover',
    ],
    outcomes: [
      'Smoother mobile shopping and checkout experience for customers',
      'Less manual administration between incoming orders, stock, and dispatch',
      'Better visibility into product performance and customer repeat behaviour',
    ],
    idealFor: [
      'Retailers launching or upgrading Shopify or WooCommerce stores',
      'Growing online brands looking to connect orders, inventory, and couriers',
      'E-commerce teams automating customer updates and post-purchase support',
    ],
    processSteps: [
      {
        title: 'Store & Operations Audit',
        detail: 'Review product catalogue structure, fulfilment process, and checkout friction.',
      },
      {
        title: 'Storefront & Flow Design',
        detail: 'Design clear product pages, navigation, and mobile checkout journeys.',
      },
      {
        title: 'Build & System Integration',
        detail: 'Connect payments, inventory, shipping providers, CRM, and automated notifications.',
      },
      {
        title: 'Testing, Launch & Optimisation',
        detail: 'Validate test orders end to end, go live smoothly, and iterate based on real buyer data.',
      },
    ],
    faqs: [
      {
        q: 'Do you work with both Shopify and WooCommerce?',
        a: 'Yes. We recommend the platform that best fits your catalogue complexity, operational integrations, and ongoing maintenance preferences.',
      },
      {
        q: 'Can you integrate AI order-status assistance with our store?',
        a: 'Yes, where your platform and courier APIs support it, we can connect approved order-tracking and FAQ assistance with human escalation for refunds or complex queries.',
      },
    ],
  },
  {
    number: '07',
    slug: 'branding-creative-design',
    group: 'Creative',
    title: 'Branding & Creative Design',
    shortTitle: 'Branding & Creative',
    headline: 'Build a brand people recognise, trust and remember.',
    tagline:
      'Distinctive visual identities, brand guidelines, print collateral, packaging, and commercial creative systems.',
    description:
      'Consistency builds confidence before a customer ever speaks with your team. We create clear, commercially focused brand identities and design systems that work effortlessly across digital products, websites, print, packaging, campaigns, and physical spaces.',
    problemStatement:
      'Fragmented logos, inconsistent templates, and dated visuals make strong businesses look smaller or less dependable than they actually are.',
    heroImage: BRAND_ASSETS.brandIdentity,
    categoryMatch: 'Branding',
    accentLabel: 'Creative Service',
    startingEstimate: 'Tailored quotation',
    turnaround: '3–4 week identity sprint',
    primaryCta: 'Start Your Brand Project',
    subservices: [
      { name: 'Brand Strategy', detail: 'Clarifying positioning, tone, and visual direction.' },
      { name: 'Logo & Visual Identity', detail: 'Distinctive wordmarks, symbols, and scalable identity marks.' },
      { name: 'Brand Guidelines', detail: 'Practical usage rules for typography, colour, and layouts.' },
      { name: 'Packaging Design', detail: 'Tactile, print-ready packaging built for retail and shipping.' },
      { name: 'Print & Commercial Design', detail: 'Brochures, stationery, signage, and proposal templates.' },
      { name: 'Digital Ad Creatives', detail: 'Structured creative kits for paid search, social, and campaigns.' },
      { name: 'Motion Graphics', detail: 'Clean animated brand assets and product explainers.' },
      { name: 'Product Visualisation', detail: 'Realistic visual mockups for launches and commercial pitches.' },
      { name: 'Campaign Design', detail: 'Cohesive creative concepts across digital and physical channels.' },
    ],
    deliverables: [
      'Brand Positioning & Visual Direction',
      'Primary Logo, Icon Mark & Colour System',
      'Typography & Practical Brand Guidelines Manual',
      'Digital & Social Asset Templates',
      'Print, Packaging & Proposal Collateral',
      'Full Editable Vector & Web-Ready Source Files',
    ],
    outcomes: [
      'A cohesive, recognisable brand across digital platforms and physical materials',
      'Faster day-to-day marketing production using clear templates and guidelines',
      'Stronger first impressions in client proposals, pitches, and customer touchpoints',
    ],
    idealFor: [
      'Established businesses modernising a dated visual identity',
      'New ventures launching with a credible, consistent brand system',
      'Growing companies unifying digital, print, and physical touchpoints',
    ],
    processSteps: [
      {
        title: 'Discovery & Brand Audit',
        detail: 'Understand your audience, competitors, and where your current visual presence falls short.',
      },
      {
        title: 'Creative Direction',
        detail: 'Present focused identity concepts shown in realistic business applications.',
      },
      {
        title: 'System Refinement',
        detail: 'Finalise marks, typography, colour accessibility, and print specifications.',
      },
      {
        title: 'Guidelines & Asset Handover',
        detail: 'Deliver print-ready vector files, digital formats, and a practical brand guide.',
      },
    ],
    faqs: [
      {
        q: 'Will we receive full ownership and print-ready source files?',
        a: 'Yes. You receive full editable vector source files (AI, EPS, SVG, PDF) alongside optimised web assets.',
      },
      {
        q: 'Can you refresh an existing brand without starting completely from scratch?',
        a: 'Yes. Many established companies keep their core brand equity while modernising typography, colour discipline, and application consistency.',
      },
    ],
  },
];

export interface SolutionDefinition {
  slug: string;
  title: string;
  kicker: string;
  headline: string;
  summary: string;
  problem: string;
  howItWorks: string[];
  practicalScenario: string;
  dependencies: string[];
  recommendedServiceSlug: string;
  ctaLabel: string;
}

export const REACHWICK_SOLUTIONS: SolutionDefinition[] = [
  {
    slug: 'ai-for-small-businesses',
    title: 'AI for Small Businesses',
    kicker: 'Practical Adoption',
    headline: 'Start with practical AI automations that save real hours every week.',
    summary:
      'Identify repetitive customer and admin tasks worth automating, without overcomplicating your existing tools or losing human control.',
    problem:
      'Small business owners hear constantly about AI, yet most tools feel disconnected from everyday enquiries, quotes, invoicing, and scheduling.',
    howItWorks: [
      'Audit repetitive weekly tasks across enquiries, admin, and customer updates.',
      'Select one or two high-value workflows with clear business rules.',
      'Connect an AI assistant to your approved FAQs, forms, calendar, or CRM.',
      'Keep human review on quotations, approvals, and exceptions.',
    ],
    practicalScenario:
      'A local service company connects its website enquiry form and inbox to an AI assistant that gathers job details, checks service coverage, summarises the brief for the owner, and drafts a clear reply ready for one-click approval.',
    dependencies: [
      'Requires clear service rules and up-to-date business information.',
      'Third-party AI API usage and software subscriptions are billed separately.',
      'Human oversight remains essential for complex quotes and customer decisions.',
    ],
    recommendedServiceSlug: 'agentic-ai-automation',
    ctaLabel: 'Discuss AI for Your Business',
  },
  {
    slug: 'ai-receptionist',
    title: 'AI Receptionist',
    kicker: 'Inbound Enquiries & Booking',
    headline: 'Handle missed calls, capture enquiries, and support appointment scheduling.',
    summary:
      'Ensure inbound callers and website visitors get a prompt, helpful response even when your team is on site or with clients.',
    problem:
      'When tradespeople, clinics, or small teams miss phone calls during busy hours, prospective customers often move straight on to the next business.',
    howItWorks: [
      'Answers inbound calls or chat enquiries promptly using approved business details.',
      'Captures caller name, contact number, service needed, and preferred timing.',
      'Offers available appointment slots or logs a structured callback request.',
      'Sends an instant summary to your team and escalates urgent requests to a human.',
    ],
    practicalScenario:
      'While a heating engineer is on a job, an AI voice and chat receptionist answers an incoming boiler service enquiry, confirms postcode coverage, collects contact details, and proposes open booking slots for confirmation.',
    dependencies: [
      'Requires compatible telephony or web voice setup and calendar integration.',
      'Call handling scripts and escalation rules must be approved before go-live.',
      'Not intended to replace human judgement on emergencies or regulated advice.',
    ],
    recommendedServiceSlug: 'agentic-ai-automation',
    ctaLabel: 'Explore an AI Receptionist',
  },
  {
    slug: 'sales-crm-automation',
    title: 'Sales & CRM Automation',
    kicker: 'Connected Pipeline',
    headline: 'Qualify incoming leads, organise CRM records, and prepare timely follow-ups.',
    summary:
      'Stop enquiries going cold in shared inboxes by connecting lead capture, qualification, CRM updates, and follow-up drafts.',
    problem:
      'Sales teams and founders spend hours manually copying lead details into CRMs and writing repetitive first-response emails, leading to slow follow-ups.',
    howItWorks: [
      'Captures incoming enquiries from web forms, email, and chat into one pipeline.',
      'Enriches and organises lead details against your qualification criteria.',
      'Updates CRM stages and assigns tasks automatically within approved rules.',
      'Prepares tailored follow-up drafts for review or sends approved acknowledgements.',
    ],
    practicalScenario:
      'When a prospect submits a project enquiry, the system logs the lead in your CRM, tags the requested service, schedules a follow-up reminder, and prepares a tailored response draft for your account manager.',
    dependencies: [
      'Requires a CRM or structured pipeline tool with API or webhook access.',
      'Follow-up messaging templates and approval rules are configured with your team.',
    ],
    recommendedServiceSlug: 'agentic-ai-automation',
    ctaLabel: 'Discuss Sales & CRM Automation',
  },
  {
    slug: 'customer-support-automation',
    title: 'Customer Support Automation',
    kicker: 'Service Operations',
    headline: 'Answer common questions accurately and escalate complex issues to people.',
    summary:
      'Give customers faster answers grounded strictly in your approved documentation while keeping human staff in charge of sensitive cases.',
    problem:
      'Support teams answer the same questions about hours, pricing, booking changes, and order status dozens of times a day.',
    howItWorks: [
      'Connects to approved FAQs, policies, and help documentation.',
      'Responds clearly to routine questions across website chat or email drafts.',
      'Detects uncertainty, complaints, or account-specific issues immediately.',
      'Hands off the full conversation summary cleanly to a human team member.',
    ],
    practicalScenario:
      'An online retailer answers routine delivery and returns questions automatically using its published policy, while routing damaged-item claims directly to a human support agent with the order details attached.',
    dependencies: [
      'Accuracy depends on well-maintained, approved business knowledge documents.',
      'Clear human escalation paths are always required for complaints or refunds.',
    ],
    recommendedServiceSlug: 'agentic-ai-automation',
    ctaLabel: 'Discuss Support Automation',
  },
  {
    slug: 'automated-business-operations',
    title: 'Automated Business Operations',
    kicker: 'Internal Workflows',
    headline: 'Connect repetitive admin, document processing, and internal reporting.',
    summary:
      'Reduce manual copy-paste work between forms, spreadsheets, invoices, and operational systems through structured workflow automation.',
    problem:
      'Internal teams lose valuable capacity reconciling documents, chasing internal approvals, and compiling routine status updates across separate apps.',
    howItWorks: [
      'Maps existing document, email, and operational handoffs end to end.',
      'Combines reliable rule-based automations with AI extraction where unstructured data exists.',
      'Validates outputs against business rules and flags exceptions for human review.',
      'Logs every action for transparency and easy troubleshooting.',
    ],
    practicalScenario:
      'Incoming supplier PDFs or job sheets are parsed into structured fields, checked against project codes, queued for human sign-off, and synced into the operations tracker automatically.',
    dependencies: [
      'Requires access permissions for the connected internal systems or cloud storage.',
      'Human verification is recommended for financial postings and formal approvals.',
    ],
    recommendedServiceSlug: 'agentic-ai-automation',
    ctaLabel: 'Map Your Operations Workflow',
  },
  {
    slug: 'connected-ecommerce-operations',
    title: 'Connected E-commerce Operations',
    kicker: 'Retail & Fulfilment',
    headline: 'Connect storefront orders, inventory, couriers, and customer updates.',
    summary:
      'Build a reliable operational backbone behind your Shopify or WooCommerce store so orders move smoothly from checkout to delivery.',
    problem:
      'Growing online stores often hit operational bottlenecks when stock counts, courier labels, order confirmations, and customer replies live in separate tools.',
    howItWorks: [
      'Syncs product stock and incoming orders between storefront and fulfilment systems.',
      'Connects courier dispatch updates to proactive customer notifications.',
      'Links purchase history with CRM records for structured post-purchase care.',
      'Supports approved AI shopping and order-status assistance where helpful.',
    ],
    practicalScenario:
      'When an order is placed on Shopify or WooCommerce, stock updates automatically, dispatch details pass to the courier integration, and customers receive accurate tracking updates without manual intervention.',
    dependencies: [
      'Depends on API support from your chosen e-commerce platform and courier partners.',
      'Testing in staging is required before enabling live stock or dispatch syncs.',
    ],
    recommendedServiceSlug: 'ecommerce-connected-commerce',
    ctaLabel: 'Discuss Connected Commerce',
  },
];

export interface IndustryDefinition {
  name: string;
  challenge: string;
  solution: string;
  services: string[];
}

export const REACHWICK_INDUSTRIES: IndustryDefinition[] = [
  {
    name: 'Small & Local Businesses',
    challenge:
      'Competing against larger national brands while managing enquiries, admin, and marketing with a lean team.',
    solution:
      'Clear enquiry-focused websites, practical AI enquiry handling, and local search visibility built around real customer intent.',
    services: ['Small Business Websites', 'Agentic AI & Automation', 'Business Growth & Marketing'],
  },
  {
    name: 'Trades & Construction',
    challenge:
      'Missed calls while on site, outdated websites, and commercial vans that fail to communicate trust or services clearly.',
    solution:
      'Tradesman websites with structured quote forms, AI call/enquiry capture, local SEO, and high-visibility commercial fleet livery design.',
    services: ['Small Business Websites', 'Vehicle Wrap & Fleet Design', 'AI Receptionist'],
  },
  {
    name: 'Automotive & Fleet',
    challenge:
      'Wrap installers facing design bottlenecks and fleet operators struggling to keep multi-vehicle graphics consistent.',
    solution:
      'Dedicated commercial vehicle wrap design, white-label studio support for wrap shops, and digital lead capture for automotive specialists.',
    services: ['Vehicle Wrap & Fleet Design', 'Branding & Creative Design', 'Business Growth & Marketing'],
  },
  {
    name: 'Technology & SaaS',
    challenge:
      'Translating complex technical products into clear user experiences, scalable software platforms, and focused acquisition funnels.',
    solution:
      'Custom web and mobile product engineering, MVP builds, UX design systems, and search-aligned growth programmes.',
    services: ['Software & Mobile Apps', 'Agentic AI & Automation', 'Branding & Creative Design'],
  },
  {
    name: 'E-commerce & Retail',
    challenge:
      'High mobile checkout drop-off, disconnected inventory and courier systems, and repetitive customer support requests.',
    solution:
      'Connected Shopify and WooCommerce builds, operational integrations, retention workflows, and approved AI shopping assistance.',
    services: ['E-commerce Solutions', 'Agentic AI & Automation', 'Business Growth & Marketing'],
  },
  {
    name: 'Healthcare & Clinics',
    challenge:
      'Patients expecting straightforward online appointment booking, trustworthy presentation, and prompt answers to routine questions.',
    solution:
      'Accessible clinic websites, connected booking flows, local search optimisation, and controlled enquiry-triage workflows.',
    services: ['Small Business Websites', 'Software & Mobile Apps', 'Business Growth & Marketing'],
  },
  {
    name: 'Property & Real Estate',
    challenge:
      'High-volume applicant enquiries, slow manual qualification, and fragmented presentation across digital and print marketing.',
    solution:
      'Lead qualification assistants, bespoke client portals, brand systems, and targeted local search and paid visibility.',
    services: ['Agentic AI & Automation', 'Software & Mobile Apps', 'Branding & Creative Design'],
  },
  {
    name: 'Professional Services',
    challenge:
      'Explaining specialist expertise clearly online while reducing administrative friction around onboarding and client scheduling.',
    solution:
      'Credible brand positioning, self-service client portals, document workflow automation, and commercial content strategy.',
    services: ['Branding & Creative Design', 'Software & Mobile Apps', 'Agentic AI & Automation'],
  },
];

// Keep empty until genuine, owner-approved client testimonials are supplied.
export const REACHWICK_TESTIMONIALS: Array<{
  quote: string;
  author: string;
  role: string;
  company: string;
}> = [];

export const ENGAGEMENT_MODELS = [
  {
    title: 'One-Off Projects',
    subtitle: 'Fixed-scope delivery',
    description:
      'Ideal when you have a clearly defined objective — such as an AI workflow deployment, custom software build, small business website, brand identity, or commercial vehicle wrap design.',
    points: [
      'Agreed project scope and milestone schedule',
      'Tailored quotation issued after discovery',
      'Full handover of completed deliverables and documentation',
    ],
  },
  {
    title: 'Dedicated Monthly Support',
    subtitle: 'Ongoing care & improvement',
    description:
      'Practical monthly support for businesses that want reliable maintenance, continuous improvements, fresh creative assets, or active marketing management without hiring multiple in-house roles.',
    points: [
      'Flexible monthly engagement aligned to priorities',
      'Proactive updates, monitoring, and incremental refinements',
      'Clear communication with transparent third-party cost separation',
    ],
  },
  {
    title: 'Long-Term Technology & Growth Partnerships',
    subtitle: 'Connected multi-discipline partner',
    description:
      'Built for ambitious companies combining software, AI automation, e-commerce, brand systems, and ongoing growth under one accountable technology and creative partner.',
    points: [
      'Strategic roadmap across technology, automation, and growth',
      'Coordinated engineering, creative, and marketing execution',
      'Regular commercial reviews focused on operational impact',
    ],
  },
];

export const GROWTH_PLAN_TIERS = [
  {
    name: 'Business Essentials',
    price: 'Tailored Quote',
    period: 'monthly care',
    description:
      'Reliable website care, practical improvements, and ongoing technical support so your online presence stays fast, accurate, and dependable.',
    highlights: [
      'Website maintenance, updates, and health checks',
      'Content, service page, and small visual refinements',
      'Enquiry form and booking flow monitoring',
      'Priority support desk via email and phone',
    ],
    featured: false,
  },
  {
    name: 'Growth Partner',
    price: 'Tailored Quote',
    period: 'monthly partnership',
    description:
      'Ongoing marketing, search visibility, creative production, and conversion improvements built around your commercial goals.',
    highlights: [
      'Local & technical SEO and Google Business Profile care',
      'Google Ads or Meta campaign management and tracking',
      'Landing page and conversion journey improvements',
      'Ongoing brand, campaign, or fleet creative support',
    ],
    featured: true,
  },
  {
    name: 'Technology & AI Partner',
    price: 'Tailored Quote',
    period: 'monthly partnership',
    description:
      'Continuous automation maintenance, AI workflow evaluation, custom software improvements, and connected systems support.',
    highlights: [
      'AI agent monitoring, prompt evaluation, and workflow tuning',
      'Custom software, portal, or e-commerce feature sprints',
      'CRM, API, and third-party integration maintenance',
      'Structured operational reviews and roadmap planning',
    ],
    featured: false,
  },
];

export const REACHWICK_FAQS = [
  {
    q: 'What does ReachWick do?',
    a: 'ReachWick brings specialist creative and technology services together with our managed technology product, Agentic Websites. Our core services cover Website Creation, White-Label Website Creation, Vehicle Wrap & Fleet Design, White-Label Vehicle Wrap Design, Graphics & Brand Design, Digital Marketing & Advertising, E-commerce & Connected Commerce, and bespoke AI & Business Automation.',
  },
  {
    q: 'What is Agentic Websites by ReachWick?',
    a: 'Agentic Websites is ReachWick’s managed technology product that combines professional business website development with AI-assisted customer interactions, enquiry handling, appointment booking, CRM connections and configurable business automation — all scoped around your business requirements.',
  },
  {
    q: 'Do I need to understand AI or software terminology before getting in touch?',
    a: 'Not at all. Tell us which part of your business feels slow, manual, or underperforming — whether that is missed enquiries, disconnected tools, an ageing website, or brand consistency — and we will explain practical options in plain English.',
  },
  {
    q: 'How are AI governance, privacy, and human approvals handled?',
    a: 'Every AI automation and Agentic Website workflow we configure is designed around clear permissions, data minimisation, activity logs, testing, and human approval stages for sensitive actions. Compliance and oversight are addressed through actual system architecture and implementation.',
  },
  {
    q: 'Do you print and install vehicle wraps as well as designing them?',
    a: 'ReachWick focuses on specialist commercial vehicle wrap design, 3D visualisations, white-label design for wrap shops, and production-ready print artwork. Physical vinyl printing and installation are handled by your preferred wrap installer.',
  },
  {
    q: 'How does pricing work for services, Growth Plans, and Agentic Websites?',
    a: 'Creative and technology services are quoted around your agreed scope following discovery. Agentic Websites follows a managed product model combining an initial setup investment with applicable recurring subscription and operating costs (such as hosting, AI usage, voice or messaging services, third-party subscriptions and agreed support), all confirmed in writing before work begins.',
  },
  {
    q: 'Do we retain ownership of our website, software code, and brand files?',
    a: 'For bespoke creative and software projects, you retain full ownership of your custom deliverables, domain, and brand files upon completion. For Agentic Websites, website ownership, intellectual property, customer data access, export rights and subscription continuity terms are defined clearly in your agreed commercial terms before onboarding.',
  },
];

export const INITIAL_SEED_PROJECTS: Omit<
  ProjectRecord,
  'id' | 'authorUid' | 'authorEmail' | 'createdAt' | 'updatedAt'
>[] = [
  {
    title: 'Concept Demo: Connected AI Receptionist & CRM Enquiry Flow',
    slug: 'concept-ai-receptionist-crm-workflow',
    category: 'AI & Automation',
    client: 'Internal Demonstration (Concept)',
    industry: 'Trades & Construction',
    year: '2026',
    estimatedCost: 'Tailored quotation',
    enableBeforeAfter: false,
    summary:
      'Internal demonstration showing how an AI voice and chat receptionist captures inbound job enquiries, checks service rules, logs structured CRM records, and escalates quotes for human approval.',
    overview:
      'This internal prototype demonstrates a practical agentic workflow designed for busy trade and local service businesses that frequently miss inbound enquiries while working on site. Rather than acting as a generic Q&A chatbot, the workflow connects approved service rules, calendar availability, and structured CRM logging with human oversight.',
    challenge:
      'Small service businesses often lose warm enquiries when phone calls go unanswered or email briefs arrive without postcode, job scope, or urgency details.',
    approach:
      'We structured a bounded multi-step workflow: capture request, retrieve approved service coverage rules, collect missing details politely, propose available slots, and route the summary for owner sign-off.',
    solution:
      'An auditable enquiry and booking workflow that keeps every customer interaction logged, enforces clear permission boundaries, and escalates non-standard requests directly to a human.',
    results: [
      'Demonstrates structured enquiry capture across web chat and voice channels',
      'Enforces permission boundaries and human approval before quoting or confirming',
      'Produces clean CRM-ready lead summaries with full conversation logs',
    ],
    deliverables: [
      'Agentic Workflow Architecture',
      'Approved Knowledge & Rule Configuration',
      'Calendar & CRM Integration Prototype',
      'Human Escalation & Activity Log Design',
    ],
    services: ['Agentic AI & Business Automation'],
    coverImage: BRAND_ASSETS.webPlatform,
    beforeImage: '',
    afterImage: '',
    galleryImages: [BRAND_ASSETS.webPlatform, BRAND_ASSETS.heroStudio],
    status: 'published',
    featured: true,
  },
  {
    title: 'Concept Demo: Operations & Client Portal Web Platform',
    slug: 'concept-operations-client-portal',
    category: 'Software & SaaS',
    client: 'Internal Demonstration (Concept)',
    industry: 'Technology & SaaS',
    year: '2026',
    estimatedCost: 'Tailored quotation',
    enableBeforeAfter: false,
    summary:
      'Internal product concept showcasing a unified business operations dashboard, customer quotation portal, and connected scheduling interface built around real SME workflows.',
    overview:
      'Designed as an illustrative software architecture demonstration, this portal brings project status tracking, document approvals, quotation requests, and team task views into a single responsive interface.',
    challenge:
      'Growing service and logistics teams frequently rely on scattered spreadsheets and long email chains, creating delays and unclear project status for both staff and customers.',
    approach:
      'We organised the interface around role-based views — giving customers a simple self-service portal while giving operations leads clear scheduling, status, and communication controls.',
    solution:
      'A modular web application foundation built with clean responsive UI, structured API endpoints, and role-based access control ready to connect with existing CRM or accounting tools.',
    results: [
      'Unifies enquiries, scheduling, and client updates in one role-based interface',
      'Designed for responsive desktop and mobile field access',
      'Modular architecture ready for third-party API integrations',
    ],
    deliverables: [
      'Product UX & Wireframe Architecture',
      'Role-Based Dashboard Interface',
      'Client Self-Service Portal Concept',
      'API & Integration Specification',
    ],
    services: ['Software & Mobile App Development'],
    coverImage: BRAND_ASSETS.heroStudio,
    beforeImage: '',
    afterImage: '',
    galleryImages: [BRAND_ASSETS.heroStudio, BRAND_ASSETS.webPlatform],
    status: 'published',
    featured: true,
  },
  {
    title: 'Concept Showcase: Commercial Transit Fleet Livery System',
    slug: 'concept-commercial-transit-fleet-wrap',
    category: 'Vehicle Wrap & Fleet',
    client: 'Concept Demonstration',
    industry: 'Automotive & Fleet',
    year: '2026',
    estimatedCost: 'From £450 / vehicle',
    enableBeforeAfter: true,
    summary:
      'Commercial van livery concept demonstrating high-contrast road legibility, blueprint panel alignment, and an interactive before-and-after wrap comparison.',
    overview:
      'This specialist vehicle wrap design concept illustrates how a plain white commercial panel van can be transformed into a cohesive mobile brand asset using disciplined contrast, clear contact hierarchy, and installer-conscious seam placement.',
    challenge:
      'Many trade vehicle graphics crowd doors with small text or ignore recessed seams, fuel caps, and handles — reducing readability in traffic and complicating installation.',
    approach:
      'We built the layout around exact panel proportions, pairing matte-carbon and crimson framing with clear service messaging positioned in the primary sightline.',
    solution:
      'Delivered multi-angle studio proofs alongside production-ready scaled artwork prepared for clean handoff to a commercial print and installation partner.',
    results: [
      'High-contrast typography arranged for quick recognition in traffic',
      'Panel seams, handles, and contours accounted for prior to print prep',
      'Scalable modular geometry adaptable across multiple van wheelbases',
    ],
    deliverables: [
      'Vehicle Blueprint Layout Concept',
      'Interactive Before & After Visual Proof',
      'Production-Ready CMYK Artwork Structure',
      'Multi-Vehicle Adaptation Guidelines',
    ],
    services: ['Vehicle Wrap & Fleet Design', 'Branding & Creative Design'],
    coverImage: BRAND_ASSETS.wrapAfter,
    beforeImage: BRAND_ASSETS.wrapBefore,
    afterImage: BRAND_ASSETS.wrapAfter,
    galleryImages: [BRAND_ASSETS.wrapAfter, BRAND_ASSETS.wrapBefore, BRAND_ASSETS.brandIdentity],
    status: 'published',
    featured: true,
  },
  {
    title: 'Concept Showcase: Tactile Brand Identity & Print System',
    slug: 'concept-brand-identity-system',
    category: 'Branding',
    client: 'Concept Demonstration',
    industry: 'Professional Services',
    year: '2026',
    estimatedCost: 'Tailored quotation',
    enableBeforeAfter: false,
    summary:
      'Art-directed brand identity demonstration covering monogram architecture, typography hierarchy, printed stationery, and practical brand guidelines.',
    overview:
      'This concept identity demonstrates how a restrained palette, strong typographic discipline, and consistent material choices create immediate credibility across digital touchpoints, proposals, and print.',
    challenge:
      'Businesses often outgrow early DIY logos, resulting in mismatched proposals, packaging, and web pages that dilute customer trust.',
    approach:
      'We developed a geometric identity mark paired with clean editorial typography and reusable layout grids adaptable across digital and physical collateral.',
    solution:
      'A complete brand toolkit covering logo variations, colour accessibility, stationery, packaging direction, and clear usage guidelines.',
    results: [
      'Consistent visual language across web, print, and physical touchpoints',
      'Practical template structure for everyday marketing and proposals',
      'Accessible high-contrast colour pairing across light and dark surfaces',
    ],
    deliverables: [
      'Logo & Monogram Architecture',
      'Typography & Colour Specifications',
      'Stationery & Print Collateral Concepts',
      'Practical Brand Usage Guidelines',
    ],
    services: ['Branding & Creative Design'],
    coverImage: BRAND_ASSETS.brandIdentity,
    beforeImage: '',
    afterImage: '',
    galleryImages: [BRAND_ASSETS.brandIdentity, BRAND_ASSETS.heroStudio],
    status: 'published',
    featured: false,
  },
  {
    title: 'Concept Demo: Local Trades Enquiry & Booking Website',
    slug: 'concept-small-business-trades-website',
    category: 'Business Websites',
    client: 'Concept Demonstration',
    industry: 'Small & Local Businesses',
    year: '2026',
    estimatedCost: 'Tailored quotation',
    enableBeforeAfter: false,
    summary:
      'Practical small business website demonstration designed for mobile clarity, local service visibility, and friction-free quotation enquiries.',
    overview:
      'Built to illustrate our Small Business Websites approach, this concept puts service clarity, coverage areas, straightforward quote forms, and mobile usability ahead of unnecessary visual clutter.',
    challenge:
      'Customers searching locally on their phones want to verify services, coverage areas, and contact details within seconds — yet many small business sites hide key details behind slow pages.',
    approach:
      'We structured clear service pages, prominent phone and quote actions, local schema foundations, and simple CMS editing so business owners can keep content current.',
    solution:
      'A responsive, easy-to-manage website blueprint built to help local customers understand services and enquire with confidence.',
    results: [
      'Clear mobile navigation and prominent quote request flow',
      'Structured local service pages designed for search clarity',
      'Straightforward content management for ongoing updates',
    ],
    deliverables: [
      'Responsive Small Business Web Architecture',
      'Service & Area Landing Page Structure',
      'Quotation & Callback Enquiry Flow',
      'On-Page Technical SEO Foundations',
    ],
    services: ['Small Business Websites', 'Business Growth & Digital Marketing'],
    coverImage: BRAND_ASSETS.blogGrowth,
    beforeImage: '',
    afterImage: '',
    galleryImages: [BRAND_ASSETS.blogGrowth, BRAND_ASSETS.webPlatform],
    status: 'published',
    featured: false,
  },
];

export const INITIAL_SEED_BLOGS: Omit<
  BlogPostRecord,
  'id' | 'authorUid' | 'authorEmail' | 'createdAt' | 'updatedAt'
>[] = [
  {
    title: 'Where AI Agents Fit Into Everyday Small Business Operations',
    slug: 'where-ai-agents-fit-in-small-business-operations',
    category: 'Agentic AI',
    excerpt:
      'A practical guide to separating genuine operational wins from hype — and how small businesses can adopt AI workflows safely with human approval.',
    content: `## Start With Operational Friction, Not Technology Buzzwords

Most small and medium-sized businesses do not need a speculative AI experiment. They need fewer missed enquiries, less repetitive data entry between email and spreadsheets, and faster responses to routine customer questions.

## Chatbots vs Workflow Automation vs Agentic AI

- **Basic chatbots** follow fixed scripts or answer simple FAQs inside a chat window.
- **Workflow automation** moves structured data predictably from one system to another using fixed rules.
- **Agentic AI systems** bridge the two: they can read an unstructured request, consult approved business documents, choose an appropriate next step within defined permissions, use connected tools, and escalate anything uncertain to a person.

## Practical Places to Begin

1. **Inbound enquiry capture and triage** — gathering project requirements, location, and contact details cleanly before a human follows up.
2. **Appointment scheduling support** — offering open consultation windows and sending clear confirmations.
3. **Internal admin and drafting copilots** — preparing routine email replies, structured briefs, or document summaries for staff review.

## Build With Control From Day One

Responsible AI adoption always includes clear access permissions, data minimisation, activity logs, testing, and human sign-off for quotes, refunds, or sensitive decisions. Start with one well-defined workflow, verify reliability, and expand gradually.`,
    coverImage: BRAND_ASSETS.webPlatform,
    authorName: 'ReachWick Editorial Team',
    authorRole: 'Technology & AI Practice',
    readTime: '5 min read',
    tags: ['Agentic AI', 'Business Automation', 'Small Business'],
    status: 'published',
    featured: true,
  },
  {
    title: 'AI Receptionist vs Traditional Business Phone Support: What Actually Works',
    slug: 'ai-receptionist-vs-traditional-phone-support',
    category: 'Business Automation',
    excerpt:
      'When an AI receptionist complements your team well, where human judgement must stay in charge, and how to design a smooth escalation handoff.',
    content: `## The Real Cost of Missed Calls

For trades, clinics, and local service businesses, enquiries rarely arrive only when someone is sitting beside the phone. Voicemail often leads prospective customers to call the next provider instead.

## Where an AI Receptionist Helps Most

An AI receptionist works well as a structured first line of response during peak hours, site visits, or evenings:
- Greeting callers promptly with accurate business information.
- Capturing name, contact details, postcode, and service requirements accurately.
- Sharing open consultation slots or logging a clear callback summary straight into your CRM.

## Where Humans Should Always Step In

Complex quotations, sensitive complaints, urgent emergencies, and nuanced commercial negotiations should always route directly to a real person. Good AI voice design makes escalation effortless rather than trapping callers in loops.

## Designing a Reliable Setup

Define clear scripts, keep knowledge sources current, log every interaction for review, and treat the AI receptionist as a support layer for your team — not a replacement for human relationships.`,
    coverImage: BRAND_ASSETS.blogGrowth,
    authorName: 'ReachWick Editorial Team',
    authorRole: 'Automation & Operations',
    readTime: '4 min read',
    tags: ['AI Receptionist', 'Customer Enquiries', 'Workflows'],
    status: 'published',
    featured: false,
  },
  {
    title: 'How to Make Commercial Vehicle Graphics Easier to Recognise on the Road',
    slug: 'how-to-make-commercial-vehicle-graphics-easier-to-recognise',
    category: 'Vehicle Wrap Design',
    excerpt:
      'Practical design principles for commercial van wraps and fleet liveries — prioritising readability, contrast, and clean panel alignment over clutter.',
    content: `## People Only Have Seconds to Read a Moving Van

Whether parked outside a job site or moving through town traffic, a commercial vehicle only gets a brief glance. Overcrowded bullet lists, low-contrast gradients, and small fonts make even expensive wraps difficult to absorb.

## Four Practical Rules for Effective Fleet Graphics

### 1. Prioritise Hierarchy
Focus on three essentials: a recognisable brand mark, a short plain-English description of what you do, and one clear contact route (website or telephone number).

### 2. Design Around Exact Vehicle Contours
Handles, sliding door rails, recessed window panels, and wheel arches break up text if artwork is designed on generic templates. Always verify the exact vehicle make, model, and wheelbase before finalising artwork.

### 3. Choose Contrast That Works in UK Weather
Strong tonal contrast between background and lettering stays legible in overcast light, rain, and winter dusk.

### 4. Keep Digital and Physical Branding Aligned
When someone spots your van and looks you up online, your website and brand identity should immediately match the colours and tone they saw on the road.`,
    coverImage: BRAND_ASSETS.wrapAfter,
    authorName: 'ReachWick Editorial Team',
    authorRole: 'Creative & Fleet Design',
    readTime: '4 min read',
    tags: ['Vehicle Wrap Design', 'Fleet Branding', 'Commercial Design'],
    status: 'published',
    featured: false,
  },
];
