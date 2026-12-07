import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Award,
  BookOpen,
  ChevronDown,
  Compass,
  Cpu,
  Download,
  Layers,
  Loader2,
  Radar,
  Share2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { Toaster, toast } from "@/components/ui/toaster";
import { LensAuditExplorerTab } from "./components/pulse/LensAuditExplorerTab";
import { LensLeadLagAnnualTab } from "./components/pulse/LensLeadLagAnnualTab";
import { LensMethodologyDrawer } from "./components/pulse/LensMethodologyDrawer";
import { LensMethodBenchmarkTab } from "./components/pulse/LensMethodBenchmarkTab";
import { LensOverviewTab } from "./components/pulse/LensOverviewTab";
import { LensQuadrantTab } from "./components/pulse/LensQuadrantTab";
import { LensVenueAffinityTab } from "./components/pulse/LensVenueAffinityTab";
import { ThreeSlotLensBar } from "./components/pulse/ThreeSlotLensBar";
import { TopicGalleryView } from "./components/pulse/TopicGalleryView";
import { TopicWindLogo } from "./components/pulse/TopicWindLogo";
import { METHOD_OVERLAY_PRESETS } from "./shared/analytics";
import type {
  CuratedPackCardMeta,
  LensQuerySpec,
  LensTabKey,
  UniversalLensReport,
  VenueBaselineCatalog,
  WindowKey,
} from "./types/lens";
import { exportSlideCardPng } from "./utils/slideExport";

const LegacyCcfaApp = lazy(() => import("./LegacyCcfaApp"));

const DEFAULT_SPEC: LensQuerySpec = {
  packId: "eeg-emotion",
  poolId: "ccf-a",
  topicQuery:
    "(EEG OR electroencephalogram OR electroencephalography) AND (emotion OR affective OR valence OR arousal OR SEED OR DEAP)",
  topicLabel: "EEG 脑电 × 情绪识别与深度学习",
  excludeTerms: ["seizure", "epilepsy"],
  overlayMethodId: "transformer-ssm",
  includeArxiv: true,
  windowKey: "2022-2026",
};

const FEATURED_SHORTCUTS = [
  { label: "大模型推理 · RL", packId: "llm-reasoning-rl", pool: "AI 核心顶会" },
  { label: "AI 智能体 · Agents", packId: "ai-agents", pool: "AI 核心顶会" },
  { label: "具身智能 · VLA", packId: "embodied-vla", pool: "CV / 机器人" },
  { label: "空间单细胞 · CNS", packId: "spatial-single-cell", pool: "CNS 顶刊" },
  { label: "钙钛矿与固态电池", packId: "perovskite-solid-battery", pool: "物理材料化学" },
  { label: "AI 蛋白设计", packId: "ai4science-protein", pool: "AI × 生命" },
  { label: "脑电情绪 · R11", packId: "eeg-emotion", pool: "CCF-A" },
];

export function App() {
  const [legacyMode, setLegacyMode] = useState<boolean>(() => {
    const sp = new URLSearchParams(window.location.search);
    return sp.get("legacy") === "r11";
  });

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
  const shortcutsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (shortcutsRef.current && !shortcutsRef.current.contains(e.target as Node)) {
        setShortcutsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const syncUrlParams = useCallback(
    (nextView: "gallery" | "report", nextSpec: LensQuerySpec, nextTab: LensTabKey, isLegacy = false) => {
      const url = new URL(window.location.href);
      url.search = "";
      if (isLegacy) {
        url.searchParams.set("legacy", "r11");
      } else if (nextView === "report") {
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
    []
  );

  const loadStaticPack = useCallback(
    async (packId: string, preferredWindow?: WindowKey, preferredTab?: LensTabKey) => {
      setLoading(true);
      setErrorMsg(null);
      setShortcutsOpen(false);
      try {
        const resp = await fetch(`/packs/${encodeURIComponent(packId)}.json`);
        if (!resp.ok) throw new Error(`加载预设赛道包失败 (HTTP ${resp.status})`);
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
      } catch (err) {
        const msg = err instanceof Error ? err.message : "加载预设赛道失败";
        setErrorMsg(msg);
        toast.error("加载失败", { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [syncUrlParams]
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
          throw new Error(payload.error || `实时边缘查询失败 (HTTP ${resp.status})`);
        }
        const tb = preferredTab || activeTab || "overview";
        setReport(payload);
        setWindowKey(cleanSpec.windowKey);
        setActiveTab(tb);
        setViewMode("report");
        syncUrlParams("report", cleanSpec, tb);
        toast.success("实时风向已更新", {
          description: `${payload.poolMeta.shortName} · ${payload.cacheStatus || "LIVE"}`,
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "实时查询暂不可用（纯静态模式下请切换预设赛道或部署到 Cloudflare）";
        setErrorMsg(msg);
        toast.error("聚合中断", { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [activeTab, syncUrlParams]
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
              poolId: sp.get("pool") || "ccf-a",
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
          setErrorMsg(err instanceof Error ? err.message : "初始化目录失败");
        }
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (legacyMode) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5] text-sm text-slate-600">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-700" />
            正在加载 CCF-A × EEG R11 完整专题...
          </div>
        }
      >
        <LegacyCcfaApp
          onBackToFieldPulse={() => {
            setLegacyMode(false);
            syncUrlParams(viewMode, spec, activeTab, false);
          }}
        />
      </Suspense>
    );
  }

  const pools = catalog?.pools || [];

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("已复制分享链接", { description: "可直接发给导师、同门或粘贴到组会纪要" });
    } catch {
      toast.error("无法访问剪贴板");
    }
  };

  const handleExportPng = () => {
    if (!report) return;
    exportSlideCardPng(report, windowKey, window.location.href);
    toast.success("已生成 16:9 组会摘要卡", { description: "PNG 图片正在下载" });
  };

  const reportNavTabs: { key: LensTabKey; label: string; count?: number; Icon: typeof TrendingUp }[] =
    report
      ? [
          { key: "overview", label: "一页风向总览", Icon: TrendingUp },
          {
            key: "quadrant",
            label: "四象限风向盘",
            count: report.quadrantTopics.length,
            Icon: Activity,
          },
          { key: "leadlag", label: "arXiv 前哨时滞", Icon: Radar },
          {
            key: "venues",
            label: "选刊亲和度榜",
            count: report.venueAffinity.length,
            Icon: Award,
          },
          { key: "methods", label: "方法与基准", Icon: Cpu },
          {
            key: "audit",
            label: "代表论文与口径",
            count: report.topCitedPapers.length,
            Icon: ShieldCheck,
          },
        ]
      : [];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-slate-900">
      {/* Editorial Top Masthead */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#FAF9F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setViewMode("gallery");
                syncUrlParams("gallery", spec, activeTab);
              }}
              className="rounded-lg text-left transition-opacity hover:opacity-85 focus:outline-none"
            >
              <TopicWindLogo showDomain />
            </button>

            <nav className="hidden items-center gap-1 border-l border-slate-200/90 pl-4 md:flex">
              <button
                type="button"
                onClick={() => {
                  setViewMode("gallery");
                  syncUrlParams("gallery", spec, activeTab);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  viewMode === "gallery"
                    ? "bg-teal-700/10 text-teal-900 font-semibold"
                    : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>风向广场</span>
                {cards.length > 0 && (
                  <span className="font-mono-num rounded-full bg-white px-1.5 py-0 text-[10.5px] text-slate-600 shadow-2xs">
                    {cards.length}
                  </span>
                )}
              </button>

              <div className="relative" ref={shortcutsRef}>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200/50 hover:text-slate-900"
                >
                  <span>精选速达</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
                {shortcutsOpen && (
                  <div className="absolute left-0 top-full z-40 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                    <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                      精选跨学科风向样本
                    </div>
                    {FEATURED_SHORTCUTS.map((sc) => (
                      <button
                        key={sc.packId}
                        type="button"
                        onClick={() => loadStaticPack(sc.packId)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-700 transition hover:bg-teal-50 hover:text-teal-900"
                      >
                        <span className="font-medium">{sc.label}</span>
                        <span className="text-[10.5px] text-slate-400">{sc.pool}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setLegacyMode(true);
                  syncUrlParams(viewMode, spec, activeTab, true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200/50 hover:text-slate-900"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>R11 脑电专刊</span>
              </button>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === "report" && report ? (
              <>
                <SegmentedControl
                  aria-label="统计时间窗"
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
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  onClick={() => setMethodologyOpen(true)}
                >
                  统计口径
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Share2 className="h-3.5 w-3.5" />}
                  onClick={handleCopyShare}
                >
                  分享
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={handleExportPng}
                >
                  组会卡片
                </Button>
              </>
            ) : (
              <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
                <Badge tone="neutral" dot>
                  OpenAlex 实证数据源 · 免费开放访问
                </Badge>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {pools.length > 0 && (
          <ThreeSlotLensBar
            pools={pools}
            spec={spec}
            loading={loading}
            onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
            showQuickTry={viewMode === "gallery"}
            onSelectPack={(packId) => loadStaticPack(packId)}
          />
        )}

        {errorMsg && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading && (
          <div className="mb-5 flex justify-center">
            <ThinkingLoader
              phases={[
                "编译 OpenAlex 安全检索式",
                "挂载所选刊会去重分母表",
                "并发聚合逐年渗透率与四象限",
                "对比 arXiv 预印本前哨时滞",
              ]}
              interval={1100}
            />
          </div>
        )}

        {viewMode === "gallery" || !report ? (
          <TopicGalleryView
            cards={cards}
            pools={pools}
            onSelectPack={(packId) => loadStaticPack(packId)}
            onSelectPoolPreset={(poolId) => {
              setSpec((prev) => ({ ...prev, poolId, packId: undefined }));
              window.scrollTo({ top: 0, behavior: "smooth" });
              toast.info("已切换学科底座池", {
                description: "请在上方输入研究方向关键词后点击「测风向」",
              });
            }}
            onOpenLegacyCcfa={() => {
              setLegacyMode(true);
              syncUrlParams(viewMode, spec, activeTab, true);
            }}
          />
        ) : (
          <div className="space-y-6">
            {/* Report Title Strip + High-Clarity Pill Navigation */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("gallery");
                      syncUrlParams("gallery", spec, activeTab);
                    }}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                  >
                    ← 返回广场
                  </button>
                  <h1 className="font-editorial truncate text-xl font-semibold text-slate-950 sm:text-2xl">
                    {report.query.topicLabel || report.query.topicQuery}
                  </h1>
                  <Badge tone={report.mode === "static_pack" ? "neutral" : "info"} dot>
                    {report.mode === "static_pack"
                      ? `${report.poolMeta.shortName} · 预聚合`
                      : `${report.poolMeta.shortName} · ${report.cacheStatus || "LIVE"}`}
                  </Badge>
                </div>

                <span className="font-mono-num text-[11px] text-slate-400">
                  窗口 {windowKey} · 生成于 {report.generatedAt}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                {reportNavTabs.map((tb) => {
                  const IconComp = tb.Icon;
                  const active = activeTab === tb.key;
                  return (
                    <button
                      key={tb.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tb.key);
                        syncUrlParams("report", spec, tb.key);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-teal-700 text-white shadow-2xs"
                          : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <IconComp className="h-3.5 w-3.5" />
                      <span>{tb.label}</span>
                      {tb.count !== undefined && (
                        <span
                          className={`font-mono-num rounded-full px-1.5 py-0 text-[10.5px] ${
                            active ? "bg-white/20 text-white" : "bg-slate-200/70 text-slate-600"
                          }`}
                        >
                          {tb.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === "overview" && (
              <LensOverviewTab
                report={report}
                windowKey={windowKey}
                onNavigateTab={(tb) => {
                  setActiveTab(tb);
                  syncUrlParams("report", spec, tb);
                }}
                onOpenLegacyCcfa={() => {
                  setLegacyMode(true);
                  syncUrlParams(viewMode, spec, activeTab, true);
                }}
              />
            )}
            {activeTab === "quadrant" && (
              <LensQuadrantTab
                report={report}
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
              />
            )}
            {activeTab === "leadlag" && (
              <LensLeadLagAnnualTab
                report={report}
                windowKey={windowKey}
                onEnableArxivAndRun={() =>
                  runLiveQuery({ ...spec, packId: undefined, includeArxiv: true }, "leadlag")
                }
              />
            )}
            {activeTab === "methods" && (
              <LensMethodBenchmarkTab
                report={report}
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
              />
            )}
            {activeTab === "venues" && <LensVenueAffinityTab report={report} />}
            {activeTab === "audit" && (
              <LensAuditExplorerTab
                report={report}
                onAddExclusionAndRun={(term) => {
                  const nextEx = Array.from(new Set([...spec.excludeTerms, term])).slice(0, 6);
                  runLiveQuery(
                    { ...spec, packId: undefined, excludeTerms: nextEx },
                    "audit"
                  );
                }}
              />
            )}
          </div>
        )}

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">TopicWind · 知风</span>
            <span>(topicwind.com)</span>
            <span>·</span>
            <span>学术趋势透镜</span>
          </div>
          <div>
            文献元数据源自 OpenAlex · 运行于 Cloudflare Workers 全球边缘节点 · 基线更新{" "}
            {catalog?.generatedAt || "—"}
          </div>
        </footer>
      </main>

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
