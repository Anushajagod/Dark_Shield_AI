export type TabId = 'overview' | 'scanner' | 'simulator' | 'queue' | 'architecture';

export type SeverityLevel = 'Critical' | 'High' | 'Medium';

export type DatasetCoverage = 'Dominant (79.3% of positives)' | 'Covered (part of 20.7%)' | 'Zero rows (0)';

export interface CcpaRule {
  code: string;
  name: string;
  severity: SeverityLevel;
  datasetCoverage: DatasetCoverage;
  datasetRowsNote: string;
  precedent: string;
  sneakerExample: string;
  statutoryDefinition: string;
  detectionSignal: string;
}

export interface BenchmarkRow {
  id: string;
  label: string;
  shortLabel: string;
  precision: number;
  honestSaleFpr: number;
  notes: string;
  isRecommended?: boolean;
  isBaseline?: boolean;
}

export interface ListingScanInput {
  id?: string;
  title: string;
  claimedBrand: string;
  specBrand: string;
  titleMaterial: string;
  specMaterial: string;
  mrpInr: number;
  sellingPriceInr: number;
  categoryMedianInr: number;
  isFestiveSaleWindow: boolean;
  sellerName: string;
  sellerAgeDays: number;
  sellerRating: number;
  returnRatePct: number;
  promoCopy: string;
  checkoutCopy: string;
  convenienceFeeInr: number;
  hasPrecheckedAddon: boolean;
  requiresForcedLoginForPrice: boolean;
  totalReviews: number;
  fiveStarBurst48hPct: number;
  unverifiedBuyerPct: number;
  duplicatePhraseCount: number;
}

export interface MatchedRuleHit {
  code: string;
  name: string;
  severity: SeverityLevel;
  evidence: string;
  pillar: 'NLP Text' | 'Pricing & MRP' | 'Title vs Spec' | 'Seller & Reviews';
}

export interface PillarBreakdown {
  key: 'nlp' | 'pricing' | 'spec' | 'seller';
  label: string;
  score: number; // 0..100
  weight: number;
  summary: string;
}

export type RouterPath =
  | 'Fast-Path Clear'
  | 'Borderline Tier-2 Escalation'
  | 'Fast-Path Flag to Human Queue';

export interface ScanResult {
  compositeScore: number; // 0..1
  flagged: boolean;
  thresholdUsed: number;
  riskBand: 'Low Risk' | 'Borderline' | 'High Risk';
  routerPath: RouterPath;
  llmTokensUsed: number;
  pillars: PillarBreakdown[];
  matchedRules: MatchedRuleHit[];
  highlightedPhrases: string[];
  discountPct: number;
  mrpInflationRatio: number;
  recommendedAction: string;
}

export type QueueDecision = 'Pending' | 'Approved' | 'Remediate' | 'Escalated';

export interface AuditQueueItem {
  id: string;
  listingId: string;
  addedAt: string;
  origin: 'Synthetic Testbed' | 'Live Scanner';
  categoryLabel: string;
  input: ListingScanInput;
  decision: QueueDecision;
  reviewerNote: string;
  reviewerName: string;
  decidedAt?: string;
}
