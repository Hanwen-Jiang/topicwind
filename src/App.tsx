import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  ChevronDown,
  Compass,
  Download,
  Languages,
  Moon,
  Share2,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaperSearchBar } from "./components/pulse/PaperSearchBar";
import { ThreeSlotLensBar } from "./components/pulse/ThreeSlotLensBar";
import { TopicGalleryView } from "./components/pulse/TopicGalleryView";
import { TopicWindLogo } from "./components/pulse/TopicWindLogo";
import {
  DEFAULT_TIME_CONFIG,
  enumerateMonths,
  enumerateYears,
  normalizeTimeAxisConfig,
} from "./shared/timeAxis";
import { INITIAL_HERO_STATS } from "./shared/initialHeroData";
import {
  REALM_RECOMMENDED_POOL,
  buildRealmUrlPath,
  parseRealmFromLocation,
} from "./shared/realmRoutes";
import { useI18n } from "./i18n/context";
import { localizePoolShortName } from "./i18n/poolShortNames";
import { useTheme } from "./theme/context";
import type { BootHandoffState } from "./mountApp";
import type {
  CuratedPackCardMeta,
  KnowledgeRealmId,
  LensQuerySpec,
  LensTabKey,
  PreprintServerId,
  RealmFilterKey,
  TimeAxisConfig,
  UniversalLensReport,
  VenuePoolMeta,
  WindowKey,
} from "./types/lens";

const PaperResults = lazy(() => import("./components/pulse/PaperResults"));

const TopicExploreReportView = lazy(() =>
  import("./components/pulse/TopicExploreReportView").then((m) => ({
    default: m.TopicExploreReportView,
  }))
);

const LensMethodologyDrawer = lazy(() =>
  import("./components/pulse/LensMethodologyDrawer").then((m) => ({
    default: m.LensMethodologyDrawer,
  }))
);

const LazyToaster = lazy(() =>
  import("@/components/ui/toaster").then((m) => ({
    default: m.Toaster,
  }))
);

const LazyTimeGranularityBar = lazy(() =>
  import("./components/pulse/TimeGranularityBar").then((m) => ({
    default: m.TimeGranularityBar,
  }))
);

const LazyThinkingLoader = lazy(() =>
  import("@/components/ui/thinking-loader").then((m) => ({
    default: m.ThinkingLoader,
  }))
);

const DEFAULT_SPEC: LensQuerySpec = {
  packId: "llm-reasoning-rl",
  poolId: "field-all-global",
  topicQuery: "",
  topicLabel: "",
  excludeTerms: [],
  overlayMethodId: undefined,
  includeArxiv: true,
  preprintServer: "auto",
  windowKey: "2022-2026",
  ...DEFAULT_TIME_CONFIG,
};

const FEATURED_SHORTCUTS = [
  { labelZh: "I · Lean 4 形式化验证", labelEn: "I · Lean 4 Formal Proofs", packId: "math-formal-verification", poolZh: "纯数与统计顶刊", poolEn: "Pure Math & Stats" },
  { labelZh: "II · 大模型推理 RL", labelEn: "II · LLM Reasoning RL", packId: "llm-reasoning-rl", poolZh: "AI 核心顶会", poolEn: "AI Core Venues" },
  { labelZh: "III · 气候临界点与碳捕集", labelEn: "III · Climate Tipping Points", packId: "earth-climate-tipping", poolZh: "地球与气候顶刊", poolEn: "Earth & Climate" },
  { labelZh: "IV · 先进芯粒集成 CFET", labelEn: "IV · Chiplet & CFET", packId: "eng-chiplet-3dic", poolZh: "芯片与制造顶刊", poolEn: "IC & Mfg Top" },
  { labelZh: "V · CRISPR 精准基因编辑", labelEn: "V · CRISPR Prime Editing", packId: "life-gene-editing", poolZh: "CNS 综合顶刊", poolEn: "CNS Flagships" },
  { labelZh: "VI · 高通量脑机接口 BCI", labelEn: "VI · High-Bandwidth BCI", packId: "bci-neural-decoding", poolZh: "医学与神经科学", poolEn: "Biomed & Neuro" },
  { labelZh: "VII · AI 监管与反垄断法", labelEn: "VII · AI Governance Law", packId: "law-ai-governance", poolZh: "法政与治理顶刊", poolEn: "Law & Policy Top" },
  { labelZh: "VIII · 数字人文计算", labelEn: "VIII · Digital Humanities", packId: "hum-digital-heritage", poolZh: "文史哲顶刊", poolEn: "Humanities Top" },
];

export function App({ bootHandoff }: { bootHandoff?: BootHandoffState } = {}) {
  const { lang, isEn, toggleLang } = useI18n();
  const { isDark, toggleTheme } = useTheme();

  const [cards, setCards] = useState<CuratedPackCardMeta[]>([]);
  const [pools, setPools] = useState<VenuePoolMeta[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string>(INITIAL_HERO_STATS.generatedAt);
  const [fullDataReady, setFullDataReady] = useState(false);
  const [activeRealm, setActiveRealm] = useState<RealmFilterKey>(
    () => parseRealmFromLocation(window.location.pathname, window.location.search) ?? "all"
  );
  const [viewMode, setViewMode] = useState<"gallery" | "report">("gallery");
  const [activeTab, setActiveTab] = useState<LensTabKey>("overview");
  const [windowKey, setWindowKey] = useState<WindowKey>("2022-2026");
  const [timeConfig, setTimeConfig] = useState<TimeAxisConfig>(DEFAULT_TIME_CONFIG);
  const [spec, setSpec] = useState<LensQuerySpec>(DEFAULT_SPEC);
  const [paperQuery, setPaperQuery] = useState(() => {
    const sp = new URLSearchParams(window.location.search);
    return sp.has("q") || sp.has("pack") ? "" : sp.get("papers")?.trim().slice(0, 350) || "";
  });
  const [paperDraft, setPaperDraft] = useState(paperQuery || bootHandoff?.searchDraft || "");
  const [trendMode, setTrendMode] = useState(Boolean(bootHandoff?.openTrends || bootHandoff?.openPool || bootHandoff?.openFilters));
  const [report, setReport] = useState<UniversalLensReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [methodologyEverOpened, setMethodologyEverOpened] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(() =>
    Boolean(bootHandoff?.openShortcuts)
  );
  const [timePopoverOpen, setTimePopoverOpen] = useState(false);
  const [toasterMounted, setToasterMounted] = useState(false);
  const [belowFoldActivated, setBelowFoldActivated] = useState(() =>
    Boolean(bootHandoff?.activateBelowFold)
  );
  const reportRequest = useRef<AbortController | null>(null);
  const cancelReport = useCallback(() => {
    reportRequest.current?.abort();
    reportRequest.current = null;
    setLoading(false);
  }, []);
  const fullDataLoadingRef = useRef(false);
  const lastAppliedSeoKeyRef = useRef<string | null>(null);

  const ensureFullGalleryData = useCallback(() => {
    if (fullDataReady || fullDataLoadingRef.current) return;
    fullDataLoadingRef.current = true;
    void import("./shared/initialGalleryData")
      .then((m) => {
        setCards(m.INITIAL_PACK_CARDS);
        setPools(m.INITIAL_BOOTSTRAP_CATALOG.pools);
        if (m.INITIAL_BOOTSTRAP_CATALOG.generatedAt) {
          setGeneratedAt(m.INITIAL_BOOTSTRAP_CATALOG.generatedAt);
        }
        setFullDataReady(true);
      })
      .catch(() => {
        fullDataLoadingRef.current = false;
      });
  }, [fullDataReady]);

  const activateBelowFold = useCallback(() => {
    ensureFullGalleryData();
    setBelowFoldActivated(true);
  }, [ensureFullGalleryData]);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (
      activeRealm !== "all" ||
      sp.has("pack") ||
      sp.has("q") ||
      bootHandoff?.fromInteraction ||
      bootHandoff?.openPool ||
      bootHandoff?.openFilters ||
      bootHandoff?.activateBelowFold
    ) {
      ensureFullGalleryData();
    }
    const warmData = () => ensureFullGalleryData();
    const revealBelowFold = () => activateBelowFold();

    const warmEvents = ["pointerdown", "mousemove"] as const;
    const revealEvents = ["scroll", "wheel", "touchmove", "keydown"] as const;
    warmEvents.forEach((ev) =>
      window.addEventListener(ev, warmData, { once: true, passive: true })
    );
    revealEvents.forEach((ev) =>
      window.addEventListener(ev, revealBelowFold, { once: true, passive: true })
    );
    return () => {
      warmEvents.forEach((ev) => window.removeEventListener(ev, warmData));
      revealEvents.forEach((ev) => window.removeEventListener(ev, revealBelowFold));
    };
  }, [activeRealm, bootHandoff, ensureFullGalleryData, activateBelowFold]);

  const notifyToast = useCallback(
    (
      kind: "success" | "error" | "info",
      title: string,
      options?: { description?: string }
    ) => {
      setToasterMounted(true);
      void import("@/components/ui/toaster").then(({ toast }) => {
        toast[kind](title, options);
      });
    },
    []
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-shortcuts-root]")) {
        setShortcutsOpen(false);
      }
      if (!target?.closest("[data-time-popover-root]")) {
        setTimePopoverOpen(false);
      }
    };
    const onPopState = () => {
      cancelReport();
      const realm = parseRealmFromLocation(window.location.pathname, window.location.search);
      const sp = new URLSearchParams(window.location.search);
      if (!sp.get("pack") && !sp.get("q")) {
        setPaperQuery(sp.get("papers")?.trim() || "");
        setPaperDraft(sp.get("papers")?.trim() || "");
        setTrendMode(false);
        setViewMode("gallery");
        setActiveRealm(realm ?? "all");
        setErrorMsg(null);
      } else {
        // Re-enter the existing deep-link loader and restore its full filter state.
        window.location.reload();
      }
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("popstate", onPopState);
      reportRequest.current?.abort();
    };
  }, [cancelReport]);

  const syncUrlParams = useCallback(
    (
      nextView: "gallery" | "report",
      nextSpec: LensQuerySpec,
      nextTab: LensTabKey,
      nextTime?: TimeAxisConfig,
      realmOverride?: RealmFilterKey
    ) => {
      const url = new URL(window.location.href);
      const currentUrlLang = url.searchParams.get("lang");
      url.search = "";
      if (currentUrlLang === "en" || lang === "en") {
        url.searchParams.set("lang", "en");
      }
      if (nextView === "gallery") {
        const targetRealm = realmOverride ?? activeRealm;
        url.pathname = targetRealm === "all" ? "/" : `/realm/${targetRealm}`;
      } else if (nextView === "report") {
        if (nextSpec.packId) {
          url.searchParams.set("pack", nextSpec.packId);
        } else {
          url.searchParams.set("pool", nextSpec.poolId);
          url.searchParams.set("q", nextSpec.topicQuery);
          if (nextSpec.topicLabel && nextSpec.topicLabel !== nextSpec.topicQuery) {
            url.searchParams.set("label", nextSpec.topicLabel);
          }
          if (nextSpec.excludeTerms.length > 0) {
            url.searchParams.set("ex", nextSpec.excludeTerms.join(","));
          }
          if (nextSpec.overlayMethodId) {
            url.searchParams.set("overlay", nextSpec.overlayMethodId);
          }
          if (nextSpec.overlayQuery && nextSpec.overlayMethodId === "custom") {
            url.searchParams.set("oq", nextSpec.overlayQuery);
          }
          url.searchParams.set("arxiv", nextSpec.includeArxiv ? "1" : "0");
          if (nextSpec.preprintServer && nextSpec.preprintServer !== "auto") {
            url.searchParams.set("pp", nextSpec.preprintServer);
          }
        }
        url.searchParams.set("w", nextSpec.windowKey);
        const cfg = normalizeTimeAxisConfig(nextTime ?? timeConfig, nextSpec.windowKey);
        if (
          cfg.granularity !== "year" ||
          cfg.bucketSize !== 1 ||
          cfg.startYear !== 2022 ||
          cfg.endYear !== 2026
        ) {
          url.searchParams.set("g", cfg.granularity);
          url.searchParams.set("step", String(cfg.bucketSize));
          url.searchParams.set(
            "from",
            cfg.granularity === "month"
              ? cfg.startMonth || `${cfg.startYear}-01`
              : String(cfg.startYear)
          );
          url.searchParams.set(
            "to",
            cfg.granularity === "month" ? cfg.endMonth || "2026-12" : String(cfg.endYear)
          );
        }
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState({}, "", url.toString());
    },
    [activeRealm, lang, timeConfig]
  );

  const findPapers = (value: string) => {
    cancelReport();
    const q = value.trim();
    setTrendMode(false);
    setErrorMsg(null);
    setPaperDraft(q);
    setPaperQuery(q);
    setViewMode("gallery");
    setTimePopoverOpen(false);
    const url = new URL(activeRealm === "all" ? "/" : "/realm/" + activeRealm, window.location.origin);
    if (lang === "en") url.searchParams.set("lang", "en");
    if (q) url.searchParams.set("papers", q);
    if (url.href !== window.location.href) window.history.pushState({}, "", url);
    window.scrollTo({ top: 0 });
  };

  const handleSelectRealm = useCallback(
    (nextRealm: RealmFilterKey) => {
      cancelReport();
      ensureFullGalleryData();
      setActiveRealm(nextRealm);
      setPaperQuery("");
      setViewMode("gallery");
      setShortcutsOpen(false);
      setTimePopoverOpen(false);
      if (
        nextRealm !== "all" &&
        nextRealm !== "convergence" &&
        nextRealm in REALM_RECOMMENDED_POOL
      ) {
        const recommendedPool = REALM_RECOMMENDED_POOL[nextRealm as KnowledgeRealmId];
        setSpec((prev) => ({
          ...prev,
          packId: undefined,
          poolId: recommendedPool,
          preprintServer: "auto",
        }));
      } else {
        setSpec(prev => ({ ...prev, poolId: DEFAULT_SPEC.poolId, packId: undefined }));
      }
      const nextPath = buildRealmUrlPath(nextRealm, window.location.search);
      window.history.pushState({}, "", nextPath);
      requestAnimationFrame(() => document.getElementById("section-focus")?.scrollIntoView({ block: "start" }));
    },
    [cancelReport, ensureFullGalleryData]
  );

  const loadStaticPack = useCallback(
    async (
      packId: string,
      preferredWindow?: WindowKey,
      preferredTab?: LensTabKey,
      preferredTime?: TimeAxisConfig
    ) => {
      ensureFullGalleryData();
      reportRequest.current?.abort();
      const current = new AbortController();
      reportRequest.current = current;
      setLoading(true);
      setErrorMsg(null);
      setShortcutsOpen(false);
      setTimePopoverOpen(false);
      try {
        const resp = await fetch(`/packs/${encodeURIComponent(packId)}.json`, { signal: current.signal });
        if (!resp.ok) {
          throw new Error(
            isEn ? `Failed to load curated pack (HTTP ${resp.status})` : `加载预设赛道包失败 (HTTP ${resp.status})`
          );
        }
        const data = (await resp.json()) as UniversalLensReport;
        if (current.signal.aborted) return null;
        const wk = preferredWindow || "2022-2026";
        const tb = preferredTab || "overview";
        const cfg = normalizeTimeAxisConfig(preferredTime, wk);
        const nextSpec: LensQuerySpec = { ...data.query, ...cfg, windowKey: wk };
        setReport(data);
        setSpec(nextSpec);
        setWindowKey(wk);
        setTimeConfig(cfg);
        setActiveTab(tb);
        setPaperQuery("");
        setViewMode("report");
        syncUrlParams("report", nextSpec, tb, cfg);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return { data, nextSpec, cfg, tb };
      } catch (err) {
        if (current.signal.aborted) return null;
        const msg = err instanceof Error ? err.message : isEn ? "Failed to load topic pack" : "加载预设赛道失败";
        setErrorMsg(msg);
        notifyToast("error", isEn ? "Load failed" : "加载失败", { description: msg });
        return null;
      } finally {
        if (reportRequest.current === current) setLoading(false);
      }
    },
    [ensureFullGalleryData, isEn, notifyToast, syncUrlParams]
  );

  const runLiveQuery = useCallback(
    async (
      nextSpec: LensQuerySpec,
      preferredTab?: LensTabKey,
      options?: {
        preservePackId?: boolean;
        silentFallback?: boolean;
        timeOverride?: TimeAxisConfig;
      }
    ) => {
      ensureFullGalleryData();
      const activeTime = normalizeTimeAxisConfig(
        options?.timeOverride ?? nextSpec,
        nextSpec.windowKey
      );
      reportRequest.current?.abort();
      const current = new AbortController();
      reportRequest.current = current;
      setLoading(true);
      setErrorMsg(null);
      const cleanSpec: LensQuerySpec = {
        ...nextSpec,
        packId: options?.preservePackId ? nextSpec.packId : undefined,
        ...activeTime,
      };
      setSpec(cleanSpec);
      setTimeConfig(activeTime);
      try {
        const params = new URLSearchParams();
        if (cleanSpec.packId) {
          params.set("pack", cleanSpec.packId);
        }
        params.set("pool", cleanSpec.poolId);
        params.set("q", cleanSpec.topicQuery);
        if (cleanSpec.excludeTerms.length > 0) {
          params.set("ex", cleanSpec.excludeTerms.join(","));
        }
        if (cleanSpec.overlayMethodId) {
          params.set("overlay", cleanSpec.overlayMethodId);
        }
        if (cleanSpec.overlayQuery && cleanSpec.overlayMethodId === "custom") {
          params.set("oq", cleanSpec.overlayQuery);
        }
        params.set("arxiv", cleanSpec.includeArxiv ? "1" : "0");
        if (cleanSpec.preprintServer && cleanSpec.preprintServer !== "auto") {
          params.set("pp", cleanSpec.preprintServer);
        }
        params.set("w", cleanSpec.windowKey);
        params.set("g", activeTime.granularity);
        params.set("step", String(activeTime.bucketSize));
        params.set(
          "from",
          activeTime.granularity === "month"
            ? activeTime.startMonth || `${activeTime.startYear}-01`
            : String(activeTime.startYear)
        );
        params.set(
          "to",
          activeTime.granularity === "month"
            ? activeTime.endMonth || "2026-12"
            : String(activeTime.endYear)
        );
        if (cleanSpec.topicLabel) {
          params.set("label", cleanSpec.topicLabel);
        }

        const resp = await fetch(`/api/lens?${params.toString()}`, { signal: current.signal });
        const contentType = resp.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error(
            isEn
              ? "Live edge API unavailable in static preview (available on Cloudflare Workers)"
              : "当前本地静态预览未挂载 Cloudflare Worker 实时接口，已保留当前本地快照"
          );
        }
        const payload = (await resp.json()) as UniversalLensReport & { error?: string; code?: string };
        if (current.signal.aborted) return;
        if (!resp.ok) {
          if (isEn && payload.code === "daily_budget") throw new Error("OpenAlex daily search budget exhausted. Cached topics are still available.");
          if (isEn && payload.code === "provider_busy") throw new Error("OpenAlex is busy. Please retry shortly.");
          throw new Error(
            payload.error ||
              (isEn ? `Edge query failed (HTTP ${resp.status})` : `实时边缘查询失败 (HTTP ${resp.status})`)
          );
        }
        const finalReport: UniversalLensReport =
          cleanSpec.packId && !payload.query.packId
            ? { ...payload, query: { ...payload.query, packId: cleanSpec.packId } }
            : payload;
        const resolvedSpec: LensQuerySpec = {
          ...cleanSpec,
          topicQuery: finalReport.query.topicQuery || cleanSpec.topicQuery,
          topicLabel: finalReport.query.topicLabel ?? cleanSpec.topicLabel,
          excludeTerms:
            finalReport.query.excludeTerms && finalReport.query.excludeTerms.length > 0
              ? finalReport.query.excludeTerms
              : cleanSpec.excludeTerms,
          translatedFrom: finalReport.query.translatedFrom ?? cleanSpec.translatedFrom,
          recommendedPoolId: finalReport.query.recommendedPoolId ?? cleanSpec.recommendedPoolId,
        };
        const tb = preferredTab || activeTab || "overview";
        setReport(finalReport);
        setSpec(resolvedSpec);
        setWindowKey(resolvedSpec.windowKey);
        setActiveTab(tb);
        setPaperQuery("");
        setViewMode("report");
        syncUrlParams("report", resolvedSpec, tb, activeTime);
        notifyToast("success", isEn ? "Live trend updated" : "实时风向已更新", {
          description: `${localizePoolShortName(finalReport.poolMeta.id, finalReport.poolMeta.shortName, lang)} · ${finalReport.cacheStatus || "LIVE"}`,
        });
      } catch (err) {
        if (current.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : isEn
              ? "Live query unavailable (switch curated packs or deploy on Cloudflare Workers)"
              : "实时查询暂不可用（纯静态模式下请切换预设赛道或部署到 Cloudflare）";
        if (options?.silentFallback) {
          notifyToast("info", isEn ? "Using cached snapshot" : "已保留当前快照渲染", {
            description: msg,
          });
        } else {
          setErrorMsg(msg);
          notifyToast("error", isEn ? "Aggregation interrupted" : "聚合中断", { description: msg });
        }
      } finally {
        if (reportRequest.current === current) setLoading(false);
      }
    },
    [activeTab, isEn, lang, notifyToast, syncUrlParams]
  );

  const handleTimeConfigChange = useCallback(
    (rawNext: TimeAxisConfig) => {
      const next = normalizeTimeAxisConfig(rawNext, windowKey);
      const nextWindowKey: WindowKey =
        next.startYear === 2021 && next.endYear === 2025 ? "2021-2025" : "2022-2026";
      const nextSpec: LensQuerySpec = {
        ...spec,
        ...next,
        windowKey: nextWindowKey,
      };
      setTimeConfig(next);
      setWindowKey(nextWindowKey);
      setSpec(nextSpec);

      const mainLayer = report?.funnel[1] || report?.funnel[0];
      const poolLayer = report?.funnel[0];
      const reqYears = enumerateYears(next.startYear, next.endYear);
      const hasAllYears = Boolean(
        report &&
          mainLayer &&
          poolLayer &&
          reqYears.every(
            (y) =>
              Object.prototype.hasOwnProperty.call(poolLayer.byYearCount, y) &&
              Object.prototype.hasOwnProperty.call(mainLayer.byYearCount, y)
          )
      );
      const reqMonths =
        next.granularity === "month"
          ? enumerateMonths(
              next.startMonth || `${next.startYear}-01`,
              next.endMonth || "2026-12"
            )
          : [];
      const hasAllMonths =
        next.granularity !== "month" ||
        Boolean(
          report?.monthlySeries &&
            reqMonths.every((m) =>
              Object.prototype.hasOwnProperty.call(report.monthlySeries!.poolByMonth, m)
            )
        );

      if (report && hasAllYears && hasAllMonths) {
        syncUrlParams("report", nextSpec, activeTab, next);
        return;
      }

      if (report) {
        syncUrlParams("report", nextSpec, activeTab, next);
        void runLiveQuery(nextSpec, activeTab, {
          preservePackId: Boolean(nextSpec.packId),
          silentFallback: true,
          timeOverride: next,
        });
      }
    },
    [activeTab, report, runLiveQuery, spec, syncUrlParams, windowKey]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const packParam = sp.get("pack");
        const qParam = sp.get("q");
        if (!packParam && !qParam) {
          if (bootHandoff?.packId) {
            await loadStaticPack(bootHandoff.packId);
          } else if (bootHandoff?.submitSearch && bootHandoff.searchDraft?.trim()) {
            const q = bootHandoff.searchDraft.trim();
            findPapers(q);
          }
          return;
        }

        const wk: WindowKey = sp.get("w") === "2021-2025" ? "2021-2025" : "2022-2026";
        const tb = (sp.get("tab") as LensTabKey) || "overview";

        const gParam = sp.get("g") === "month" ? "month" : "year";
        const stepParam = Number(sp.get("step") || "1");
        const fromParam = sp.get("from") || "";
        const toParam = sp.get("to") || "";
        let initTimeRaw: Partial<TimeAxisConfig> | undefined;
        if (fromParam || toParam || sp.has("g") || sp.has("step")) {
          const parsedFromYear = Number(fromParam.slice(0, 4));
          const parsedToYear = Number(toParam.slice(0, 4));
          initTimeRaw = {
            granularity: gParam,
            bucketSize: Number.isFinite(stepParam) && stepParam >= 1 ? stepParam : 1,
            startYear: Number.isFinite(parsedFromYear) ? parsedFromYear : 2022,
            endYear: Number.isFinite(parsedToYear) ? parsedToYear : 2026,
            startMonth: fromParam.includes("-") ? fromParam : undefined,
            endMonth: toParam.includes("-") ? toParam : undefined,
          };
        }
        const initTime = normalizeTimeAxisConfig(initTimeRaw, wk);

        if (packParam) {
          const loaded = await loadStaticPack(packParam, wk, tb, initTime);
          if (!mounted) return;
          if (
            loaded &&
            (initTime.startYear < 2021 || initTime.granularity === "month")
          ) {
            void runLiveQuery(
              { ...loaded.nextSpec, ...initTime, packId: packParam },
              tb,
              {
                preservePackId: true,
                silentFallback: true,
                timeOverride: initTime,
              }
            );
          }
        } else if (qParam) {
          const ex = (sp.get("ex") || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          const ovId = sp.get("overlay") || undefined;
          let overlayPresetQuery = ovId === "custom" ? sp.get("oq") || undefined : undefined;
          if (ovId && ovId !== "custom") {
            const { METHOD_OVERLAY_PRESETS } = await import("./shared/analytics");
            overlayPresetQuery = METHOD_OVERLAY_PRESETS.find((m) => m.id === ovId)?.query;
          }
          const rawPp = (sp.get("pp") || "auto").trim().toLowerCase();
          const ppVal: PreprintServerId | "auto" =
            rawPp === "arxiv" ||
            rawPp === "biorxiv" ||
            rawPp === "medrxiv" ||
            rawPp === "chemrxiv" ||
            rawPp === "ssrn" ||
            rawPp === "psyarxiv"
              ? rawPp
              : "auto";
          const explicitPool = sp.get("pool");
          let initialPoolId = explicitPool || DEFAULT_SPEC.poolId;
          if (!explicitPool && /[\u3400-\u9FFF]/.test(qParam)) {
            const { buildLocalQueryPlanAndSuggestions } = await import("./shared/queryPlanner");
            const localPlan = buildLocalQueryPlanAndSuggestions(qParam).plan;
            initialPoolId = localPlan?.recommendedPoolId || DEFAULT_SPEC.poolId;
          }
          await runLiveQuery(
            {
              poolId: initialPoolId,
              topicQuery: qParam,
              topicLabel: sp.get("label") || undefined,
              excludeTerms: ex,
              overlayMethodId: ovId,
              overlayQuery: overlayPresetQuery,
              includeArxiv: sp.get("arxiv") !== "0",
              preprintServer: ppVal,
              windowKey: wk,
              ...initTime,
            },
            tb,
            { timeOverride: initTime }
          );
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isEn
                ? "Failed to initialize report"
                : "初始化报告失败"
          );
        }
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visiblePoolsCount =
    pools.length > 0
      ? pools.filter((p) => !p.hiddenFromTree).length
      : INITIAL_HERO_STATS.totalTreePools;

  useEffect(() => {
    const expectedHtmlLang = lang === "en" ? "en" : "zh-CN";
    const activePool = viewMode === "report" ? pools.find((p) => p.id === spec.poolId) : undefined;
    const seoKey =
      viewMode === "gallery"
        ? `gallery|${lang}|${activeRealm}|${paperQuery}`
        : `report|${lang}|${spec.packId || ""}|${spec.poolId}|${spec.topicQuery.trim()}|${spec.topicLabel || ""}|${activePool?.shortName || ""}`;

    if (lastAppliedSeoKeyRef.current === null) {
      const sp = new URLSearchParams(window.location.search);
      if (
        viewMode === "gallery" &&
        !sp.has("pack") &&
        !sp.has("q") && !sp.has("papers") &&
        document.documentElement.lang === expectedHtmlLang
      ) {
        lastAppliedSeoKeyRef.current = seoKey;
        return;
      }
    }

    if (lastAppliedSeoKeyRef.current === seoKey) {
      return;
    }
    lastAppliedSeoKeyRef.current = seoKey;

    let cancelled = false;
    const seoPath =
      viewMode === "gallery"
        ? activeRealm === "all"
          ? "/"
          : `/realm/${activeRealm}`
        : "/";
    const seoParams = new URLSearchParams();
    if (lang === "en") {
      seoParams.set("lang", "en");
    }
    if (paperQuery) seoParams.set("papers", paperQuery);
    if (viewMode === "report") {
      if (spec.packId) {
        seoParams.set("pack", spec.packId);
      } else if (spec.topicQuery.trim()) {
        seoParams.set("q", spec.topicQuery.trim());
        seoParams.set("pool", spec.poolId);
      }
    }
    const searchStr = seoParams.toString();

    void Promise.all([import("./shared/seo"), import("./utils/seoDom")]).then(
      ([{ resolveSeoMeta }, { applyDocumentSeoMeta }]) => {
        if (cancelled) return;
        const meta = resolveSeoMeta({
          pathname: seoPath,
          search: searchStr ? `?${searchStr}` : "",
          langOverride: lang,
          topicLabelOverride: paperQuery || spec.topicLabel || spec.topicQuery || undefined,
          poolShortOverride: activePool
            ? localizePoolShortName(activePool.id, activePool.shortName, lang)
            : localizePoolShortName(spec.poolId, spec.poolId, lang),
          skipSsrBody: true,
        });
        applyDocumentSeoMeta(meta);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [
    lang,
    viewMode,
    paperQuery,
    activeRealm,
    spec.packId,
    spec.topicQuery,
    spec.topicLabel,
    spec.poolId,
    pools,
  ]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notifyToast("success", isEn ? "Share link copied" : "已复制分享链接", {
        description: isEn
          ? "Ready to share with collaborators or paste into group notes"
          : "可直接发给导师、同门或粘贴到组会纪要",
      });
    } catch {
      notifyToast("error", isEn ? "Clipboard access denied" : "无法访问剪贴板");
    }
  };

  const handleExportPng = async () => {
    if (!report) return;
    const { exportSlideCardPng } = await import("./utils/slideExport");
    exportSlideCardPng(
      report,
      timeConfig,
      window.location.href,
      lang,
      isDark ? "dark" : "light"
    );
    notifyToast("success", isEn ? "16:9 slide card generated" : "已生成 16:9 组会摘要卡", {
      description: isEn ? "Downloading PNG image..." : "PNG 图片正在下载",
    });
  };

  const scrollToSection = (id: string) => {
    if (paperQuery) findPapers("");
    activateBelowFold();
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const goGallery = () => {
    cancelReport();
    setPaperQuery("");
    setPaperDraft("");
    setTrendMode(false);
    setErrorMsg(null);
    setViewMode("gallery");
    setTimePopoverOpen(false);
    setTimeConfig(DEFAULT_TIME_CONFIG);
    setSpec((prev) => ({
      ...DEFAULT_SPEC,
      poolId:
        activeRealm !== "all" &&
        activeRealm !== "convergence" &&
        activeRealm in REALM_RECOMMENDED_POOL
          ? REALM_RECOMMENDED_POOL[activeRealm as KnowledgeRealmId]
          : DEFAULT_SPEC.poolId,
    }));
    syncUrlParams("gallery", DEFAULT_SPEC, "overview", DEFAULT_TIME_CONFIG, activeRealm);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-neutral-950 dark:bg-black dark:text-neutral-50">
      {/* Pure Monochrome Sticky Masthead */}
      <header className="sticky top-0 z-50 border-b border-neutral-200/90 bg-white/95 md:bg-white/92 md:backdrop-blur-md dark:border-neutral-800 dark:bg-black/95 dark:md:bg-black/88">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-2.5 sm:px-6 sm:py-3 lg:px-8 xl:flex-nowrap">
          <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
            <button
              type="button"
              onClick={goGallery}
              className="rounded-lg text-left transition-opacity hover:opacity-80 focus:outline-none"
            >
              <TopicWindLogo />
            </button>

            <nav className="hidden items-center gap-0.5 border-l border-neutral-200 pl-2.5 md:flex lg:pl-3 dark:border-neutral-800">
              <button
                type="button"
                onClick={goGallery}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition ${
                  viewMode === "gallery"
                    ? "bg-teal-50 font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                }`}
              >
                <Compass className={`h-3.5 w-3.5 ${viewMode === "gallery" ? "text-teal-700 dark:text-teal-400" : ""}`} />
                <span>{isEn ? "Trends" : "风向广场"}</span>
              </button>

              {viewMode === "gallery" ? (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-ranking")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Rankings" : "加权排行"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-tracks")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn
                      ? `Topics (${fullDataReady ? cards.length : INITIAL_HERO_STATS.totalTracks})`
                      : `全部赛道 (${fullDataReady ? cards.length : INITIAL_HERO_STATS.totalTracks})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-pools")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? `Pools (${visiblePoolsCount})` : `刊会底座 (${visiblePoolsCount})`}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-timeline")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Trajectory" : "趋势主曲线"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-breakdown")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Subtopics & Venues" : "细分与选刊"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-papers")}
                    className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Papers & Audit" : "论文与口径"}
                  </button>
                </>
              )}

              <div className="relative" data-shortcuts-root>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen((v) => !v)}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                >
                  <span>{isEn ? "Featured" : "精选速达"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                </button>
                {shortcutsOpen && (
                  <div className="tw-popover-enter absolute left-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                      {isEn ? "8-Realm Featured Tracks" : "八大总域精选风向样本"}
                    </div>
                    {FEATURED_SHORTCUTS.map((sc) => (
                      <button
                        key={sc.packId}
                        type="button"
                        onClick={() => loadStaticPack(sc.packId)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition hover:bg-teal-50 hover:text-teal-900 dark:text-neutral-200 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                      >
                        <span className="truncate font-medium">{isEn ? sc.labelEn : sc.labelZh}</span>
                        <span className="shrink-0 text-[10.5px] text-neutral-600 dark:text-neutral-400">
                          {isEn ? sc.poolEn : sc.poolZh}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </div>

          {viewMode === "report" && report && (
            <div className="order-3 flex w-full items-center justify-between gap-1 border-t border-neutral-100 pt-2 sm:order-2 sm:ml-auto sm:w-auto sm:justify-end sm:gap-2 sm:border-0 sm:pt-0 dark:border-neutral-800/80">
              <div className="relative shrink-0" data-time-popover-root>
                <button
                  type="button"
                  onClick={() => setTimePopoverOpen((v) => !v)}
                  aria-expanded={timePopoverOpen}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-1.5 py-1 text-[11px] font-medium whitespace-nowrap text-neutral-800 shadow-2xs transition hover:border-teal-600/40 hover:text-teal-800 sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:text-teal-300"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  <span className="font-mono-num">
                    {timeConfig.startYear}–{timeConfig.endYear}
                    {timeConfig.endYear >= 2026 ? "*" : ""}
                  </span>
                  <span className="rounded bg-neutral-100 px-1 py-0.5 text-[10px] font-semibold text-neutral-600 sm:px-1.5 sm:text-[10.5px] dark:bg-neutral-800 dark:text-neutral-300">
                    {timeConfig.granularity === "month"
                      ? isEn
                        ? "1M"
                        : "按月"
                      : timeConfig.bucketSize === 1
                        ? isEn
                          ? "1Y"
                          : "1年"
                        : isEn
                          ? `${timeConfig.bucketSize}Y`
                          : `${timeConfig.bucketSize}年`}
                  </span>
                  <ChevronDown className="h-3 w-3 text-neutral-400 sm:h-3.5 sm:w-3.5" />
                </button>
                {timePopoverOpen && (
                  <div className="tw-popover-enter fixed inset-x-3 top-24 z-50 rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[min(92vw,540px)] dark:border-neutral-800 dark:bg-neutral-950">
                    <Suspense fallback={null}>
                      <LazyTimeGranularityBar
                        compact
                        config={timeConfig}
                        onChange={(next) => handleTimeConfigChange(next)}
                        loading={loading}
                        partialYear={report.partialYear}
                      />
                    </Suspense>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 !px-1.5 sm:!px-2"
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setMethodologyEverOpened(true);
                    setMethodologyOpen(true);
                  }}
                >
                  <span className="sm:hidden">{isEn ? "Method" : "口径"}</span>
                  <span className="hidden sm:inline">{isEn ? "Methodology" : "统计口径"}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0 !px-1.5 sm:!px-2"
                  icon={<Share2 className="h-3.5 w-3.5" />}
                  onClick={handleCopyShare}
                >
                  {isEn ? "Share" : "分享"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0 !px-1.5 sm:!px-2"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={handleExportPng}
                >
                  <span className="sm:hidden">{isEn ? "PNG" : "卡片"}</span>
                  <span className="hidden sm:inline">{isEn ? "Slide PNG" : "组会卡片"}</span>
                </Button>
              </div>
            </div>
          )}

          <div className="order-2 flex shrink-0 items-center gap-1 sm:order-3 sm:gap-2">
            {(viewMode !== "report" || !report) && (
              <>
                <div className="relative md:hidden" data-shortcuts-root>
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium whitespace-nowrap text-neutral-700 shadow-2xs transition hover:border-teal-600/40 hover:text-teal-800 sm:px-2.5 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:text-teal-300"
                  >
                    <span>{isEn ? "Featured" : "精选"}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                  </button>
                  {shortcutsOpen && (
                    <div className="tw-popover-enter absolute right-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                      <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                        {isEn ? "8-Realm Featured Tracks" : "八大总域精选风向样本"}
                      </div>
                      {FEATURED_SHORTCUTS.map((sc) => (
                        <button
                          key={sc.packId}
                          type="button"
                          onClick={() => loadStaticPack(sc.packId)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition hover:bg-teal-50 hover:text-teal-900 dark:text-neutral-200 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                        >
                          <span className="truncate font-medium">{isEn ? sc.labelEn : sc.labelZh}</span>
                          <span className="shrink-0 text-[10.5px] text-neutral-600 dark:text-neutral-400">
                            {isEn ? sc.poolEn : sc.poolZh}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="hidden items-center gap-2 text-xs text-neutral-500 sm:flex dark:text-neutral-400">
                  <Badge tone="neutral">
                    {isEn ? "topicwind.com · OpenAlex 250M+ Works" : "topicwind.com · OpenAlex 2.5亿+ 文献"}
                  </Badge>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark
                  ? isEn
                    ? "Switch to light mode"
                    : "切换浅色模式"
                  : isEn
                    ? "Switch to dark mode"
                    : "切换深色模式"
              }
              title={
                isDark
                  ? isEn
                    ? "Switch to light mode"
                    : "切换浅色模式"
                  : isEn
                    ? "Switch to dark mode"
                    : "切换深色模式"
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-2xs transition hover:border-teal-600/40 hover:bg-teal-50/50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:bg-teal-500/15"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-neutral-700" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={isEn ? "中文 — Switch to Chinese" : "EN — Switch to English"}
              title={isEn ? "Switch to Chinese (中文)" : "Switch to English (EN)"}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 shadow-2xs transition hover:border-teal-600/40 hover:bg-teal-50/50 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
            >
              <Languages className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isEn ? "中文" : "EN"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Views */}
      {viewMode === "gallery" || !report ? (
        <main>
          {(errorMsg || loading) && (
            <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
              {errorMsg && (
                <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {loading && (
                <div className="mb-3 flex justify-center">
                  <Suspense fallback={null}>
                    <LazyThinkingLoader
                      phases={
                        isEn
                          ? [
                              "Compiling safe OpenAlex boolean query",
                              "Mounting deduplicated pool baseline denominators",
                              "Aggregating share trajectories & half-life calibration",
                              "Cross-checking routed preprint lead-lag differential",
                            ]
                          : [
                              "编译 OpenAlex 安全检索式",
                              "挂载所选刊会去重分母表",
                              "并发聚合逐年渗透率与半衰期校准",
                              "对比多预印本前哨时滞 (arXiv/bioRxiv/medRxiv/ChemRxiv/SSRN/PsyArXiv)",
                            ]
                      }
                      interval={1100}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          )}

          <TopicGalleryView
            cards={cards}
            pools={pools}
            fullDataReady={fullDataReady}
            belowFoldActivated={belowFoldActivated}
            onActivateBelowFold={activateBelowFold}
            activeRealm={activeRealm}
            onSelectRealm={handleSelectRealm}
            onFind={findPapers}
            paperResults={
              paperQuery ? (
                <Suspense fallback={
                  <div className="mx-auto max-w-5xl p-6" role="status">
                    {isEn ? "Finding papers…" : "正在检索论文…"}
                  </div>
                }>
                  <PaperResults
                    key={paperQuery}
                    query={paperQuery}
                    onBack={() => findPapers("")}
                    onSearch={findPapers}
                    onTrends={(q) => runLiveQuery({
                      ...DEFAULT_SPEC,
                      packId: undefined,
                      topicQuery: q,
                      topicLabel: paperQuery.slice(0, 80),
                      translatedFrom: q === paperQuery ? undefined : paperQuery,
                      includeArxiv: false,
                    })}
                  />
                </Suspense>
              ) : null
            }
            heroSearchBar={
              <PaperSearchBar
                trends={trendMode}
                value={paperDraft}
                onChange={setPaperDraft}
                active={!!paperQuery}
                autoFocus={bootHandoff?.focusSearch}
                onSearch={findPapers}
                onMode={(next) => {
                  if (next && paperQuery) {
                    findPapers("");
                    setPaperDraft(paperDraft);
                  }
                  setTrendMode(next);
                }}
                trendForm={
                  <ThreeSlotLensBar
                    variant="hero"
                    pools={pools}
                    spec={spec}
                    loading={loading}
                    onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
                    onSelectPack={(packId) => loadStaticPack(packId)}
                    onEnsurePools={ensureFullGalleryData}
                    initialSearchDraft={paperDraft}
                    onDraftChange={setPaperDraft}
                    autoFocusSearch={bootHandoff?.focusSearch}
                    initialOpenPool={bootHandoff?.openPool}
                    initialOpenFilters={bootHandoff?.openFilters}
                  />
                }
              />
            }
            onSelectPack={(packId) => loadStaticPack(packId)}
            onQuickExplorePool={(poolId, topicQuery) =>
              runLiveQuery({
                ...spec,
                packId: undefined,
                poolId,
                topicQuery,
                topicLabel: topicQuery.replace(/[()"]/g, "").trim().slice(0, 36),
              })
            }
            onSelectPoolPreset={(poolId) => {
              setTrendMode(true);
              setSpec((prev) => ({ ...prev, poolId, packId: undefined }));
              window.scrollTo({ top: 0, behavior: "smooth" });
              notifyToast("info", isEn ? "Venue pool selected" : "已选中底座池", {
                description: isEn
                  ? 'Enter your English research topic above and click "Explore"'
                  : "请在顶部搜索框输入英文研究方向关键词后点击「探索趋势」",
              });
            }}
          />
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <ThreeSlotLensBar
            variant="explore"
            pools={pools}
            spec={spec}
            loading={loading}
            onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
            onBackToGallery={goGallery}
            onEnsurePools={ensureFullGalleryData}
          />

          {errorMsg && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading && (
            <div className="mb-5 flex justify-center">
              <Suspense fallback={null}>
                <LazyThinkingLoader
                  phases={
                    isEn
                      ? [
                          "Compiling safe OpenAlex boolean query",
                          "Mounting deduplicated pool baseline denominators",
                          "Aggregating share trajectories & half-life calibration",
                          "Cross-checking routed preprint lead-lag differential",
                        ]
                      : [
                          "编译 OpenAlex 安全检索式",
                          "挂载所选刊会去重分母表",
                          "并发聚合逐年渗透率与半衰期校准",
                          "对比多预印本前哨时滞 (arXiv/bioRxiv/medRxiv/ChemRxiv/SSRN/PsyArXiv)",
                        ]
                  }
                  interval={1100}
                />
              </Suspense>
            </div>
          )}

          <Suspense
            fallback={
              <div className="flex justify-center py-12">
                <LazyThinkingLoader
                  phases={
                    isEn
                      ? ["Rendering multi-axis telemetry report..."]
                      : ["渲染多维趋势深度报告..."]
                  }
                  interval={1100}
                />
              </div>
            }
          >
            <TopicExploreReportView
              key={report.generatedAt + report.query.topicQuery}
              onFindPapers={() => findPapers(spec.translatedFrom || report.query.topicQuery)}
              report={report}
              windowKey={windowKey}
              timeConfig={timeConfig}
              onTimeConfigChange={handleTimeConfigChange}
              loading={loading}
              onDrillTopic={(topicName) =>
                runLiveQuery(
                  {
                    ...spec,
                    packId: undefined,
                    topicQuery: `"${topicName}"`,
                    topicLabel: topicName,
                  },
                  "overview",
                  { timeOverride: timeConfig }
                )
              }
              onEnableArxivAndRun={() =>
                runLiveQuery(
                  { ...spec, packId: undefined, includeArxiv: true },
                  "leadlag",
                  { timeOverride: timeConfig }
                )
              }
              onApplyOverlayMethod={(methodId) => {
                void import("./shared/analytics").then(({ METHOD_OVERLAY_PRESETS }) => {
                  const preset = METHOD_OVERLAY_PRESETS.find((m) => m.id === methodId);
                  void runLiveQuery(
                    {
                      ...spec,
                      packId: undefined,
                      overlayMethodId: methodId,
                      overlayQuery: preset?.query,
                    },
                    "overview",
                    { timeOverride: timeConfig }
                  );
                });
              }}
              onAddExclusionAndRun={(term) => {
                const nextEx = Array.from(new Set([...spec.excludeTerms, term])).slice(0, 6);
                runLiveQuery(
                  { ...spec, packId: undefined, excludeTerms: nextEx },
                  "audit",
                  { timeOverride: timeConfig }
                );
              }}
            />
          </Suspense>
        </main>
      )}

      <footer className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-4 py-6 text-xs text-neutral-600 sm:px-6 lg:px-8 dark:border-neutral-800 dark:text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn ? "TopicWind" : "TopicWind · 知风"}
          </span>
          <span>(topicwind.com)</span>
          <span>·</span>
          <span>
            {isEn
              ? "Paper discovery & trends"
              : "论文检索与学术趋势"}
          </span>
        </div>
        <div>
          {isEn
            ? `OpenAlex · Crossref · Trend baseline ${generatedAt.slice(0, 10) || "—"}`
            : `OpenAlex · Crossref · 趋势基线 ${generatedAt.slice(0, 10) || "—"}`}
        </div>
      </footer>

      {(methodologyEverOpened || methodologyOpen) && (
        <Suspense fallback={null}>
          <LensMethodologyDrawer
            open={methodologyOpen}
            onClose={() => setMethodologyOpen(false)}
            report={report}
          />
        </Suspense>
      )}

      {toasterMounted && (
        <Suspense fallback={null}>
          <LazyToaster position="bottom-right" />
        </Suspense>
      )}
    </div>
  );
}

export default App;
