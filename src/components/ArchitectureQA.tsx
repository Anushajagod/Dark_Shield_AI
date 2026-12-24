import React from 'react';
import { ArrowRight } from 'lucide-react';
import { BENCHMARK_COMPARISONS, DATASET_SKEW_SUMMARY } from '../data/darkshieldData';

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'Static Input & Fixtures',
    detail: 'Catalog exports or synthetic sneaker testbed records. Zero live scraping of Flipkart.',
    metric: 'Read-only feed',
  },
  {
    step: '02',
    title: '4-Pillar Feature Engine',
    detail: 'NLP Dark-Pattern Text, Pricing/MRP Anchor, Title-vs-Spec Integrity, Seller & Review Signals.',
    metric: 'Weighted fusion',
  },
  {
    step: '03',
    title: 'Hybrid Router',
    detail: 'Fast-Path Clear (≤0.32) and Fast-Path Flag (≥0.72) skip LLM calls; borderline cases escalate.',
    metric: '77.1% tokens saved',
  },
  {
    step: '04',
    title: 'Calibration Gate',
    detail: 'Threshold t=0.50 (Balanced) or t=0.78 (High-Precision) suppresses honest Diwali sale false flags.',
    metric: '2.7% FPR at t=0.78',
  },
  {
    step: '05',
    title: 'Human Review Desk',
    detail: 'Every flagged SKU routes to named analysts. Zero automated seller bans or takedowns.',
    metric: 'Human final call',
  },
];

const QA_CHECKS = [
  {
    check: 'Dataset Deduplication',
    status: 'Verified',
    detail:
      'Removed 100% exact/near overlap across Princeton and Waseda public dark-pattern datasets, yielding 2,258 unique text samples.',
  },
  {
    check: 'Leak-Free Group Split',
    status: 'Verified',
    detail:
      'Testbed train/validation/test splits partition by seller ID and listing copy template so near-duplicate sneakers never leak across folds.',
  },
  {
    check: 'Honest Festive Sale Guard',
    status: 'Verified',
    detail:
      'Evaluated on legitimate Diwali / Big Billion Days style markdowns; cuts false positives 35× from 95.9% (naive filter) to 2.7% at t=0.78.',
  },
  {
    check: 'Class-Skew Disclosure',
    status: 'Disclosed',
    detail:
      '79.3% of public positive labels belong to CCPA_01 False Urgency; 4 rules (CCPA_04, 07, 12, 13) have 0 public text rows and rely on structured rules.',
  },
  {
    check: 'No Prevalence Overclaim',
    status: 'Enforced',
    detail:
      'Synthetic multi-pillar sneaker testbed precision/recall numbers validate system behavior only and are never reported as live Flipkart market rates.',
  },
  {
    check: 'Human-in-the-Loop Governance',
    status: 'Enforced',
    detail:
      'DarkShield AI only scores, clusters evidence, and prioritizes review queues. Sellers can appeal or fix copy; no automated bans occur.',
  },
];

export const ArchitectureQA: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          System Design, Ablation Evidence &amp; Evaluation Integrity
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Architecture &amp; QA
        </h1>
      </div>

      {/* Hybrid Pipeline Diagram */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              End-to-End Hybrid Audit Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separates low-cost local heuristics from borderline Tier-2 semantic review before human sign-off.
            </p>
          </div>
          <span className="font-mono text-xs text-blue-700 font-medium dark:text-blue-400">
            Zero Automated Bans
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          {PIPELINE_STAGES.map((stage, index) => (
            <div key={stage.step} className="relative flex flex-col">
              <div className="flex h-full flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                    Stage {stage.step}
                  </span>
                  <h3 className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {stage.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {stage.detail}
                  </p>
                </div>
                <p className="mt-4 pt-2 border-t border-slate-200/80 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300">
                  {stage.metric}
                </p>
              </div>
              {index < PIPELINE_STAGES.length - 1 && (
                <ArrowRight
                  className="hidden md:block absolute -right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 bg-white dark:bg-slate-900 rounded-full z-10"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Ablation Table */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Ablation Summary (Leak-Free Multi-Pillar Testbed)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Why single-pillar filters fail Indian e-commerce festive sales compared to fused 4-pillar calibration.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="py-3 pl-6 pr-3">Configuration</th>
                <th className="py-3 px-3 text-right">Precision</th>
                <th className="py-3 px-3 text-right">Honest-Sale FPR</th>
                <th className="py-3 pl-4 pr-6">Operational Trade-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {BENCHMARK_COMPARISONS.map((row) => (
                <tr
                  key={row.id}
                  className={
                    row.isRecommended
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                  }
                >
                  <td className="py-3 pl-6 pr-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.label}
                    {row.isRecommended && (
                      <span className="ml-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        · Recommended
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-blue-800 dark:text-blue-300">
                    {row.precision.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                    {row.honestSaleFpr.toFixed(1)}%
                  </td>
                  <td className="py-3 pl-4 pr-6 text-xs text-slate-600 dark:text-slate-300">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* QA & Governance Checklist */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            QA, Anti-Leakage &amp; Policy Checklist
          </h2>
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {QA_CHECKS.map((item) => (
              <li key={item.check} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.check}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Known Dataset Gaps
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Public NLP datasets contain{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {DATASET_SKEW_SUMMARY.uniqueTexts.toLocaleString('en-IN')}
            </span>{' '}
            deduplicated rows, heavily skewed toward False Urgency ({DATASET_SKEW_SUMMARY.falseUrgencyPositiveShare}% of positives).
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            The following 4 CCPA 2023 rules have zero labeled rows in the public corpus and should not be claimed as NLP-benchmarked:
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            {DATASET_SKEW_SUMMARY.zeroRowRules.map((rule) => (
              <li
                key={rule.code}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 dark:border-slate-800"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  <span className="font-mono text-rose-700 dark:text-rose-400 mr-1.5">{rule.code}</span>
                  {rule.name}
                </span>
                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">0 rows</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 pt-4 border-t border-slate-100 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Regulatory reference: Central Consumer Protection Authority (CCPA), <em>Guidelines for Prevention and Regulation of Dark Patterns, 2023</em> (India, effective 30 Nov 2023).
          </p>
        </div>
      </section>
    </div>
  );
};
