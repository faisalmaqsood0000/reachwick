export type NavIconKey =
  | 'globe'
  | 'layers'
  | 'car'
  | 'shield-check'
  | 'palette'
  | 'megaphone'
  | 'shopping-bag'
  | 'sparkles'
  | 'phone-call'
  | 'workflow'
  | 'message-square'
  | 'cpu'
  | 'users'
  | 'briefcase'
  | 'book-open'
  | 'help-circle'
  | 'mail';

export interface NavItem {
  label: string;
  to: string;
  note: string;
  icon: NavIconKey;
}

export const NAV_SERVICES_DIRECT: NavItem[] = [
  {
    label: 'Website Creation',
    to: '/services/website-creation',
    note: 'Professional business websites',
    icon: 'globe',
  },
  {
    label: 'Vehicle Wrap & Fleet Design',
    to: '/services/vehicle-wrap-fleet-design',
    note: 'Commercial vehicle graphics',
    icon: 'car',
  },
  {
    label: 'Graphics & Brand Design',
    to: '/services/graphics-brand-design',
    note: 'Brand identities and creative design',
    icon: 'palette',
  },
  {
    label: 'Digital Marketing & Advertising',
    to: '/services/digital-marketing-advertising',
    note: 'Campaigns and digital visibility',
    icon: 'megaphone',
  },
  {
    label: 'E-commerce & Connected Commerce',
    to: '/services/ecommerce-connected-commerce',
    note: 'Online stores and commerce systems',
    icon: 'shopping-bag',
  },
];

export const NAV_SERVICES_WHITE_LABEL: NavItem[] = [
  {
    label: 'White-Label Website Creation',
    to: '/services/white-label-website-creation',
    note: 'For agencies and freelancers',
    icon: 'layers',
  },
  {
    label: 'White-Label Vehicle Wrap Design',
    to: '/services/white-label-vehicle-wrap-design',
    note: 'For wrap shops and signmakers',
    icon: 'shield-check',
  },
];

export const NAV_SERVICES: NavItem[] = [
  ...NAV_SERVICES_DIRECT,
  ...NAV_SERVICES_WHITE_LABEL,
];

export const NAV_SOLUTIONS_PRODUCT: NavItem = {
  label: 'Agentic Websites',
  to: '/solutions/agentic-websites',
  note: 'Intelligent websites with connected customer interactions and business automation.',
  icon: 'sparkles',
};

export const NAV_SOLUTIONS_AUTOMATION: NavItem[] = [
  {
    label: 'AI Receptionist',
    to: '/solutions/ai-receptionist',
    note: 'AI-assisted customer enquiries.',
    icon: 'phone-call',
  },
  {
    label: 'Sales & CRM Automation',
    to: '/solutions/sales-crm-automation',
    note: 'Connected leads and follow-up workflows.',
    icon: 'workflow',
  },
  {
    label: 'Customer Support Automation',
    to: '/solutions/customer-support-automation',
    note: 'Intelligent customer assistance.',
    icon: 'message-square',
  },
  {
    label: 'Automated Business Operations',
    to: '/solutions/automated-business-operations',
    note: 'Connected everyday business processes.',
    icon: 'cpu',
  },
];

export const NAV_SOLUTIONS: NavItem[] = [
  NAV_SOLUTIONS_PRODUCT,
  ...NAV_SOLUTIONS_AUTOMATION,
];

export const NAV_COMPANY: NavItem[] = [
  {
    label: 'About ReachWick',
    to: '/about',
    note: 'Our approach and expertise',
    icon: 'users',
  },
  {
    label: 'Engagement Models',
    to: '/pricing',
    note: 'Ways to work with us',
    icon: 'briefcase',
  },
  {
    label: 'Insights',
    to: '/insights',
    note: 'Ideas, articles and perspectives',
    icon: 'book-open',
  },
  {
    label: 'FAQs',
    to: '/faq',
    note: 'Answers to common questions',
    icon: 'help-circle',
  },
  {
    label: 'Contact',
    to: '/contact',
    note: 'Start a conversation',
    icon: 'mail',
  },
];
