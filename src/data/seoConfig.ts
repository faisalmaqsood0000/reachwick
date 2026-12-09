export interface PageSeoProfile {
  path: '/' | '/solutions/agentic-websites';
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogType: 'website';
  ogTitle: string;
  ogDescription: string;
  ogImagePath: string;
  ogImageAlt: string;
  ogImageWidth: number;
  ogImageHeight: number;
  twitterTitle: string;
  twitterDescription: string;
  robots: string;
}

export const SITE_BASE_URL = 'https://reachwick.co.uk';
export const APP_ICON_PATH = '/assets/aistudio/Bold_Red_RW_Monogram_on_Black__1__24cd2c01.png';
export const WORDMARK_LOGO_PATH = '/assets/reachwick-logo-transparent.png';

export const SOCIAL_PROFILE_URLS = [
  'https://facebook.com/reachwick',
  'https://instagram.com/reachwick',
  'https://linkedin.com/company/reachwick',
];

export const NOINDEX_ROBOTS_CONTENT = 'noindex, nofollow, noarchive';
export const INDEX_ROBOTS_CONTENT =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export const HOME_FAQS_FOR_SCHEMA = [
  {
    q: 'What does ReachWick do?',
    a: 'We bring website creation, creative design, vehicle wrap design, digital marketing and AI automation into one service offering.',
  },
  {
    q: 'What is an Agentic Website?',
    a: "Agentic Websites is ReachWick's managed technology product, combining professional website development with AI-assisted customer interactions and configurable business automation. The available capabilities are selected around your business requirements.",
  },
  {
    q: 'Can you work with my existing website?',
    a: 'Yes — we can review your current platform and requirements to determine whether integration or a rebuild is the better fit for what you need.',
  },
  {
    q: 'Do you work with agencies and wrap shops?',
    a: 'Yes — white-label website creation and vehicle wrap design are core parts of what we offer. Delivery and branding requirements are agreed during discovery.',
  },
  {
    q: 'How much does a project cost?',
    a: 'Our creative and technology services are priced according to project requirements. Agentic Websites follows a managed product model with an initial setup investment and applicable recurring operating costs, depending on the selected configuration.',
  },
  {
    q: 'How long does a project take?',
    a: "Timelines depend on the agreed deliverables and feedback process — we'll confirm a schedule before work begins.",
  },
  {
    q: 'Can I arrange ongoing support?',
    a: 'Yes — Monthly Creative & Technical Support is one of our standard engagement models, designed for businesses and agencies that want continuous updates and improvements rather than a one-off project.',
  },
  {
    q: "Is my data, and my customers' data, handled securely?",
    a: 'Enquiries submitted through our website are transmitted over HTTPS and stored in our access-restricted database solely to respond to your request or deliver agreed work, in line with our Privacy Policy. For client projects involving websites, CRM platforms or customer data, specific data-handling responsibilities and UK GDPR compliance requirements are confirmed in writing during discovery.',
  },
];

export const AGENTIC_FAQS_FOR_SCHEMA = [
  {
    q: 'What is an Agentic Website?',
    a: "Agentic Websites is ReachWick's managed technology product, combining professional website development with AI-assisted customer interactions and configurable business automation.",
  },
  {
    q: 'How is it different from a traditional website?',
    a: 'An Agentic Website extends a conventional website by connecting customer interactions with business actions such as enquiry handling, lead management, booking, follow-ups and reporting.',
  },
  {
    q: 'Can it find customers automatically?',
    a: 'Configured prospect discovery workflows can support research and identification of relevant business opportunities using approved sources and agreed targeting criteria. Actual functionality depends on the selected tools and applicable legal requirements.',
  },
  {
    q: 'Does it replace SEO and paid advertising?',
    a: 'No. Agentic workflows can support additional customer acquisition and engagement channels, but search visibility, advertising and other marketing activities may remain valuable.',
  },
  {
    q: 'Can I upgrade my existing website?',
    a: 'We assess your existing website and technology to determine which AI and automation capabilities can be integrated without necessarily rebuilding everything.',
  },
  {
    q: 'Can it contact my existing customers?',
    a: 'Customer re-engagement workflows can be configured where appropriate permissions, communication preferences and applicable legal requirements are satisfied.',
  },
  {
    q: 'Can I control what the AI does?',
    a: 'Workflows can be configured around agreed permissions, approval stages, escalation rules and human oversight.',
  },
  {
    q: 'Will it replace my employees?',
    a: 'The product is intended to support your team by reducing repetitive work and improving connected business processes rather than automatically replacing employees.',
  },
  {
    q: 'How much does an Agentic Website cost?',
    a: 'Pricing depends on the selected configuration, website requirements, AI modules, integrations and operating requirements. Setup and recurring costs are confirmed before work begins.',
  },
  {
    q: 'Are there ongoing monthly costs?',
    a: 'Depending on your configuration, ongoing costs may include the managed product subscription, hosting, AI usage, communication services, third-party platforms and support.',
  },
  {
    q: 'Can I change my product plan later?',
    a: 'Changes to your configuration, modules or usage requirements can be discussed as your business evolves. Availability, compatibility and any additional costs are assessed before changes are agreed.',
  },
  {
    q: 'Who owns my website and business data?',
    a: 'Website ownership, intellectual property, customer data access, export rights and third-party software licensing are defined in the agreed commercial terms before onboarding.',
  },
  {
    q: 'What happens if I cancel my subscription?',
    a: 'Cancellation arrangements, website continuity, data export, third-party services and access to automation capabilities are governed by the agreed subscription terms. These arrangements are explained before purchase.',
  },
  {
    q: 'How is customer data handled?',
    a: 'Data handling requirements, permissions, connected providers and applicable privacy obligations are assessed during product configuration. Specific safeguards depend on the agreed implementation.',
  },
  {
    q: 'How long does onboarding take?',
    a: 'Onboarding timelines depend on the website scope, selected modules, integrations and testing requirements. An estimated timeline is agreed before implementation begins.',
  },
];

export const HOME_SEO_PROFILE: PageSeoProfile = {
  path: '/',
  title: 'ReachWick | Creative, Web & AI Solutions for UK Businesses',
  description:
    'ReachWick brings website development, AI automation, vehicle wrap design and white-label creative services together for UK businesses and agencies.',
  keywords:
    'ReachWick, Agentic Websites, website development UK, white-label website creation, commercial vehicle wrap design UK, white-label vehicle wrap design, AI automation UK, graphics and brand design, digital marketing UK',
  canonicalUrl: `${SITE_BASE_URL}/`,
  ogType: 'website',
  ogTitle: 'ReachWick | Creative, Web & AI Solutions for UK Businesses',
  ogDescription:
    'Specialist website development, Agentic Websites, AI business automation, commercial vehicle wrap design and white-label support for UK businesses and agencies.',
  ogImagePath: APP_ICON_PATH,
  ogImageAlt: 'ReachWick RW Monogram — Creative, Web & AI Solutions for UK Businesses',
  ogImageWidth: 1254,
  ogImageHeight: 1254,
  twitterTitle: 'ReachWick | Creative, Web & AI Solutions for UK Businesses',
  twitterDescription:
    'Specialist website creation, Agentic Websites, vehicle wrap design, AI automation and white-label creative support for UK businesses.',
  robots: INDEX_ROBOTS_CONTENT,
};

export const AGENTIC_SEO_PROFILE: PageSeoProfile = {
  path: '/solutions/agentic-websites',
  title: 'Agentic Websites | Intelligent Business Websites UK | ReachWick',
  description:
    'Discover Agentic Websites by ReachWick. Connect your website with AI customer assistance, lead management, booking and intelligent business automation.',
  keywords:
    'Agentic Websites, intelligent business websites UK, AI-powered business websites, AI website automation, website customer automation, connected business websites, AI website assistant, ReachWick',
  canonicalUrl: `${SITE_BASE_URL}/solutions/agentic-websites`,
  ogType: 'website',
  ogTitle: 'Agentic Websites by ReachWick | Intelligent Business Websites UK',
  ogDescription:
    'More than a traditional business website. Connect AI customer assistance, enquiry capture, appointment booking, CRM workflows and reporting in one managed product.',
  ogImagePath: APP_ICON_PATH,
  ogImageAlt: 'Agentic Websites by ReachWick — Intelligent Business Websites UK',
  ogImageWidth: 1254,
  ogImageHeight: 1254,
  twitterTitle: 'Agentic Websites | Intelligent Business Websites UK | ReachWick',
  twitterDescription:
    'Combine professional website development with AI customer assistance, connected CRM and booking workflows, and business reporting.',
  robots: INDEX_ROBOTS_CONTENT,
};

export function normalizeSeoRoutePath(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0].split('#')[0];
  const trimmed = withoutQuery.replace(/\/+$/, '');
  return trimmed || '/';
}

export function getIndexableSeoProfile(rawPath: string): PageSeoProfile | null {
  const norm = normalizeSeoRoutePath(rawPath);
  if (norm === '/') return HOME_SEO_PROFILE;
  if (norm === '/solutions/agentic-websites') return AGENTIC_SEO_PROFILE;
  return null;
}

export function isIndexableRoute(rawPath: string): boolean {
  return getIndexableSeoProfile(rawPath) !== null;
}

function buildOrganizationSchema(assetBaseUrl: string) {
  const iconUrl = `${assetBaseUrl}${APP_ICON_PATH}`;
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': `${SITE_BASE_URL}/#organization`,
    name: 'ReachWick',
    alternateName: 'ReachWick Studio',
    url: `${SITE_BASE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      '@id': `${SITE_BASE_URL}/#logo`,
      url: iconUrl,
      contentUrl: iconUrl,
      width: 1254,
      height: 1254,
      caption: 'ReachWick RW Monogram Logo',
    },
    image: iconUrl,
    description: HOME_SEO_PROFILE.description,
    email: 'hello@reachwick.co.uk',
    telephone: '+447723122581',
    priceRange: 'Tailored Quotation',
    sameAs: SOCIAL_PROFILE_URLS,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Dagenham, London',
      addressRegion: 'Greater London',
      addressCountry: 'GB',
    },
    areaServed: {
      '@type': 'Country',
      name: 'United Kingdom',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        telephone: '+447723122581',
        email: 'hello@reachwick.co.uk',
        areaServed: 'GB',
        availableLanguage: ['English'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: '+447723122581',
        email: 'hello@reachwick.co.uk',
        areaServed: 'GB',
        availableLanguage: ['English'],
      },
    ],
    knowsAbout: [
      'Agentic Websites',
      'Website Creation',
      'White-Label Website Creation',
      'Vehicle Wrap & Fleet Design',
      'White-Label Vehicle Wrap Design',
      'Graphics & Brand Design',
      'Digital Marketing & Advertising',
      'E-commerce & Connected Commerce',
      'AI Business Automation',
    ],
  };
}

export function buildHomeJsonLdGraph(assetBaseUrl = SITE_BASE_URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(assetBaseUrl),
      {
        '@type': 'WebSite',
        '@id': `${SITE_BASE_URL}/#website`,
        url: `${SITE_BASE_URL}/`,
        name: 'ReachWick',
        description: HOME_SEO_PROFILE.description,
        publisher: { '@id': `${SITE_BASE_URL}/#organization` },
        inLanguage: 'en-GB',
      },
      {
        '@type': 'WebPage',
        '@id': `${SITE_BASE_URL}/#webpage`,
        url: `${SITE_BASE_URL}/`,
        name: HOME_SEO_PROFILE.title,
        description: HOME_SEO_PROFILE.description,
        isPartOf: { '@id': `${SITE_BASE_URL}/#website` },
        about: { '@id': `${SITE_BASE_URL}/#organization` },
        primaryImageOfPage: { '@id': `${SITE_BASE_URL}/#logo` },
        inLanguage: 'en-GB',
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_BASE_URL}/#core-offerings`,
        name: 'ReachWick Core Capabilities',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Agentic Websites',
            url: `${SITE_BASE_URL}/solutions/agentic-websites`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'White-Label Vehicle Wrap Design',
            url: `${SITE_BASE_URL}/services/white-label-vehicle-wrap-design`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Agentic AI & Automation',
            url: `${SITE_BASE_URL}/solutions`,
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: 'White-Label Website Creation',
            url: `${SITE_BASE_URL}/services/white-label-website-creation`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_BASE_URL}/#faq`,
        mainEntity: HOME_FAQS_FOR_SCHEMA.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };
}

export function buildAgenticJsonLdGraph(assetBaseUrl = SITE_BASE_URL): Record<string, unknown> {
  const pageUrl = `${SITE_BASE_URL}/solutions/agentic-websites`;
  const iconUrl = `${assetBaseUrl}${APP_ICON_PATH}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(assetBaseUrl),
      {
        '@type': 'WebSite',
        '@id': `${SITE_BASE_URL}/#website`,
        url: `${SITE_BASE_URL}/`,
        name: 'ReachWick',
        publisher: { '@id': `${SITE_BASE_URL}/#organization` },
        inLanguage: 'en-GB',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_BASE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Solutions',
            item: `${SITE_BASE_URL}/solutions`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Agentic Websites',
            item: pageUrl,
          },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: AGENTIC_SEO_PROFILE.title,
        description: AGENTIC_SEO_PROFILE.description,
        isPartOf: { '@id': `${SITE_BASE_URL}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': `${pageUrl}#product` },
        primaryImageOfPage: { '@id': `${SITE_BASE_URL}/#logo` },
        inLanguage: 'en-GB',
      },
      {
        '@type': ['Service', 'Product'],
        '@id': `${pageUrl}#product`,
        name: 'Agentic Websites',
        serviceType: 'Intelligent Business Websites & AI Workflow Automation',
        category: 'AI & Business Technology Solutions',
        image: iconUrl,
        brand: { '@id': `${SITE_BASE_URL}/#organization` },
        provider: { '@id': `${SITE_BASE_URL}/#organization` },
        areaServed: {
          '@type': 'Country',
          name: 'United Kingdom',
        },
        audience: {
          '@type': 'BusinessAudience',
          name: 'UK Businesses',
        },
        url: pageUrl,
        description: AGENTIC_SEO_PROFILE.description,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Agentic Websites Proposed Configurations',
          itemListElement: [
            {
              '@type': 'Offer',
              name: 'Agentic Essential',
              description:
                'Proposed configuration for small and local businesses connecting a professional website with AI website chat assistance, enquiry capture, appointment booking and basic activity reporting. Initial setup + recurring subscription confirmed after discovery.',
            },
            {
              '@type': 'Offer',
              name: 'Agentic Growth',
              description:
                'Proposed configuration for businesses connecting customer acquisition, prospect discovery workflows, approved outreach, intelligent follow-ups, CRM integration, customer re-engagement and advanced activity reporting. Initial setup + recurring subscription confirmed after discovery.',
            },
            {
              '@type': 'Offer',
              name: 'Agentic Business',
              description:
                'Proposed configuration for businesses requiring AI voice assistance, advanced workflows, custom integrations, human approval controls, custom reporting and agreed ongoing support. Custom setup + recurring subscription confirmed after discovery.',
            },
          ],
        },
      },
      {
        '@type': 'HowTo',
        '@id': `${pageUrl}#onboarding`,
        name: 'How Agentic Websites Onboarding Works',
        description: 'Structured five-step onboarding from business requirements to a connected website.',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Choose Your Requirements',
            text: 'Discuss your business objectives, current website, customer interactions and required product capabilities.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Configure Your Product',
            text: 'Agree the appropriate modules, integrations, commercial terms and automation boundaries.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Build & Connect',
            text: 'Develop or extend your website and configure the agreed product functionality.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Test & Launch',
            text: 'Review customer journeys, permissions, integrations and workflow behaviour before deployment.',
          },
          {
            '@type': 'HowToStep',
            position: 5,
            name: 'Manage & Improve',
            text: 'Review ongoing usage, operating requirements, support and agreed product improvements.',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: AGENTIC_FAQS_FOR_SCHEMA.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };
}

export function buildJsonLdForRoute(rawPath: string, assetBaseUrl = SITE_BASE_URL): string | null {
  const norm = normalizeSeoRoutePath(rawPath);
  if (norm === '/') {
    return JSON.stringify(buildHomeJsonLdGraph(assetBaseUrl));
  }
  if (norm === '/solutions/agentic-websites') {
    return JSON.stringify(buildAgenticJsonLdGraph(assetBaseUrl));
  }
  return null;
}
