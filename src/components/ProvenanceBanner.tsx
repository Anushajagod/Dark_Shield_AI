import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const ProvenanceBanner: React.FC = () => {
  return (
    <section
      aria-label="Provenance and Human-in-the-Loop notice"
      className="rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Provenance &amp; Human-in-the-Loop Policy
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 max-w-4xl">
              Real NLP text metrics come from deduplicated public datasets (Princeton + Waseda,{' '}
              <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">2,258</span>{' '}
              unique texts). Multi-pillar sneaker benchmarks run on a leak-free testbed and are never cited as live Flipkart prevalence. Zero live scraping is used, and humans always make the final call (zero automated seller bans).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500 lg:shrink-0 lg:pt-1 dark:text-slate-400">
          <span>Princeton + Waseda text</span>
          <span aria-hidden="true">·</span>
          <span>Leak-free testbed</span>
          <span aria-hidden="true">·</span>
          <span>Zero live scraping</span>
          <span aria-hidden="true">·</span>
          <span>Human final call</span>
        </div>
      </div>
    </section>
  );
};
