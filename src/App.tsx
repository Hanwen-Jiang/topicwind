import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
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
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { Toaster, toast } from "@/components/ui/toaster";
import { LensMethodologyDrawer } from "./components/pulse/LensMethodologyDrawer";
import { ThreeSlotLensBar } from "./components/pulse/ThreeSlotLensBar";
import { TopicExploreReportView } from "./components/pulse/TopicExploreReportView";
import { TopicGalleryView } from "./components/pulse/TopicGalleryView";
import { TopicWindLogo } from "./components/pulse/TopicWindLogo";
import { METHOD_OVERLAY_PRESETS } from "./shared/analytics";
import { useI18n } from "./i18n/context";
import { localizePoolShortName } from "./i18n/catalog";
import { useTheme } from "./theme/context";
import type {
  CuratedPackCardMeta,
  LensQuerySpec,
  LensTabKey,
  UniversalLensReport,
  VenueBaselineCatalog,
  WindowKey,
} from "./types/lens";
import { exportSlideCardPng } from "./utils/slideExport";

const DEFAULT_SPEC: LensQuerySpec = {
  packId: "llm-reasoning-rl",
  poolId: "ai-core",
  topicQuery: "",
  topicLabel: "",
  excludeTerms: [],
  overlayMethodId: undefined,
  includeArxiv: true,
  windowKey: "2022-2026",
};

const FEATURED_SHORTCUTS = [
  { labelZh: "大模型推理 · RL", labelEn: "LLM Reasoning · RL", packId: "llm-reasoning-rl", poolZh: "AI 核心顶会", poolEn: "AI Core Venues" },
  { labelZh: "AI 智能体 · Agents", labelEn: "AI Agents", packId: "ai-agents", poolZh: "AI 核心顶会", poolEn: "AI Core Venues" },
  { labelZh: "具身智能 · VLA", labelEn: "Embodied VLA", packId: "embodied-vla", poolZh: "CV / 机器人", poolEn: "CV / Robotics" },
  { labelZh: "空间单细胞 · CNS", labelEn: "Spatial Single-Cell", packId: "spatial-single-cell", poolZh: "CNS 顶刊", poolEn: "CNS Flagships" },
  { labelZh: "钙钛矿与固态电池", labelEn: "Perovskite & Batteries", packId: "perovskite-solid-battery", poolZh: "物理材料化学", poolEn: "Phys & Materials" },
  { labelZh: "AI 蛋白设计", labelEn: "AI Protein Design", packId: "ai4science-protein", poolZh: "AI × 生命", poolEn: "AI × Biology" },
  { labelZh: "量子纠错与容错计算", labelEn: "Quantum Error Correction", packId: "quantum-error-computing", poolZh: "数理全库", poolEn: "Physics & Math" },
  { labelZh: "生成式 AI 劳动经济", labelEn: "GenAI Labor Economics", packId: "genai-econ-labor", poolZh: "经管顶刊", poolEn: "Econ Flagships" },
];

export function App() {
  const { lang, isEn, toggleLang } = useI18n();
  const { isDark, toggleTheme } = useTheme();

  const [catalog, setCatalog] = useState<VenueBaselineCatalog | null>(null);
  const [cards, setCards] = useState<CuratedPackCardMeta[]>([]);
  const [viewMode, setViewMode] = useState<"gallery" | "report">("gallery");
  const [activeTab, setActiveTab] = useState<LensTabKey>("overview");
  const [windowKey, setWindowKey] = useState<WindowKey>("2022-2026");
  const [spec, setSpec] = useState<LensQuerySpec>(DEFAULT_SPEC);
  const [report, setReport] = useState<UniversalLensReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-shortcuts-root]")) {
        setShortcutsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const syncUrlParams = useCallback(
    (nextView: "gallery" | "report", nextSpec: LensQuerySpec, nextTab: LensTabKey) => {
      const url = new URL(window.location.href);
      const currentUrlLang = url.searchParams.get("lang");
      url.search = "";
      if (currentUrlLang === "en" || currentUrlLang === "zh") {
        url.searchParams.set("lang", currentUrlLang);
      } else {
        url.searchParams.set("lang", lang);
      }
      if (nextView === "report") {
        if (nextSpec.packId) {
          url.searchParams.set("pack", nextSpec.packId);
        } else {
          url.searchParams.set("pool", nextSpec.poolId);
          url.searchParams.set("q", nextSpec.topicQuery);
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
        }
        url.searchParams.set("w", nextSpec.windowKey);
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState({}, "", url.toString());
    },
    [lang]
  );

  const loadStaticPack = useCallback(
    async (packId: string, preferredWindow?: WindowKey, preferredTab?: LensTabKey) => {
      setLoading(true);
      setErrorMsg(null);
      setShortcutsOpen(false);
      try {
        const resp = await fetch(`/packs/${encodeURIComponent(packId)}.json`);
        if (!resp.ok) {
          throw new Error(
            isEn ? `Failed to load curated pack (HTTP ${resp.status})` : `加载预设赛道包失败 (HTTP ${resp.status})`
          );
        }
        const data = (await resp.json()) as UniversalLensReport;
        const wk = preferredWindow || "2022-2026";
        const tb = preferredTab || "overview";
        const nextSpec: LensQuerySpec = { ...data.query, windowKey: wk };
        setReport(data);
        setSpec(nextSpec);
        setWindowKey(wk);
        setActiveTab(tb);
        setViewMode("report");
        syncUrlParams("report", nextSpec, tb);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        const msg = err instanceof Error ? err.message : isEn ? "Failed to load topic pack" : "加载预设赛道失败";
        setErrorMsg(msg);
        toast.error(isEn ? "Load failed" : "加载失败", { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [isEn, syncUrlParams]
  );

  const runLiveQuery = useCallback(
    async (nextSpec: LensQuerySpec, preferredTab?: LensTabKey) => {
      setLoading(true);
      setErrorMsg(null);
      const cleanSpec: LensQuerySpec = { ...nextSpec, packId: undefined };
      setSpec(cleanSpec);
      try {
        const params = new URLSearchParams();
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
        params.set("w", cleanSpec.windowKey);
        if (cleanSpec.topicLabel) {
          params.set("label", cleanSpec.topicLabel);
        }

        const resp = await fetch(`/api/lens?${params.toString()}`);
        const payload = (await resp.json()) as UniversalLensReport & { error?: string };
        if (!resp.ok) {
          throw new Error(
            payload.error ||
              (isEn ? `Edge query failed (HTTP ${resp.status})` : `实时边缘查询失败 (HTTP ${resp.status})`)
          );
        }
        const tb = preferredTab || activeTab || "overview";
        setReport(payload);
        setWindowKey(cleanSpec.windowKey);
        setActiveTab(tb);
        setViewMode("report");
        syncUrlParams("report", cleanSpec, tb);
        toast.success(isEn ? "Live trend updated" : "实时风向已更新", {
          description: `${localizePoolShortName(payload.poolMeta.id, payload.poolMeta.shortName, lang)} · ${payload.cacheStatus || "LIVE"}`,
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : isEn
              ? "Live query unavailable (switch curated packs or deploy on Cloudflare Workers)"
              : "实时查询暂不可用（纯静态模式下请切换预设赛道或部署到 Cloudflare）";
        setErrorMsg(msg);
        toast.error(isEn ? "Aggregation interrupted" : "聚合中断", { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [activeTab, isEn, lang, syncUrlParams]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [catResp, packResp] = await Promise.all([
          fetch("/catalog/venue_pools_baseline.json"),
          fetch("/packs/index.json"),
        ]);
        if (!mounted) return;
        if (catResp.ok) {
          setCatalog((await catResp.json()) as VenueBaselineCatalog);
        }
        if (packResp.ok) {
          setCards((await packResp.json()) as CuratedPackCardMeta[]);
        }

        const sp = new URLSearchParams(window.location.search);
        const packParam = sp.get("pack");
        const qParam = sp.get("q");
        const wk = sp.get("w") === "2021-2025" ? "2021-2025" : "2022-2026";
        const tb = (sp.get("tab") as LensTabKey) || "overview";
        if (packParam) {
          await loadStaticPack(packParam, wk, tb);
        } else if (qParam) {
          const ex = (sp.get("ex") || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          const ovId = sp.get("overlay") || undefined;
          const preset = METHOD_OVERLAY_PRESETS.find((m) => m.id === ovId);
          await runLiveQuery(
            {
              poolId: sp.get("pool") || "ai-core",
              topicQuery: qParam,
              excludeTerms: ex,
              overlayMethodId: ovId,
              overlayQuery: ovId === "custom" ? sp.get("oq") || undefined : preset?.query,
              includeArxiv: sp.get("arxiv") !== "0",
              windowKey: wk,
            },
            tb
          );
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isEn
                ? "Failed to initialize catalog"
                : "初始化目录失败"
          );
        }
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pools = catalog?.pools || [];

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(isEn ? "Share link copied" : "已复制分享链接", {
        description: isEn
          ? "Ready to share with collaborators or paste into group notes"
          : "可直接发给导师、同门或粘贴到组会纪要",
      });
    } catch {
      toast.error(isEn ? "Clipboard access denied" : "无法访问剪贴板");
    }
  };

  const handleExportPng = () => {
    if (!report) return;
    exportSlideCardPng(
      report,
      windowKey,
      window.location.href,
      lang,
      isDark ? "dark" : "light"
    );
    toast.success(isEn ? "16:9 slide card generated" : "已生成 16:9 组会摘要卡", {
      description: isEn ? "Downloading PNG image..." : "PNG 图片正在下载",
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const goGallery = () => {
    setViewMode("gallery");
    setSpec(DEFAULT_SPEC);
    syncUrlParams("gallery", DEFAULT_SPEC, "overview");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-neutral-950 dark:bg-black dark:text-neutral-50">
      {/* Pure Monochrome Sticky Masthead */}
      <header className="sticky top-0 z-50 border-b border-neutral-200/90 bg-white/92 backdrop-blur-md dark:border-neutral-800 dark:bg-black/88">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={goGallery}
              className="rounded-lg text-left transition-opacity hover:opacity-80 focus:outline-none"
            >
              <TopicWindLogo />
            </button>

            <nav className="hidden items-center gap-1 border-l border-neutral-200 pl-4 md:flex dark:border-neutral-800">
              <button
                type="button"
                onClick={goGallery}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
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
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Rankings" : "加权排行"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-tracks")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? `Topics (${cards.length || 16})` : `全部赛道 (${cards.length || 16})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-pools")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? `Pools (${pools.length || 15})` : `刊会底座 (${pools.length || 15})`}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-timeline")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Trajectory" : "趋势主曲线"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-breakdown")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Subtopics & Venues" : "细分与选刊"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("section-papers")}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                  >
                    {isEn ? "Papers & Audit" : "论文与口径"}
                  </button>
                </>
              )}

              <div className="relative" data-shortcuts-root>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                >
                  <span>{isEn ? "Featured" : "精选速达"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                </button>
                {shortcutsOpen && (
                  <div className="absolute left-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                      {isEn ? "Featured Research Tracks" : "精选跨学科风向样本"}
                    </div>
                    {FEATURED_SHORTCUTS.map((sc) => (
                      <button
                        key={sc.packId}
                        type="button"
                        onClick={() => loadStaticPack(sc.packId)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition hover:bg-teal-50 hover:text-teal-900 dark:text-neutral-200 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                      >
                        <span className="font-medium">{isEn ? sc.labelEn : sc.labelZh}</span>
                        <span className="text-[10.5px] text-neutral-400 dark:text-neutral-500">
                          {isEn ? sc.poolEn : sc.poolZh}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            {viewMode === "report" && report ? (
              <>
                <div className="max-w-full min-w-0">
                  <SegmentedControl
                    aria-label={isEn ? "Time window" : "统计时间窗"}
                    size="sm"
                    variant="tray"
                    value={windowKey}
                    onChange={(wk) => {
                      setWindowKey(wk);
                      const next = { ...spec, windowKey: wk };
                      setSpec(next);
                      syncUrlParams("report", next, activeTab);
                    }}
                    options={[
                      { value: "2022-2026", label: "2022–2026" },
                      { value: "2021-2025", label: "2021–2025" },
                    ]}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  onClick={() => setMethodologyOpen(true)}
                >
                  {isEn ? "Methodology" : "统计口径"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Share2 className="h-3.5 w-3.5" />}
                  onClick={handleCopyShare}
                >
                  {isEn ? "Share" : "分享"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={handleExportPng}
                >
                  {isEn ? "Slide PNG" : "组会卡片"}
                </Button>
              </>
            ) : (
              <>
                <div className="relative md:hidden" data-shortcuts-root>
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 shadow-2xs transition hover:border-teal-600/40 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:text-teal-300"
                  >
                    <span>{isEn ? "Featured" : "精选速达"}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                  </button>
                  {shortcutsOpen && (
                    <div className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                      <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                        {isEn ? "Featured Research Tracks" : "精选跨学科风向样本"}
                      </div>
                      {FEATURED_SHORTCUTS.map((sc) => (
                        <button
                          key={sc.packId}
                          type="button"
                          onClick={() => loadStaticPack(sc.packId)}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition hover:bg-teal-50 hover:text-teal-900 dark:text-neutral-200 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                        >
                          <span className="font-medium">{isEn ? sc.labelEn : sc.labelZh}</span>
                          <span className="text-[10.5px] text-neutral-400 dark:text-neutral-500">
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
              aria-label={isEn ? "切换为简体中文" : "Switch to English"}
              title={isEn ? "切换为简体中文" : "Switch to English"}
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
                  <ThinkingLoader
                    phases={
                      isEn
                        ? [
                            "Compiling safe OpenAlex boolean query",
                            "Mounting deduplicated pool baseline denominators",
                            "Aggregating share trajectories & momentum quadrants",
                            "Cross-checking arXiv preprint lead-lag differential",
                          ]
                        : [
                            "编译 OpenAlex 安全检索式",
                            "挂载所选刊会去重分母表",
                            "并发聚合逐年渗透率与四象限",
                            "对比 arXiv 预印本前哨时滞",
                          ]
                    }
                    interval={1100}
                  />
                </div>
              )}
            </div>
          )}

          <TopicGalleryView
            cards={cards}
            pools={pools}
            heroSearchBar={
              pools.length > 0 ? (
                <ThreeSlotLensBar
                  variant="hero"
                  pools={pools}
                  spec={spec}
                  loading={loading}
                  onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
                  onSelectPack={(packId) => loadStaticPack(packId)}
                />
              ) : null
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
              setSpec((prev) => ({ ...prev, poolId, packId: undefined }));
              window.scrollTo({ top: 0, behavior: "smooth" });
              toast.info(isEn ? "Venue pool selected" : "已选中底座池", {
                description: isEn
                  ? 'Enter your English research topic above and click "Explore"'
                  : "请在顶部搜索框输入英文研究方向关键词后点击「探索趋势」",
              });
            }}
          />
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          {pools.length > 0 && (
            <ThreeSlotLensBar
              variant="explore"
              pools={pools}
              spec={spec}
              loading={loading}
              onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
              onBackToGallery={goGallery}
            />
          )}

          {errorMsg && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading && (
            <div className="mb-5 flex justify-center">
              <ThinkingLoader
                phases={
                  isEn
                    ? [
                        "Compiling safe OpenAlex boolean query",
                        "Mounting deduplicated pool baseline denominators",
                        "Aggregating share trajectories & momentum quadrants",
                        "Cross-checking arXiv preprint lead-lag differential",
                      ]
                    : [
                        "编译 OpenAlex 安全检索式",
                        "挂载所选刊会去重分母表",
                        "并发聚合逐年渗透率与四象限",
                        "对比 arXiv 预印本前哨时滞",
                      ]
                }
                interval={1100}
              />
            </div>
          )}

          <TopicExploreReportView
            report={report}
            windowKey={windowKey}
            onDrillTopic={(topicName) =>
              runLiveQuery(
                {
                  ...spec,
                  packId: undefined,
                  topicQuery: `"${topicName}"`,
                  topicLabel: topicName,
                },
                "overview"
              )
            }
            onEnableArxivAndRun={() =>
              runLiveQuery({ ...spec, packId: undefined, includeArxiv: true }, "leadlag")
            }
            onApplyOverlayMethod={(methodId) => {
              const preset = METHOD_OVERLAY_PRESETS.find((m) => m.id === methodId);
              runLiveQuery(
                {
                  ...spec,
                  packId: undefined,
                  overlayMethodId: methodId,
                  overlayQuery: preset?.query,
                },
                "overview"
              );
            }}
            onAddExclusionAndRun={(term) => {
              const nextEx = Array.from(new Set([...spec.excludeTerms, term])).slice(0, 6);
              runLiveQuery({ ...spec, packId: undefined, excludeTerms: nextEx }, "audit");
            }}
          />
        </main>
      )}

      <footer className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-4 py-6 text-xs text-neutral-500 sm:px-6 lg:px-8 dark:border-neutral-800 dark:text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn ? "TopicWind" : "TopicWind · 知风"}
          </span>
          <span>(topicwind.com)</span>
          <span>·</span>
          <span>
            {isEn
              ? "Academic Research & Flagship Venue Trend Radar"
              : "跨学科科研趋势与顶会风向雷达"}
          </span>
        </div>
        <div>
          {isEn
            ? `Metadata via OpenAlex · Edge compute on Cloudflare Workers · Baseline ${catalog?.generatedAt || "—"}`
            : `文献元数据源自 OpenAlex · 运行于 Cloudflare Workers 边缘节点 · 基线更新 ${catalog?.generatedAt || "—"}`}
        </div>
      </footer>

      <LensMethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        report={report}
      />

      <Toaster position="bottom-right" />
    </div>
  );
}

export default App;
