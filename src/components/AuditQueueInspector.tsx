import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  RotateCcw,
  Scale,
  Search,
} from 'lucide-react';
import {
  ALL_ARCHETYPES,
  ListingArchetype,
  RichAuditListing,
} from '../data/auditListingsData';
import { SneakerListingInput, scoreSneakerListing } from '../lib/scorer';
import { QueueDecision } from '../types/darkshield';

export interface StoredDecision {
  decision: QueueDecision;
  reviewerNote: string;
  reviewerName: string;
  decidedAt: string;
}

interface AuditQueueInspectorProps {
  listings: RichAuditListing[];
  decisions: Record<string, StoredDecision>;
  tHigh: number;
  tLow: number;
  onUpdateDecision: (
    queueId: string,
    decision: QueueDecision,
    note: string,
    reviewerName: string
  ) => void;
  onResetDecisions: () => void;
  onLoadIntoScanner: (input: SneakerListingInput) => void;
}

type RouteFilter = 'All' | 'auto-flag' | 'borderline' | 'fast-clear';

function routeForProb(
  probPct: number,
  tHigh: number,
  tLow: number
): Exclude<RouteFilter, 'All'> {
  if (probPct >= tHigh * 100) return 'auto-flag';
  if (probPct < tLow * 100) return 'fast-clear';
  return 'borderline';
}

function routeBadgeClass(route: Exclude<RouteFilter, 'All'>): string {
  if (route === 'auto-flag') {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300';
  }
  if (route === 'fast-clear') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300';
  }
  return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300';
}

function routeLabel(route: Exclude<RouteFilter, 'All'>): string {
  if (route === 'auto-flag') return 'Auto-Flag';
  if (route === 'fast-clear') return 'Fast Clear';
  return 'Borderline LLM';
}

function decisionPillClass(decision: QueueDecision): string {
  if (decision === 'Approved') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300';
  }
  if (decision === 'Remediate') {
    return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300';
  }
  if (decision === 'Escalated') {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300';
  }
  return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

export const AuditQueueInspector: React.FC<AuditQueueInspectorProps> = ({
  listings,
  decisions,
  tHigh,
  tLow,
  onUpdateDecision,
  onResetDecisions,
  onLoadIntoScanner,
}) => {
  const [routeFilter, setRouteFilter] = useState<RouteFilter>('All');
  const [archetypeFilter, setArchetypeFilter] = useState<'All' | ListingArchetype>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(listings[0]?.queueId ?? '');
  const [reviewerName, setReviewerName] = useState('Ananya Kulkarni');
  const [draftNote, setDraftNote] = useState('');

  const scoredListings = useMemo(
    () =>
      listings
        .map((listing) => {
          const score = scoreSneakerListing(listing.input);
          const route = routeForProb(score.probabilityPct, tHigh, tLow);
          return { listing, score, route };
        })
        .sort((a, b) => b.score.probabilityPct - a.score.probabilityPct),
    [listings, tHigh, tLow]
  );

  const routeCounts = useMemo(() => {
    const counts: Record<RouteFilter, number> = {
      All: scoredListings.length,
      'auto-flag': 0,
      borderline: 0,
      'fast-clear': 0,
    };
    for (const entry of scoredListings) counts[entry.route] += 1;
    return counts;
  }, [scoredListings]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scoredListings.filter(({ listing, score, route }) => {
      if (routeFilter !== 'All' && route !== routeFilter) return false;
      if (archetypeFilter !== 'All' && listing.archetype !== archetypeFilter) return false;
      if (!q) return true;
      return (
        listing.queueId.toLowerCase().includes(q) ||
        listing.listingId.toLowerCase().includes(q) ||
        listing.input.title.toLowerCase().includes(q) ||
        listing.sellerName.toLowerCase().includes(q) ||
        listing.archetype.toLowerCase().includes(q) ||
        score.primaryRuleId.toLowerCase().includes(q) ||
        score.primaryRuleName.toLowerCase().includes(q)
      );
    });
  }, [scoredListings, routeFilter, archetypeFilter, searchQuery]);

  const activeEntry =
    filtered.find((e) => e.listing.queueId === selectedId) ?? filtered[0] ?? null;

  const activeDecision = activeEntry
    ? decisions[activeEntry.listing.queueId]
    : undefined;

  const maxAbsShap = useMemo(() => {
    if (!activeEntry) return 1;
    return Math.max(
      0.5,
      ...activeEntry.score.shapContributions.map((c) => Math.abs(c.logitContribution))
    );
  }, [activeEntry]);

  const handleSelect = (queueId: string) => {
    setSelectedId(queueId);
    setDraftNote(decisions[queueId]?.reviewerNote ?? '');
  };

  const handleDecision = (decision: QueueDecision) => {
    if (!activeEntry) return;
    const note =
      draftNote.trim() ||
      (decision === 'Approved'
        ? 'Manually verified pricing, seller GSTIN, and honest product specifications.'
        : decision === 'Remediate'
          ? 'Requested seller copy/MRP edit or checkout fee disclosure cleanup.'
          : 'Escalated to Brand Protection / Legal Desk for invoice review.');
    onUpdateDecision(
      activeEntry.listing.queueId,
      decision,
      note,
      reviewerName.trim() || 'Human Analyst'
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'QueueID',
      'ListingID',
      'Archetype',
      'Title',
      'Seller',
      'RiskPct',
      'Route',
      'PrimaryRule',
      'SellingPriceINR',
      'FinalPayableINR',
      'Decision',
      'Reviewer',
      'Note',
    ];
    const esc = (v: string | number) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const rows = scoredListings.map(({ listing, score, route }) => {
      const dec = decisions[listing.queueId];
      return [
        listing.queueId,
        listing.listingId,
        listing.archetype,
        listing.input.title,
        listing.sellerName,
        score.probabilityPct.toFixed(1),
        routeLabel(route),
        score.primaryRuleId,
        listing.input.sellingPriceInr,
        score.checkoutAudit?.finalPayableInr ?? listing.input.sellingPriceInr,
        dec?.decision ?? 'Pending',
        dec?.reviewerName ?? 'Unassigned',
        dec?.reviewerNote ?? '',
      ]
        .map(esc)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `darkshield-audit-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {listings.length} Test Listings Across All 7 Archetypes · Sorted Highest Risk First · Zero Automated Bans
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Audit Queue Inspector
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onResetDecisions}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Decisions</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'All', label: `All (${routeCounts.All})` },
              {
                id: 'auto-flag',
                label: `Auto-Flag ≥${Math.round(tHigh * 100)}% (${routeCounts['auto-flag']})`,
              },
              {
                id: 'borderline',
                label: `Borderline LLM ${Math.round(tLow * 100)}–${Math.round(tHigh * 100)}% (${routeCounts.borderline})`,
              },
              {
                id: 'fast-clear',
                label: `Fast Clear <${Math.round(tLow * 100)}% (${routeCounts['fast-clear']})`,
              },
            ] as Array<{ id: RouteFilter; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRouteFilter(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                routeFilter === opt.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Filter by archetype"
            value={archetypeFilter}
            onChange={(e) => setArchetypeFilter(e.target.value as 'All' | ListingArchetype)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">All 7 Archetypes</option>
            {ALL_ARCHETYPES.map((arch) => (
              <option key={arch} value={arch}>
                {arch}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, seller, CCPA rule..."
              aria-label="Search audit queue"
              className="h-9 w-full sm:w-60 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Main Master-Detail Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Searchable Queue Table */}
        <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="max-h-[780px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No listings match the selected route, archetype, or search query.
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2">Listing &amp; Archetype</th>
                    <th className="py-2.5 px-2 text-right w-16">Risk</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-24">Route</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map(({ listing, score, route }) => {
                    const isSelected = activeEntry?.listing.queueId === listing.queueId;
                    const dec = decisions[listing.queueId];
                    return (
                      <tr
                        key={listing.queueId}
                        onClick={() => handleSelect(listing.queueId)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/75 dark:bg-blue-950/45'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2 align-top">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            <span>{listing.listingId}</span>
                            <span>·</span>
                            <span>{score.primaryRuleId}</span>
                            {dec && dec.decision !== 'Pending' && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-blue-700 dark:text-blue-400">
                                  {dec.decision}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 font-medium text-slate-900 dark:text-slate-100">
                            {listing.input.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 truncate dark:text-slate-400">
                            {listing.archetype}
                          </p>
                        </td>
                        <td className="py-3 px-2 align-top text-right font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                          {score.probabilityPct.toFixed(0)}%
                        </td>
                        <td className="py-3 pl-2 pr-4 align-top text-right">
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${routeBadgeClass(
                              route
                            )}`}
                          >
                            {routeLabel(route)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right: Single-Listing Inspector */}
        <div className="lg:col-span-7">
          {!activeEntry ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Select a listing from the queue to inspect its full evidence dossier.
            </div>
          ) : (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              {/* Top Dossier Header */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {activeEntry.listing.listingId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntry.listing.archetype}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                      {activeEntry.score.primaryRuleId} ({activeEntry.score.primaryRuleName})
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {activeEntry.listing.input.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadIntoScanner(activeEntry.listing.input)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <span>Load into Live What-If Scanner</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Risk & Route Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60">
                  <p className="text-slate-500 dark:text-slate-400">Risk Probability</p>
                  <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {activeEntry.score.probabilityPct.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60">
                  <p className="text-slate-500 dark:text-slate-400">Hybrid Route</p>
                  <p className="mt-1">
                    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${routeBadgeClass(activeEntry.route)}`}>
                      {routeLabel(activeEntry.route)}
                    </span>
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60">
                  <p className="text-slate-500 dark:text-slate-400">Verified Reviews</p>
                  <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {activeEntry.listing.input.verifiedPurchaseReviewPct}%
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60">
                  <p className="text-slate-500 dark:text-slate-400">Counterfeit Cues</p>
                  <p className={`mt-0.5 font-mono text-xl font-bold tabular-nums ${activeEntry.listing.input.counterfeitComplaintPct >= 20 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>
                    {activeEntry.listing.input.counterfeitComplaintPct}%
                  </p>
                </div>
              </div>

              {/* Checkout Price Audit Math */}
              {activeEntry.score.checkoutAudit && (
                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2 dark:text-slate-100">
                    Checkout Price Audit Math
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                    <span>₹{activeEntry.score.checkoutAudit.sellingPriceInr.toLocaleString('en-IN')}</span>
                    <span className="text-slate-400">+</span>
                    <span className={activeEntry.score.checkoutAudit.hiddenCheckoutFeeInr > 0 ? 'font-semibold text-rose-700 dark:text-rose-400' : 'text-slate-500'}>
                      ₹{activeEntry.score.checkoutAudit.hiddenCheckoutFeeInr.toLocaleString('en-IN')} hidden fee
                    </span>
                    <span className="text-slate-400">+</span>
                    <span className={activeEntry.score.checkoutAudit.preTickedAddonInr > 0 ? 'font-semibold text-rose-700 dark:text-rose-400' : 'text-slate-500'}>
                      ₹{activeEntry.score.checkoutAudit.preTickedAddonInr.toLocaleString('en-IN')} add-on
                    </span>
                    <span className="text-slate-400">=</span>
                    <span className="font-bold">
                      ₹{activeEntry.score.checkoutAudit.finalPayableInr.toLocaleString('en-IN')} payable
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Advertised {activeEntry.score.checkoutAudit.advertisedDiscountPct.toFixed(1)}% off (listed MRP ₹
                    {activeEntry.score.checkoutAudit.listedMrpInr.toLocaleString('en-IN')}) · Effective{' '}
                    {activeEntry.score.checkoutAudit.effectiveDiscountPct.toFixed(1)}% off · Fair ref MRP ₹
                    {activeEntry.score.checkoutAudit.fairMrpInr.toLocaleString('en-IN')} (
                    {activeEntry.score.checkoutAudit.mrpInflationRatio.toFixed(2)}×)
                  </p>
                </div>
              )}

              {/* Title vs Spec Comparison + Seller Risk Profile */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4 text-xs dark:border-slate-800">
                  <h3 className="font-semibold text-slate-900 mb-2 dark:text-slate-100">
                    Title vs Spec Comparison
                  </h3>
                  <dl className="space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Claimed Brand</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">{activeEntry.listing.input.claimedBrand}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Spec Brand</dt>
                      <dd className={`font-medium ${activeEntry.listing.input.claimedBrand.toLowerCase() !== activeEntry.listing.input.specBrand.toLowerCase() ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {activeEntry.listing.input.specBrand}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Title Material</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">{activeEntry.listing.titleMaterial}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Spec Material</dt>
                      <dd className={`font-medium ${activeEntry.listing.titleMaterial !== activeEntry.listing.specMaterial ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {activeEntry.listing.specMaterial}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border border-slate-200 p-4 text-xs dark:border-slate-800">
                  <h3 className="font-semibold text-slate-900 mb-2 dark:text-slate-100">
                    Seller Risk Profile
                  </h3>
                  <dl className="space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Seller</dt>
                      <dd className="font-medium text-slate-900 truncate max-w-[170px] dark:text-slate-100">
                        {activeEntry.listing.sellerName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Account Age / Return</dt>
                      <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {activeEntry.listing.input.sellerAccountAgeDays}d · {activeEntry.listing.input.sellerReturnRatePct}%
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Return Policy</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {activeEntry.listing.input.returnPolicy}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">GSTIN / Warranty</dt>
                      <dd className="font-medium text-slate-900 dark:text-slate-100">
                        {activeEntry.listing.input.sellerGstinVerified ? 'Verified' : 'Unverified'} ·{' '}
                        {activeEntry.listing.input.officialBrandWarranty ? 'Official' : 'Missing'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* UI Copy Banner */}
              <div className="rounded-lg bg-slate-50 p-3.5 text-xs dark:bg-slate-950/60">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Captured UI / Checkout Copy Banner
                </p>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{activeEntry.listing.input.uiCopy}&rdquo;
                </p>
                {activeEntry.score.matchedPhrases.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeEntry.score.matchedPhrases.map((mp, idx) => (
                      <span
                        key={`${mp.ruleId}-${idx}`}
                        className="inline-flex items-center rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        {mp.ruleId}: {mp.phrase}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Exact SHAP Driver Bars */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-2.5 dark:text-slate-100">
                  Exact Linear-SHAP Driver Bars (Top 7 Features)
                </h3>
                <div className="space-y-2">
                  {activeEntry.score.shapContributions.slice(0, 7).map((item) => {
                    const widthPct = Math.min(100, (Math.abs(item.logitContribution) / maxAbsShap) * 100);
                    const isRisk = item.direction === 'risk';
                    return (
                      <div key={item.feature} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-5 truncate text-slate-700 dark:text-slate-300">
                          {item.feature}
                        </span>
                        <div className="col-span-5 grid grid-cols-2 items-center h-3.5">
                          <div className="flex justify-end pr-0.5 border-r border-slate-300 h-full items-center dark:border-slate-700">
                            {!isRisk && (
                              <div
                                className="h-2.5 rounded-l-xs bg-emerald-600 dark:bg-emerald-500"
                                style={{ width: `${widthPct}%` }}
                              />
                            )}
                          </div>
                          <div className="flex justify-start pl-0.5 h-full items-center">
                            {isRisk && (
                              <div
                                className="h-2.5 rounded-r-xs bg-rose-600 dark:bg-rose-500"
                                style={{ width: `${widthPct}%` }}
                              />
                            )}
                          </div>
                        </div>
                        <span
                          className={`col-span-2 text-right font-mono text-[11px] font-semibold tabular-nums ${
                            isRisk
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isRisk ? '+' : ''}
                          {item.logitContribution.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Plain-English Audit Rationale */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Plain-English Audit Rationale
                </p>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeEntry.listing.auditRationale}
                </p>
              </div>

              {/* 2 Sample Indian English / Hinglish Buyer Reviews */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-2 dark:text-slate-100">
                  Sample Buyer Reviews (Indian English / Hinglish)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeEntry.listing.sampleReviews.map((rev, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {rev.author}
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                          {rev.rating}★ · {rev.verified ? 'Verified' : 'Unverified'}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                        &ldquo;{rev.text}&rdquo;
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">{rev.date}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Human Reviewer Decision Controls */}
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Human Review Decision
                    </h3>
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold ${decisionPillClass(
                        activeDecision?.decision ?? 'Pending'
                      )}`}
                    >
                      {activeDecision?.decision ?? 'Pending'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="aq-reviewer" className="text-[11px] text-slate-500 dark:text-slate-400">
                      Reviewer:
                    </label>
                    <input
                      id="aq-reviewer"
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder={activeDecision?.reviewerNote || 'Optional rationale note before approving, requesting copy fix, or escalating...'}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleDecision('Approved')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Approve Honest</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Remediate')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Request Copy Fix</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Escalated')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                  >
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Escalate to Legal</span>
                  </button>
                </div>

                {activeDecision?.decidedAt && (
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Recorded by {activeDecision.reviewerName} on {activeDecision.decidedAt}: &ldquo;{activeDecision.reviewerNote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
