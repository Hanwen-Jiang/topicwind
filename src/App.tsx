import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  ActivityIcon,
  Award01Icon,
  BookOpen01Icon,
  ChartLineData01Icon,
  Compass01Icon,
  CpuIcon,
  Layers01Icon,
  RadarIcon,
  Shield01Icon,
} from "@hugeicons/core-free-icons";
import { AlertCircle, BookOpen, Download, Loader2, Share2 } from "lucide-react";
import { AppShellFlat } from "@/components/ui/app-shell-flat";
import type { ShellGroup, ShellNavItem } from "@/components/ui/app-shell";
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

const TAB_TO_NAV: Record<LensTabKey, string> = {
  overview: "全景漏斗",
  quadrant: "四象限风向",
  leadlag: "arXiv 前哨",
  methods: "方法与基准",
  venues: "投稿亲和度",
  audit: "白盒审计",
};

const NAV_TO_TAB: Record<string, LensTabKey> = {
  全景漏斗: "overview",
  四象限风向: "quadrant",
  "arXiv 前哨": "leadlag",
  方法与基准: "methods",
  投稿亲和度: "venues",
  白盒审计: "audit",
};

const FEATURED_PACK_MAP: Record<string, string> = {
  "大模型推理 · RL": "llm-reasoning-rl",
  "AI 智能体": "ai-agents",
  "空间单细胞 · CNS": "spatial-single-cell",
  "钙钛矿与固态电池": "perovskite-solid-battery",
  "AI 蛋白设计": "ai4science-protein",
  "脑电情绪 · R11": "eeg-emotion",
};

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
        toast.success("实时聚合完成", {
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
          <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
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
      toast.success("已复制分享链接", { description: "可直接粘贴至组会文档或实验室群" });
    } catch {
      toast.error("无法访问剪贴板");
    }
  };

  const handleExportPng = () => {
    if (!report) return;
    exportSlideCardPng(report, windowKey, window.location.href);
    toast.success("已生成 16:9 组会摘要卡", { description: "PNG 图片正在下载" });
  };

  const navItems: ShellNavItem[] = [
    { label: "跨学科广场", icon: Compass01Icon, count: cards.length || undefined },
    ...(report
      ? [
          { label: "全景漏斗", icon: ChartLineData01Icon },
          { label: "四象限风向", icon: ActivityIcon },
          { label: "arXiv 前哨", icon: RadarIcon },
          { label: "方法与基准", icon: CpuIcon },
          { label: "投稿亲和度", icon: Award01Icon },
          { label: "白盒审计", icon: Shield01Icon },
        ]
      : []),
    { label: "R11 脑电专刊", icon: BookOpen01Icon },
  ];

  const sideGroups: ShellGroup[] = [
    {
      label: "精选跨学科透镜",
      items: Object.keys(FEATURED_PACK_MAP).map((label) => ({
        label,
        icon: Layers01Icon,
      })),
    },
  ];

  const activeNavLabel =
    viewMode === "gallery" ? "跨学科广场" : TAB_TO_NAV[activeTab] || "全景漏斗";

  const handleSideNav = (label: string) => {
    if (label === "跨学科广场") {
      setViewMode("gallery");
      syncUrlParams("gallery", spec, activeTab);
      return;
    }
    if (label === "R11 脑电专刊") {
      setLegacyMode(true);
      syncUrlParams(viewMode, spec, activeTab, true);
      return;
    }
    if (label in NAV_TO_TAB && report) {
      const tb = NAV_TO_TAB[label];
      setActiveTab(tb);
      setViewMode("report");
      syncUrlParams("report", spec, tb);
      return;
    }
    if (label in FEATURED_PACK_MAP) {
      loadStaticPack(FEATURED_PACK_MAP[label]);
    }
  };

  const headerTitle = (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="truncate font-semibold text-slate-900">
        {viewMode === "gallery"
          ? "跨学科趋势广场"
          : report?.query.topicLabel || report?.query.topicQuery || "透镜深度报告"}
      </span>
      {viewMode === "report" && report && (
        <Badge tone={report.mode === "static_pack" ? "neutral" : "info"} dot>
          {report.mode === "static_pack"
            ? `${report.poolMeta.shortName} · 预聚合`
            : `${report.poolMeta.shortName} · ${report.cacheStatus || "LIVE"}`}
        </Badge>
      )}
    </div>
  );

  const headerActions =
    viewMode === "report" && report ? (
      <div className="flex flex-wrap items-center gap-2">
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
          口径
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
      </div>
    ) : null;

  return (
    <>
      <AppShellFlat
        workspace="FieldPulse"
        workspaceMeta="顶会风向标 · 全学科洞察"
        user={{ name: "Scholar", email: "OpenAlex Live Edge" }}
        active={activeNavLabel}
        onNavigate={handleSideNav}
        nav={navItems}
        groups={sideGroups}
        sideCards={false}
        sidebarWidth={{ default: 232, min: 204, max: 290 }}
        header={{ title: headerTitle, actions: headerActions }}
      >
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {pools.length > 0 && (
            <ThreeSlotLensBar
              pools={pools}
              spec={spec}
              loading={loading}
              onRunQuery={(nextSpec) => runLiveQuery(nextSpec)}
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
                  "编译安全检索表达式",
                  "连接静态基线分母表",
                  "并发聚合 OpenAlex 文献图谱",
                  "计算四象限动量与 arXiv 前哨剪刀差",
                ]}
                interval={1200}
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
                toast.info("已选中底座池", {
                  description: "请在顶部输入英文关键词后点击「实时分析」",
                });
              }}
              onOpenLegacyCcfa={() => {
                setLegacyMode(true);
                syncUrlParams(viewMode, spec, activeTab, true);
              }}
            />
          ) : (
            <div className="space-y-6">
              <div className="border-b border-slate-200/80 pb-0.5">
                <SegmentedControl
                  aria-label="透镜分析维度"
                  kind="tabs"
                  variant="underline"
                  size="md"
                  value={activeTab}
                  onChange={(tb) => {
                    setActiveTab(tb);
                    syncUrlParams("report", spec, tb);
                  }}
                  options={[
                    { value: "overview", label: "全景漏斗与趋势" },
                    { value: "quadrant", label: "四象限风向盘" },
                    { value: "leadlag", label: "arXiv 前哨与逐年" },
                    { value: "methods", label: "方法渗透与基准" },
                    { value: "venues", label: "投稿亲和度榜" },
                    { value: "audit", label: "白盒审计与文献" },
                  ]}
                />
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

          <footer className="mt-12 border-t border-slate-200/80 pt-5 text-center text-xs text-slate-400">
            FieldPulse · 文献元数据来源 OpenAlex · 运行于 Cloudflare Workers 边缘节点 · 基线更新{" "}
            {catalog?.generatedAt || "—"}
          </footer>
        </div>
      </AppShellFlat>

      <LensMethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        report={report}
      />

      <Toaster position="bottom-right" />
    </>
  );
}

export default App;
