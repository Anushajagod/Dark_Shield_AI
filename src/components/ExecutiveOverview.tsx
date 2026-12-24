import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search, ArrowRight } from 'lucide-react';
import { BENCHMARK_COMPARISONS, CCPA_RULES, DATASET_SKEW_SUMMARY } from '../data/darkshieldData';
import { CcpaRule, SeverityLevel, TabId } from '../types/darkshield';

interface ExecutiveOverviewProps {
  onNavigateTab: (tab: TabId) => void;
}

const SEVERITY_OPTIONS: Array<'All' | SeverityLevel> = ['All', 'Critical', 'High', 'Medium'];
const COVERAGE_OPTIONS: Array<'All' | 'Covered' | 'Zero'> = ['All', 'Covered', 'Zero'];

function severityTextClass(severity: SeverityLevel): string {
  if (severity === 'Critical') {
    return 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/50 dark:border-rose-900';
  }
  if (severity === 'High') {
    return 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-900';
  }
  return 'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700';
}

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({ onNavigateTab }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [coverageFilter, setCoverageFilter] = useState<'All' | 'Covered' | 'Zero'>('All');
  const [expandedRule, setExpandedRule] = useState<string | null>('CCPA_01');
  const [hoveredBenchmark, setHoveredBenchmark] = useState<string | null>(null);

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CCPA_RULES.filter((rule) => {
      if (severityFilter !== 'All' && rule.severity !== severityFilter) return false;
      if (coverageFilter === 'Zero' && !rule.datasetCoverage.startsWith('Zero')) return false;
      if (coverageFilter === 'Covered' && rule.datasetCoverage.startsWith('Zero')) return false;
      if (!q) return true;
      return (
        rule.code.toLowerCase().includes(q) ||
        rule.name.toLowerCase().includes(q) ||
        rule.precedent.toLowerCase().includes(q) ||
        rule.sneakerExample.toLowerCase().includes(q) ||
        rule.statutoryDefinition.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, severityFilter, coverageFilter]);

  const toggleExpand = (code: string) => {
    setExpandedRule((prev) => (prev === code ? null : code));
  };

  const renderCoverageLabel = (rule: CcpaRule) => {
    if (rule.datasetCoverage.startsWith('Zero')) {
      return (
        <span className="font-mono text-xs font-medium text-rose-700 dark:text-rose-400">
          0 rows
        </span>
      );
    }
    if (rule.code === 'CCPA_01') {
      return (
        <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
          79.3% pos
        </span>
      );
    }
    return (
      <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
        Covered
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Intro & Quick Action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            India CCPA 2023 Guidelines · Flipkart Footwear Audit Scope
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
            Executive Overview: Precision Without Punishing Honest Festive Sales
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('scanner')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <span>Open Trust Scanner</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Headline benchmark metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            High-Precision Mode
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              96.0%
            </span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Precision
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Operating point <span className="font-mono font-medium">t = 0.78</span> on leak-free 4-pillar testbed
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Honest Diwali Sale False Flags
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              2.7%
            </span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              35x drop
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Down from <span className="font-mono tabular-nums font-medium">95.9%</span> FPR on naive keyword+discount filter
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hybrid Router LLM Savings
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              77.1%
            </span>
            <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
              tokens saved
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Clear &amp; obvious-flag listings resolve locally; only borderline cases escalate
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Real Text Benchmark
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              95.2%
            </span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              F1 score
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Deduplicated Princeton + Waseda corpus (<span className="font-mono tabular-nums">2,258</span> unique texts)
          </p>
        </div>
      </section>

      {/* Before-vs-After Chart + Empirical Skew Card */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Before-vs-After Horizontal Bar Chart */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Before vs After: Precision &amp; Honest-Sale False Flags
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Leak-free multi-pillar sneaker testbed comparison (higher precision &amp; lower FPR are better).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-700 dark:bg-blue-500" aria-hidden="true" />
                <span>Precision</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-600 dark:bg-rose-500" aria-hidden="true" />
                <span>Honest-Sale FPR</span>
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-5 flex-1">
            {BENCHMARK_COMPARISONS.map((row) => {
              const isHovered = hoveredBenchmark === row.id;
              return (
                <div
                  key={row.id}
                  onMouseEnter={() => setHoveredBenchmark(row.id)}
                  onMouseLeave={() => setHoveredBenchmark(null)}
                  className={`rounded-lg px-3 py-2.5 transition-colors ${
                    row.isRecommended
                      ? 'bg-emerald-50/70 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:ring-emerald-900/70'
                      : isHovered
                        ? 'bg-slate-50 dark:bg-slate-800/50'
                        : ''
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          row.isRecommended
                            ? 'text-slate-900 font-semibold dark:text-slate-50'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {row.label}
                      </span>
                      {row.isRecommended && (
                        <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                          · Recommended
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="text-blue-800 font-medium dark:text-blue-300">
                        Prec {row.precision.toFixed(1)}%
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">/</span>
                      <span className="text-rose-700 font-medium dark:text-rose-400">
                        FPR {row.honestSaleFpr.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Paired Horizontal Bars */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] text-slate-500 dark:text-slate-400">Prec</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-sm bg-blue-700 transition-all duration-300 dark:bg-blue-500"
                          style={{ width: `${row.precision}%` }}
                          role="img"
                          aria-label={`${row.label} precision ${row.precision}%`}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] text-slate-500 dark:text-slate-400">FPR</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-sm bg-rose-600 transition-all duration-300 dark:bg-rose-500"
                          style={{ width: `${row.honestSaleFpr}%` }}
                          role="img"
                          aria-label={`${row.label} honest sale false positive rate ${row.honestSaleFpr}%`}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{row.notes}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real Public Dataset Empirical Skew Card */}
        <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Real Public Dataset Empirical Skew
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Combined Princeton + Waseda dark-pattern text corpora after deduplication.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Unique texts</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {DATASET_SKEW_SUMMARY.uniqueTexts.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                100% overlap removed
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Real text F1</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {DATASET_SKEW_SUMMARY.textBenchmarkF1.toFixed(1)}%
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Binary dark-pattern task
              </p>
            </div>
          </div>

          {/* Positive Class Distribution Bar */}
          <div className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Share of positive labeled examples
              </span>
              <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">100.0%</span>
            </div>

            <div className="flex h-6 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800" role="img" aria-label="79.3 percent CCPA 01 False Urgency, 20.7 percent other 8 covered rules">
              <div
                className="flex items-center justify-center bg-blue-700 text-[11px] font-mono font-semibold text-white dark:bg-blue-600"
                style={{ width: `${DATASET_SKEW_SUMMARY.falseUrgencyPositiveShare}%` }}
              >
                79.3%
              </div>
              <div
                className="flex items-center justify-center bg-slate-500 text-[11px] font-mono font-semibold text-white dark:bg-slate-600"
                style={{ width: `${DATASET_SKEW_SUMMARY.otherCoveredPositiveShare}%` }}
              >
                20.7%
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-blue-700 dark:bg-blue-600" aria-hidden="true" />
                  <span>CCPA_01 False Urgency</span>
                </span>
                <span className="font-mono font-medium tabular-nums">79.3%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-500 dark:bg-slate-600" aria-hidden="true" />
                  <span>Other 8 active CCPA rules</span>
                </span>
                <span className="font-mono font-medium tabular-nums">20.7%</span>
              </div>
            </div>
          </div>

          {/* 4 Zero-Row CCPA Rules */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                4 CCPA 2023 Rules With 0 Public Text Rows
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Because public benchmarks omit these patterns, DarkShield covers them via structured spec/checkout rules and human review—not NLP claims.
              </p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DATASET_SKEW_SUMMARY.zeroRowRules.map((item) => (
                  <div
                    key={item.code}
                    className="flex items-center justify-between rounded-lg border border-rose-200/80 bg-rose-50/50 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-rose-950/25"
                  >
                    <span className="text-slate-800 font-medium dark:text-slate-200">
                      <span className="font-mono text-rose-700 dark:text-rose-400 mr-1.5">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                      0
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('architecture')}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <span>Inspect anti-leakage &amp; ablation QA</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Searchable Table of All 13 Official India CCPA 2023 Dark Patterns */}
      <section
        aria-labelledby="ccpa-table-heading"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2
                id="ccpa-table-heading"
                className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                India CCPA 2023 Dark Patterns Registry (CCPA_01 – CCPA_13)
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Showing {filteredRules.length} of 13 official rules. Precedents cite public Indian consumer-protection enforcement orders &amp; advisories. Click any row for statutory definition and signal logic.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search rule, precedent, sneaker..."
                  aria-label="Search CCPA 2023 dark pattern rules"
                  className="h-10 w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                />
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {SEVERITY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSeverityFilter(opt)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      severityFilter === opt
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {COVERAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setCoverageFilter(opt)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      coverageFilter === opt
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {opt === 'Zero' ? '0-Row Gaps' : opt === 'Covered' ? 'In Corpus' : 'All Data'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="py-3 pl-6 pr-3 w-28">Code</th>
                <th className="py-3 px-3 w-48">Dark Pattern</th>
                <th className="py-3 px-3 w-28">Severity</th>
                <th className="py-3 px-3 w-28">Corpus</th>
                <th className="py-3 px-3">India Enforcement Precedent</th>
                <th className="py-3 pl-3 pr-6">Flipkart Sneaker Example</th>
                <th className="py-3 pr-4 w-10" aria-label="Expand row" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredRules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No CCPA rules match your search and filter criteria.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSeverityFilter('All');
                        setCoverageFilter('All');
                      }}
                      className="font-medium text-blue-700 underline underline-offset-2 dark:text-blue-400"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredRules.map((rule) => {
                  const isExpanded = expandedRule === rule.code;
                  return (
                    <React.Fragment key={rule.code}>
                      <tr
                        onClick={() => toggleExpand(rule.code)}
                        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 pl-6 pr-3 align-top font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {rule.code}
                        </td>
                        <td className="py-3.5 px-3 align-top font-medium text-slate-900 dark:text-slate-100">
                          {rule.name}
                        </td>
                        <td className="py-3.5 px-3 align-top">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${severityTextClass(
                              rule.severity
                            )}`}
                          >
                            {rule.severity}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 align-top">{renderCoverageLabel(rule)}</td>
                        <td className="py-3.5 px-3 align-top text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {rule.precedent}
                        </td>
                        <td className="py-3.5 pl-3 pr-3 align-top text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {rule.sneakerExample}
                        </td>
                        <td className="py-3.5 pr-4 align-top text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/50">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
                              <div>
                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                  Statutory CCPA 2023 Definition
                                </p>
                                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                                  {rule.statutoryDefinition}
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                  DarkShield Detection Signal
                                </p>
                                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                                  {rule.detectionSignal}
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                  Public Dataset Status
                                </p>
                                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                                  {rule.datasetRowsNote}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
