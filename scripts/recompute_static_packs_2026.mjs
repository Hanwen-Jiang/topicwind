import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PACKS_DIR = path.join(ROOT, "public", "packs");
const BASELINE_PATH = path.join(ROOT, "public", "catalog", "venue_pools_baseline.json");

const entrySource = `
  export * from "./src/shared/analytics.ts";
  export * from "./src/shared/impactScoring.ts";
  export * from "./src/shared/domainClassifier.ts";
  export * from "./src/shared/realmsPreprints.ts";
`;
const bundled = esbuild.buildSync({
  stdin: {
    contents: entrySource,
    resolveDir: ROOT,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
});

const mod = { exports: {} };
const require = createRequire(import.meta.url);
vm.runInNewContext(bundled.outputFiles[0].text, { module: mod, exports: mod.exports, require });
const {
  buildFunnelLayer,
  buildPreprintLeadLag,
  computeTrackImpactMetrics,
  classifyAcademicDomain,
  normalizeAcademicDomainId,
  PREPRINT_SERVERS,
  resolvePoolPreprintServer,
  resolveCardRealm,
  inferCardConvergenceTags,
} = mod.exports;

const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf-8"));
const fallbackArxivTotals = baseline.arxivYearCounts || {};

const packFiles = fs
  .readdirSync(PACKS_DIR)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .sort();

const indexPath = path.join(PACKS_DIR, "index.json");
const indexCards = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
const existingCardMap = new Map(indexCards.map((c) => [c.packId, c]));

const updatedPacks = new Map();
const statusFile = path.join(ROOT, "public/catalog/paper-status.json");
const evidence = fs.existsSync(statusFile) ? JSON.parse(fs.readFileSync(statusFile, "utf8")) : null;

for (const file of packFiles) {
  const filePath = path.join(PACKS_DIR, file);
  const pack = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  const packId = pack.query?.packId || file.replace(/\.json$/, "");
  const cardMeta = existingCardMap.get(packId);
  const poolYearTotal = pack.funnel?.[0]?.byYearCount || pack.poolMeta?.totalByYear || {};

  const layer0 = buildFunnelLayer(
    0,
    pack.funnel[0].id,
    pack.funnel[0].label,
    pack.funnel[0].color,
    poolYearTotal,
    poolYearTotal
  );
  const l1Raw = pack.funnel[1];
  const layer1 = buildFunnelLayer(
    1,
    l1Raw.id,
    l1Raw.label,
    l1Raw.color,
    l1Raw.byYearCount,
    poolYearTotal,
    layer0.totalCountByWindow
  );
  const newFunnel = [layer0, layer1];
  if (pack.funnel[2]) {
    const l2Raw = pack.funnel[2];
    newFunnel.push(
      buildFunnelLayer(
        2,
        l2Raw.id,
        l2Raw.label,
        l2Raw.color,
        l2Raw.byYearCount,
        poolYearTotal,
        layer1.totalCountByWindow
      )
    );
  }
  pack.funnel = newFunnel;

  // The legacy compiler emitted only the first 55 venue IDs in the audit.
  const venueIds = pack.poolMeta.uniqueSourceIds || [];
  if (venueIds.length && pack.audit.compiledOpenAlexFilter.startsWith("primary_location.source.id:")) {
    pack.audit.compiledOpenAlexFilter = pack.audit.compiledOpenAlexFilter.replace(
      /^primary_location\.source\.id:[^,]+/, "primary_location.source.id:" + venueIds.join("|")
    );
  }
  const dedupMap = new Map();
  if (evidence) pack.statusAsOf = evidence.asOf;
  for (const p of [...(pack.topCitedPapers || []), ...(pack.latestPapers || [])]) {
    if (evidence && p?.id) {
      const [status, type, ...notices] = evidence.works[p.id] || ["unknown"];
      p.status = status;
      p.publicationType = type;
      p.notices = notices.map(id => "https://openalex.org/" + id);
    }
    if (p?.id && !dedupMap.has(p.id) && !["pulled", "retracted"].includes(p.status)) dedupMap.set(p.id, p);
  }
  const sampledDocs = Array.from(dedupMap.values());

  // Normalize / reclassify domain into balanced 8-domain model
  const domCls = classifyAcademicDomain({
    text: [
      pack.query?.topicLabel || "",
      pack.query?.topicQuery || "",
      cardMeta?.title || "",
      ...sampledDocs.slice(0, 8).map((p) => p.title),
    ].join(" "),
    poolId: pack.poolMeta?.id || pack.query?.poolId,
    venueName: (pack.venueAffinity || []).slice(0, 5).map((v) => v.abbr).join(" "),
    openAlexField: sampledDocs[0]?.primaryFieldName,
  });

  const resolvedDomainId = normalizeAcademicDomainId(
    domCls.primaryDomain || pack.domainClassification?.primaryDomain || cardMeta?.classifiedDomain
  );
  pack.domainClassification = domCls;

  const ppId =
    pack.preprintLeadLag?.preprintServer ||
    pack.query?.preprintServer ||
    cardMeta?.preprintServer ||
    resolvePoolPreprintServer(pack.query?.poolId, resolvedDomainId, "auto");
  const ppSpec = PREPRINT_SERVERS[ppId] || PREPRINT_SERVERS.arxiv;
  const ppTotals = baseline.preprintYearCountsByServer?.[ppSpec.id] || fallbackArxivTotals;

  pack.preprintLeadLag = buildPreprintLeadLag(
    Boolean(pack.preprintLeadLag?.enabled),
    pack.preprintLeadLag?.arxivByYearCount || {},
    ppTotals,
    l1Raw.byYearCount,
    undefined,
    { id: ppSpec.id, label: ppSpec.label, labelZh: ppSpec.labelZh }
  );

  pack.query = {
    ...pack.query,
    preprintServer: ppSpec.id,
  };

  pack.timeConfig = {
    granularity: "year",
    bucketSize: 1,
    startYear: 2022,
    endYear: 2026,
    startMonth: "2022-01",
    endMonth: "2026-12",
  };

  const layerTotalWin = layer1.totalCountByWindow["2022-2026"] || 0;
  const recentSubTotal =
    (layer1.byYearCount["2024"] || 0) +
    (layer1.byYearCount["2025"] || 0) +
    (layer1.byYearCount["2026"] || 0);
  const recentSharePct = layerTotalWin > 0 ? (recentSubTotal / layerTotalWin) * 100 : 0;

  if (sampledDocs.length > 0) {
    pack.impactSummary = computeTrackImpactMetrics({
      papers: sampledDocs,
      venueAffinity: pack.venueAffinity || [],
      yoyGrowthPct: layer1.yoyLatestFullPct ?? 0,
      recentSharePct,
      paperCountWindow: layerTotalWin,
      domainId: resolvedDomainId,
    });
  }

  fs.writeFileSync(filePath, JSON.stringify(pack), "utf-8");
  updatedPacks.set(packId, pack);
}

const nextIndex = indexCards.map((card) => {
  const pack = updatedPacks.get(card.packId);
  if (!pack) return card;
  const l1 = pack.funnel[1];
  const normDomain = normalizeAcademicDomainId(
    pack.domainClassification?.primaryDomain || card.classifiedDomain
  );
  const realmId = resolveCardRealm({
    ...card,
    classifiedDomain: normDomain,
  });
  const convergenceTags = inferCardConvergenceTags({
    ...card,
    classifiedDomain: normDomain,
    realmId,
  });
  const preprintServer =
    pack.preprintLeadLag?.preprintServer ||
    pack.query?.preprintServer ||
    card.preprintServer ||
    resolvePoolPreprintServer(card.poolId, normDomain, "auto");

  return {
    ...card,
    classifiedDomain: normDomain,
    domainConfidence: pack.domainClassification?.confidence ?? card.domainConfidence,
    realmId,
    convergenceTags,
    preprintServer,
    totalHitsRecent: l1.totalCountByWindow["2022-2026"],
    sharePctRecent: l1.shareOfPoolPctByWindow["2022-2026"],
    cagrFullYearsPct: l1.cagrFullYearsPctByWindow["2022-2026"],
    yoyLatestFullPct: l1.yoyLatestFullPct,
    sparkline: ["2021", "2022", "2023", "2024", "2025", "2026"].map((y) => l1.byYearCount[y] || 0),
    impactSummary: pack.impactSummary || card.impactSummary,
  };
});

fs.writeFileSync(indexPath, JSON.stringify(nextIndex, null, 2) + "\n", "utf-8");
console.log(
  `Recomputed ${packFiles.length} static packs and ${nextIndex.length} index cards with 8-realm taxonomy, multi-preprint labels & half-life calibration.`
);
