import type {
  RepresentativePaper,
  TimeAxisConfig,
  UniversalLensReport,
  WindowKey,
} from "../types/lens";
import { computeBucketedTimeline, formatShareRate, perMillionScale } from "../shared/analytics";
import type { Locale } from "../i18n/context";
import { localizeDomainShort, localizePoolShortName, localizeReportTopicTitle } from "../i18n/catalog";
import { downloadTextFile, formatCompact, formatPct, formatSignedPct } from "./format";

export function exportLensPapersCsv(papers: RepresentativePaper[], filename: string): void {
  const headers = [
    "Year",
    "Citations",
    "Venue",
    "Field",
    "Primary_Topic",
    "Title",
    "Matched_Terms",
    "Overlay_Matched",
    "DOI",
    "OpenAlex_URL",
    "Publication_type",
    "Withdrawal_status",
    "Notice",
  ];
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = String(v ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [headers.join(",")];
  for (const p of papers) {
    lines.push(
      [
        p.year,
        p.citations,
        p.venueAbbr,
        p.primaryFieldName,
        p.primaryTopicName,
        p.title,
        p.matchedTerms.join("; "),
        p.isOverlayMatched ? "Yes" : "No",
        p.doiUrl ?? "",
        p.openAlexUrl,
        p.publicationType ?? "",
        p.status || "unknown",
        (p.notices || []).join("; "),
      ]
        .map(esc)
        .join(",")
    );
  }
  downloadTextFile(filename, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function exportSlideCardPng(
  report: UniversalLensReport,
  timeInput: Partial<TimeAxisConfig> | WindowKey,
  shareUrl: string,
  lang: Locale = "zh",
  theme: "light" | "dark" = "light"
): void {
  const isEn = lang === "en";
  const isDark = theme === "dark";
  const canvasBg = isDark ? "#000000" : "#FFFFFF";
  const cardBg = isDark ? "#0A0A0A" : "#FFFFFF";
  const cardBorder = isDark ? "#262626" : "#E5E5E5";
  const inkPrimary = isDark ? "#FAFAFA" : "#0A0A0A";
  const inkSecondary = isDark ? "#A3A3A3" : "#525252";
  const inkMuted = isDark ? "#737373" : "#64748B";
  const gridStroke = isDark ? "#1F1F1F" : "#F0F0F0";
  const width = 1600;
  const height = 900;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rawCfg =
    typeof timeInput === "string"
      ? timeInput === "2021-2025"
        ? { granularity: "year" as const, bucketSize: 1, startYear: 2021, endYear: 2025 }
        : { granularity: "year" as const, bucketSize: 1, startYear: 2022, endYear: 2026 }
      : timeInput;

  const timeline = computeBucketedTimeline(report, rawCfg);
  const { buckets, main, pool, overlay, arxiv } = timeline;
  const granLabel = isEn ? timeline.granularityLabelEn : timeline.granularityLabelZh;

  const poolShort = localizePoolShortName(report.poolMeta.id, report.poolMeta.shortName, lang);
  const localizedTopicTitle = localizeReportTopicTitle(report, lang);

  // Background (strictly achromatic black/white)
  ctx.fillStyle = canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Header gradient bar
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, "#0A0A0A");
  grad.addColorStop(1, isDark ? "#141414" : "#171717");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 124);

  ctx.fillStyle = "#2DD4BF";
  ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isEn
      ? "TOPICWIND (topicwind.com)  |  Research Trend Brief Card"
      : "TOPICWIND · 知风 (topicwind.com)  |  组会趋势汇报卡",
    56,
    44
  );

  const titleText =
    localizedTopicTitle || `${poolShort} · ${report.query.topicQuery.slice(0, 48)}`;

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(titleText.slice(0, 52), 56, 92);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(
    isEn
      ? `${timeline.rangeLabelWithStar} (${granLabel})  ·  Pool: ${poolShort}`
      : `${timeline.rangeLabelWithStar}（${granLabel}）  ·  底座：${poolShort}`,
    width - 56,
    92
  );
  ctx.textAlign = "left";

  // 4 KPI cards
  const kpis = [
    {
      label: isEn ? `Topic Hits (${timeline.rangeLabelWithStar})` : `领域命中 (${timeline.rangeLabelWithStar})`,
      val: formatCompact(main.totalCount),
      sub: isEn
        ? `Pool Share ${formatShareRate(main.shareOfPoolPct, perMillionScale(main.shareOfPoolPct), isEn)}`
        : `占底座总盘 ${formatShareRate(main.shareOfPoolPct, perMillionScale(main.shareOfPoolPct), isEn)}`,
      accent: "#0D9488",
    },
    {
      label: isEn
        ? `${timeline.latestTransitionLabel || "Period"} Growth`
        : `${timeline.latestTransitionLabel || "最新"} 环比/同比增速`,
      val: formatSignedPct(main.latestGrowthPct),
      sub: isEn
        ? `Annualized CAGR ${formatSignedPct(main.cagrPct)}`
        : `年化复合增速 CAGR ${formatSignedPct(main.cagrPct)}`,
      accent: "#4F46E5",
    },
    {
      label: overlay
        ? isEn
          ? "Method Overlay"
          : "方法交叉渗透"
        : isEn
          ? "Primary Field Purity"
          : "学科聚焦纯度",
      val: overlay
        ? formatCompact(overlay.totalCount)
        : `${report.audit.primaryDomainPurityPct.toFixed(0)}%`,
      sub: overlay
        ? isEn
          ? `Of Topic ${formatPct(overlay.shareOfParentPct)}`
          : `占本领域 ${formatPct(overlay.shareOfParentPct)}`
        : report.audit.topPrimaryDomains[0]?.name ||
          (isEn ? "Field Alignment" : "主学科吻合度"),
      accent: "#0284C7",
    },
    {
      label: arxiv.enabled
        ? isEn
          ? `${arxiv.preprintServerLabel || "arXiv"} Surge Ratio`
          : `${arxiv.preprintServerLabelZh || "arXiv"} 前哨剪刀差`
        : isEn
          ? "Pool Baseline Size"
          : "底座样本规模",
      val: arxiv.enabled
        ? `${arxiv.preprintSurgeRatio ?? "—"}x`
        : formatCompact(pool.totalCount),
      sub: arxiv.enabled
        ? isEn
          ? `${arxiv.preprintServerLabel || "arXiv"} ${formatCompact(arxiv.totalCount)} works`
          : `${arxiv.preprintServerLabelZh || "arXiv"} ${formatCompact(arxiv.totalCount)} 篇`
        : isEn
          ? `${report.poolMeta.venueCount} venues / fields`
          : `${report.poolMeta.venueCount} 个刊会/域`,
      accent: "#D97706",
    },
  ];

  const cardW = 352;
  const cardGap = 24;
  kpis.forEach((k, i) => {
    const x = 56 + i * (cardW + cardGap);
    const y = 152;
    drawRoundedRect(ctx, x, y, cardW, 134, 16);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = k.accent;
    ctx.fillRect(x + 22, y + 22, 6, 36);

    ctx.fillStyle = inkMuted;
    ctx.font = "500 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(k.label, x + 40, y + 36);

    ctx.fillStyle = inkPrimary;
    ctx.font = "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(k.val, x + 40, y + 82);

    ctx.fillStyle = inkSecondary;
    ctx.font = "500 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(k.sub.slice(0, 34), x + 40, y + 112);
  });

  // Left box: Trend Chart (Dynamic Buckets)
  drawRoundedRect(ctx, 56, 314, 728, 490, 18);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  ctx.fillStyle = inkPrimary;
  ctx.font = "700 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isEn
      ? `Publication Volume & Pool Share (* = Unclosed Period)`
      : `发文量与底座份额轨迹（* 代表未完全收盘在途时段）`,
    84,
    358
  );

  const counts = main.counts;
  const maxCount = Math.max(1, ...counts);
  const chartX = 110;
  const chartY = 410;
  const chartW = 620;
  const chartH = 310;

  // Grid lines
  ctx.strokeStyle = gridStroke;
  ctx.lineWidth = 1;
  for (let g = 0; g <= 4; g++) {
    const gy = chartY + (chartH * g) / 4;
    ctx.beginPath();
    ctx.moveTo(chartX, gy);
    ctx.lineTo(chartX + chartW, gy);
    ctx.stroke();
  }

  // Adaptive Bars + Labels
  const nBuckets = Math.max(1, buckets.length);
  const barW = Math.max(3, Math.min(64, Math.floor((chartW / nBuckets) * 0.62)));
  const labelStep = nBuckets <= 8 ? 1 : Math.ceil(nBuckets / 6);

  buckets.forEach((b, idx) => {
    const cx = chartX + ((idx + 0.5) * chartW) / nBuckets;
    const h = (counts[idx] / maxCount) * (chartH - 30);
    const by = chartY + chartH - h;
    ctx.fillStyle = b.isPartial ? "rgba(13, 148, 136, 0.55)" : "#0D9488";
    drawRoundedRect(ctx, cx - barW / 2, by, barW, Math.max(4, h), Math.min(8, barW / 2));
    ctx.fill();

    const showLabel = idx % labelStep === 0 || idx === nBuckets - 1;
    if (showLabel) {
      if (nBuckets <= 14) {
        ctx.fillStyle = inkPrimary;
        ctx.textAlign = "center";
        ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.fillText(formatCompact(counts[idx]), cx, by - 10);
      }

      ctx.fillStyle = inkSecondary;
      ctx.textAlign = "center";
      ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.fillText(b.label, cx, chartY + chartH + 28);

      ctx.fillStyle = "#0284C7";
      ctx.font = "500 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.fillText(formatShareRate(main.sharesPct[idx] || 0, perMillionScale(main.shareOfPoolPct), isEn), cx, chartY + chartH + 52);
    }
  });
  ctx.textAlign = "left";

  // Right top: Top 4 Quadrant Sub-Topics
  drawRoundedRect(ctx, 812, 314, 732, 232, 18);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  ctx.fillStyle = inkPrimary;
  ctx.font = "700 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isEn ? "Top 4 Subtopic Momentum Quadrants" : "核心子方向风向动量 Top 4",
    840,
    356
  );

  const qMap: Record<string, { label: string; color: string }> = {
    breakout: { label: isEn ? "Breakout" : "🔥 爆发", color: "#E11D48" },
    emerging: { label: isEn ? "Emerging" : "🌱 萌芽", color: "#059669" },
    mainstream: { label: isEn ? "Mainstream" : "🌊 主流", color: "#2563EB" },
    cooling: { label: isEn ? "Cooling" : "📉 放缓", color: "#64748B" },
  };
  report.quadrantTopics.slice(0, 4).forEach((qt, idx) => {
    const ry = 398 + idx * 36;
    const badge = qMap[qt.quadrant] || qMap.mainstream;
    ctx.fillStyle = badge.color;
    ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(badge.label, 840, ry);

    ctx.fillStyle = inkPrimary;
    ctx.font = "500 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(qt.name.slice(0, 38), 934, ry);

    ctx.fillStyle = inkMuted;
    ctx.textAlign = "right";
    ctx.fillText(
      `${qt.count} ${isEn ? "works" : "篇"} · ${qt.momentumLog2 >= 0 ? "+" : ""}${qt.momentumLog2}`,
      1516,
      ry
    );
    ctx.textAlign = "left";
  });

  // Right bottom: Top 4 Venue Affinity
  drawRoundedRect(ctx, 812, 572, 732, 232, 18);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  ctx.fillStyle = inkPrimary;
  ctx.font = "700 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isEn ? "Top 4 High-Affinity Flagship Venues" : "高亲和力期刊/顶会分布 Top 4",
    840,
    614
  );

  report.venueAffinity.slice(0, 4).forEach((va, idx) => {
    const ry = 656 + idx * 36;
    ctx.fillStyle = inkPrimary;
    ctx.font = "600 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(va.abbr, 840, ry);

    ctx.fillStyle = inkMuted;
    ctx.font = "500 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(localizeDomainShort(va.domainShort, lang), 1020, ry);

    ctx.fillStyle = "#0D9488";
    ctx.textAlign = "right";
    ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      isEn
        ? `${va.topicCount} works · Affinity ${va.affinityPct.toFixed(2)}%`
        : `${va.topicCount} 篇 · 浓度 ${va.affinityPct.toFixed(2)}%`,
      1516,
      ry
    );
    ctx.textAlign = "left";
  });

  // Footer
  ctx.fillStyle = inkMuted;
  ctx.font = "500 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    isEn
      ? `Source: OpenAlex (${report.mode === "static_pack" ? "Weekly Pack" : "Edge Live"}) · Query: ${report.query.topicQuery.slice(0, 56)}`
      : `数据源：OpenAlex (${report.mode === "static_pack" ? "周级预聚合包" : "边缘实时聚合"}) · 检索式：${report.query.topicQuery.slice(0, 56)}`,
    56,
    858
  );
  ctx.textAlign = "right";
  ctx.fillText(shareUrl.slice(0, 58), width - 56, 858);

  const fileSuffix = `${timeline.rangeLabel}_${timeline.config.granularity}${timeline.config.bucketSize > 1 ? timeline.config.bucketSize : ""}`;
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TopicWind-${report.query.poolId}-${fileSuffix}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, "image/png");
}
