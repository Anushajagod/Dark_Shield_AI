import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  RotateCcw,
  Send,
  Sparkles,
  FileText,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ReturnPolicyOption,
  ScorerResult,
  SneakerListingInput,
  TAB2_PRESETS,
  scoreQuickUiCopy,
  scoreSneakerListing,
} from '../lib/scorer';
import {
  AdjudicationResult,
  runDeterministicAdjudicator,
} from '../lib/adjudicatorFallback';
import { ListingScanInput } from '../types/darkshield';

interface LiveTrustScannerProps {
  activeThreshold: number;
  onChangeThreshold: (t: number) => void;
  onSendToQueue: (input: ListingScanInput) => void;
  externalListing?: SneakerListingInput | null;
  externalLoadSeq?: number;
}

const RETURN_POLICY_OPTIONS: ReturnPolicyOption[] = [
  '10-Day Refund',
  '7-Day Refund',
  'Exchange Only',
  'No Returns',
];

const QUICK_COPY_EXAMPLES = [
  {
    label: 'Confirm Shaming',
    text: 'No thanks, I prefer ruining my sneakers and paying full MRP later.',
  },
  {
    label: 'False Urgency',
    text: 'Hurry! Only 1 left in stock — offer ends in 04:59! 28 shoppers viewing right now.',
  },
  {
    label: 'Honest Festive Copy',
    text: 'Diwali Sale: 40% off till Oct 31. MRP incl. all taxes. Easy 10-day return and zero hidden fees.',
  },
];

function ruleBadgeStyle(ruleId: string): string {
  if (ruleId === 'CCPA_00') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300';
  }
  if (ruleId === 'CCPA_04' || ruleId === 'CCPA_08' || ruleId === 'CCPA_02' || ruleId === 'CCPA_13') {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300';
  }
  return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300';
}

function verdictStyle(verdict: AdjudicationResult['verdict']): string {
  if (verdict === 'LIKELY_COMPLIANT') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300';
  }
  if (verdict === 'LIKELY_VIOLATION') {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300';
  }
  return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300';
}

export const LiveTrustScanner: React.FC<LiveTrustScannerProps> = ({
  onSendToQueue,
  externalListing,
  externalLoadSeq,
}) => {
  const [mode, setMode] = useState<'full' | 'copy'>('full');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(TAB2_PRESETS[0].id);
  const [listing, setListing] = useState<SneakerListingInput>({ ...TAB2_PRESETS[0].input });
  const [quickCopy, setQuickCopy] = useState<string>(QUICK_COPY_EXAMPLES[0].text);
  const [justQueued, setJustQueued] = useState(false);

  const [adjudicating, setAdjudicating] = useState(false);
  const [adjudication, setAdjudication] = useState<AdjudicationResult | null>(null);

  React.useEffect(() => {
    if (externalListing && externalLoadSeq && externalLoadSeq > 0) {
      setMode('full');
      setSelectedPresetId('queue-handoff');
      setListing({ ...externalListing });
      setJustQueued(false);
      setAdjudication(null);
    }
  }, [externalListing, externalLoadSeq]);

  const result: ScorerResult = useMemo(() => {
    if (mode === 'copy') return scoreQuickUiCopy(quickCopy);
    return scoreSneakerListing(listing);
  }, [mode, listing, quickCopy]);

  const maxAbsLogit = useMemo(() => {
    const vals = result.shapContributions.map((c) => Math.abs(c.logitContribution));
    return Math.max(0.8, ...vals);
  }, [result.shapContributions]);

  const handleLoadPreset = (presetId: string) => {
    const found = TAB2_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setMode('full');
    setSelectedPresetId(presetId);
    setListing({ ...found.input });
    setJustQueued(false);
    setAdjudication(null);
  };

  const updateField = <K extends keyof SneakerListingInput>(
    key: K,
    value: SneakerListingInput[K]
  ) => {
    setSelectedPresetId('custom');
    setListing((prev) => ({ ...prev, [key]: value }));
    setJustQueued(false);
    setAdjudication(null);
  };

  const handleRunAdjudicator = async () => {
    setAdjudicating(true);
    const payload = {
      mode,
      title: mode === 'full' ? listing.title : undefined,
      uiCopy: mode === 'full' ? listing.uiCopy : quickCopy,
      scorerResult: {
        probabilityPct: result.probabilityPct,
        routerZone: result.routerZone,
        primaryRuleId: result.primaryRuleId,
        primaryRuleName: result.primaryRuleName,
        secondaryRuleIds: result.secondaryRuleIds,
        shapContributions: result.shapContributions,
        checkoutAudit: result.checkoutAudit,
        matchedPhrases: result.matchedPhrases,
      },
    };

    try {
      const response = await fetch('/api/adjudicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.status === 429) {
        setAdjudication(runDeterministicAdjudicator(payload, 'rate_limited'));
        return;
      }

      if (!response.ok) {
        setAdjudication(runDeterministicAdjudicator(payload, 'upstream_error'));
        return;
      }

      const data = (await response.json()) as AdjudicationResult;
      if (data && data.verdict && data.ccpa_category_id) {
        setAdjudication(data);
      } else {
        setAdjudication(runDeterministicAdjudicator(payload, 'upstream_error'));
      }
    } catch {
      setAdjudication(runDeterministicAdjudicator(payload, 'no_api_key'));
    } finally {
      setAdjudicating(false);
    }
  };

  const handleQueueListing = () => {
    const queueInput: ListingScanInput = {
      id: listing.id?.trim() || `FLK-SNK-${Math.floor(100 + Math.random() * 899)}`,
      title: mode === 'copy' ? `Quick UI Copy Audit: ${quickCopy.slice(0, 48)}` : listing.title,
      claimedBrand: mode === 'copy' ? 'N/A (Copy Only)' : listing.claimedBrand,
      specBrand: mode === 'copy' ? 'N/A (Copy Only)' : listing.specBrand,
      titleMaterial: 'Sneaker Upper',
      specMaterial: 'Sneaker Upper',
      mrpInr: mode === 'copy' ? 0 : listing.listedMrpInr,
      sellingPriceInr: mode === 'copy' ? 0 : listing.sellingPriceInr,
      categoryMedianInr: mode === 'copy' ? 1 : listing.fairMrpInr,
      isFestiveSaleWindow: /diwali|festive/i.test(mode === 'copy' ? quickCopy : listing.uiCopy),
      sellerName: listing.officialBrandWarranty ? 'Verified Brand Seller' : 'Third-Party Seller',
      sellerAgeDays: listing.sellerAccountAgeDays,
      sellerRating: listing.verifiedPurchaseReviewPct >= 75 ? 4.4 : 3.2,
      returnRatePct: listing.sellerReturnRatePct,
      promoCopy: mode === 'copy' ? quickCopy : listing.uiCopy,
      checkoutCopy:
        mode === 'copy'
          ? ''
          : `${listing.hiddenCheckoutFeeInr > 0 ? `₹${listing.hiddenCheckoutFeeInr} hidden checkout fee. ` : ''}${listing.preTickedAddonInr > 0 ? `₹${listing.preTickedAddonInr} pre-ticked add-on.` : ''}`.trim() ||
            'Standard transparent checkout.',
      convenienceFeeInr: mode === 'copy' ? 0 : listing.hiddenCheckoutFeeInr,
      hasPrecheckedAddon: mode === 'copy' ? false : listing.preTickedAddonInr > 0,
      requiresForcedLoginForPrice: /login\s+required|app\s+install/i.test(
        mode === 'copy' ? quickCopy : listing.uiCopy
      ),
      totalReviews: 120,
      fiveStarBurst48hPct: Math.max(0, 100 - listing.verifiedPurchaseReviewPct),
      unverifiedBuyerPct: Math.max(0, 100 - listing.verifiedPurchaseReviewPct),
      duplicatePhraseCount: listing.counterfeitComplaintPct >= 25 ? 10 : 1,
    };
    onSendToQueue(queueInput);
    setJustQueued(true);
  };

  const markerLeftPct = Math.min(98, Math.max(2, result.probabilityPct));

  return (
    <div className="space-y-6">
      {/* Header + Mode Toggle */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Deterministic Multi-Pillar Logistic Scorer · Exact Linear-SHAP · $0 Safe Tier 3 Adjudicator
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Live Trust Scanner
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Scanner input mode"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'full'}
            onClick={() => {
              setMode('full');
              setAdjudication(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              mode === 'full'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Full 4-Pillar Sneaker Listing</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'copy'}
            onClick={() => {
              setMode('copy');
              setAdjudication(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              mode === 'copy'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick UI Copy Check</span>
          </button>
        </div>
      </div>

      {/* 4 One-Click Realistic Flipkart Sneaker Presets */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {TAB2_PRESETS.map((preset) => {
          const isActive = mode === 'full' && selectedPresetId === preset.id;
          const accentClass =
            preset.expectedBand === 'High Risk'
              ? 'text-rose-700 dark:text-rose-400'
              : preset.expectedBand === 'Fast Clear'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400';
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset.id)}
              className={`rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isActive
                  ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate dark:text-slate-100">
                  {preset.label}
                </span>
                <span className={`font-mono text-[11px] font-semibold shrink-0 ${accentClass}`}>
                  {preset.expectedBand}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 truncate dark:text-slate-400">
                {preset.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Form Inputs */}
        <div className="lg:col-span-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          {mode === 'copy' ? (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Quick UI Copy Dark-Pattern Check
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Paste any Indian e-commerce banner, pop-up button label, or checkout notice to score phrasing directly.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_COPY_EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setQuickCopy(ex.text);
                      setAdjudication(null);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="quick-ui-copy" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Banner, Pop-up Button, or Checkout Text
                </label>
                <textarea
                  id="quick-ui-copy"
                  rows={6}
                  value={quickCopy}
                  onChange={(e) => {
                    setQuickCopy(e.target.value);
                    setAdjudication(null);
                  }}
                  placeholder='Example: "No thanks, I prefer ruining my sneakers"'
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </div>

              {result.matchedPhrases.length > 0 ? (
                <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Matched Dark-Pattern Phrases ({result.matchedPhrases.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.matchedPhrases.map((m, i) => (
                      <span
                        key={`${m.ruleId}-${i}`}
                        className="inline-flex items-center gap-1.5 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <span className="font-mono font-semibold">{m.ruleId}</span>
                        <span>&ldquo;{m.phrase}&rdquo;</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  No coercive dark-pattern phrasing detected in this text snippet.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Full 4-Pillar Sneaker Listing
                </h2>
                <button
                  type="button"
                  onClick={() => handleLoadPreset(TAB2_PRESETS[1].id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Honest Control</span>
                </button>
              </div>

              {/* Title & Brand */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="t2-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Listing Title
                  </label>
                  <input
                    id="t2-title"
                    type="text"
                    value={listing.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="t2-claimed" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Claimed Brand
                  </label>
                  <input
                    id="t2-claimed"
                    type="text"
                    value={listing.claimedBrand}
                    onChange={(e) => updateField('claimedBrand', e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="t2-spec" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Spec Brand
                  </label>
                  <input
                    id="t2-spec"
                    type="text"
                    value={listing.specBrand}
                    onChange={(e) => updateField('specBrand', e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Pricing & Checkout */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 mb-3 dark:text-slate-100">
                  Pricing &amp; Checkout Charges (₹)
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="t2-mrp" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Listed MRP (₹)
                    </label>
                    <input
                      id="t2-mrp"
                      type="number"
                      min={1}
                      value={listing.listedMrpInr}
                      onChange={(e) => updateField('listedMrpInr', Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-price" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Selling Price (₹)
                    </label>
                    <input
                      id="t2-price"
                      type="number"
                      min={1}
                      value={listing.sellingPriceInr}
                      onChange={(e) => updateField('sellingPriceInr', Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-fair-mrp" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Fair Ref MRP (₹)
                    </label>
                    <input
                      id="t2-fair-mrp"
                      type="number"
                      min={1}
                      value={listing.fairMrpInr}
                      onChange={(e) => updateField('fairMrpInr', Math.max(1, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-fee" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Hidden Fee (₹)
                    </label>
                    <input
                      id="t2-fee"
                      type="number"
                      min={0}
                      value={listing.hiddenCheckoutFeeInr}
                      onChange={(e) => updateField('hiddenCheckoutFeeInr', Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-addon" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Pre-ticked Add-on (₹)
                    </label>
                    <input
                      id="t2-addon"
                      type="number"
                      min={0}
                      value={listing.preTickedAddonInr}
                      onChange={(e) => updateField('preTickedAddonInr', Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-return-policy" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Return Policy
                    </label>
                    <select
                      id="t2-return-policy"
                      value={listing.returnPolicy}
                      onChange={(e) => updateField('returnPolicy', e.target.value as ReturnPolicyOption)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {RETURN_POLICY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Seller & Reviews */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 mb-3 dark:text-slate-100">
                  Seller &amp; Review Signals
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label htmlFor="t2-age" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Account Age (d)
                    </label>
                    <input
                      id="t2-age"
                      type="number"
                      min={1}
                      value={listing.sellerAccountAgeDays}
                      onChange={(e) => updateField('sellerAccountAgeDays', Math.max(1, Number(e.target.value)))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-return-rate" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Return Rate (%)
                    </label>
                    <input
                      id="t2-return-rate"
                      type="number"
                      min={0}
                      max={100}
                      value={listing.sellerReturnRatePct}
                      onChange={(e) => updateField('sellerReturnRatePct', Math.min(100, Math.max(0, Number(e.target.value))))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-verified" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Verified Buy (%)
                    </label>
                    <input
                      id="t2-verified"
                      type="number"
                      min={0}
                      max={100}
                      value={listing.verifiedPurchaseReviewPct}
                      onChange={(e) => updateField('verifiedPurchaseReviewPct', Math.min(100, Math.max(0, Number(e.target.value))))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="t2-fake-cues" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Counterfeit (%)
                    </label>
                    <input
                      id="t2-fake-cues"
                      type="number"
                      min={0}
                      max={100}
                      value={listing.counterfeitComplaintPct}
                      onChange={(e) => updateField('counterfeitComplaintPct', Math.min(100, Math.max(0, Number(e.target.value))))}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 border-t border-slate-100 pt-4 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={listing.officialBrandWarranty}
                    onChange={(e) => updateField('officialBrandWarranty', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>Official Brand Warranty</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={listing.sellerGstinVerified}
                    onChange={(e) => updateField('sellerGstinVerified', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>Seller GSTIN Verified</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={listing.hasCountdownTimer}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSelectedPresetId('custom');
                      setListing((prev) => ({
                        ...prev,
                        hasCountdownTimer: checked,
                        timerResetsOnRefresh: checked ? prev.timerResetsOnRefresh : false,
                      }));
                      setAdjudication(null);
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>Countdown Timer</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={listing.timerResetsOnRefresh}
                    disabled={!listing.hasCountdownTimer}
                    onChange={(e) => updateField('timerResetsOnRefresh', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700 disabled:opacity-40"
                  />
                  <span>Timer Resets on Refresh</span>
                </label>
              </div>

              {/* UI Copy */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <label htmlFor="t2-copy" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Checkout / Product UI Copy
                </label>
                <textarea
                  id="t2-copy"
                  rows={3}
                  value={listing.uiCopy}
                  onChange={(e) => updateField('uiCopy', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right: Calibrated Output, Router Bar, Checkout Audit, SHAP Waterfall, Tier 3 Adjudicator */}
        <div className="lg:col-span-6 space-y-5">
          {/* Probability + Rule Badge + 3-Zone Hybrid Router */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Calibrated Risk Probability ·{' '}
                  <span className="font-mono tabular-nums">{result.latencyMs} ms</span>
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                    {result.probabilityPct.toFixed(1)}%
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    logit {result.logit >= 0 ? `+${result.logit.toFixed(2)}` : result.logit.toFixed(2)}
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold ${ruleBadgeStyle(
                  result.primaryRuleId
                )}`}
              >
                <span className="font-mono">{result.primaryRuleId}</span>
                <span>{result.primaryRuleName}</span>
              </span>
            </div>

            {result.secondaryRuleIds.length > 0 && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Secondary signals:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {result.secondaryRuleIds.join(', ')}
                </span>
              </p>
            )}

            {/* 3-Zone Hybrid Confidence Router Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Hybrid Confidence Router
                </span>
                <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                  {result.routerLabel} · {result.llmCostLabel}
                </span>
              </div>

              <div className="relative h-6 w-full overflow-hidden rounded-md flex text-[10px] font-mono font-semibold text-white">
                <div
                  className="flex items-center justify-center bg-emerald-600/90 dark:bg-emerald-700"
                  style={{ width: '25%' }}
                >
                  &lt;25%
                </div>
                <div
                  className="flex items-center justify-center bg-amber-500/90 dark:bg-amber-600"
                  style={{ width: '53%' }}
                >
                  25%–78% Borderline
                </div>
                <div
                  className="flex items-center justify-center bg-rose-600/90 dark:bg-rose-700"
                  style={{ width: '22%' }}
                >
                  ≥78%
                </div>
                {/* Live Marker */}
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-1 -translate-x-1/2 bg-slate-950 ring-2 ring-white dark:bg-white dark:ring-slate-950"
                  style={{ left: `${markerLeftPct}%` }}
                  role="img"
                  aria-label={`Current risk probability marker at ${result.probabilityPct.toFixed(1)}%`}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Fast Clear ($0 LLM)</span>
                <span>Escalate to Tier 3 AI</span>
                <span>Auto-Flag ($0 LLM)</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleRunAdjudicator}
                disabled={adjudicating}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {adjudicating ? 'Running Tier 3 Adjudicator…' : 'Run Tier 3 CCPA Adjudicator'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleQueueListing}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {justQueued ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>Queued</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send to Queue</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tier 3 Adjudicator Result Card */}
          {adjudication && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Tier 3 CCPA Adjudicator Output
                  </h3>
                </div>
                {adjudication.source === 'rubric-fallback' ? (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Built-in CCPA-13 Rubric · $0 Mode
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300">
                    Tier 3 AI · gemini-helium
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${verdictStyle(adjudication.verdict)}`}>
                  {adjudication.verdict.replace('_', ' ')}
                </span>
                <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${ruleBadgeStyle(adjudication.ccpa_category_id)}`}>
                  <span className="font-mono mr-1">{adjudication.ccpa_category_id}</span>
                  {adjudication.ccpa_category_name}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {adjudication.rationale}
              </p>

              <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950/60">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Recommended Human Action
                </p>
                <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  {adjudication.recommended_human_action}
                </p>
              </div>
            </div>
          )}

          {/* Checkout Price Audit (Full Mode Only) */}
          {result.checkoutAudit && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Exact Checkout Price Audit
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  MRP {result.checkoutAudit.mrpInflationRatio.toFixed(2)}× fair ref
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-slate-50 px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-900 dark:bg-slate-950/60 dark:text-slate-100">
                <span>₹{result.checkoutAudit.sellingPriceInr.toLocaleString('en-IN')}</span>
                <span className="text-slate-400">+</span>
                <span className={result.checkoutAudit.hiddenCheckoutFeeInr > 0 ? 'text-rose-700 font-semibold dark:text-rose-400' : 'text-slate-500'}>
                  ₹{result.checkoutAudit.hiddenCheckoutFeeInr.toLocaleString('en-IN')} fee
                </span>
                <span className="text-slate-400">+</span>
                <span className={result.checkoutAudit.preTickedAddonInr > 0 ? 'text-rose-700 font-semibold dark:text-rose-400' : 'text-slate-500'}>
                  ₹{result.checkoutAudit.preTickedAddonInr.toLocaleString('en-IN')} add-on
                </span>
                <span className="text-slate-400">=</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  ₹{result.checkoutAudit.finalPayableInr.toLocaleString('en-IN')} payable
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Advertised % off</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {result.checkoutAudit.advertisedDiscountPct.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Effective % off</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    {result.checkoutAudit.effectiveDiscountPct.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">vs Fair Ref MRP</p>
                  <p className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${result.checkoutAudit.effectiveDiscountVsFairPct < 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {result.checkoutAudit.effectiveDiscountVsFairPct.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Additive Linear-SHAP Horizontal Waterfall Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Linear-SHAP Feature Contributions (Exact Additive Log-Odds)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Intercept{' '}
                  <span className="font-mono tabular-nums">{result.intercept.toFixed(2)}</span> + sum(features) ={' '}
                  <span className="font-mono font-semibold tabular-nums">{result.logit.toFixed(2)}</span> →{' '}
                  <span className="font-mono font-semibold tabular-nums">{result.probabilityPct.toFixed(1)}%</span>
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600 dark:bg-rose-500" aria-hidden="true" />
                  Risk (+)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" aria-hidden="true" />
                  Legitimate (−)
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {result.shapContributions.map((item) => {
                const widthPct = Math.min(100, (Math.abs(item.logitContribution) / maxAbsLogit) * 100);
                const isRisk = item.direction === 'risk';
                return (
                  <div key={item.feature} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <div className="col-span-5 min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {item.feature}
                      </p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {item.rawValue}
                      </p>
                    </div>

                    {/* Diverging Center-Zero Horizontal Bar */}
                    <div className="col-span-5 grid grid-cols-2 items-center h-4">
                      <div className="flex justify-end pr-0.5 border-r border-slate-300 h-full items-center dark:border-slate-700">
                        {!isRisk && (
                          <div
                            className="h-3 rounded-l-xs bg-emerald-600 dark:bg-emerald-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        )}
                      </div>
                      <div className="flex justify-start pl-0.5 h-full items-center">
                        {isRisk && (
                          <div
                            className="h-3 rounded-r-xs bg-rose-600 dark:bg-rose-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        )}
                      </div>
                    </div>

                    <div
                      className={`col-span-2 text-right font-mono text-[11px] font-semibold tabular-nums ${
                        isRisk
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isRisk ? '+' : ''}
                      {item.logitContribution.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
