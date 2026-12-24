import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { ProvenanceBanner } from './components/ProvenanceBanner';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { LiveTrustScanner } from './components/LiveTrustScanner';
import { ThresholdSimulator } from './components/ThresholdSimulator';
import { AuditQueueInspector, StoredDecision } from './components/AuditQueueInspector';
import { ArchitectureQA } from './components/ArchitectureQA';
import { AUDIT_LISTINGS_28, RichAuditListing } from './data/auditListingsData';
import { SneakerListingInput } from './lib/scorer';
import { ListingScanInput, QueueDecision, TabId } from './types/darkshield';

const STORAGE_THEME_KEY = 'darkshield_theme';
const STORAGE_DECISIONS_KEY = 'darkshield_queue_decisions_v2';
const STORAGE_EXTRA_QUEUE_KEY = 'darkshield_queue_extra_v2';
const STORAGE_THRESHOLD_KEY = 'darkshield_threshold_v1';
const STORAGE_TLOW_KEY = 'darkshield_tlow_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeThreshold, setActiveThreshold] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_THRESHOLD_KEY));
      if (!Number.isNaN(saved) && saved >= 0.5 && saved <= 0.95) return saved;
    } catch {
      // ignore storage failure
    }
    return 0.78;
  });

  const [tLow, setTLow] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_TLOW_KEY));
      if (!Number.isNaN(saved) && saved >= 0.1 && saved <= 0.45) return saved;
    } catch {
      // ignore storage failure
    }
    return 0.25;
  });

  const [extraListings, setExtraListings] = useState<RichAuditListing[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_EXTRA_QUEUE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RichAuditListing[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage failure
    }
    return [];
  });

  const [decisions, setDecisions] = useState<Record<string, StoredDecision>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_DECISIONS_KEY);
      if (raw) return JSON.parse(raw) as Record<string, StoredDecision>;
    } catch {
      // ignore storage failure
    }
    return {
      'AQ-222': {
        decision: 'Approved',
        reviewerNote: 'Verified authorized seller invoice and seasonal Diwali markdown.',
        reviewerName: 'Ananya Kulkarni',
        decidedAt: '24 Dec, 10:02 IST',
      },
    };
  });

  const [scannerHandoff, setScannerHandoff] = useState<SneakerListingInput | null>(null);
  const [scannerHandoffSeq, setScannerHandoffSeq] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_THRESHOLD_KEY, String(activeThreshold));
    } catch {
      // ignore
    }
  }, [activeThreshold]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_TLOW_KEY, String(tLow));
    } catch {
      // ignore
    }
  }, [tLow]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DECISIONS_KEY, JSON.stringify(decisions));
    } catch {
      // ignore
    }
  }, [decisions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_EXTRA_QUEUE_KEY, JSON.stringify(extraListings));
    } catch {
      // ignore
    }
  }, [extraListings]);

  const allListings = [...extraListings, ...AUDIT_LISTINGS_28];

  const handleSendToQueue = (scanInput: ListingScanInput) => {
    const newId = `AQ-U${extraListings.length + 1}`;
    const listing: RichAuditListing = {
      queueId: newId,
      listingId: scanInput.id || `FLK-SNK-${Math.floor(100 + Math.random() * 899)}`,
      archetype: 'Borderline Ambiguous Copy',
      sellerName: scanInput.sellerName || 'Submitted Seller',
      titleMaterial: scanInput.titleMaterial || 'Sneaker Upper',
      specMaterial: scanInput.specMaterial || 'Sneaker Upper',
      auditRationale: 'Manually submitted from Live Trust Scanner for human review and disposition.',
      sampleReviews: [
        {
          author: 'Scanner Fixture',
          rating: 4,
          verified: true,
          text: 'Submitted interactively from Tab 2 — inspect attributes and checkout copy above.',
          date: 'Today',
        },
        {
          author: 'Human Policy Gate',
          rating: 4,
          verified: true,
          text: 'No automated seller bans; analyst sign-off required before any platform action.',
          date: 'Today',
        },
      ],
      input: {
        id: scanInput.id,
        title: scanInput.title,
        claimedBrand: scanInput.claimedBrand,
        specBrand: scanInput.specBrand,
        listedMrpInr: scanInput.mrpInr || 1999,
        sellingPriceInr: scanInput.sellingPriceInr || 1499,
        fairMrpInr: scanInput.categoryMedianInr || 1999,
        hiddenCheckoutFeeInr: scanInput.convenienceFeeInr || 0,
        preTickedAddonInr: scanInput.hasPrecheckedAddon ? 99 : 0,
        sellerAccountAgeDays: scanInput.sellerAgeDays || 120,
        sellerReturnRatePct: scanInput.returnRatePct || 12,
        returnPolicy: '7-Day Refund',
        verifiedPurchaseReviewPct: Math.max(0, 100 - (scanInput.unverifiedBuyerPct || 20)),
        counterfeitComplaintPct: scanInput.duplicatePhraseCount >= 8 ? 32 : 4,
        uiCopy: `${scanInput.promoCopy} ${scanInput.checkoutCopy}`.trim(),
        officialBrandWarranty: /official\s+brand\s+warranty/i.test(scanInput.promoCopy),
        sellerGstinVerified: scanInput.sellerAgeDays >= 90,
        hasCountdownTimer: /ends?\s+in\s+\d|expires?\s+in/i.test(scanInput.promoCopy),
        timerResetsOnRefresh: false,
      },
    };
    setExtraListings((prev) => [listing, ...prev]);
  };

  const handleUpdateDecision = (
    queueId: string,
    decision: QueueDecision,
    note: string,
    reviewerName: string
  ) => {
    const decidedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    setDecisions((prev) => ({
      ...prev,
      [queueId]: {
        decision,
        reviewerNote: note,
        reviewerName,
        decidedAt: `${decidedAt} IST`,
      },
    }));
  };

  const handleResetDecisions = () => {
    setDecisions({});
    setExtraListings([]);
  };

  const handleLoadIntoScanner = (input: SneakerListingInput) => {
    setScannerHandoff({ ...input });
    setScannerHandoffSeq((prev) => prev + 1);
    setActiveTab('scanner');
  };

  const pendingQueueCount = allListings.filter(
    (item) => !decisions[item.queueId] || decisions[item.queueId].decision === 'Pending'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        pendingQueueCount={pendingQueueCount}
      />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <ProvenanceBanner />

        {activeTab === 'overview' && (
          <ExecutiveOverview onNavigateTab={setActiveTab} />
        )}
        {activeTab === 'scanner' && (
          <LiveTrustScanner
            activeThreshold={activeThreshold}
            onChangeThreshold={setActiveThreshold}
            onSendToQueue={handleSendToQueue}
            externalListing={scannerHandoff}
            externalLoadSeq={scannerHandoffSeq}
          />
        )}
        {activeTab === 'simulator' && (
          <ThresholdSimulator
            activeThreshold={activeThreshold}
            onChangeThreshold={setActiveThreshold}
            tLow={tLow}
            onChangeTLow={setTLow}
          />
        )}
        {activeTab === 'queue' && (
          <AuditQueueInspector
            listings={allListings}
            decisions={decisions}
            tHigh={activeThreshold}
            tLow={tLow}
            onUpdateDecision={handleUpdateDecision}
            onResetDecisions={handleResetDecisions}
            onLoadIntoScanner={handleLoadIntoScanner}
          />
        )}
        {activeTab === 'architecture' && <ArchitectureQA />}
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
          <span>DarkShield AI · CCPA 2023 E-Commerce Trust Audit Workspace</span>
          <span>
            Public text benchmarks: Princeton + Waseda (2,258 unique texts) · Multi-pillar sneaker split: 490 unseen seller-disjoint test points
          </span>
        </div>
      </footer>
    </div>
  );
}
