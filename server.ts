import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  AdjudicateRequestPayload,
  AdjudicationResult,
  runDeterministicAdjudicator,
} from './src/lib/adjudicatorFallback.ts';
import { CCPA_RULE_NAMES, CcpaRuleId } from './src/lib/scorer.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const VALID_RULE_IDS = Object.keys(CCPA_RULE_NAMES) as CcpaRuleId[];

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getConfiguredApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') return null;
  return raw;
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: number; message?: string };
  if (e.status === 429 || e.code === 429) return true;
  const msg = String(e.message ?? '').toLowerCase();
  return msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('rate limit');
}

function validatePayload(body: unknown): AdjudicateRequestPayload | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;
  const mode = raw.mode === 'copy' ? 'copy' : 'full';
  const uiCopy = sanitizeString(raw.uiCopy, 2500);
  const title = sanitizeString(raw.title, 300);

  const sr = raw.scorerResult as Record<string, unknown> | undefined;
  if (!sr || typeof sr !== 'object') return null;

  const probPct = Number(sr.probabilityPct);
  const safeProbPct = Number.isFinite(probPct) ? Math.max(0, Math.min(100, probPct)) : 0;
  const primaryId =
    typeof sr.primaryRuleId === 'string' && VALID_RULE_IDS.includes(sr.primaryRuleId as CcpaRuleId)
      ? (sr.primaryRuleId as CcpaRuleId)
      : 'CCPA_00';

  const routerZone =
    sr.routerZone === 'fast-clear' || sr.routerZone === 'auto-flag' ? sr.routerZone : 'borderline';

  const shapContributions = Array.isArray(sr.shapContributions)
    ? sr.shapContributions.slice(0, 20).map((item) => {
        const c = (item ?? {}) as Record<string, unknown>;
        return {
          feature: sanitizeString(c.feature, 80),
          pillar: (['NLP Text', 'Pricing & MRP', 'Brand & Spec', 'Seller & Reviews'].includes(
            String(c.pillar)
          )
            ? String(c.pillar)
            : 'NLP Text') as 'NLP Text' | 'Pricing & MRP' | 'Brand & Spec' | 'Seller & Reviews',
          rawValue: sanitizeString(c.rawValue, 80),
          logitContribution: Number.isFinite(Number(c.logitContribution))
            ? Number(c.logitContribution)
            : 0,
          probabilityEffectPct: Number.isFinite(Number(c.probabilityEffectPct))
            ? Number(c.probabilityEffectPct)
            : 0,
          direction: c.direction === 'safe' ? ('safe' as const) : ('risk' as const),
        };
      })
    : [];

  const matchedPhrases = Array.isArray(sr.matchedPhrases)
    ? sr.matchedPhrases.slice(0, 20).map((item) => {
        const m = (item ?? {}) as Record<string, unknown>;
        const rid =
          typeof m.ruleId === 'string' && VALID_RULE_IDS.includes(m.ruleId as CcpaRuleId)
            ? (m.ruleId as CcpaRuleId)
            : 'CCPA_00';
        return {
          phrase: sanitizeString(m.phrase, 120),
          ruleId: rid,
          ruleName: CCPA_RULE_NAMES[rid],
        };
      })
    : [];

  const caRaw = sr.checkoutAudit as Record<string, unknown> | null | undefined;
  const checkoutAudit =
    caRaw && typeof caRaw === 'object'
      ? {
          listedMrpInr: Math.max(0, Number(caRaw.listedMrpInr) || 0),
          fairMrpInr: Math.max(0, Number(caRaw.fairMrpInr) || 0),
          sellingPriceInr: Math.max(0, Number(caRaw.sellingPriceInr) || 0),
          hiddenCheckoutFeeInr: Math.max(0, Number(caRaw.hiddenCheckoutFeeInr) || 0),
          preTickedAddonInr: Math.max(0, Number(caRaw.preTickedAddonInr) || 0),
          finalPayableInr: Math.max(0, Number(caRaw.finalPayableInr) || 0),
          advertisedDiscountPct: Number(caRaw.advertisedDiscountPct) || 0,
          effectiveDiscountPct: Number(caRaw.effectiveDiscountPct) || 0,
          effectiveDiscountVsFairPct: Number(caRaw.effectiveDiscountVsFairPct) || 0,
          checkoutMarkupPct: Number(caRaw.checkoutMarkupPct) || 0,
          mrpInflationRatio: Number(caRaw.mrpInflationRatio) || 1,
        }
      : null;

  return {
    mode,
    title,
    uiCopy,
    scorerResult: {
      probabilityPct: safeProbPct,
      routerZone,
      primaryRuleId: primaryId,
      primaryRuleName: CCPA_RULE_NAMES[primaryId],
      secondaryRuleIds: Array.isArray(sr.secondaryRuleIds)
        ? sr.secondaryRuleIds
            .filter((x): x is CcpaRuleId => typeof x === 'string' && VALID_RULE_IDS.includes(x as CcpaRuleId))
            .slice(0, 5)
        : [],
      shapContributions,
      checkoutAudit,
      matchedPhrases,
    },
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      adjudicatorMode: getConfiguredApiKey() ? 'gemini-configured' : 'rubric-fallback',
    });
  });

  app.post('/api/adjudicate', async (req, res) => {
    const payload = validatePayload(req.body);
    if (!payload) {
      res.status(400).json({ error: 'Invalid adjudication payload.' });
      return;
    }

    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      const fallback = runDeterministicAdjudicator(payload, 'no_api_key');
      res.json(fallback);
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const prompt = [
        'You are a compliance analyst auditing an Indian e-commerce sneaker listing against India CCPA 2023 Dark Patterns Guidelines (CCPA_00 = No Dark Pattern Detected, through CCPA_13).',
        'Remember: humans always make the final call; never recommend automated seller bans.',
        `Scan mode: ${payload.mode}`,
        payload.title ? `Listing title: ${payload.title}` : '',
        `UI/Checkout copy: ${payload.uiCopy || '(empty)'}`,
        `Deterministic risk probability: ${payload.scorerResult.probabilityPct.toFixed(1)}% (${payload.scorerResult.routerZone})`,
        `Mapped rule cue: ${payload.scorerResult.primaryRuleId} (${payload.scorerResult.primaryRuleName})`,
        payload.scorerResult.checkoutAudit
          ? `Checkout audit: Selling ₹${payload.scorerResult.checkoutAudit.sellingPriceInr}, Hidden fee ₹${payload.scorerResult.checkoutAudit.hiddenCheckoutFeeInr}, Pre-ticked add-on ₹${payload.scorerResult.checkoutAudit.preTickedAddonInr}, Final payable ₹${payload.scorerResult.checkoutAudit.finalPayableInr}, Advertised ${payload.scorerResult.checkoutAudit.advertisedDiscountPct}% off vs Effective ${payload.scorerResult.checkoutAudit.effectiveDiscountPct}% off.`
          : '',
        `Top SHAP signals: ${payload.scorerResult.shapContributions
          .slice(0, 8)
          .map((c) => `${c.feature}: ${c.rawValue} (${c.logitContribution >= 0 ? '+' : ''}${c.logitContribution})`)
          .join('; ')}`,
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'Return concise, neutral regulatory compliance JSON grounded strictly in the provided listing signals and India CCPA 2023 rules. Never recommend automated seller bans.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              verdict: {
                type: 'string',
                enum: ['LIKELY_COMPLIANT', 'BORDERLINE_REVIEW', 'LIKELY_VIOLATION'],
              },
              ccpa_category_id: {
                type: 'string',
                enum: VALID_RULE_IDS,
              },
              ccpa_category_name: { type: 'string' },
              rationale: { type: 'string' },
              recommended_human_action: { type: 'string' },
            },
            required: [
              'verdict',
              'ccpa_category_id',
              'ccpa_category_name',
              'rationale',
              'recommended_human_action',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.json(runDeterministicAdjudicator(payload, 'upstream_error'));
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<AdjudicationResult>;
      const safeId =
        parsed.ccpa_category_id && VALID_RULE_IDS.includes(parsed.ccpa_category_id)
          ? parsed.ccpa_category_id
          : payload.scorerResult.primaryRuleId;

      const result: AdjudicationResult = {
        verdict:
          parsed.verdict === 'LIKELY_COMPLIANT' ||
          parsed.verdict === 'BORDERLINE_REVIEW' ||
          parsed.verdict === 'LIKELY_VIOLATION'
            ? parsed.verdict
            : payload.scorerResult.probabilityPct >= 78
              ? 'LIKELY_VIOLATION'
              : payload.scorerResult.probabilityPct >= 25
                ? 'BORDERLINE_REVIEW'
                : 'LIKELY_COMPLIANT',
        ccpa_category_id: safeId,
        ccpa_category_name: sanitizeString(parsed.ccpa_category_name, 80) || CCPA_RULE_NAMES[safeId],
        rationale: sanitizeString(parsed.rationale, 1000),
        recommended_human_action: sanitizeString(parsed.recommended_human_action, 500),
        source: 'gemini-helium',
      };

      res.json(result);
    } catch (err) {
      const reason = isRateLimitError(err) ? 'rate_limited' : 'upstream_error';
      res.json(runDeterministicAdjudicator(payload, reason));
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DarkShield AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
