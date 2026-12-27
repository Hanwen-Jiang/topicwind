// Offline checks. No API key, network request or production data write.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { buildSync } from "esbuild";

const code = buildSync({
  stdin: {
    contents: `
    export * from "./src/shared/paperPlan";
    export * from "./src/shared/paperIdentity";
    export * from "./src/shared/queryPlanner";
    export * from "./worker/paperRanking";
    export * from "./worker/paperSearch";
    export * from "./worker/openAlexLimits";
    export * from "./worker/atlasPapers";
    export * from "./src/shared/atlasTree";
    export * from "./src/shared/atlasScope";
    export * from "./src/shared/analytics";
    export * from "./src/shared/impactScoring";
    export * from "./src/shared/fieldEvidence";
    export * from "./src/shared/seo";
    export {default as worker} from "./worker/index";
  `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  write: false,
  format: "cjs",
  bundle: true,
  platform: "node",
}).outputFiles[0].text;
const lib = { exports: {} };
new Function("module", code)(lib);
const {
  openAlexLimit,
  discoveryPlan,
  extendCandidates,
  focusedTerms,
  buildLocalQueryPlanAndSuggestions,
  rankPapers,
  searchParamsFor,
  computeTrackImpactMetrics,
  computeBucketedTimeline,
  buildCanonicalCacheKey,
  realms,
  tile,
  grandTotal,
  snapshot,
  resolveSeoMeta,
  worker,
} = lib.exports;
const load = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const packs = load("public/packs/index.json");
const topic = load("src/data/topicEvidence.json");
const p = (id, title, other = {}) => ({
  id: "https://openalex.org/W" + id,
  display_name: title,
  type: "article",
  publication_year: 2023,
  cited_by_count: 6,
  is_retracted: false,
  is_pulled: false,
  ...other,
});

test("compound Chinese and English preserve distinct concepts", () => {
  for (const input of [
    "高阶拓扑与后训练",
    "大模型后训练与高阶拓扑",
    "我想找一篇高阶拓扑与后训练相关的文章",
    "higher-order topology and LLM post-training",
  ]) {
    const plan = discoveryPlan(input);
    assert.match(plan.query, /hypergraph/);
    assert.match(plan.query, /post-training/);
    assert.match(plan.query, / AND /);
    assert.doesNotMatch(plan.query, /Speech recognition|dimensionality reduction|persistent homology/i);
    assert.match(plan.relatedQuery, /persistent homology/);
    assert.ok(plan.query.length <= 220);
    assert.equal(buildLocalQueryPlanAndSuggestions(input).plan?.booleanQuery, plan.query);
  }
  assert.equal(focusedTerms("random unknown research and optimal transport"), null);
  assert.equal(focusedTerms("后训练量化"), null);
  assert.equal(discoveryPlan('("red fox" OR vulpes) NOT wolf').query, '("red fox" OR vulpes) NOT wolf');
  assert.equal(discoveryPlan("没有对应词条的新概念").literalCjk, true);
});

test("three query probes per broad field keep subject-specific terminology", () => {
  for (const [q, hit, avoid] of [
    ["最优传输与熵正则化", /optimal transport.* AND .*entropic/, /Schrodinger/],
    ["共形预测", /conformal prediction/],
    ["自动定理证明", /theorem proving/],
    ["检索增强生成", /retrieval augmented generation/, /agent memory/],
    ["图神经网络", /graph neural network/],
    ["大模型与偏好优化", / AND /],
    ["气候临界点", /climate tipping/, /carbon removal/],
    ["量子纠错", /quantum error correction/],
    ["电催化", /electrocatalysis/],
    ["钙钛矿太阳能电池", /perovskite solar cell/, /battery/],
    ["芯粒", /chiplet/],
    ["软体机器人", /soft robot/],
    ["单细胞空间转录组", /spatial transcriptomics.* AND .*single-cell/, /virtual cell/],
    ["生物多样性", /biodiversity/],
    ["生态系统", /ecosystem/],
    ["脑电情绪识别", /emotion recognition.* AND .*EEG/],
    ["脑机接口", /brain computer interface/],
    ["睡眠剥夺", /sleep deprivation/],
    ["双重差分法", /difference in differences/, /synthetic control/],
    ["生成式人工智能与就业", /generative AI.* AND /],
    ["因果推断", /causal inference/],
    ["数字文化遗产", /digital cultural heritage/, /distant reading/],
    ["数字人文", /digital humanities/],
    ["音乐学", /musicology/],
  ]) {
    const query = discoveryPlan(q).query;
    assert.match(query, hit, q);
    if (avoid) assert.doesNotMatch(query, avoid, q);
  }
});

test("paper discovery and explicit identifier searches are independent of the trend pool", () => {
  const q = discoveryPlan("Attention Is All You Need");
  const params = searchParamsFor(q, "relevance", 2026);
  assert.equal(params.has("filter"), false);
  assert.equal(params.get("include_pulled"), "true");
  assert.equal(
    searchParamsFor(q, "citations", 2026).get("search.title_and_abstract"),
    '"Attention Is All You Need"'
  );
  assert.equal(searchParamsFor(q, "recent", 2026).get("filter"), "publication_year:2025-2026");
  for (const [input, value] of [
    ["https://doi.org/10.18653/V1/2026.findings-acl.1242", "doi:10.18653/v1/2026.findings-acl.1242"],
    ["arXiv:2605.07172v1", "ids.arxiv:2605.07172"],
    ["https://arxiv.org/pdf/2107.07511.pdf", "ids.arxiv:2107.07511"],
    ["hep-th/9901001", "ids.arxiv:hep-th/9901001"],
    ["https://openalex.org/W123", "openalex:W123"],
  ])
    assert.equal(searchParamsFor(discoveryPlan(input), "identifier", 2026).get("filter"), value);
});

test("exact lookup beats a heavily cited incidental hit and a flagged work", () => {
  const res = rankPapers(
    [
      {
        path: "relevance",
        results: [
          p(10, "Why attention may suffice", { cited_by_count: 900000 }),
          p(20, "Attention Is All You Need", { publication_year: 2017, cited_by_count: 1000 }),
          p(30, "Attention Is All You Need", { is_retracted: true, cited_by_count: 999999 }),
        ],
      },
    ],
    discoveryPlan("Attention Is All You Need")
  );
  assert.equal(res.papers[0].id, "W20");
  assert.equal(res.papers.at(-1).status, "retracted");
  assert.equal(res.papers[0].top10, null);
});

test("OpenAlex and Crossref deduplicate by DOI and preserve notices in the right direction", () => {
  const base = p(12, "Evidence across different research fields", {
    doi: "https://doi.org/10.1010/ABC",
  });
  const result = rankPapers(
    [
      { path: "relevance", results: [base] },
      { path: "citations", results: [base] },
      {
        path: "title",
        results: [],
        crossref: [
          {
            DOI: "10.1010/abc",
            type: "journal-article",
            title: [base.display_name],
            "updated-by": [{ DOI: "10.1010/notice", type: "retraction" }],
          },
          {
            DOI: "10.1010/notice",
            title: ["Notice"],
            "update-to": [{ DOI: "10.1010/abc", type: "retraction" }],
          },
        ],
      },
    ],
    discoveryPlan("research fields")
  );
  assert.equal(result.merged, 2);
  assert.equal(result.papers.length, 1);
  assert.deepEqual(result.papers[0].notices, ["https://doi.org/10.1010/notice"]);
  assert.equal(result.papers[0].status, "retracted");
  assert.deepEqual(result.papers[0].sources, ["OpenAlex", "Crossref"]);
  const corrections = rankPapers(
    [
      {
        path: "identifier",
        results: [],
        crossref: [
          {
            DOI: "10.1010/def",
            title: ["Study"],
            "updated-by": [{ DOI: "10.1010/fix", type: "correction" }],
          },
        ],
      },
    ],
    discoveryPlan("10.1010/def")
  );
  assert.equal(corrections.papers[0].status, "unknown");
  assert.equal(corrections.papers[0].updates[0].type, "correction");
});

test("unknown bibliographic status remains unknown and normalized citations are not fabricated", () => {
  const raw = p(19, "A recent paper", {
    is_pulled: undefined,
    is_retracted: undefined,
    cited_by_count: 0,
  });
  const result = rankPapers([{ path: "relevance", results: [raw] }], discoveryPlan("recent paper"));
  assert.equal(result.papers[0].status, "unknown");
  assert.equal(result.papers[0].fwci, null);
  const metrics = computeTrackImpactMetrics({
    papers: [10, 2, null].map((fwci) => ({
      year: 2023,
      citations: 140,
      fwci,
      primaryFieldName: "Physics",
    })),
    venueAffinity: [],
    yoyGrowthPct: 1,
    recentSharePct: 10,
    paperCountWindow: 3,
  });
  assert.equal(metrics.fwciSampleSize, 2);
  assert.equal(metrics.medianPaperFwci, 6);
  assert.equal(metrics.top10PctRate, 0);
});

test("additional pages preserve unique papers, including late withdrawal flags", () => {
  const plan = discoveryPlan("distant reading");
  const pageA = rankPapers(
    [{ path: "relevance", results: [p(101, "Distant reading"), p(102, "Reading at a distance")] }],
    plan
  );
  const pageB = rankPapers(
    [
      {
        path: "relevance",
        results: [
          p(101, "Distant reading", { is_retracted: true }),
          p(103, "Distant reading in the humanities"),
        ],
      },
    ],
    plan
  );
  const merged = extendCandidates({ ...pageA, plan, nextPage: 2 }, { ...pageB, plan });
  assert.equal(merged.papers.length, 3);
  assert.equal(merged.papers.filter((x) => x.id === "W101")[0].status, "retracted");
  assert.equal(merged.merged, 1);
  assert.equal(merged.nextPage, undefined);
  assert.equal(searchParamsFor(plan, "relevance", 2026, 3).get("page"), "3");
  assert.throws(() =>
    extendCandidates({ ...pageA, plan }, { ...pageB, plan: discoveryPlan("another subject") })
  );
});

test("alternate titles and arXiv identifiers survive publication under a new title", () => {
  const paper = p(111, "Published title", {
    ids: { arxiv: "https://arxiv.org/abs/2107.07511" },
    alternate_titles: ["Earlier preprint title"],
  });
  const result = rankPapers(
    [{ path: "relevance", results: [paper] }],
    discoveryPlan("Earlier preprint title")
  );
  assert.equal(result.papers[0].arxivUrl, "https://arxiv.org/abs/2107.07511");
  assert.equal(result.papers[0].match, "exact");
});

test("28 pack snapshots keep totals and full-year comparisons separate", () => {
  assert.equal(packs.length, 28);
  for (const card of packs) {
    const rep = load("public/packs/" + card.packId + ".json");
    const layer = rep.funnel[1],
      c = layer.byYearCount;
    const expected = c[2024] ? Number((((c[2025] - c[2024]) / c[2024]) * 100).toFixed(1)) : null;
    assert.equal(card.yoyLatestFullPct, expected, card.packId);
    assert.equal(layer.yoyLatestFullPct, expected);
    const timeline = computeBucketedTimeline(rep);
    assert.equal(timeline.main.latestGrowthPct, expected);
    assert.equal(timeline.main.totalCount, card.totalHitsRecent);
    assert.equal(timeline.latestTransitionLabel, "24→25");
    const onlyPartial = computeBucketedTimeline(rep, {
      startYear: 2025,
      endYear: 2026,
      granularity: "year",
      bucketSize: 1,
    });
    assert.equal(onlyPartial.main.latestGrowthPct, null);
    const cohort = topic.tracks[card.packId];
    assert.ok(cohort.high + cohort.retracted <= cohort.total);
    assert.equal(cohort.notices.length, Math.min(100, cohort.retracted));
    for (const work of [...rep.topCitedPapers, ...rep.latestPapers]) {
      assert.ok(["unknown", "unflagged", "retracted", "pulled"].includes(work.status));
    }
  }
});

test("26 fields form eight disjoint groups; rectangles cover the area and scale to volume", () => {
  const ids = realms.flatMap((r) => r.fields);
  assert.equal(new Set(ids).size, 26);
  assert.equal(ids.length, 26);
  assert.equal(Object.keys(snapshot.fields).length, 26);
  for (const [w, h] of [
    [760, 392],
    [340, 400],
    [1080, 500],
  ]) {
    const layout = tile(realms, { x: 0, y: 0, w, h });
    for (const [i, r] of layout.entries()) {
      assert.ok(Math.abs((r.w * r.h) / (w * h) - r.item.total / grandTotal) < 1e-9);
      for (const t of layout.slice(i + 1)) {
        assert.ok(
          Math.min(r.x + r.w, t.x + t.w) - Math.max(r.x, t.x) < 1e-8 ||
            Math.min(r.y + r.h, t.y + t.h) - Math.max(r.y, t.y) < 1e-8
        );
      }
    }
  }
});

test("different long queries do not collide; paper URLs are noindex and escaped", () => {
  const spec = load("public/packs/rag-graph-data.json").query;
  const prefix = "a".repeat(168);
  assert.notEqual(
    buildCanonicalCacheKey({ ...spec, topicQuery: prefix + "cat" }),
    buildCanonicalCacheKey({ ...spec, topicQuery: prefix + "dog" })
  );
  const seo = resolveSeoMeta({ pathname: "/", search: "?papers=" + encodeURIComponent("A <b> title") });
  assert.match(seo.robots, /noindex/);
  assert.ok(!seo.ssrBodyHtml.includes("<b>"));
  assert.ok(resolveSeoMeta({ pathname: "/", search: "" }).ssrBodyHtml.includes('name="papers"'));
});

test("provider outage is distinct from zero hits; partial responses must not poison the cache", async () => {
  const original = globalThis.fetch;
  const cache = globalThis.caches;
  const pending = [];
  const waiting = { waitUntil: (p) => pending.push(p) };
  let writes = 0;
  globalThis.caches = {
    default: {
      match: async () => null,
      put: async () => {
        writes++;
      },
    },
  };
  const req = (q) =>
    worker.fetch(
      new Request("https://topicwind.com/api/papers?q=" + encodeURIComponent(q)),
      {},
      waiting
    );
  try {
    globalThis.fetch = async () => new Response("", { status: 503 });
    assert.equal((await req("W777")).status, 503);
    globalThis.fetch = async (url) =>
      String(url).includes("api.crossref.org")
        ? new Response("", { status: 502 })
        : Response.json({ meta: { count: 1 }, results: [p(5, "Title")] });
    const partial = await req("10.1234/abc");
    assert.equal(partial.status, 200);
    assert.equal(partial.headers.get("cache-control"), "no-store");
    assert.deepEqual((await partial.json()).unavailable, ["title"]);
    assert.equal(writes, 0);
    globalThis.fetch = async () => Response.json({ meta: { count: 0 }, results: [] });
    const empty = await req("W333");
    assert.equal(empty.status, 200);
    assert.equal((await empty.json()).total, 0);
    await Promise.all(pending);
    assert.equal(writes, 1);
    assert.equal((await req("a".repeat(351))).status, 400);
  } finally {
    globalThis.fetch = original;
    globalThis.caches = cache;
  }
});

test("per-second limits cannot be mistaken for exhaustion by text in the response", async () => {
  const busy = await openAlexLimit(
    Response.json(
      {
        reason: "broad_boolean_query",
        message: "Your daily budget has not been affected.",
      },
      { status: 429, headers: { "Retry-After": "1", "X-RateLimit-Remaining": "0" } }
    )
  );
  assert.equal(busy.daily, false);
  assert.equal(busy.retryAfter, 1);
  const daily = await openAlexLimit(
    Response.json({ reason: "daily_budget" }, { status: 429, headers: { "Retry-After": "8364" } })
  );
  assert.equal(daily.daily, true);
  assert.equal(daily.retryAfter, 8364);
  const opaque = await openAlexLimit(
    new Response("", { status: 429, headers: { "Retry-After": "2" } })
  );
  assert.equal(opaque.daily, false);
  assert.equal(opaque.retryAfter, 2);
});

test("rare fields keep nonzero counts, rates and deltas against global denominators", () => {
  const report = load("public/packs/rag-graph-data.json");
  for (const y of report.years) {
    report.funnel[0].byYearCount[y] = 12000000;
    report.funnel[1].byYearCount[y] = y === "2026" ? 5 : y === "2025" ? 1 : 0;
  }
  const { main } = computeBucketedTimeline(report);
  assert.equal(main.totalCount, 6);
  assert.ok(main.sharesPct.at(-1) > 0 && main.shareDeltaLatestPp > 0);
  assert.ok(lib.exports.perMillionScale(main.shareOfPoolPct));
  assert.equal(lib.exports.formatShareRate(main.shareOfPoolPct, true, true), "0.10 / 1M");
  assert.equal(main.latestGrowthPct, null);
});

const {
  indexAtlas,
  buildLevel,
  parseTrail,
  pathScope,
  mapPage,
  available,
  worksFilter,
  atlasRequest,
  atlasPapers,
} = lib.exports;
const raw = load("public/catalog/atlas-tree.json");
const localized = load("src/data/topics.zh.json");
const tree = indexAtlas(raw, localized);
function checkPartition(level) {
  for (const m of ["total", "high", "retracted"]) {
    assert.equal(
      level.children.reduce((a, child) => a + child[m], 0),
      level.summary[m],
      m
    );
  }
  for (const c of level.children) {
    assert.ok(c.total > 0);
    assert.ok(c.high >= 0 && c.retracted >= 0 && c.high + c.retracted <= c.total);
    assert.ok(c.growth === null || Number.isFinite(c.growth));
    if (c.mini.length)
      assert.equal(
        c.mini.reduce((a, x) => a + x.total, 0),
        c.total
      );
  }
}

test("all nested counts agree with the original atlas for 26 fields, every year and every metric", () => {
  for (const by of available({})) {
    const level = buildLevel(tree, {}, by);
    checkPartition(level);
    assert.equal(level.summary.total, grandTotal);
  }
  const ids = new Set(tree.records.map((r) => r.topic));
  assert.equal(ids.size, tree.records.length);
  for (const year of snapshot.years) {
    const level = buildLevel(tree, { year: String(year) }, "field");
    checkPartition(level);
    assert.equal(level.children.length, 26);
    for (const field of level.children) {
      const rawField = snapshot.fields[field.id],
        bucket = snapshot.years.indexOf(year);
      assert.equal(field.total, rawField.volume[bucket]);
      assert.equal(field.high, rawField.high[bucket]);
      assert.equal(field.retracted, rawField.retracted[bucket]);
      if (year === snapshot.years.at(-1)) assert.equal(field.growth, null);
    }
  }
});
test("each of the 250 subfields leads to real topic IDs, including every small remainder", () => {
  const reached = new Set();
  let subs = 0;
  for (const field of buildLevel(tree, {}, "field").children) {
    const second = buildLevel(tree, field.scope, "subfield");
    checkPartition(second);
    for (const child of second.children) {
      subs++;
      const level = buildLevel(tree, child.scope, "topic");
      checkPartition(level);
      let offset = 0;
      while (offset < level.children.length) {
        const rows = mapPage(level.children, offset, 10);
        assert.equal(
          rows.reduce((v, n) => v + n.total, 0),
          level.children.slice(offset).reduce((v, n) => v + n.total, 0)
        );
        for (const node of rows.filter((n) => !n.more)) {
          assert.match(node.id, /^T\d+$/);
          assert.ok(!reached.has(node.id));
          reached.add(node.id);
        }
        const next = level.children.length - (rows.at(-1).more || 0);
        assert.ok(next > offset);
        offset = next;
      }
    }
  }
  assert.equal(subs, Object.keys(raw.subfields).length);
  assert.equal(reached.size, raw.topics.filter((r) => r[3].slice(3, -3).some((x) => x > 0)).length);
});
test("drilling in different orders selects the same works without mixing years or document types", () => {
  const paths = [
    "year:2025~type:conference-paper~realm:cs-ai~subfield:1702~topic:T10028",
    "realm:cs-ai~year:2025~subfield:1702~type:conference-paper~topic:T10028",
    "field:17~subfield:1702~type:conference-paper~year:2025~topic:T10028",
  ];
  for (const trail of paths) {
    const path = parseTrail(trail, tree);
    assert.equal(path.length, 5);
    const scope = pathScope(path);
    const result = buildLevel(tree, scope).summary;
    const record = raw.topics.find((r) => r[0] === 10028);
    const offset = raw.years.indexOf(2025) * 3 + raw.types.indexOf("conference-paper");
    assert.equal(result.total, record[3][offset]);
    assert.equal(result.high, record[4][offset]);
    assert.equal(result.retracted, record[5][offset]);
    const filter = worksFilter(scope, "all");
    for (const token of [
      "publication_year:2025",
      "primary_topic.field.id:17",
      "primary_topic.subfield.id:1702",
      "primary_topic.id:T10028",
      "type:conference-paper",
    ])
      assert.ok(filter.includes(token));
  }
  for (const invalid of [
    "subfield:1702",
    "realm:cs-ai~subfield:2702",
    "realm:cs-ai~subfield:1702~topic:T99999",
    "realm:cs-ai~year:9999",
  ])
    assert.deepEqual(parseTrail(invalid, tree), []);
});
test("work queries retain scope, distinguish retractions and reject invalid field combinations", () => {
  const query = atlasRequest(
    new URLSearchParams(
      "realm=cs-ai&subfield=1702&topic=T10028&year=2025&type=conference-paper&subset=high&order=recent&cursor=abcd%3D"
    )
  );
  assert.equal(query.get("cursor"), "abcd=");
  assert.equal(query.get("sort"), "publication_date:desc");
  assert.equal(query.get("include_pulled"), "true");
  assert.match(query.get("filter"), /is_in_top_10_percent:true,is_pulled:false,is_retracted:false/);
  assert.match(worksFilter({ realm: "cs-ai" }, "retracted"), /is_retracted:true/);
  for (const q of [
    "",
    "realm=bad",
    "field=37",
    "year=1990",
    "type=no",
    "subfield=1702&field=33",
    "realm=cs-ai&field=32",
    "topic=speech",
    "year=2025&order=raw",
    "year=2025&subset=invalid",
    "year=2025&cursor=abc,def",
  ]) {
    assert.equal(atlasRequest(new URLSearchParams(q)), null, q);
  }
});
test("one tile represents one indexed work even when two papers share the same title", async () => {
  const previous = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      Response.json({
        meta: { count: 2, next_cursor: null },
        results: [
          p(71, "Publication", { primary_topic: { id: "https://openalex.org/T10028" } }),
          p(72, "Publication", {
            doi: "https://doi.org/10.5555/test",
            is_retracted: true,
            pull_notice_works: [{ id: "https://openalex.org/W73" }],
          }),
        ],
      });
    const reply = await atlasPapers(atlasRequest(new URLSearchParams("year=2023")), {});
    assert.deepEqual(
      reply.papers.map((p) => p.id),
      ["W71", "W72"]
    );
    assert.equal(reply.papers[0].topicId, "T10028");
    assert.equal(reply.papers[1].status, "retracted");
    assert.equal(reply.papers[1].notices[0], "https://openalex.org/W73");
    assert.equal(reply.nextCursor, null);
    globalThis.fetch = async () => new Response("", { status: 503 });
    await assert.rejects(atlasPapers(atlasRequest(new URLSearchParams("year=2023")), {}));
  } finally {
    globalThis.fetch = previous;
  }
});

test("every indexed topic keeps its source label and has a short Chinese label", () => {
  const seen = new Set();
  for (const [id, sid, name] of raw.topics) {
    const [zh, en] = tree.labels["T" + id];
    assert.equal(en, name);
    assert.ok(zh && zh.length <= 50 && /[\u3400-\u9fff]/.test(zh), id);
    assert.ok(!seen.has(sid + ":" + zh), zh);
    seen.add(sid + ":" + zh);
  }
});
test("atlas locator resolves Chinese, English and OpenAlex labels to the same unique trail", () => {
  for (const query of ["拓扑与几何数据分析", "Topological and Geometric Data Analysis", "T12536"]) {
    const item = lib.exports.locate(tree, query, {})[0];
    assert.equal(item.step.id, "T12536");
    assert.deepEqual(pathScope(item.path), { realm: "cs-ai", subfield: "1703", topic: "T12536" });
    assert.equal(item.total, buildLevel(tree, pathScope(item.path)).summary.total);
  }
  const field = lib.exports.locate(tree, "计算机科学", {})[0];
  assert.equal(field.step.id, "cs-ai");
  const neuro = lib.exports.locate(tree, "脑电与脑机接口", {})[0];
  assert.deepEqual(pathScope(neuro.path), {
    realm: "med-neuro",
    field: "28",
    subfield: "2805",
    topic: "T10429",
  });
  assert.equal(lib.exports.locate(tree, "no-matching-topic-99999", {}).length, 0);
});
