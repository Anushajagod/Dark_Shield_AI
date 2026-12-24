import React, { useMemo, useState } from 'react';
import { Sliders, Sparkles } from 'lucide-react';
import {
  TEST_SPLIT_SUMMARY,
  computeCalibrationBins,
  evaluateTestSplit,
  findCostOptimalThreshold,
} from '../data/testSplitData';

interface ThresholdSimulatorProps {
  activeThreshold: number;
  onChangeThreshold: (t: number) => void;
  tLow: number;
  onChangeTLow: (t: number) => void;
}

export const ThresholdSimulator: React.FC<ThresholdSimulatorProps> = ({
  activeThreshold,
  onChangeThreshold,
  tLow,
  onChangeTLow,
}) => {
  const [costFpInr, setCostFpInr] = useState(2500);
  const [costFnInr, setCostFnInr] = useState(1000);
  const [optimalNote, setOptimalNote] = useState<string | null>(null);

  const metrics = useMemo(
    () => evaluateTestSplit(activeThreshold, tLow, costFpInr, costFnInr),
    [activeThreshold, tLow, costFpInr, costFnInr]
  );

  const curveSeries = useMemo(() => {
    const arr = [];
    for (let step = 50; step <= 95; step += 1) {
      const th = step / 100;
      arr.push(evaluateTestSplit(th, tLow, costFpInr, costFnInr));
    }
    return arr;
  }, [tLow, costFpInr, costFnInr]);

  const calibration = useMemo(() => computeCalibrationBins(), []);

  const handleAutoPickOptimal = () => {
    const best = findCostOptimalThreshold(tLow, costFpInr, costFnInr);
    onChangeThreshold(best.tHigh);
    setOptimalNote(
      `Selected t_high = ${best.tHigh.toFixed(2)} minimizing asymmetric expected cost to ₹${best.expectedCostInr.toLocaleString('en-IN')} (${best.fp} FP, ${best.fn} FN).`
    );
  };

  // Line Chart SVG geometry
  const W = 640;
  const H = 250;
  const PAD = { top: 18, right: 20, bottom: 34, left: 44 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const tToX = (t: number) => PAD.left + ((t - 0.5) / (0.95 - 0.5)) * plotW;
  const pToY = (p: number) => PAD.top + plotH - (p / 100) * plotH;

  const buildPath = (fn: (m: (typeof curveSeries)[number]) => number) =>
    curveSeries
      .map((m, i) => `${i === 0 ? 'M' : 'L'} ${tToX(m.tHigh).toFixed(1)} ${pToY(fn(m)).toFixed(1)}`)
      .join(' ');

  const markerX = tToX(Math.min(0.95, Math.max(0.5, activeThreshold)));

  // Calibration Reliability Chart SVG geometry
  const CW = 500;
  const CH = 250;
  const CPAD = { top: 18, right: 18, bottom: 38, left: 44 };
  const cPlotW = CW - CPAD.left - CPAD.right;
  const cPlotH = CH - CPAD.top - CPAD.bottom;
  const cX = (v: number) => CPAD.left + v * cPlotW;
  const cY = (v: number) => CPAD.top + cPlotH - v * cPlotH;

  const precisionIsGreen = metrics.precisionPct >= 92;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Unseen Seller-Disjoint Split · {TEST_SPLIT_SUMMARY.total} Listings ({TEST_SPLIT_SUMMARY.violations} Violations · {TEST_SPLIT_SUMMARY.benign} Benign · {TEST_SPLIT_SUMMARY.honestDiwaliHardNegatives} Hard-Negative Honest Diwali Sales)
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Threshold &amp; Friction Simulator
          </h1>
        </div>
        <button
          type="button"
          onClick={handleAutoPickOptimal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Auto-Pick Cost-Optimal Cutoff</span>
        </button>
      </div>

      {optimalNote && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
          {optimalNote}
        </div>
      )}

      {/* 4 Live Recomputed KPI Cards */}
      <section aria-label="Live threshold KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Auto-Flag Precision
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${
                precisionIsGreen
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {metrics.precisionPct.toFixed(1)}%
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              t_high {metrics.tHigh.toFixed(2)}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            {precisionIsGreen ? 'Meets ≥92% high-precision target' : 'Below 92% target — consider raising cutoff'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Honest Diwali Sale FPR
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              {metrics.honestDiwaliFprPct.toFixed(1)}%
            </span>
            <span className="font-mono text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
              {metrics.honestDiwaliFp} of {metrics.honestDiwaliTotal}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Hard-negative festive sales falsely flagged
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hybrid LLM Token Savings
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-blue-700 dark:text-blue-400">
              {metrics.tokenSavingsPct.toFixed(1)}%
            </span>
            <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
              ${metrics.estimatedCostPer1kUsd.toFixed(2)}/1K
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            {metrics.fastClearCount} clear · {metrics.borderlineCount} LLM · {metrics.autoFlagCount} flag
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Asymmetric Expected Cost
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
              ₹{metrics.expectedCostInr.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
            ({metrics.fp} × ₹{costFpInr.toLocaleString('en-IN')}) + ({metrics.fn} × ₹{costFnInr.toLocaleString('en-IN')})
          </p>
        </div>
      </section>

      {/* 4 Interactive Sliders */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Policy Cutoffs &amp; Asymmetric Cost Weights
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="s-thigh" className="font-medium text-slate-700 dark:text-slate-300">
                Auto-Flag Cutoff (t_high)
              </label>
              <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                {activeThreshold.toFixed(2)}
              </span>
            </div>
            <input
              id="s-thigh"
              type="range"
              min={0.5}
              max={0.95}
              step={0.01}
              value={Math.min(0.95, Math.max(0.5, activeThreshold))}
              onChange={(e) => {
                onChangeThreshold(Number(e.target.value));
                setOptimalNote(null);
              }}
              className="mt-2.5 w-full accent-blue-700 dark:accent-blue-500"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>0.50</span>
              <span>0.78 default</span>
              <span>0.95</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="s-tlow" className="font-medium text-slate-700 dark:text-slate-300">
                Fast-Clear Cutoff (t_low)
              </label>
              <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {tLow.toFixed(2)}
              </span>
            </div>
            <input
              id="s-tlow"
              type="range"
              min={0.1}
              max={0.45}
              step={0.01}
              value={tLow}
              onChange={(e) => {
                onChangeTLow(Number(e.target.value));
                setOptimalNote(null);
              }}
              className="mt-2.5 w-full accent-emerald-600 dark:accent-emerald-500"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>0.10</span>
              <span>0.25 default</span>
              <span>0.45</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="s-cost-fp" className="font-medium text-slate-700 dark:text-slate-300">
                False Flag Cost (FP)
              </label>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                ₹{costFpInr.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              id="s-cost-fp"
              type="range"
              min={500}
              max={10000}
              step={250}
              value={costFpInr}
              onChange={(e) => {
                setCostFpInr(Number(e.target.value));
                setOptimalNote(null);
              }}
              className="mt-2.5 w-full accent-rose-600 dark:accent-rose-500"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>₹500</span>
              <span>₹2,500 default</span>
              <span>₹10,000</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="s-cost-fn" className="font-medium text-slate-700 dark:text-slate-300">
                Uncaught Scam Cost (FN)
              </label>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                ₹{costFnInr.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              id="s-cost-fn"
              type="range"
              min={500}
              max={10000}
              step={250}
              value={costFnInr}
              onChange={(e) => {
                setCostFnInr(Number(e.target.value));
                setOptimalNote(null);
              }}
              className="mt-2.5 w-full accent-amber-600 dark:accent-amber-500"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>₹500</span>
              <span>₹1,000 default</span>
              <span>₹10,000</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Charts: Precision/Recall/FPR Line Chart + 2x2 Confusion Matrix + 10-Bin Reliability */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Line Chart */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Precision, Recall &amp; Honest Diwali Sale FPR vs t_high
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Computed live over all 490 unseen seller-disjoint test points.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-3.5 rounded-xs bg-blue-700 dark:bg-blue-400" aria-hidden="true" />
                Precision
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-3.5 rounded-xs bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
                Recall
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-3.5 rounded-xs bg-rose-600 dark:bg-rose-400" aria-hidden="true" />
                Diwali FPR
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto flex-1">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[420px]" role="img" aria-label="Precision, recall, and honest Diwali sale false positive rate line chart across auto-flag thresholds">
              {[0, 25, 50, 75, 100].map((v) => {
                const y = pToY(v);
                return (
                  <g key={v}>
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={W - PAD.right}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray={v === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={PAD.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                    >
                      {v}%
                    </text>
                  </g>
                );
              })}

              {[0.5, 0.6, 0.7, 0.78, 0.85, 0.95].map((tv) => (
                <text
                  key={tv}
                  x={tToX(tv)}
                  y={H - 10}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                >
                  {tv.toFixed(2)}
                </text>
              ))}

              <path
                d={buildPath((m) => m.precisionPct)}
                fill="none"
                strokeWidth={2.5}
                className="stroke-blue-700 dark:stroke-blue-400"
              />
              <path
                d={buildPath((m) => m.recallPct)}
                fill="none"
                strokeWidth={2.5}
                className="stroke-emerald-600 dark:stroke-emerald-400"
              />
              <path
                d={buildPath((m) => m.honestDiwaliFprPct)}
                fill="none"
                strokeWidth={2.5}
                className="stroke-rose-600 dark:stroke-rose-400"
              />

              {/* Vertical dashed marker tracking t_high */}
              <line
                x1={markerX}
                y1={PAD.top}
                x2={markerX}
                y2={PAD.top + plotH}
                className="stroke-slate-900 dark:stroke-slate-100"
                strokeWidth={1.75}
                strokeDasharray="4 3"
              />
              <circle cx={markerX} cy={pToY(metrics.precisionPct)} r={4.5} className="fill-blue-700 dark:fill-blue-400" />
              <circle cx={markerX} cy={pToY(metrics.recallPct)} r={4.5} className="fill-emerald-600 dark:fill-emerald-400" />
              <circle cx={markerX} cy={pToY(metrics.honestDiwaliFprPct)} r={4.5} className="fill-rose-600 dark:fill-rose-400" />
            </svg>
          </div>
        </div>

        {/* Live 2x2 Confusion Matrix */}
        <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Live 2×2 Confusion Matrix (n = {TEST_SPLIT_SUMMARY.total})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Auto-Flagged (<span className="font-mono">≥{metrics.tHigh.toFixed(2)}</span>) vs Not Auto-Flagged (<span className="font-mono">&lt;{metrics.tHigh.toFixed(2)}</span>).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs flex-1">
            <div />
            <div className="flex items-end justify-center pb-1 font-semibold text-slate-600 dark:text-slate-400 text-center">
              Actual Violation ({TEST_SPLIT_SUMMARY.violations})
            </div>
            <div className="flex items-end justify-center pb-1 font-semibold text-slate-600 dark:text-slate-400 text-center">
              Actual Benign ({TEST_SPLIT_SUMMARY.benign})
            </div>

            <div className="flex items-center justify-end pr-2 font-semibold text-slate-600 dark:text-slate-400 text-right">
              Auto-Flagged
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                TP · Caught
              </span>
              <span className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-900 dark:text-emerald-100">
                {metrics.tp}
              </span>
              <span className="font-mono text-[10px] text-emerald-700 tabular-nums dark:text-emerald-400">
                {metrics.recallPct.toFixed(1)}% recall
              </span>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-4 text-center dark:border-rose-900 dark:bg-rose-950/40">
              <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300">
                FP · False Flag
              </span>
              <span className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-900 dark:text-rose-100">
                {metrics.fp}
              </span>
              <span className="font-mono text-[10px] text-rose-700 tabular-nums dark:text-rose-400">
                {metrics.honestDiwaliFp} Diwali HN
              </span>
            </div>

            <div className="flex items-center justify-end pr-2 font-semibold text-slate-600 dark:text-slate-400 text-right">
              Clear / LLM
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-amber-200 bg-amber-50 p-4 text-center dark:border-amber-900 dark:bg-amber-950/40">
              <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                FN · Uncaught
              </span>
              <span className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-900 dark:text-amber-100">
                {metrics.fn}
              </span>
              <span className="font-mono text-[10px] text-amber-700 tabular-nums dark:text-amber-400">
                ₹{(metrics.fn * costFnInr).toLocaleString('en-IN')} risk
              </span>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-950/60">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                TN · Cleared
              </span>
              <span className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {metrics.tn}
              </span>
              <span className="font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                {((metrics.tn / TEST_SPLIT_SUMMARY.benign) * 100).toFixed(1)}% spec.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 10-Bin Probability Calibration Reliability Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              10-Bin Probability Calibration Reliability Diagram
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Observed violation frequency vs predicted mean probability across equal-width 0.1 bins (diagonal = perfect calibration).
            </p>
          </div>
          <span className="inline-flex items-center rounded border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-xs font-semibold text-blue-800 tabular-nums dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300">
            ECE = {calibration.ece.toFixed(3)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 w-full overflow-x-auto">
            <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-auto min-w-[380px]" role="img" aria-label="10-bin probability calibration reliability chart">
              {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                <g key={v}>
                  <line
                    x1={CPAD.left}
                    y1={cY(v)}
                    x2={CW - CPAD.right}
                    y2={cY(v)}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray={v === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={CPAD.left - 8}
                    y={cY(v) + 4}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                  >
                    {Math.round(v * 100)}%
                  </text>
                  <text
                    x={cX(v)}
                    y={CH - 12}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                  >
                    {Math.round(v * 100)}%
                  </text>
                </g>
              ))}

              {/* Perfect calibration diagonal */}
              <line
                x1={cX(0)}
                y1={cY(0)}
                x2={cX(1)}
                y2={cY(1)}
                className="stroke-slate-400 dark:stroke-slate-600"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />

              {/* Empirical calibration polyline */}
              <path
                d={calibration.bins
                  .filter((b) => b.count > 0)
                  .map(
                    (b, i) =>
                      `${i === 0 ? 'M' : 'L'} ${cX(b.meanPredicted).toFixed(1)} ${cY(b.observedRate).toFixed(1)}`
                  )
                  .join(' ')}
                fill="none"
                strokeWidth={2.5}
                className="stroke-blue-700 dark:stroke-blue-400"
              />

              {calibration.bins.map((b) =>
                b.count > 0 ? (
                  <g key={b.binIndex}>
                    <line
                      x1={cX(b.meanPredicted)}
                      y1={cY(b.meanPredicted)}
                      x2={cX(b.meanPredicted)}
                      y2={cY(b.observedRate)}
                      className="stroke-rose-500/60"
                      strokeWidth={2}
                    />
                    <circle
                      cx={cX(b.meanPredicted)}
                      cy={cY(b.observedRate)}
                      r={4.5}
                      className="fill-blue-700 dark:fill-blue-400"
                    />
                  </g>
                ) : null
              )}
            </svg>
          </div>

          <div className="lg:col-span-5 overflow-x-auto">
            <table className="w-full text-left text-[11px] font-mono tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-1.5 pr-2">Bin</th>
                  <th className="py-1.5 px-2 text-right">n</th>
                  <th className="py-1.5 px-2 text-right">Pred</th>
                  <th className="py-1.5 px-2 text-right">Obs</th>
                  <th className="py-1.5 pl-2 text-right">Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {calibration.bins.map((b) => (
                  <tr key={b.binIndex}>
                    <td className="py-1 pr-2 text-slate-700 dark:text-slate-300">{b.label}</td>
                    <td className="py-1 px-2 text-right text-slate-500 dark:text-slate-400">{b.count}</td>
                    <td className="py-1 px-2 text-right text-slate-900 dark:text-slate-100">
                      {(b.meanPredicted * 100).toFixed(1)}%
                    </td>
                    <td className="py-1 px-2 text-right text-blue-700 dark:text-blue-400">
                      {(b.observedRate * 100).toFixed(1)}%
                    </td>
                    <td className="py-1 pl-2 text-right text-rose-700 dark:text-rose-400">
                      {(b.absGap * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
