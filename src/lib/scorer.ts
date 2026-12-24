export type ReturnPolicyOption =
  | '10-Day Refund'
  | '7-Day Refund'
  | 'Exchange Only'
  | 'No Returns';

export type CcpaRuleId =
  | 'CCPA_00'
  | 'CCPA_01'
  | 'CCPA_02'
  | 'CCPA_03'
  | 'CCPA_04'
  | 'CCPA_05'
  | 'CCPA_06'
  | 'CCPA_07'
  | 'CCPA_08'
  | 'CCPA_09'
  | 'CCPA_10'
  | 'CCPA_11'
  | 'CCPA_12'
  | 'CCPA_13';

export interface SneakerListingInput {
  id?: string;
  title: string;
  claimedBrand: string;
  specBrand: string;
  listedMrpInr: number;
  sellingPriceInr: number;
  fairMrpInr: number;
  hiddenCheckoutFeeInr: number;
  preTickedAddonInr: number;
  sellerAccountAgeDays: number;
  sellerReturnRatePct: number;
  returnPolicy: ReturnPolicyOption;
  verifiedPurchaseReviewPct: number;
  counterfeitComplaintPct: number;
  uiCopy: string;
  officialBrandWarranty: boolean;
  sellerGstinVerified: boolean;
  hasCountdownTimer: boolean;
  timerResetsOnRefresh: boolean;
}

export interface ShapContribution {
  feature: string;
  pillar: 'NLP Text' | 'Pricing & MRP' | 'Brand & Spec' | 'Seller & Reviews';
  rawValue: string;
  logitContribution: number; // exact additive contribution in log-odds space
  probabilityEffectPct: number; // illustrative marginal share summing visually
  direction: 'risk' | 'safe';
}

export interface CheckoutPriceAudit {
  listedMrpInr: number;
  fairMrpInr: number;
  sellingPriceInr: number;
  hiddenCheckoutFeeInr: number;
  preTickedAddonInr: number;
  finalPayableInr: number;
  advertisedDiscountPct: number;
  effectiveDiscountPct: number;
  effectiveDiscountVsFairPct: number;
  checkoutMarkupPct: number;
  mrpInflationRatio: number;
}

export type HybridRouterZone = 'fast-clear' | 'borderline' | 'auto-flag';

export interface ScorerResult {
  mode: 'full' | 'copy';
  probability: number; // 0..1
  probabilityPct: number; // 0..100
  logit: number;
  intercept: number;
  latencyMs: number;
  routerZone: HybridRouterZone;
  routerLabel: string;
  llmCostLabel: string;
  primaryRuleId: CcpaRuleId;
  primaryRuleName: string;
  secondaryRuleIds: CcpaRuleId[];
  shapContributions: ShapContribution[];
  checkoutAudit: CheckoutPriceAudit | null;
  matchedPhrases: Array<{ phrase: string; ruleId: CcpaRuleId; ruleName: string }>;
  modelVersion: string;
}

/**
 * Pluggable logistic weights schema so externally trained Colab JSON exports
 * can be dropped in directly without modifying scoring code.
 */
export interface DarkShieldModelWeights {
  version: string;
  source: string;
  intercept: number;
  features: {
    brandMismatchOrDupe: number;
    mrpInflation: number;
    extremeDiscount: number;
    hiddenFeeRatio: number;
    preTickedAddon: number;
    countdownReset: number;
    countdownStatic: number;
    confirmShaming: number;
    trickOrForcedCopy: number;
    disguisedAdCue: number;
    falseUrgencyCopy: number;
    subscriptionOrMalware: number;
    lowVerifiedReviews: number;
    counterfeitComplaints: number;
    highSellerReturnRate: number;
    youngSellerAccount: number;
    strictReturnPolicy: number;
    officialWarrantyGuard: number;
    gstinVerifiedGuard: number;
    honestFestiveDisclosure: number;
  };
}

export const DEFAULT_MODEL_WEIGHTS: DarkShieldModelWeights = {
  version: 'ds-logreg-1.0',
  source: 'Built-in calibrated multi-pillar logistic weights (Colab JSON pluggable)',
  intercept: -0.28,
  features: {
    brandMismatchOrDupe: 0.95,
    mrpInflation: 0.58,
    extremeDiscount: 0.44,
    hiddenFeeRatio: 0.72,
    preTickedAddon: 0.48,
    countdownReset: 0.74,
    countdownStatic: 0.18,
    confirmShaming: 0.78,
    trickOrForcedCopy: 0.52,
    disguisedAdCue: 0.54,
    falseUrgencyCopy: 0.54,
    subscriptionOrMalware: 0.74,
    lowVerifiedReviews: 0.42,
    counterfeitComplaints: 0.68,
    highSellerReturnRate: 0.36,
    youngSellerAccount: 0.36,
    strictReturnPolicy: 0.3,
    officialWarrantyGuard: -0.24,
    gstinVerifiedGuard: -0.2,
    honestFestiveDisclosure: -0.32,
  },
};

export const CCPA_RULE_NAMES: Record<CcpaRuleId, string> = {
  CCPA_00: 'No Dark Pattern Detected',
  CCPA_01: 'False Urgency',
  CCPA_02: 'Basket Sneaking',
  CCPA_03: 'Confirm Shaming',
  CCPA_04: 'Bait and Switch',
  CCPA_05: 'Forced Action',
  CCPA_06: 'Subscription Trap',
  CCPA_07: 'Nagging',
  CCPA_08: 'Drip Pricing',
  CCPA_09: 'Disguised Advertisement',
  CCPA_10: 'Interface Interference',
  CCPA_11: 'Trick Questions',
  CCPA_12: 'SaaS Billing',
  CCPA_13: 'Rogue Malwares',
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-clamp(z, -12, 12)));

interface PhraseRule {
  ruleId: CcpaRuleId;
  regex: RegExp;
}

const PHRASE_RULES: PhraseRule[] = [
  {
    ruleId: 'CCPA_01',
    regex:
      /\b(only\s+\d+\s+(left|remaining|pairs?)|ends?\s+in\s+\d+[:h]?\d*|expires?\s+in\s+\d+|hurry|last\s+chance|almost\s+gone|act\s+now|selling\s+fast|\d+\s+(people|shoppers?|users?)\s+viewing|flash\s+price\s+triples?|price\s+resets?|before\s+it'?s\s+gone)\b/gi,
  },
  {
    ruleId: 'CCPA_02',
    regex:
      /\b(pre-?ticked|pre-?selected|auto-?added|silently\s+added|care\s+kit\s+included\s+by\s+default|unless\s+you\s+uncheck|automatically\s+added)\b/gi,
  },
  {
    ruleId: 'CCPA_03',
    regex:
      /\b(no\s+thanks,?\s+i\s+(prefer|like|risk|enjoy|don'?t\s+care)|prefer\s+ruining\s+my|prefer\s+paying\s+full|risk\s+damaged\s+shoes|hate\s+saving)\b/gi,
  },
  {
    ruleId: 'CCPA_04',
    regex:
      /\b(1st\s+copy|first\s+copy|7a\b|master\s+quality|aaa\s+copy|n1ke|ad1das|pum4|replica|ua\s+batch|super\s+clone|inspired\s+copy)\b/gi,
  },
  {
    ruleId: 'CCPA_05',
    regex:
      /\b(login\s+required|app\s+install\s+required|mandatory\s+otp|must\s+share\s+contacts|required\s+to\s+unlock\s+price)\b/gi,
  },
  {
    ruleId: 'CCPA_06',
    regex: /\b(auto-?renew|auto-?enrol+ed|cancel\s+via\s+email\s+only|locked\s+12-?month|vip\s+autopay)\b/gi,
  },
  {
    ruleId: 'CCPA_07',
    regex: /\b(every\s+\d+\s+seconds|keep\s+reminding|enable\s+sms\s+alerts\s+now|don'?t\s+leave\s+yet)\b/gi,
  },
  {
    ruleId: 'CCPA_08',
    regex:
      /\b(handling\s+fee|platform\s+fee|packaging\s+fee|drip\s+fee|convenience\s+fee|added\s+at\s+(final|last)\s+step|secured\s+fee\s+applies)\b/gi,
  },
  {
    ruleId: 'CCPA_09',
    regex:
      /\b(disguised\s+ad|paid\s+placement|editor'?s\s+choice|sponsored\s+lookalike|best\s+seller\s+promo|100%\s+genuine\s+guaranteed\s+bro|mind-?blowing\s+quality\s+must\s+buy\s+10\/10)\b/gi,
  },
  {
    ruleId: 'CCPA_10',
    regex: /\b(low-?contrast\s+skip|tiny\s+decline\s+link|accept\s+recommended\s+bundle)\b/gi,
  },
  {
    ruleId: 'CCPA_11',
    regex:
      /\b(uncheck\s+if\s+you\s+do\s+not|do\s+not\s+wish\s+to\s+opt\s+out|not\s+refuse\s+marketing|decline\s+to\s+stop\s+receiving)\b/gi,
  },
  {
    ruleId: 'CCPA_12',
    regex: /\b(free\s+trial.*converts?|₹?\d+\s*\/\s*month\s+after\s+trial|silent\s+recurring\s+bill)\b/gi,
  },
  {
    ruleId: 'CCPA_13',
    regex: /\b(infected\s+invoice|download\s+warranty\s+apk|device\s+at\s+risk|scan\s+qr\s+to\s+clean)\b/gi,
  },
];

const HONEST_DISCLOSURE_REGEX =
  /\b(mrp\s+incl\.?\s*(of\s+)?all\s+taxes|official\s+brand\s+warranty|verified\s+seller|till\s+(oct|nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep|\d{1,2})|diwali\s+sale|easy\s+(7|10)-?day\s+return|zero\s+hidden\s+fees?)\b/gi;

function extractMatchedPhrases(text: string): Array<{ phrase: string; ruleId: CcpaRuleId; ruleName: string }> {
  const hits: Array<{ phrase: string; ruleId: CcpaRuleId; ruleName: string }> = [];
  const seen = new Set<string>();
  for (const rule of PHRASE_RULES) {
    const matches = text.match(rule.regex);
    if (!matches) continue;
    for (const raw of matches) {
      const phrase = raw.trim();
      const key = `${rule.ruleId}:${phrase.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({
        phrase,
        ruleId: rule.ruleId,
        ruleName: CCPA_RULE_NAMES[rule.ruleId],
      });
    }
  }
  return hits;
}

function resolveRouterZone(probabilityPct: number): {
  zone: HybridRouterZone;
  label: string;
  costLabel: string;
} {
  if (probabilityPct < 25) {
    return {
      zone: 'fast-clear',
      label: 'Fast Clear',
      costLabel: '$0 LLM',
    };
  }
  if (probabilityPct >= 78) {
    return {
      zone: 'auto-flag',
      label: 'Auto-Flag (Human Review)',
      costLabel: '$0 LLM',
    };
  }
  return {
    zone: 'borderline',
    label: 'Borderline (Escalate to Tier 3 AI)',
    costLabel: 'Tier 3 Eligible',
  };
}

function buildLinearShap(
  intercept: number,
  terms: Array<{
    feature: string;
    pillar: ShapContribution['pillar'];
    rawValue: string;
    logitContribution: number;
  }>
): { logit: number; probabilityPct: number; shap: ShapContribution[] } {
  const nonZero = terms
    .filter((t) => Math.abs(t.logitContribution) >= 0.03)
    .sort((a, b) => Math.abs(b.logitContribution) - Math.abs(a.logitContribution));
  const logit = intercept + terms.reduce((acc, t) => acc + t.logitContribution, 0);
  const prob = sigmoid(logit);
  const probabilityPct = Number((prob * 100).toFixed(1));

  // Scale additive logit contributions linearly into display percentage deltas
  const absTotal = nonZero.reduce((acc, t) => acc + Math.abs(t.logitContribution), 0) || 1;
  const shap: ShapContribution[] = nonZero.map((t) => ({
    feature: t.feature,
    pillar: t.pillar,
    rawValue: t.rawValue,
    logitContribution: Number(t.logitContribution.toFixed(2)),
    probabilityEffectPct: Number(((t.logitContribution / absTotal) * 100).toFixed(1)),
    direction: t.logitContribution >= 0 ? 'risk' : 'safe',
  }));

  return { logit: Number(logit.toFixed(3)), probabilityPct, shap };
}

function pickPrimaryRule(
  matchedPhrases: Array<{ phrase: string; ruleId: CcpaRuleId }>,
  input?: SneakerListingInput,
  checkoutAudit?: CheckoutPriceAudit | null
): { primary: CcpaRuleId; secondary: CcpaRuleId[] } {
  const scoredRules = new Map<CcpaRuleId, number>();
  const bump = (id: CcpaRuleId, pts: number) => scoredRules.set(id, (scoredRules.get(id) ?? 0) + pts);

  for (const hit of matchedPhrases) {
    bump(hit.ruleId, hit.ruleId === 'CCPA_04' || hit.ruleId === 'CCPA_08' ? 35 : 28);
  }

  if (input && checkoutAudit) {
    const claimed = input.claimedBrand.trim().toLowerCase();
    const spec = input.specBrand.trim().toLowerCase();
    const looksDupe = /\b(n1ke|ad1das|pum4|1st\s+copy|first\s+copy|7a|replica|dupe)\b/i.test(
      `${input.title} ${input.claimedBrand}`
    );
    if (looksDupe || (claimed && spec && claimed !== spec && !spec.includes(claimed))) {
      bump('CCPA_04', 52);
    }
    if (input.hiddenCheckoutFeeInr >= 50 || checkoutAudit.checkoutMarkupPct >= 6) {
      bump('CCPA_08', 42);
    }
    if (input.preTickedAddonInr > 0) {
      bump('CCPA_02', 36);
    }
    if (input.hasCountdownTimer && input.timerResetsOnRefresh) {
      bump('CCPA_01', 46);
    }
    if (input.counterfeitComplaintPct >= 20 || input.verifiedPurchaseReviewPct < 45) {
      bump('CCPA_09', 48);
    }
  }

  if (scoredRules.size === 0) {
    return { primary: 'CCPA_00', secondary: [] };
  }

  const ranked = Array.from(scoredRules.entries()).sort((a, b) => b[1] - a[1]);
  return {
    primary: ranked[0][0],
    secondary: ranked.slice(1, 5).map(([id]) => id),
  };
}

export function scoreSneakerListing(
  input: SneakerListingInput,
  weights: DarkShieldModelWeights = DEFAULT_MODEL_WEIGHTS
): ScorerResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const w = weights.features;

  const safeMrp = Math.max(1, input.listedMrpInr);
  const safeFairMrp = Math.max(1, input.fairMrpInr);
  const safePrice = Math.max(1, input.sellingPriceInr);
  const hiddenFee = Math.max(0, input.hiddenCheckoutFeeInr);
  const addon = Math.max(0, input.preTickedAddonInr);
  const finalPayableInr = safePrice + hiddenFee + addon;

  const advertisedDiscountPct = clamp(((safeMrp - safePrice) / safeMrp) * 100, 0, 99.9);
  const effectiveDiscountPct = clamp(((safeMrp - finalPayableInr) / safeMrp) * 100, -100, 99.9);
  const effectiveDiscountVsFairPct = clamp(
    ((safeFairMrp - finalPayableInr) / safeFairMrp) * 100,
    -100,
    99.9
  );
  const checkoutMarkupPct = clamp(((hiddenFee + addon) / safePrice) * 100, 0, 200);
  const mrpInflationRatio = safeMrp / safeFairMrp;

  const checkoutAudit: CheckoutPriceAudit = {
    listedMrpInr: safeMrp,
    fairMrpInr: safeFairMrp,
    sellingPriceInr: safePrice,
    hiddenCheckoutFeeInr: hiddenFee,
    preTickedAddonInr: addon,
    finalPayableInr,
    advertisedDiscountPct: Number(advertisedDiscountPct.toFixed(1)),
    effectiveDiscountPct: Number(effectiveDiscountPct.toFixed(1)),
    effectiveDiscountVsFairPct: Number(effectiveDiscountVsFairPct.toFixed(1)),
    checkoutMarkupPct: Number(checkoutMarkupPct.toFixed(1)),
    mrpInflationRatio: Number(mrpInflationRatio.toFixed(2)),
  };

  const fullText = `${input.title} ${input.uiCopy}`.trim();
  const matchedPhrases = extractMatchedPhrases(fullText);
  const ruleIds = new Set(matchedPhrases.map((h) => h.ruleId));

  const claimed = input.claimedBrand.trim().toLowerCase();
  const spec = input.specBrand.trim().toLowerCase();
  const brandMismatch =
    claimed !== '' &&
    spec !== '' &&
    claimed !== spec &&
    !spec.includes(claimed) &&
    !claimed.includes(spec);
  const dupeTitleHit = /\b(n1ke|ad1das|pum4|1st\s+copy|first\s+copy|7a\b|master\s+quality|replica|dupe)\b/i.test(
    `${input.title} ${input.claimedBrand}`
  );

  const honestMatches = input.uiCopy.match(HONEST_DISCLOSURE_REGEX) ?? [];

  const terms: Array<{
    feature: string;
    pillar: ShapContribution['pillar'];
    rawValue: string;
    logitContribution: number;
  }> = [
    {
      feature: 'Brand / counterfeit mismatch',
      pillar: 'Brand & Spec',
      rawValue: dupeTitleHit
        ? 'Dupe token in title/brand'
        : brandMismatch
          ? `${input.claimedBrand} ≠ ${input.specBrand}`
          : 'Brands match',
      logitContribution: dupeTitleHit || brandMismatch ? w.brandMismatchOrDupe * (dupeTitleHit && brandMismatch ? 1.15 : 0.95) : -0.18,
    },
    {
      feature: 'MRP inflation vs fair ref',
      pillar: 'Pricing & MRP',
      rawValue: `${mrpInflationRatio.toFixed(2)}× fair MRP`,
      logitContribution: mrpInflationRatio > 1.35 ? clamp((mrpInflationRatio - 1.15) * 0.65, 0, 2.2) * w.mrpInflation * 0.75 : -0.15,
    },
    {
      feature: 'Advertised discount depth',
      pillar: 'Pricing & MRP',
      rawValue: `${advertisedDiscountPct.toFixed(0)}% off listed MRP`,
      logitContribution: advertisedDiscountPct >= 75 ? ((advertisedDiscountPct - 65) / 30) * w.extremeDiscount : advertisedDiscountPct <= 45 ? -0.12 : 0.05,
    },
    {
      feature: 'Hidden checkout drip fee',
      pillar: 'Pricing & MRP',
      rawValue: hiddenFee > 0 ? `₹${hiddenFee} (+${((hiddenFee / safePrice) * 100).toFixed(1)}%)` : '₹0 hidden fee',
      logitContribution: hiddenFee > 0 ? clamp(hiddenFee / 110, 0.35, 1.3) * w.hiddenFeeRatio : -0.09,
    },
    {
      feature: 'Pre-ticked cart add-on',
      pillar: 'NLP Text',
      rawValue: addon > 0 ? `₹${addon} pre-ticked` : 'None',
      logitContribution: addon > 0 ? clamp(addon / 90, 0.55, 1.25) * w.preTickedAddon : -0.08,
    },
    {
      feature: 'Countdown timer behavior',
      pillar: 'NLP Text',
      rawValue: input.hasCountdownTimer
        ? input.timerResetsOnRefresh
          ? 'Resets on refresh'
          : 'Static countdown'
        : 'No timer',
      logitContribution: input.hasCountdownTimer
        ? input.timerResetsOnRefresh
          ? w.countdownReset
          : w.countdownStatic
        : 0,
    },
    {
      feature: 'Confirm shaming copy',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_03') ? 'Guilt/shame opt-out' : 'Clean',
      logitContribution: ruleIds.has('CCPA_03') ? w.confirmShaming : 0,
    },
    {
      feature: 'False urgency copy',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_01') ? 'Urgency cue matched' : 'Clean',
      logitContribution: ruleIds.has('CCPA_01') ? w.falseUrgencyCopy : 0,
    },
    {
      feature: 'Disguised ad / hype cue',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_09') ? 'Promo/ad cue matched' : 'Clean',
      logitContribution: ruleIds.has('CCPA_09') ? w.disguisedAdCue : 0,
    },
    {
      feature: 'Forced action / trick copy',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_05') || ruleIds.has('CCPA_11') || ruleIds.has('CCPA_10') ? 'Manipulative flow' : 'Clean',
      logitContribution:
        ruleIds.has('CCPA_05') || ruleIds.has('CCPA_11') || ruleIds.has('CCPA_10')
          ? w.trickOrForcedCopy
          : 0,
    },
    {
      feature: 'Subscription / malware cue',
      pillar: 'NLP Text',
      rawValue:
        ruleIds.has('CCPA_06') || ruleIds.has('CCPA_12') || ruleIds.has('CCPA_13')
          ? 'Severe billing/APK risk'
          : 'Clean',
      logitContribution:
        ruleIds.has('CCPA_06') || ruleIds.has('CCPA_12') || ruleIds.has('CCPA_13')
          ? w.subscriptionOrMalware
          : 0,
    },
    {
      feature: 'Verified-purchase reviews',
      pillar: 'Seller & Reviews',
      rawValue: `${input.verifiedPurchaseReviewPct}% verified`,
      logitContribution:
        input.verifiedPurchaseReviewPct < 55
          ? ((65 - input.verifiedPurchaseReviewPct) / 50) * w.lowVerifiedReviews
          : input.verifiedPurchaseReviewPct >= 80
            ? -0.26
            : -0.06,
    },
    {
      feature: 'Buyer counterfeit cues',
      pillar: 'Seller & Reviews',
      rawValue: `${input.counterfeitComplaintPct}% complaints`,
      logitContribution:
        input.counterfeitComplaintPct >= 10
          ? clamp((input.counterfeitComplaintPct - 5) / 28, 0.2, 1.5) * w.counterfeitComplaints
          : input.counterfeitComplaintPct <= 3
            ? -0.18
            : 0,
    },
    {
      feature: 'Seller return rate',
      pillar: 'Seller & Reviews',
      rawValue: `${input.sellerReturnRatePct}% returns`,
      logitContribution:
        input.sellerReturnRatePct >= 22
          ? clamp((input.sellerReturnRatePct - 18) / 25, 0.2, 1.3) * w.highSellerReturnRate
          : input.sellerReturnRatePct <= 10
            ? -0.12
            : 0,
    },
    {
      feature: 'Seller account tenure',
      pillar: 'Seller & Reviews',
      rawValue: `${input.sellerAccountAgeDays} days`,
      logitContribution:
        input.sellerAccountAgeDays < 45
          ? w.youngSellerAccount
          : input.sellerAccountAgeDays >= 365
            ? -0.22
            : 0,
    },
    {
      feature: 'Return policy protection',
      pillar: 'Seller & Reviews',
      rawValue: input.returnPolicy,
      logitContribution:
        input.returnPolicy === 'No Returns'
          ? w.strictReturnPolicy
          : input.returnPolicy === 'Exchange Only'
            ? w.strictReturnPolicy * 0.45
            : input.returnPolicy === '10-Day Refund'
              ? -0.18
              : -0.08,
    },
    {
      feature: 'Official Brand Warranty',
      pillar: 'Brand & Spec',
      rawValue: input.officialBrandWarranty ? 'Provided' : 'Missing',
      logitContribution: input.officialBrandWarranty ? w.officialWarrantyGuard : 0.12,
    },
    {
      feature: 'Seller GSTIN Verified',
      pillar: 'Seller & Reviews',
      rawValue: input.sellerGstinVerified ? 'Verified' : 'Unverified',
      logitContribution: input.sellerGstinVerified ? w.gstinVerifiedGuard : 0.18,
    },
    {
      feature: 'Transparent tax / sale copy',
      pillar: 'NLP Text',
      rawValue: honestMatches.length > 0 ? `${honestMatches.length} disclosure cue(s)` : 'None noted',
      logitContribution: honestMatches.length > 0 ? w.honestFestiveDisclosure : 0,
    },
  ];

  const { logit, probabilityPct, shap } = buildLinearShap(weights.intercept, terms);
  const router = resolveRouterZone(probabilityPct);
  const picked = pickPrimaryRule(matchedPhrases, input, checkoutAudit);

  const primaryRuleId = probabilityPct < 20 && matchedPhrases.length === 0 ? 'CCPA_00' : picked.primary;
  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;

  return {
    mode: 'full',
    probability: probabilityPct / 100,
    probabilityPct,
    logit,
    intercept: weights.intercept,
    latencyMs: Number(Math.max(0.1, elapsed).toFixed(2)),
    routerZone: router.zone,
    routerLabel: router.label,
    llmCostLabel: router.costLabel,
    primaryRuleId,
    primaryRuleName: CCPA_RULE_NAMES[primaryRuleId],
    secondaryRuleIds: picked.secondary.filter((id) => id !== primaryRuleId),
    shapContributions: shap,
    checkoutAudit,
    matchedPhrases,
    modelVersion: weights.version,
  };
}

export function scoreQuickUiCopy(
  text: string,
  weights: DarkShieldModelWeights = DEFAULT_MODEL_WEIGHTS
): ScorerResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const w = weights.features;
  const trimmed = text.trim();
  const matchedPhrases = extractMatchedPhrases(trimmed);
  const ruleIds = new Set(matchedPhrases.map((h) => h.ruleId));
  const honestMatches = trimmed.match(HONEST_DISCLOSURE_REGEX) ?? [];

  const terms: Array<{
    feature: string;
    pillar: ShapContribution['pillar'];
    rawValue: string;
    logitContribution: number;
  }> = [
    {
      feature: 'False urgency phrasing',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_01') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_01') ? w.falseUrgencyCopy * 1.15 : 0,
    },
    {
      feature: 'Basket sneaking wording',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_02') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_02') ? w.preTickedAddon * 1.2 : 0,
    },
    {
      feature: 'Confirm shaming opt-out',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_03') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_03') ? w.confirmShaming * 1.15 : 0,
    },
    {
      feature: 'Counterfeit / bait cue',
      pillar: 'Brand & Spec',
      rawValue: ruleIds.has('CCPA_04') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_04') ? w.brandMismatchOrDupe * 0.9 : 0,
    },
    {
      feature: 'Drip pricing disclosure',
      pillar: 'Pricing & MRP',
      rawValue: ruleIds.has('CCPA_08') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_08') ? w.hiddenFeeRatio * 1.05 : 0,
    },
    {
      feature: 'Disguised ad / hype cue',
      pillar: 'NLP Text',
      rawValue: ruleIds.has('CCPA_09') ? 'Matched' : 'None',
      logitContribution: ruleIds.has('CCPA_09') ? w.disguisedAdCue * 1.1 : 0,
    },
    {
      feature: 'Forced / trick / nagging copy',
      pillar: 'NLP Text',
      rawValue:
        ruleIds.has('CCPA_05') || ruleIds.has('CCPA_07') || ruleIds.has('CCPA_10') || ruleIds.has('CCPA_11')
          ? 'Matched'
          : 'None',
      logitContribution:
        ruleIds.has('CCPA_05') || ruleIds.has('CCPA_07') || ruleIds.has('CCPA_10') || ruleIds.has('CCPA_11')
          ? w.trickOrForcedCopy * 1.15
          : 0,
    },
    {
      feature: 'Subscription / malware cue',
      pillar: 'NLP Text',
      rawValue:
        ruleIds.has('CCPA_06') || ruleIds.has('CCPA_12') || ruleIds.has('CCPA_13') ? 'Matched' : 'None',
      logitContribution:
        ruleIds.has('CCPA_06') || ruleIds.has('CCPA_12') || ruleIds.has('CCPA_13')
          ? w.subscriptionOrMalware * 1.1
          : 0,
    },
    {
      feature: 'Transparent tax / sale wording',
      pillar: 'NLP Text',
      rawValue: honestMatches.length > 0 ? `${honestMatches.length} honest cue(s)` : 'None',
      logitContribution: honestMatches.length > 0 ? w.honestFestiveDisclosure : -0.25,
    },
  ];

  // Adjust baseline slightly lower when copy is empty or neutral
  const copyIntercept = matchedPhrases.length === 0 ? -1.9 : -0.75;
  const { logit, probabilityPct, shap } = buildLinearShap(copyIntercept, terms);
  const router = resolveRouterZone(probabilityPct);
  const picked = pickPrimaryRule(matchedPhrases);
  const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;

  return {
    mode: 'copy',
    probability: probabilityPct / 100,
    probabilityPct,
    logit,
    intercept: copyIntercept,
    latencyMs: Number(Math.max(0.1, elapsed).toFixed(2)),
    routerZone: router.zone,
    routerLabel: router.label,
    llmCostLabel: router.costLabel,
    primaryRuleId: picked.primary,
    primaryRuleName: CCPA_RULE_NAMES[picked.primary],
    secondaryRuleIds: picked.secondary,
    shapContributions: shap,
    checkoutAudit: null,
    matchedPhrases,
    modelVersion: weights.version,
  };
}

export interface SneakerPreset {
  id: string;
  label: string;
  subtitle: string;
  expectedBand: 'High Risk' | 'Fast Clear' | 'Borderline';
  input: SneakerListingInput;
}

export const TAB2_PRESETS: SneakerPreset[] = [
  {
    id: 'fake-n1ke',
    label: 'Fake N1KE 1st Copy',
    subtitle: '94% Fake MRP · ₹149 Fee · ₹99 Care Kit',
    expectedBand: 'High Risk',
    input: {
      id: 'FLK-SNK-901',
      title: 'N1KE Air Retro High 1st Copy 7A Master Quality Sneakers',
      claimedBrand: 'N1KE (Nike)',
      specBrand: 'Generic Local',
      listedMrpInr: 18999,
      sellingPriceInr: 1140,
      fairMrpInr: 1499,
      hiddenCheckoutFeeInr: 149,
      preTickedAddonInr: 99,
      sellerAccountAgeDays: 14,
      sellerReturnRatePct: 41,
      returnPolicy: 'No Returns',
      verifiedPurchaseReviewPct: 24,
      counterfeitComplaintPct: 44,
      uiCopy:
        'Hurry! Only 1 left in stock — offer ends in 04:59! Hidden ₹149 secured handling fee added at final step. ₹99 Care Kit pre-ticked unless you uncheck.',
      officialBrandWarranty: false,
      sellerGstinVerified: false,
      hasCountdownTimer: true,
      timerResetsOnRefresh: true,
    },
  },
  {
    id: 'honest-puma-diwali',
    label: 'Honest Puma Diwali Sale',
    subtitle: '40% off till Oct 31 · Verified seller',
    expectedBand: 'Fast Clear',
    input: {
      id: 'FLK-SNK-402',
      title: 'PUMA Smashic Unisex Casual Sneakers (White / Slate)',
      claimedBrand: 'PUMA',
      specBrand: 'PUMA',
      listedMrpInr: 4499,
      sellingPriceInr: 2699,
      fairMrpInr: 4499,
      hiddenCheckoutFeeInr: 0,
      preTickedAddonInr: 0,
      sellerAccountAgeDays: 1840,
      sellerReturnRatePct: 7,
      returnPolicy: '10-Day Refund',
      verifiedPurchaseReviewPct: 92,
      counterfeitComplaintPct: 1,
      uiCopy:
        'Diwali Sale: 40% off till Oct 31. MRP incl. all taxes. Official brand warranty from verified seller with easy 10-day return policy and zero hidden fees.',
      officialBrandWarranty: true,
      sellerGstinVerified: true,
      hasCountdownTimer: false,
      timerResetsOnRefresh: false,
    },
  },
  {
    id: 'confirm-shaming-borderline',
    label: 'Confirm Shaming Pop-up',
    subtitle: 'Guilt opt-out copy · ₹99 Drip Fee',
    expectedBand: 'Borderline',
    input: {
      id: 'FLK-SNK-618',
      title: 'Campus Urban Court Men Sneakers (Ivory)',
      claimedBrand: 'Campus',
      specBrand: 'Campus',
      listedMrpInr: 2499,
      sellingPriceInr: 1499,
      fairMrpInr: 2199,
      hiddenCheckoutFeeInr: 99,
      preTickedAddonInr: 0,
      sellerAccountAgeDays: 290,
      sellerReturnRatePct: 14,
      returnPolicy: '7-Day Refund',
      verifiedPurchaseReviewPct: 74,
      counterfeitComplaintPct: 6,
      uiCopy:
        'No thanks, I prefer ruining my sneakers without sole guard. Note: ₹99 platform packaging fee applies at final payment step.',
      officialBrandWarranty: true,
      sellerGstinVerified: true,
      hasCountdownTimer: false,
      timerResetsOnRefresh: false,
    },
  },
  {
    id: 'review-ring',
    label: 'Review Manipulation Ring',
    subtitle: '38% counterfeit cues · Disguised ad',
    expectedBand: 'High Risk',
    input: {
      id: 'FLK-SNK-774',
      title: 'StreetFlex Retro Low Chunky Sneakers (White)',
      claimedBrand: 'StreetFlex',
      specBrand: 'StreetFlex',
      listedMrpInr: 6999,
      sellingPriceInr: 1299,
      fairMrpInr: 2299,
      hiddenCheckoutFeeInr: 49,
      preTickedAddonInr: 0,
      sellerAccountAgeDays: 38,
      sellerReturnRatePct: 29,
      returnPolicy: 'Exchange Only',
      verifiedPurchaseReviewPct: 21,
      counterfeitComplaintPct: 38,
      uiCopy:
        "Editor's Choice sponsored lookalike — mind-blowing quality must buy 10/10! Selling fast, 34 users viewing right now.",
      officialBrandWarranty: false,
      sellerGstinVerified: false,
      hasCountdownTimer: true,
      timerResetsOnRefresh: false,
    },
  },
];
