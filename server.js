// server.ts
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// src/lib/scorer.ts
var CCPA_RULE_NAMES = {
  CCPA_00: "No Dark Pattern Detected",
  CCPA_01: "False Urgency",
  CCPA_02: "Basket Sneaking",
  CCPA_03: "Confirm Shaming",
  CCPA_04: "Bait and Switch",
  CCPA_05: "Forced Action",
  CCPA_06: "Subscription Trap",
  CCPA_07: "Nagging",
  CCPA_08: "Drip Pricing",
  CCPA_09: "Disguised Advertisement",
  CCPA_10: "Interface Interference",
  CCPA_11: "Trick Questions",
  CCPA_12: "SaaS Billing",
  CCPA_13: "Rogue Malwares"
};

// src/lib/adjudicatorFallback.ts
var RULE_GUIDANCE = {
  CCPA_00: "Log listing as cleared under current audit snapshot; no seller friction or follow-up notice required.",
  CCPA_01: "Capture timestamped snapshots 10 minutes apart to verify whether countdown/stock urgency resets, then ask seller to remove unsubstantiated scarcity copy.",
  CCPA_02: "Request removal of pre-selected cart add-ons and require explicit opt-in consent before any accessory or warranty charge.",
  CCPA_03: 'Assign seller/catalog ops a copy-edit ticket to replace guilt-inducing decline buttons with neutral language (e.g., "No thanks, skip add-on").',
  CCPA_04: "Hold payout/visibility pending human brand-authorization invoice check and material spec verification; never auto-ban without analyst confirmation.",
  CCPA_05: "Require removal of mandatory login/app gates blocking headline price, size chart, or statutory warranty details.",
  CCPA_06: "Audit cancellation path parity so recurring memberships are opt-in and cancellable in equal steps.",
  CCPA_07: "Reduce repetitive prompt frequency and add a persistent dismissal option.",
  CCPA_08: "Instruct seller/platform ops to fold mandatory packaging/handling charges into the headline price or display total payable upfront.",
  CCPA_09: 'Route reviews to Trust & Safety integrity review to audit unverified burst clusters and add clear "Sponsored" labeling where paid.',
  CCPA_10: "Balance visual contrast and placement between primary purchase CTAs and consumer opt-out links.",
  CCPA_11: "Rewrite double-negative consent text into plain, affirmative opt-in wording.",
  CCPA_12: "Require explicit pre-billing reminders and affirmative renewal consent before converting any trial.",
  CCPA_13: "Escalate to security & trust desk immediately to inspect external links/inserts before restoring visibility."
};
function runDeterministicAdjudicator(payload, fallbackReason = "no_api_key") {
  const { scorerResult } = payload;
  const ruleId = scorerResult.primaryRuleId in CCPA_RULE_NAMES ? scorerResult.primaryRuleId : "CCPA_00";
  const ruleName = CCPA_RULE_NAMES[ruleId];
  const verdict = scorerResult.probabilityPct >= 78 ? "LIKELY_VIOLATION" : scorerResult.probabilityPct >= 25 ? "BORDERLINE_REVIEW" : "LIKELY_COMPLIANT";
  const topRisk = scorerResult.shapContributions.filter((c) => c.direction === "risk").slice(0, 3).map((c) => `${c.feature} (${c.rawValue}, +${c.logitContribution.toFixed(2)} log-odds)`);
  const topSafe = scorerResult.shapContributions.filter((c) => c.direction === "safe").slice(0, 2).map((c) => `${c.feature} (${c.rawValue}, ${c.logitContribution.toFixed(2)} log-odds)`);
  const priceLine = scorerResult.checkoutAudit ? ` Headline price \u20B9${scorerResult.checkoutAudit.sellingPriceInr.toLocaleString("en-IN")} rises to \u20B9${scorerResult.checkoutAudit.finalPayableInr.toLocaleString("en-IN")} payable (${scorerResult.checkoutAudit.advertisedDiscountPct}% advertised vs ${scorerResult.checkoutAudit.effectiveDiscountPct}% effective off).` : "";
  const rationaleParts = [
    `Built-in CCPA-13 Policy & SHAP Rubric evaluated calibrated risk at ${scorerResult.probabilityPct.toFixed(1)}% (${ruleId}: ${ruleName}).`
  ];
  if (topRisk.length > 0) {
    rationaleParts.push(`Top risk drivers: ${topRisk.join("; ")}.`);
  }
  if (topSafe.length > 0) {
    rationaleParts.push(`Mitigating trust signals: ${topSafe.join("; ")}.`);
  }
  if (priceLine) {
    rationaleParts.push(priceLine.trim());
  }
  return {
    verdict,
    ccpa_category_id: ruleId,
    ccpa_category_name: ruleName,
    rationale: rationaleParts.join(" "),
    recommended_human_action: RULE_GUIDANCE[ruleId],
    source: "rubric-fallback",
    fallback_reason: fallbackReason
  };
}

// server.ts
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production";
var VALID_RULE_IDS = Object.keys(CCPA_RULE_NAMES);
function sanitizeString(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}
function getConfiguredApiKey() {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === "MY_GEMINI_API_KEY") return null;
  return raw;
}
function isRateLimitError(err) {
  if (!err || typeof err !== "object") return false;
  const e = err;
  if (e.status === 429 || e.code === 429) return true;
  const msg = String(e.message ?? "").toLowerCase();
  return msg.includes("429") || msg.includes("resource_exhausted") || msg.includes("rate limit");
}
function validatePayload(body) {
  if (!body || typeof body !== "object") return null;
  const raw = body;
  const mode = raw.mode === "copy" ? "copy" : "full";
  const uiCopy = sanitizeString(raw.uiCopy, 2500);
  const title = sanitizeString(raw.title, 300);
  const sr = raw.scorerResult;
  if (!sr || typeof sr !== "object") return null;
  const probPct = Number(sr.probabilityPct);
  const safeProbPct = Number.isFinite(probPct) ? Math.max(0, Math.min(100, probPct)) : 0;
  const primaryId = typeof sr.primaryRuleId === "string" && VALID_RULE_IDS.includes(sr.primaryRuleId) ? sr.primaryRuleId : "CCPA_00";
  const routerZone = sr.routerZone === "fast-clear" || sr.routerZone === "auto-flag" ? sr.routerZone : "borderline";
  const shapContributions = Array.isArray(sr.shapContributions) ? sr.shapContributions.slice(0, 20).map((item) => {
    const c = item ?? {};
    return {
      feature: sanitizeString(c.feature, 80),
      pillar: ["NLP Text", "Pricing & MRP", "Brand & Spec", "Seller & Reviews"].includes(
        String(c.pillar)
      ) ? String(c.pillar) : "NLP Text",
      rawValue: sanitizeString(c.rawValue, 80),
      logitContribution: Number.isFinite(Number(c.logitContribution)) ? Number(c.logitContribution) : 0,
      probabilityEffectPct: Number.isFinite(Number(c.probabilityEffectPct)) ? Number(c.probabilityEffectPct) : 0,
      direction: c.direction === "safe" ? "safe" : "risk"
    };
  }) : [];
  const matchedPhrases = Array.isArray(sr.matchedPhrases) ? sr.matchedPhrases.slice(0, 20).map((item) => {
    const m = item ?? {};
    const rid = typeof m.ruleId === "string" && VALID_RULE_IDS.includes(m.ruleId) ? m.ruleId : "CCPA_00";
    return {
      phrase: sanitizeString(m.phrase, 120),
      ruleId: rid,
      ruleName: CCPA_RULE_NAMES[rid]
    };
  }) : [];
  const caRaw = sr.checkoutAudit;
  const checkoutAudit = caRaw && typeof caRaw === "object" ? {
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
    mrpInflationRatio: Number(caRaw.mrpInflationRatio) || 1
  } : null;
  return {
    mode,
    title,
    uiCopy,
    scorerResult: {
      probabilityPct: safeProbPct,
      routerZone,
      primaryRuleId: primaryId,
      primaryRuleName: CCPA_RULE_NAMES[primaryId],
      secondaryRuleIds: Array.isArray(sr.secondaryRuleIds) ? sr.secondaryRuleIds.filter((x) => typeof x === "string" && VALID_RULE_IDS.includes(x)).slice(0, 5) : [],
      shapContributions,
      checkoutAudit,
      matchedPhrases
    }
  };
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      adjudicatorMode: getConfiguredApiKey() ? "gemini-configured" : "rubric-fallback"
    });
  });
  app.post("/api/adjudicate", async (req, res) => {
    const payload = validatePayload(req.body);
    if (!payload) {
      res.status(400).json({ error: "Invalid adjudication payload." });
      return;
    }
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      const fallback = runDeterministicAdjudicator(payload, "no_api_key");
      res.json(fallback);
      return;
    }
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });
      const prompt = [
        "You are a compliance analyst auditing an Indian e-commerce sneaker listing against India CCPA 2023 Dark Patterns Guidelines (CCPA_00 = No Dark Pattern Detected, through CCPA_13).",
        "Remember: humans always make the final call; never recommend automated seller bans.",
        `Scan mode: ${payload.mode}`,
        payload.title ? `Listing title: ${payload.title}` : "",
        `UI/Checkout copy: ${payload.uiCopy || "(empty)"}`,
        `Deterministic risk probability: ${payload.scorerResult.probabilityPct.toFixed(1)}% (${payload.scorerResult.routerZone})`,
        `Mapped rule cue: ${payload.scorerResult.primaryRuleId} (${payload.scorerResult.primaryRuleName})`,
        payload.scorerResult.checkoutAudit ? `Checkout audit: Selling \u20B9${payload.scorerResult.checkoutAudit.sellingPriceInr}, Hidden fee \u20B9${payload.scorerResult.checkoutAudit.hiddenCheckoutFeeInr}, Pre-ticked add-on \u20B9${payload.scorerResult.checkoutAudit.preTickedAddonInr}, Final payable \u20B9${payload.scorerResult.checkoutAudit.finalPayableInr}, Advertised ${payload.scorerResult.checkoutAudit.advertisedDiscountPct}% off vs Effective ${payload.scorerResult.checkoutAudit.effectiveDiscountPct}% off.` : "",
        `Top SHAP signals: ${payload.scorerResult.shapContributions.slice(0, 8).map((c) => `${c.feature}: ${c.rawValue} (${c.logitContribution >= 0 ? "+" : ""}${c.logitContribution})`).join("; ")}`
      ].filter(Boolean).join("\n");
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction: "Return concise, neutral regulatory compliance JSON grounded strictly in the provided listing signals and India CCPA 2023 rules. Never recommend automated seller bans.",
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              verdict: {
                type: "string",
                enum: ["LIKELY_COMPLIANT", "BORDERLINE_REVIEW", "LIKELY_VIOLATION"]
              },
              ccpa_category_id: {
                type: "string",
                enum: VALID_RULE_IDS
              },
              ccpa_category_name: { type: "string" },
              rationale: { type: "string" },
              recommended_human_action: { type: "string" }
            },
            required: [
              "verdict",
              "ccpa_category_id",
              "ccpa_category_name",
              "rationale",
              "recommended_human_action"
            ]
          }
        }
      });
      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.json(runDeterministicAdjudicator(payload, "upstream_error"));
        return;
      }
      const parsed = JSON.parse(rawText);
      const safeId = parsed.ccpa_category_id && VALID_RULE_IDS.includes(parsed.ccpa_category_id) ? parsed.ccpa_category_id : payload.scorerResult.primaryRuleId;
      const result = {
        verdict: parsed.verdict === "LIKELY_COMPLIANT" || parsed.verdict === "BORDERLINE_REVIEW" || parsed.verdict === "LIKELY_VIOLATION" ? parsed.verdict : payload.scorerResult.probabilityPct >= 78 ? "LIKELY_VIOLATION" : payload.scorerResult.probabilityPct >= 25 ? "BORDERLINE_REVIEW" : "LIKELY_COMPLIANT",
        ccpa_category_id: safeId,
        ccpa_category_name: sanitizeString(parsed.ccpa_category_name, 80) || CCPA_RULE_NAMES[safeId],
        rationale: sanitizeString(parsed.rationale, 1e3),
        recommended_human_action: sanitizeString(parsed.recommended_human_action, 500),
        source: "gemini-helium"
      };
      res.json(result);
    } catch (err) {
      const reason = isRateLimitError(err) ? "rate_limited" : "upstream_error";
      res.json(runDeterministicAdjudicator(payload, reason));
    }
  });
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DarkShield AI server listening on port ${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
