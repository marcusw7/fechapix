export interface User {
  id: string;
  name: string;
  email: string;
  company_name: string;
  company_tagline: string;
  document_id: string;
  whatsapp: string;
  pix_key: string;
  pix_city: string;
  brand_color: string;
  plan: string;
  revenue_goal: number;
  created_at: string;
}

export interface ProposalPackage {
  id: string;
  name: string;
  badge: string;
  price: number;
  description: string;
  deliverables: string[];
}

export interface ProposalAddon {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface TimelineItem {
  step: string;
  title: string;
  desc: string;
}

export type ProposalStatus = 'draft' | 'sent' | 'viewed' | 'approved' | 'paid' | 'expired';

export interface Proposal {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  niche: string;
  client_name: string;
  client_company: string;
  client_whatsapp: string;
  client_email: string;
  summary: string;
  packages: ProposalPackage[];
  addons: ProposalAddon[];
  timeline: TimelineItem[];
  guarantee_text: string;
  terms_text: string;
  pix_discount_percent: number;
  deposit_percent: number;
  valid_until: string;
  status: ProposalStatus;
  selected_package_id: string;
  selected_addons: string[];
  final_amount: number;
  deposit_amount: number;
  views_count: number;
  last_viewed_at: string | null;
  signed_at: string | null;
  signer_name: string | null;
  signer_document: string | null;
  signature_data_url: string | null;
  signature_hash: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProposalEvent {
  id: string;
  proposal_id: string;
  event_type: string;
  label: string;
  meta_json?: string;
  created_at: string;
  proposal_title?: string;
  client_name?: string;
  slug?: string;
}

export interface PixData {
  brCode: string;
  qrDataUrl: string;
  configured: boolean;
}

export interface ProposalTotals {
  selectedPackageId: string;
  subtotal: number;
  savings: number;
  pixTotal: number;
  depositAmount: number;
}

export interface PublicProposalPayload {
  proposal: Proposal;
  totals: ProposalTotals;
  pix: PixData;
  seller: {
    name: string;
    company_name: string;
    company_tagline: string;
    document_id: string;
    whatsapp: string;
    pix_key: string;
    pix_city: string;
    brand_color: string;
  };
}

export interface DashboardResponse {
  metrics: {
    totalClosed: number;
    totalPaid: number;
    totalPipeline: number;
    totalViews: number;
    hotLeads: number;
    wonCount: number;
    totalCount: number;
    conversionRate: number;
    revenueGoal: number;
  };
  chart: Array<{ day: string; meta: number; fechado: number }>;
  recentEvents: ProposalEvent[];
  proposals: Proposal[];
}

export type PlaybookStage = 'prospected' | 'contacted' | 'demo_booked' | 'proposal_sent' | 'closed';

export interface PlaybookLead {
  id: string;
  user_id: string;
  business_name: string;
  niche: string;
  contact_name: string;
  whatsapp: string;
  offer_type: string;
  ticket: number;
  stage: PlaybookStage;
  day_target: number;
  notes: string;
  created_at: string;
  updated_at: string;
}
