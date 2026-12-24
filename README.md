Dark Shield AI

# DarkShield AI


**Open-Source E-Commerce Dark-Pattern, Counterfeit & Review Integrity Analytics Engine**


[![Live App](https://img.shields.io/badge/Live%20App-darkshield--ai.ai.studio-1967D2?style=for-the-badge)](https://darkshield-ai.ai.studio/)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E8E3E?style=for-the-badge)](#license)
[![Zero Cost Stack](https://img.shields.io/badge/Cost-%240%20Open%20Source-0F766E?style=for-the-badge)](#quick-start-run-your-own-copy-in-30-seconds)
[![Policy: India CCPA 2023](https://img.shields.io/badge/Taxonomy-India%20CCPA%2013%20Dark%20Patterns-D93025?style=for-the-badge)](#india-ccpa-2023-coverage)


 **Live Interactive Platform:** **[https://darkshield-ai.ai.studio/](https://darkshield-ai.ai.studio/)**
 **Program:** Data Analytics Capstone · **Vertical Focus:** Flipkart India Sneaker Market · **Human-in-the-Loop · Zero Live Scraping**


---


## Executive Summary


Indian online shoppers routinely face manufactured urgency (resetting countdown timers), hidden checkout charges (drip pricing), pre-ticked add-ons (basket sneaking), counterfeit "1st copy" sneakers, inflated MRP anchoring, and coordinated fake 5-star reviews. On **November 30, 2023**, India's **Central Consumer Protection Authority (CCPA)** legally notified **13 specific dark patterns** as unfair trade practices.


Yet blunt rule-based filters fail just as badly: in our baseline audit on unseen test listings, a naive keyword-plus-discount filter falsely flagged **95.9% (70 of 73) of genuine Diwali sneaker sales**, creating severe merchant friction, appeal backlogs, and seller churn.


**DarkShield AI** solves both halves of this trust tradeoff. It unifies **4 independent risk pillars**—UI dark patterns, counterfeit/pricing/spec accuracy, review integrity, and seller authenticity—inside a leak-free **DuckDB + SQL feature warehouse**, pairs **sub-5 ms calibrated ML models** with a **borderline-only Tier 3 AI adjudicator** via a **Hybrid Confidence Router**, and exposes exact **SHAP explanations** and an interactive **asymmetric cost threshold simulator** in a 5-tab human-in-the-loop compliance dashboard.


### Headline Results (Verified on Unseen Holdout Splits)


| Metric | Naive Keyword + Discount Filter | DarkShield AI (4-Pillar ML, t = 0.78) | Improvement |
| :--- | :---: | :---: | :---: |
| **Flag Precision** (n = 490 seller-disjoint test) | 51.7% | **96.0%** | **+44.3 pts** |
| **Honest Diwali Sale False Flags** (n = 73 hard negatives) | 95.9% (70/73) | **2.7%** (2/73) | **35× reduction** |
| **Overall False-Positive Rate (FPR)** | 38.9% (116 FPs) | **1.7%** (5 FPs) | **23× lower** |
| **Hybrid Router LLM Spend Saved** (0.25–0.75 band) | 0% (Pure LLM) | **77.1% saved** (112/490 escalated) | **4.4× fewer LLM calls** |
| **Real Public Text Benchmark F1** (n = 376 Princeton + Waseda) | — | **95.2% F1 (100% Prec, 0.983 AUC)** | **Zero false positives** |
| **Probability Calibration** (10-bin ECE / Brier Score) | 0.376 / 0.376 | **0.049** / **0.109** | **Well-calibrated routing** |


---


## Why This Problem Matters (Real-World Indian Evidence)


**CCPA 2023 Mandate (Nov 30, 2023):** India's Ministry of Consumer Affairs formally banned **13 dark patterns** (False Urgency, Basket Sneaking, Confirm Shaming, Forced Action, Subscription Trap, Interface Interference, Bait and Switch, Drip Pricing, Disguised Advertisement, Nagging, Trick Question, SaaS Billing, Rogue Malwares) under PIB Press Release 1983838, followed by enforcement actions against platforms including FirstCry, Zepto, PhysicsWallah, and Rapido.
**98.1% App Prevalence (ASCI Conscious Patterns):** An audit of 53 major Indian apps found **52 of 53 (98.1%)** used dark patterns—including 45% Interface Interference, 43% Drip Pricing, and 32% False Urgency.
**Post-Ban Persistence (LocalCircles):** Nationwide Indian consumer surveys found up to **97%** of major platforms still surfaced dark patterns post-ban, with **~75%** of users encountering hidden checkout fees.
**Counterfeit Sneaker Risk (Delhi High Court):** In Skechers vs. Flipkart sellers, court-appointed raids seized **15,000+ counterfeit sneakers** across marketplace storefronts.


---


## System Architecture
mermaid
flowchart TB
    A["Public Academic & Kaggle Corpora<br/>(Princeton · Waseda · Flipkart Catalog · Fake Reviews · CCPA-13)<br/>+ Strictly Separated Synthetic Sneaker Testbed (seed=42)"]
    A --> B["Stage 1: Leak-Free DuckDB + SQL 4-Pillar Feature Store<br/>• Pillar A: UI Dark Patterns → India CCPA 2023 (13 Rules)<br/>• Pillar B: Dupes, Brand Typosquats, MRP Z-Scores & Title-vs-Spec Mismatch<br/>• Pillar C: Review Integrity (48h Burst, Verified %, Counterfeit Cues)<br/>• Pillar D: Seller Authenticity (Age, Return Rate, GSTIN, Policy)"]
    B --> C["Stage 2: Hybrid Confidence Router"]
    C --> D["Score < 0.25<br/>Fast Clear ($0 LLM)<br/>Protects Honest Sellers"]
    C --> E["Score 0.25 – 0.75 (22.9%)<br/>Tier 3 Borderline AI Adjudicator<br/>Gemini Free Tier + Zero-Key CCPA-13 Rubric Fallback"]
    C --> F["Score ≥ 0.78<br/>High-Precision Auto-Flag ($0 LLM)<br/>96.0% Precision · 2.7% Diwali Sale FPR"]
    D --> G["Stage 3: Calibration (ECE = 0.049) & Asymmetric Cost Threshold Simulator"]
    E --> G
    F --> G
    G --> H["Stage 4: 5-Tab Human-in-the-Loop Audit Dashboard<br/>https://darkshield-ai.ai.studio/"]


### How the Four Trust Pillars Work Together
**Pillar A — UI Dark Patterns (CCPA-13 Mapped):** Detects false urgency timers (including reset-on-refresh behavior), hidden checkout fees, pre-ticked add-ons, confirm shaming pop-ups, trick wording, and disguised ads.
**Pillar B — Dupes, Pricing Legitimacy & Data Accuracy:** Flags brand typosquats (N1KE, Adibas, Pumaa) and dupe cues (1st copy, master copy), compares listed MRP against brand fair-reference pricing, computes true effective checkout discounts, and catches title-vs-specification brand/material contradictions.
**Pillar C — Review Integrity:** Captures 48-hour abnormal review bursts, low verified-purchase ratios, sentiment-rating mismatches, and buyer counterfeit complaint cues in Indian English and Hinglish.
**Pillar D — Seller Authenticity Risk:** Evaluates seller tenure, return rate, GSTIN verification, and return policy—explicitly protecting honest new Indian MSME/D2C sellers by never flagging on seller age alone.


---


## Hybrid Data Foundation & Provenance Separation


During exploratory auditing of real public corpora, we uncovered critical structural gaps:
**100% Positive Overlap:** Every positive dark-pattern snippet in Waseda overlapped with Princeton. Deduplicating both corpora yielded **2,258 unique real texts** (1,550 train / 332 val / 376 test, strictly domain-disjoint).
**79.3% Single-Rule Skew:** 865 of the real positive instances collapsed into **CCPA_01 False Urgency**.
**4 Blind-Spot Rules (0 Real Rows):** CCPA_07 Bait and Switch, CCPA_10 Nagging, CCPA_12 SaaS Billing, and CCPA_13 Rogue Malwares had zero coverage in public datasets, and no public dataset linked Indian sneaker catalogs, hidden checkout fees, reviews, and seller history together.


To benchmark all 4 pillars without fabricating real-world prevalence claims, DarkShield AI maintains **strict provenance separation**:


| Track | Source & License | Scale | Analytical Role |
| :--- | :--- | :--- | :--- |
| **Real Public Text** | [Princeton Dark Patterns](https://github.com/aruneshmathur/dark-patterns) (GPL-3.0) + [Waseda EC-DarkPattern](https://github.com/yamanalab/ec-darkpattern) (Apache-2.0) | 2,258 deduplicated texts (1,091 pos + 1,167 benign) | Domain-disjoint real NLP dark-pattern benchmark (95.2% F1, 0 FP) |
| **Real Indian Pricing & Reviews** | PromptCloud Flipkart Products (CC BY-SA 4.0) + Salminen et al. Fake Reviews (CC BY 4.0) | 20,000 Flipkart rows + 40,432 labeled reviews | Grounding genuine Indian ₹ MRP ranges & synthetic-vs-human review patterns |
| **Regulatory Taxonomy** | India CCPA 2023 Guidelines (MoCA, Govt. of India — PIB 1983838) | 13 prohibited rules (CCPA_01–CCPA_13) + CCPA_00 Benign | Policy mapping, severity tiers, and plain-English audit rationales |
| **Synthetic Unified Testbed** (Strictly Separated) | Reproducible multi-pillar generator (seed=42) | 3,500 listings (2,473 / 537 / 490 seller-disjoint), 320 sellers (45 honest new shops), 17,857 Hinglish reviews, 3,640 balanced snippets, 200-item gold slice | Cross-pillar ablation, hard-negative Diwali sale stress testing (73 in test), calibration & threshold simulation |


### 6/6 Automated Data-Quality & Zero-Leakage Checks (PASS)
**Foreign Keys & CCPA-13 Taxonomy Integrity** — PASS
**Zero Seller Split Leakage** (no seller spans train/val/test) — PASS
**Zero Real Domain Split Leakage** (no website domain spans train/val/test) — PASS
**Zero Normalized Real Text Duplicates** (100% Princeton  Waseda overlap removed) — PASS
**Zero Exact-Text Snippet Split Leakage** — PASS
**Exact Checkout Price & Review Aggregate Parity** (Selling Price + Hidden Fee + Pre-Ticked Add-on = Checkout Total) — PASS


---


## Full Model & Ablation Benchmark (n = 490 Unseen Seller-Disjoint Test)


| Model / Strategy | Precision | Recall | F1 | Overall FPR | Honest Diwali Sale FPR (n = 73) | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Naive Keyword + Discount ≥ 45% | 51.7% | 64.6% | 57.4% | 38.9% | 95.9% (70/73) | 0.628 |
| Single-Pillar: Seller Age < 60d | 43.2% | 18.2% | 25.6% | 15.4% | 27.4% (20/73) | 0.514 |
| Single-Pillar: Discount ≥ 45% | 60.1% | 52.6% | 56.1% | 22.5% | 68.5% (50/73) | 0.651 |
| DarkShield 4-Pillar ML (t = 0.50) | 86.5% | 76.6% | 81.2% | 7.7% | 6.9% (5/73) | 0.905 |
| **DarkShield 4-Pillar High-Precision (t = 0.78)** | **96.0%** | **62.0%** | **75.3%** | **1.7%** | **2.7% (2/73)** | **0.905** |


**Anti-Overfitting Controls:** Grouped seller-disjoint and domain-disjoint holdout splits, train-only normalization and TF-IDF fitting (min_df >= 2), L2 regularization, hard-negative Diwali sale stress testing, and 10-bin probability calibration (ECE = 0.0485, Brier = 0.1088).


---


## Inside the Live Dashboard (`https://darkshield-ai.ai.studio/`)


The interactive web application exposes **5 focused compliance views** (light & dark mode, $0 runtime):


**Executive Overview:** Headline KPIs, Before-vs-After model ablation bars, public-dataset empirical skew audit, and a searchable reference table of all **13 India CCPA 2023 Dark Patterns** with real Indian enforcement precedents.
**Live Trust Scanner:** Two modes (Full 4-Pillar Sneaker Listing + Quick UI Copy Check), 4 one-click realistic Flipkart presets, sub-5 ms risk scoring, exact red/green **Linear-SHAP waterfall**, exact checkout price math, 3-zone Hybrid Router bar, and a **Tier 3 CCPA Adjudicator** (free-tier Gemini + automatic $0 deterministic CCPA-13 rubric fallback).
**Threshold & Friction Simulator:** 4 live sliders (t_high, t_low, Honest-Seller False-Flag Cost ₹, Missed-Scam Cost ₹), 1-click **Auto-Pick Cost-Optimal Cutoff**, live Precision/Recall/Honest-Sale-FPR curves, 2×2 Confusion Matrix, and 10-bin Calibration Reliability plot.
**Audit Queue Inspector:** Prioritized review table filterable by Hybrid Route and listing Archetype, paired with a Single-Listing Inspector showing checkout fee breakdown, Title-vs-Spec mismatches, seller profile, Indian English/Hinglish buyer reviews, SHAP drivers, human triage tags, and a **Load into Live What-If Scanner** button.
**Architecture & QA:** Live 6/6 automated data-quality & zero-leakage scorecard plus the 4-stage end-to-end architecture overview.


---


## Quick Start: Run Your Own Copy in 30 Seconds ($0)


### Option 1 — Open the Live App Instantly
Visit **[https://darkshield-ai.ai.studio/](https://darkshield-ai.ai.studio/)** in any browser (no installation or paid key required).


### Option 2 — Clone & Edit in Your Own Google AI Studio Workspace ($0)
Open [aistudio.google.com](https://aistudio.google.com) and go to **Build**.
Click the **+** icon at the bottom-left of the prompt box → **Import from GitHub**.
Paste `https://github.com/Saherpathan/darkshield-ai` and click **Import repository**.
AI Studio imports all files and launches your own runnable copy automatically.


### Option 3 — Run Locally
bash
git clone https://github.com/Saherpathan/darkshield-ai.git
cd darkshield-ai
npm install
npm run dev
**Zero-Key Mode ($0):** Works out of the box with no .env file via the built-in CCPA-13 Policy & SHAP Rubric fallback.
**Optional Live Gemini Mode ($0 Free Tier):** Add GEMINI_API_KEY=<your-free-ai-studio-key> in .env.local (kept strictly server-side; never exposed in browser bundles).


---


## Tech Stack


**Data & Analytics:** Python, DuckDB, SQL, scikit-learn, LightGBM, SHAP, Google Colab
**Frontend & App Platform:** React, TypeScript, Tailwind CSS, Recharts, Google AI Studio Build
**Tier 3 Borderline AI:** Google Gemini Free Tier + Deterministic CCPA-13 Policy Rubric Fallback


---


## Collaborators


Built as an equal-contribution team project for the ** Data Analytics Capstone**:


| Collaborator | Core Contributions |
| :--- | :--- |
| **Anusha Jagod** | Problem formulation, India CCPA 2023 compliance scope, & end-to-end solution design |
| **Pranathi Sri Divi** ([@Pranathi-stack](https://github.com/Pranathi-stack)) | Hybrid dataset architecture, ETL pipeline, & automated data-quality / zero-leakage validation |
| **Zashi Patil** ([@ZAPatil](https://github.com/ZAPatil)) | Evaluation methodology, analytical framework, model benchmarking, & false-positive analysis |
| **Saher Pathan** ([@Saherpathan](https://github.com/Saherpathan)) | 4-pillar modeling structure, hybrid confidence router, & interactive Google AI Studio app |
| **Meghana Kotharu** ([@MeghanaKotharu](https://github.com/MeghanaKotharu)) | Stakeholder presentations, end-to-end solution validation, & capstone documentation |


---


## Ethical Guardrails & Non-Goals


**Zero Live Scraping:** DarkShield AI never scrapes live retail websites or violates platform Terms of Service.
**Human-in-the-Loop Only:** Outputs risk tiers, SHAP attributions, and plain-English CCPA rationales to support human trust reviewers—never executes automated seller bans or takedowns.
**Honest Provenance:** Metrics from the synthetic unified sneaker testbed validate multi-pillar modeling and threshold calibration and are never presented as real-world Flipkart marketplace prevalence.


---


## License


Released under the **MIT License**. Personal open-source educational capstone project; all views and code are the authors' own. Upstream public datasets remain governed by their respective open licenses (Princeton GPL-3.0, Waseda Apache-2.0, PromptCloud CC BY-SA 4.0, Salminen CC BY 4.0).
