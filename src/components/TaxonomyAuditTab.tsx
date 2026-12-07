import { useState } from "react";
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  Layers3,
} from "lucide-react";
import type { CcfaDataset, WindowKey } from "../types/ccfa";
import {
  PARADIGM_COVERAGE_MAP,
  R11_LEGACY_FIVE_NOTE,
  R11_LOCKED_FAMILIES,
  VERIFIED_SURVEYS,
  type VerifiedSurvey,
} from "../data/r11_audit";
import { formatInt, formatPct } from "../utils/format";

interface TaxonomyAuditTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
}

type SurveyFilter = "all" | VerifiedSurvey["category"];

export function TaxonomyAuditTab({
  dataset,
  windowKey,
  selectedYear,
}: TaxonomyAuditTabProps) {
  const [familyView, setFamilyView] = useState<"locked" | "migration">("locked");
  const [surveyFilter, setSurveyFilter] = useState<SurveyFilter>("all");

  const w = dataset.windows[windowKey];
  const annual = selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;
  const yearLabel = annual
    ? annual.year === "2026"
      ? "2026 至今"
      : `${annual.year} 年`
    : w.label;

  const activeParadigms = annual ? annual.eegDlCategories : w.eegDlCategories;
  const totalEegDl = annual ? annual.summary.eegDlTotal : w.summary.eegDlTotal;

  let coveredCount = 0;
  let partialCount = 0;
  let outScopeCount = 0;

  const paradigmRows = activeParadigms.map((cat) => {
    const map = PARADIGM_COVERAGE_MAP[cat.key];
    const cnt = cat.primaryCount;
    if (map?.status === "covered") coveredCount += cnt;
    else if (map?.status === "partial") partialCount += cnt;
    else outScopeCount += cnt;
    return { cat, map };
  });

  const coveredPct = totalEegDl > 0 ? (coveredCount / totalEegDl) * 100 : 0;
  const partialPct = totalEegDl > 0 ? (partialCount / totalEegDl) * 100 : 0;
  const outScopePct = totalEegDl > 0 ? (outScopeCount / totalEegDl) * 100 : 0;

  const filteredSurveys = VERIFIED_SURVEYS.filter((s) =>
    surveyFilter === "all" ? true : s.category === surveyFilter
  );

  return (
    <div className="space-y-6">
      {/* Section 1: Three Direct Diagnostic Answers */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-indigo-700">
              1 · 覆盖度：已锁定正交 6 家族 × 17 模型
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-indigo-700">
              {yearLabel}
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            覆盖 CCF-A EEG+DL {formatPct(coveredPct)}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            在原本 16 模型之上正式并入第 17 个模型 <strong>DMMR（AAAI 2024 CCF-A）</strong> 后，R11 已充分覆盖 CCF-A EEG+DL 中全部与纯脑电判别与归纳跨域相关的 <strong>5 大主轴</strong>（占{" "}
            <strong className="tabular-nums text-slate-900">{formatPct(coveredPct)}</strong>）；其余{" "}
            <strong className="tabular-nums">{formatPct(partialPct)}</strong>（Mamba/SSM）由 R4/R6 承接，{" "}
            <strong className="tabular-nums">{formatPct(outScopePct)}</strong> 为多模态/扩散重建边界外方向。
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-700">
              2 · 正交性：已消除跨轴混装
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              46/46 回归验证锁定
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            6 大正交家族 · 每族轴向单一
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            已将原“五大家族”中的混装项全部归位：LGGNet 归入<strong>家族 II 脑区 GNN（3）</strong>，EEG Conformer 与 MAET 归入<strong>家族 V Transformer（5）</strong>，而 <strong>CLISA + DMMR</strong> 独立成<strong>家族 IV 跨被试对比与域泛化（2）</strong>，彻底消除审稿人对分类维度交叉的质疑。
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-700">
              3 · 权威综述与基准对标
            </span>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-teal-700">
              已核验 {VERIFIED_SURVEYS.length} 篇
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            无单篇综述统一覆盖全部 6 族
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            早期综述（Craik 2019, Roy 2019）仅覆盖 CNN/RNN/AE；情绪专项（Li CSUR 2022, Jafari 2023）与图综述（Klepl 2024）缺流形与基础模型；2025–2026 基础模型综述/基准（Yang ICLR'26, NSR'26, JNE'26）又缺黎曼 SPD 族与电影去重 + CSD 外周剥离协议。
          </p>
        </div>
      </section>

      {/* Section 2: CCF-A 8-Paradigm Coverage Bar & Mapping Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              R11 17 模型对 CCF-A「EEG + 深度学习 8 大范式」实时覆盖度审计（{yearLabel}）
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              统计基数：{formatInt(totalEegDl)} 篇 CCF-A EEG+DL 论文（随顶部 5 年窗口或 2026 至今单年切换联动更新）
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              充分覆盖 {formatPct(coveredPct)} ({coveredCount} 篇)
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              往轮承接 {formatPct(partialPct)} ({partialCount} 篇)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              协议边界外 {formatPct(outScopePct)} ({outScopeCount} 篇)
            </span>
          </div>
        </div>

        {/* Stacked Progress Bar */}
        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${coveredPct}%` }}
            title={`充分覆盖 ${formatPct(coveredPct)}`}
          />
          <div
            className="bg-amber-400 transition-all"
            style={{ width: `${partialPct}%` }}
            title={`往轮承接 ${formatPct(partialPct)}`}
          />
          <div
            className="bg-slate-300 transition-all"
            style={{ width: `${outScopePct}%` }}
            title={`协议边界外 ${formatPct(outScopePct)}`}
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 pl-3 pr-2 font-semibold">CCF-A EEG+DL 范式</th>
                <th className="px-2 py-2 text-right font-semibold">篇数 (占比)</th>
                <th className="px-2 py-2 font-semibold">R11 覆盖状态</th>
                <th className="px-2 py-2 font-semibold">对应 R11 / 历史臂模型</th>
                <th className="py-2 pl-2 pr-3 font-semibold">审稿边界与处理建议</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paradigmRows.map(({ cat, map }) => {
                const badgeClass =
                  map?.status === "covered"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : map?.status === "partial"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-slate-100 text-slate-600";
                return (
                  <tr key={cat.key} className="align-top hover:bg-slate-50/70">
                    <td className="py-2.5 pl-3 pr-2 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{cat.name}</div>
                      <div className="text-[11px] text-slate-400">{cat.en}</div>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {formatInt(cat.primaryCount)} 篇
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatPct(cat.primaryShare)}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}
                      >
                        {map?.statusLabel ?? "—"}
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {(map?.mappedR11Models ?? []).length > 0 ? (
                          map.mappedR11Models.map((m) => (
                            <span
                              key={m}
                              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {m}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400">无（非判别任务）</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-3 text-[11px] leading-relaxed text-slate-600">
                      {map?.rationale}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Locked Orthogonal 6-Family Matrix (17 Models) + Migration Diff */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers3 className="h-4 w-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                R11 现行锁定配置：正交六大家族 × 17 个已验证解码器
              </h2>
              <p className="text-xs text-slate-500">
                已落盘至 R11 PLAN.md、CHANGES.md 与 PyTorch r11/models/ 统一注册表（含 DMMR AAAI'24）
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFamilyView("locked")}
              className={`rounded-md px-3 py-1 font-medium ${
                familyView === "locked" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              现行锁定：正交六大家族 (17)
            </button>
            <button
              type="button"
              onClick={() => setFamilyView("migration")}
              className={`rounded-md px-3 py-1 font-medium ${
                familyView === "migration" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              对比：自旧五大家族 (16) 调整记录
            </button>
          </div>
        </div>

        {familyView === "locked" ? (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {R11_LOCKED_FAMILIES.map((fam) => (
              <div
                key={fam.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      家族 {fam.roman} · {fam.name}（{fam.models.length}）
                    </div>
                    <div className="text-[11px] font-medium text-indigo-600">
                      正交分类轴：{fam.axis}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    {fam.statusLabel}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {fam.diagnosis}
                </p>
                <div className="mt-3 space-y-1.5">
                  {fam.models.map((m) => (
                    <div
                      key={m.name}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">{m.name}</span>
                        <span className="ml-2 text-[11px] text-slate-500">
                          {m.citation}
                        </span>
                        {m.note && (
                          <div className="mt-0.5 text-[11px] text-amber-700">
                            注：{m.note}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {m.archTag}
                        </span>
                        {m.isCcfa && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            CCF-A
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {R11_LEGACY_FIVE_NOTE.map((item) => (
              <div
                key={item.oldFamily}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="sm:w-1/3">
                  <div className="text-xs font-semibold text-slate-900">{item.oldFamily}</div>
                  <div className="mt-0.5 text-[11px] text-amber-700">原问题：{item.issue}</div>
                </div>
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
                <div className="text-xs font-medium text-emerald-800 sm:w-1/2">
                  调整后：{item.resolution}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Authoritative Survey & Benchmark Library */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-teal-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                权威综述与评测基准对照库（OpenAlex 实证检索 {VERIFIED_SURVEYS.length} 篇）
              </h2>
              <p className="text-xs text-slate-500">
                可用于 R11 论文 Related Work 的谱系引用、分类学依据与差异化定位对照
              </p>
            </div>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            {(
              [
                ["all", `全部 (${VERIFIED_SURVEYS.length})`],
                ["general", "全谱经典综述"],
                ["emotion", "情绪脑电综述/基准"],
                ["architecture", "GNN/黎曼/迁移/Transf."],
                ["foundation", "2025–2026 基础模型与审校"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSurveyFilter(k)}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  surveyFilter === k
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="py-2.5 pl-3 pr-2 font-medium">年份 / 期刊会议</th>
                <th className="px-2 py-2.5 font-medium">论文标题与作者</th>
                <th className="px-2 py-2.5 font-medium">其提出的分类谱系</th>
                <th className="px-2 py-2.5 font-medium">对 R11 的直接启发/用途</th>
                <th className="px-2 py-2.5 text-right font-medium">被引</th>
                <th className="py-2.5 pl-2 pr-3 text-right font-medium">链接</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSurveys.map((sv) => (
                <tr key={sv.id} className="align-top hover:bg-slate-50/70">
                  <td className="py-3 pl-3 pr-2 whitespace-nowrap">
                    <div className="font-semibold tabular-nums text-slate-900">
                      {sv.year}
                    </div>
                    <div className="max-w-[155px] truncate text-[11px] text-slate-500" title={sv.venue}>
                      {sv.venue}
                    </div>
                    {sv.isCcfa && (
                      <span className="mt-0.5 inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                        CCF-A
                      </span>
                    )}
                  </td>
                  <td className="max-w-xs px-2 py-3">
                    <div className="font-medium text-slate-900">{sv.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{sv.authors}</div>
                  </td>
                  <td className="max-w-xs px-2 py-3 text-[11px] leading-relaxed text-slate-600">
                    {sv.taxonomySummary}
                  </td>
                  <td className="max-w-xs px-2 py-3 text-[11px] leading-relaxed text-slate-700">
                    {sv.relevanceToR11}
                  </td>
                  <td className="px-2 py-3 text-right font-semibold tabular-nums text-slate-900">
                    {formatInt(sv.citations)}
                  </td>
                  <td className="py-3 pl-2 pr-3 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-1.5">
                      {sv.doiUrl && (
                        <a
                          href={sv.doiUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          DOI <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                      <a
                        href={sv.openAlexUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 rounded border border-indigo-200 bg-indigo-50/60 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        OA <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
