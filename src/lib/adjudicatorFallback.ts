import { CCPA_RULE_NAMES, CcpaRuleId, ScorerResult } from './scorer.ts';

export type AdjudicationVerdict =
  | 'LIKELY_COMPLIANT'
  | 'BORDERLINE_REVIEW'
  | 'LIKELY_VIOLATION';

export interface AdjudicationResult {
  verdict: AdjudicationVerdict;
  ccpa_category_id: CcpaRuleId;
  ccpa_category_name: string;
  rationale: string;
  recommended_human_action: string;
  source: 'gemini-helium' | 'rubric-fallback';
  fallback_reason?: 'no_api_key' | 'rate_limited' | 'upstream_error';
}

export interface AdjudicateRequestPayload {
  mode: 'full' | 'copy';
  title?: string;
  uiCopy: string;
  scorerResult: Pick<
    ScorerResult,
    | 'probabilityPct'
    | 'routerZone'
    | 'primaryRuleId'
    | 'primaryRuleName'
    | 'secondaryRuleIds'
    | 'shapContributions'
    | 'checkoutAudit'
    | 'matchedPhrases'
  >;
}

const RULE_GUIDANCE: Record<CcpaRuleId, string> = {
  CCPA_00:
    'Log listing as cleared under current audit snapshot; no seller friction or follow-up notice required.',
  CCPA_01:
    'Capture timestamped snapshots 10 minutes apart to verify whether countdown/stock urgency resets, then ask seller to remove unsubstantiated scarcity copy.',
  CCPA_02:
    'Request removal of pre-selected cart add-ons and require explicit opt-in consent before any accessory or warranty charge.',
  CCPA_03:
    'Assign seller/catalog ops a copy-edit ticket to replace guilt-inducing decline buttons with neutral language (e.g., "No thanks, skip add-on").',
  CCPA_04:
    'Hold payout/visibility pending human brand-authorization invoice check and material spec verification; never auto-ban without analyst confirmation.',
  CCPA_05:
    'Require removal of mandatory login/app gates blocking headline price, size chart, or statutory warranty details.',
  CCPA_06:
    'Audit cancellation path parity so recurring memberships are opt-in and cancellable in equal steps.',
  CCPA_07:
    'Reduce repetitive prompt frequency and add a persistent dismissal option.',
  CCPA_08:
    'Instruct seller/platform ops to fold mandatory packaging/handling charges into the headline price or display total payable upfront.',
  CCPA_09:
    'Route reviews to Trust & Safety integrity review to audit unverified burst clusters and add clear "Sponsored" labeling where paid.',
  CCPA_10:
    'Balance visual contrast and placement between primary purchase CTAs and consumer opt-out links.',
  CCPA_11:
    'Rewrite double-negative consent text into plain, affirmative opt-in wording.',
  CCPA_12:
    'Require explicit pre-billing reminders and affirmative renewal consent before converting any trial.',
  CCPA_13:
    'Escalate to security & trust desk immediately to inspect external links/inserts before restoring visibility.',
};

export function runDeterministicAdjudicator(
  payload: AdjudicateRequestPayload,
  fallbackReason: AdjudicationResult['fallback_reason'] = 'no_api_key'
): AdjudicationResult {
  const { scorerResult } = payload;
  const ruleId: CcpaRuleId =
    scorerResult.primaryRuleId in CCPA_RULE_NAMES ? scorerResult.primaryRuleId : 'CCPA_00';
  const ruleName = CCPA_RULE_NAMES[ruleId];

  const verdict: AdjudicationVerdict =
    scorerResult.probabilityPct >= 78
      ? 'LIKELY_VIOLATION'
      : scorerResult.probabilityPct >= 25
        ? 'BORDERLINE_REVIEW'
        : 'LIKELY_COMPLIANT';

  const topRisk = scorerResult.shapContributions
    .filter((c) => c.direction === 'risk')
    .slice(0, 3)
    .map((c) => `${c.feature} (${c.rawValue}, +${c.logitContribution.toFixed(2)} log-odds)`);

  const topSafe = scorerResult.shapContributions
    .filter((c) => c.direction === 'safe')
    .slice(0, 2)
    .map((c) => `${c.feature} (${c.rawValue}, ${c.logitContribution.toFixed(2)} log-odds)`);

  const priceLine = scorerResult.checkoutAudit
    ? ` Headline price ₹${scorerResult.checkoutAudit.sellingPriceInr.toLocaleString('en-IN')} rises to ₹${scorerResult.checkoutAudit.finalPayableInr.toLocaleString('en-IN')} payable (${scorerResult.checkoutAudit.advertisedDiscountPct}% advertised vs ${scorerResult.checkoutAudit.effectiveDiscountPct}% effective off).`
    : '';

  const rationaleParts: string[] = [
    `Built-in CCPA-13 Policy & SHAP Rubric evaluated calibrated risk at ${scorerResult.probabilityPct.toFixed(1)}% (${ruleId}: ${ruleName}).`,
  ];

  if (topRisk.length > 0) {
    rationaleParts.push(`Top risk drivers: ${topRisk.join('; ')}.`);
  }
  if (topSafe.length > 0) {
    rationaleParts.push(`Mitigating trust signals: ${topSafe.join('; ')}.`);
  }
  if (priceLine) {
    rationaleParts.push(priceLine.trim());
  }

  return {
    verdict,
    ccpa_category_id: ruleId,
    ccpa_category_name: ruleName,
    rationale: rationaleParts.join(' '),
    recommended_human_action: RULE_GUIDANCE[ruleId],
    source: 'rubric-fallback',
    fallback_reason: fallbackReason,
  };
}
