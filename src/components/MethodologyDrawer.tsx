import { ExternalLink, ShieldCheck, X } from "lucide-react";
import type { CcfaDataset } from "../types/ccfa";
import { formatInt } from "../utils/format";

interface MethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  metadata: CcfaDataset["metadata"];
}

export function MethodologyDrawer({
  open,
  onClose,
  metadata,
}: MethodologyDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="统计口径与数据源说明"
      onClick={onClose}
    >
      <div
        className="relative h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              统计口径、分类体系与数据源审计
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              所有数据均基于权威目录与真实开放学术元数据实时构建，无任何合成数据。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭说明面板"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-700">
          <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              1. 刊会目录基准（CCF 2026 第七版 A 类）
            </div>
            <p className="mt-2 text-xs text-slate-600">
              以开源学术目录 <code className="rounded bg-slate-200/70 px-1 py-0.5">CCFrank4dblp</code> 维护的 CCF 2026 第七版推荐目录为基准（包含 ICLR 晋升 A 类、IJCAI 调出 A 类等最新调整），合并 VLDB/PVLDB 与 UbiComp/IMWUT 双轨出版源后共{" "}
              <strong className="tabular-nums">{formatInt(metadata.totalVenuesInCatalog)}</strong> 个规范 CCF-A 期刊与会议；已精确匹配{" "}
              <strong className="tabular-nums">{formatInt(metadata.resolvedVenuesCount)}</strong> 个刊会（对应{" "}
              <strong className="tabular-nums">{formatInt(metadata.uniqueSourceIdsCount)}</strong> 个去重 OpenAlex Source ID）。
            </p>
            <p className="mt-2 text-xs text-slate-600">
              对于 ACM PACM 期刊化会议论文集（PACMPL 含 POPL/PLDI/OOPSLA、PACMMOD 含 SIGMOD、PACMSE 含 FSE、PACMHCI 含 CSCW、IMWUT 含 UbiComp），已通过 ISSN 精准纳入对应领域，并执行 Source ID 归属去重以确保全库总数不重复计算。
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-slate-900">
              2. 2026 年末收录延迟与双时间窗设计
            </h3>
            <p className="mt-1.5 text-xs text-slate-600">
              {metadata.partialYearNote} 因此本应用同时提供{" "}
              <strong>「近 5 年 (2022–2026)」</strong> 主视图与{" "}
              <strong>「完整 5 年 (2021–2025)」</strong> 校正视图，且趋势增速默认在完整年份间计算，避免部分年份滞后造成误导。
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-slate-900">
              3. 五层漏斗识别与分类规则
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-slate-600">
              <li>
                <strong>深度学习 (DL) 相关论文：</strong> 在 OpenAlex 标题与摘要索引中命中深度学习核心架构或范式术语（Deep Learning, Neural Network, Transformer, LLM, Diffusion, GNN, Reinforcement Learning, Self-Supervised, Foundation Model 等），并进一步细分为 <strong>10 大类</strong>。注意单篇论文可能同时跨多类（如多模态 LLM），图表提供绝对篇数与归一化占比。
              </li>
              <li>
                <strong>EEG 脑电论文全集清洗：</strong> 下载全部 CCF-A 刊会中匹配 <code className="rounded bg-slate-100 px-1">EEG / electroencephalogram / electroencephalography / ERP / SSVEP</code> 的论文共{" "}
                <strong className="tabular-nums">{formatInt(metadata.rawEegDownloaded)}</strong> 篇，经神经科学上下文正则校验过滤{" "}
                <strong className="tabular-nums">{formatInt(metadata.falsePositivesFiltered)}</strong> 篇非脑电缩写误匹配后，保留{" "}
                <strong className="tabular-nums">{formatInt(metadata.validatedEegPapers)}</strong> 篇真实 CCF-A EEG 论文，按标题（×3）、主题词（×2）、摘要（×1）加权划分至 <strong>8 大研究方向</strong>。
              </li>
              <li>
                <strong>EEG + 深度学习：</strong> 在验证后的 EEG 论文中识别深度神经网络架构与学习范式，划分至 <strong>8 大模型范式</strong>。每篇论文同时保留「主范式（互斥求和 100%）」与「多标签共现（完整揭示如 GNN+Domain Adaptation 组合）」。
              </li>
              <li>
                <strong>情绪识别专项：</strong> 提取以情感计算/情绪识别（Emotion Recognition, Affective Computing, Valence/Arousal 等）为核心的 EEG 论文，进一步细分 <strong>7 大研究子方向</strong>，并自动统计 SEED / SEED-IV / SEED-V / SEED-VII / DEAP / DREAMER / MAHNOB-HCI / FACED / MPED 等基准数据集的提及频次。
              </li>
            </ul>
          </section>

          <section className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-4">
            <h3 className="font-semibold text-indigo-950">
              4. 开放学术数据源与许可声明
            </h3>
            <p className="mt-1.5 text-xs text-indigo-900/80">
              文献元数据来自{" "}
              <a
                href="https://help.openalex.org/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-medium underline hover:text-indigo-700"
              >
                OpenAlex <ExternalLink className="h-3 w-3" />
              </a>{" "}
              （CC0 元数据），刊会分级来源{" "}
              <a
                href="https://github.com/WenyanLiu/CCFrank4dblp"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-medium underline hover:text-indigo-700"
              >
                CCFrank4dblp <ExternalLink className="h-3 w-3" />
              </a>
              。检索所得论文全文与版权归属原出版商或作者，引用或二次分发请核对各论文具体许可协议。
            </p>
            <p className="mt-1.5 text-[11px] text-indigo-800/70">
              数据快照生成时间：{metadata.generatedAt}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
