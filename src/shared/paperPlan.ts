import type { DiscoveryPlan } from "../types/discovery";

// Each row denotes ONE concept. Terms in a row are alternatives. Rows are
// intersected only when the user's own words account for every substantive term.
type Concept = [aliases: string, terms: string[], nearby?: string[]];
const CONCEPTS: Concept[] = [
  [
    "高阶拓扑|高阶拓扑结构|高阶拓扑学|higher order topology|higher-order topology",
    ["higher-order topology", "simplicial complex", "higher-order network", "hypergraph"],
    ["persistent homology", "topological data analysis", "topological preference"],
  ],
  ["单纯复形|单形复形", ["simplicial complex", "simplicial complexes"]],
  ["超图|hypergraphs", ["hypergraph"]],
  ["拓扑数据分析|TDA", ["topological data analysis", "persistent homology"]],
  ["持续同调|持久同调", ["persistent homology"]],
  ["拓扑|拓扑学", ["topology", "topological"]],
  [
    "后训练|训练后对齐|post training|post-training|posttraining",
    ["post-training", "preference optimization", "supervised fine-tuning", "RLHF", "GRPO"],
    ["post-training", "alignment", "supervised fine-tuning", "DPO", "RLHF"],
  ],
  [
    "大模型|大语言模型|大语言模型的|语言大模型|LLM|LLMs|large language models|large language model",
    ["language model", "LLM"],
  ],
  ["对齐|模型对齐", ["alignment", "preference optimization"]],
  ["监督微调|有监督微调|SFT", ["supervised fine-tuning", "SFT"]],
  ["强化学习", ["reinforcement learning"]],
  ["偏好优化|直接偏好优化", ["preference optimization", "DPO"]],
  ["最优传输|最优运输", ["optimal transport"]],
  ["熵正则|熵正则化|熵正则项", ["entropic", "entropy regularized", "Sinkhorn"]],
  ["保形预测|共形预测", ["conformal prediction"]],
  ["形式化验证|形式验证", ["formal verification"]],
  ["定理证明|自动定理证明", ["theorem proving"]],
  ["代数几何", ["algebraic geometry"]],
  ["偏微分方程", ["partial differential equation"]],
  ["贝叶斯推断|贝叶斯推理", ["Bayesian inference"]],
  ["神经算子", ["neural operator"]],
  ["检索增强生成|检索增强|RAG", ["retrieval augmented generation"]],
  ["图检索增强生成|GraphRAG", ["GraphRAG", "graph retrieval augmented generation"]],
  ["智能体|智能代理", ["AI agent", "LLM agent", "language agents"]],
  ["多智能体|多智能体系统", ["multi-agent"]],
  ["幻觉|大模型幻觉", ["hallucination"], ["factuality"]],
  ["图神经网络|GNN", ["graph neural network"]],
  ["推理模型|推理大模型", ["reasoning model", "reasoning LLM"]],
  ["思维链", ["chain of thought"]],
  ["具身智能", ["embodied intelligence", "embodied AI"]],
  ["多模态", ["multimodal"]],
  ["扩散模型", ["diffusion model"]],
  ["机器学习", ["machine learning"]],
  ["深度学习", ["deep learning"]],
  ["人工智能", ["artificial intelligence"]],
  ["可解释性", ["interpretability", "explainability"]],
  [
    "气候临界点|气候突变点|气候 tipping points",
    ["climate tipping", "climate tipping points", "tipping elements"],
  ],
  ["气候变化", ["climate change"]],
  ["碳捕集|碳捕获", ["carbon capture", "carbon dioxide capture"]],
  ["室温超导", ["room temperature superconductivity", "room temperature superconductor"]],
  ["量子纠错|量子错误校正", ["quantum error correction", "quantum error correcting"]],
  ["电催化", ["electrocatalysis", "electrocatalyst"]],
  ["钙钛矿太阳能电池|钙钛矿光伏|钙钛矿电池", ["perovskite solar cell", "perovskite photovoltaics"]],
  ["全固态电池|固态电池", ["solid-state battery", "solid state batteries"]],
  ["锂离子电池|锂电池", ["lithium ion battery"]],
  ["电解质", ["electrolyte"]],
  ["芯粒|小芯片", ["chiplet"]],
  ["软体机器人", ["soft robotics", "soft robot"]],
  ["单细胞", ["single-cell", "single cell resolution"]],
  ["空间转录组|空间转录组学", ["spatial transcriptomics", "spatially resolved transcriptomics"]],
  ["转录组|转录组学", ["transcriptomics", "transcriptome"]],
  ["生物多样性", ["biodiversity"]],
  ["生态系统", ["ecosystem"]],
  ["脑电|脑电图|脑电信号|EEG", ["EEG", "electroencephalography"]],
  ["情绪识别|情感识别", ["emotion recognition", "emotion classification"]],
  ["脑机接口", ["brain computer interface", "brain machine interface"]],
  ["神经解码", ["neural decoding", "brain decoding"]],
  ["阿尔茨海默病|阿尔兹海默症", ["Alzheimer disease", "Alzheimer's disease"]],
  ["医学影像|医学图像", ["medical imaging", "medical image"]],
  ["睡眠剥夺", ["sleep deprivation"]],
  ["抑郁症", ["depression", "depressive disorder"]],
  [
    "双重差分法|双重差分|双差分|多期双重差分",
    ["difference in differences", "differences in differences"],
  ],
  ["合成控制法|合成控制", ["synthetic control"]],
  ["因果推断", ["causal inference"]],
  ["生成式人工智能|生成式AI", ["generative AI", "generative artificial intelligence"]],
  ["劳动生产率|生产率", ["productivity"]],
  ["就业|劳动力市场", ["employment", "labor market", "labour market"]],
  ["算法公平|算法公平性", ["algorithmic fairness"]],
  [
    "数字文化遗产|文化遗产数字化|数字遗产",
    [
      "digital cultural heritage",
      "digitisation of cultural heritage",
      "digitization of cultural heritage",
    ],
  ],
  ["文化遗产", ["cultural heritage"]],
  ["数字人文|数字人文学", ["digital humanities"]],
  ["远读|远距阅读", ["distant reading"]],
  ["音乐学", ["musicology"]],
  ["考古学|考古", ["archaeology", "archeology"]],
  ["古代DNA|古DNA", ["ancient DNA"]],
  ["系统综述", ["systematic review"]],
  ["荟萃分析|元分析", ["meta analysis"]],
];
const aliases = CONCEPTS.flatMap((concept) =>
  [...new Set([...concept[0].split("|"), concept[1][0]])].map((alias) => ({
    alias: alias.toLowerCase(),
    concept,
  }))
).sort((a, b) => b.alias.length - a.alias.length);

function serialize(groups: string[][]) {
  return groups
    .map((group) => {
      const words = group.map((x) => (/[\s-]/.test(x) ? `"${x}"` : x));
      return words.length > 1 ? `(${words.join(" OR ")})` : words[0];
    })
    .join(" AND ");
}

export function focusedTerms(input: string) {
  // Leave explicit syntax and full English titles alone. Word boundaries prevent
  // acronyms such as RAG from matching fragments of larger English words.
  if (/["()]/.test(input) || /\b(?:OR|NOT)\b/.test(input) || input.length > 180) return null;
  let s = input
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /^(?:请|帮我|可以|我想|搜索|检索(?!增强)|查找|找|看|一篇|几篇|一下|关于|有没有|最新的|高质量的|有关|研究)+/g,
      ""
    )
    .replace(/(?:的|相关|方面|有关|文章|论文|文献|研究|工作|有哪些|吗|[?。！!])+$/g, "")
    .trim();
  const found: Concept[] = [];
  for (const { alias, concept } of aliases) {
    const start = s.indexOf(alias);
    if (
      start < 0 ||
      (/[a-z0-9]/.test(alias[0]) && /[a-z0-9]/.test(s[start - 1] || "")) ||
      (/[a-z0-9]/.test(alias.at(-1)!) && /[a-z0-9]/.test(s[start + alias.length] || ""))
    )
      continue;
    if (!found.includes(concept)) found.push(concept);
    s = s.slice(0, start) + " " + s.slice(start + alias.length);
  }
  if (!found.length || found.length > 5) return null;
  const residue = s.replace(
    /以及|及其|之间|结合|应用于|中的|[于中和与及的在上对]|\b(?:and|with|for|in|of)\b|[\s+,、&×/]/g,
    ""
  );
  if (residue) return null;
  const post = found.find((c) => c[1][0] === "post-training");
  if (post && !found.some((c) => c[1][0] === "language model")) {
    found.push(CONCEPTS.find((c) => c[1][0] === "language model")!);
  }
  const groups = found.map((c) => c[1]);
  const query = serialize(groups);
  const broaden = found.some((c) => c[2] && c !== post);
  const relatedGroups = broaden ? found.map((c) => c[2] || c[1]) : undefined;
  return {
    query,
    groups,
    ...(relatedGroups ? { relatedGroups, relatedQuery: serialize(relatedGroups) } : {}),
  };
}

export function parseIdentifier(raw: string): DiscoveryPlan["identifier"] {
  const q = raw.trim();
  const arxiv = q.match(
    /^(?:arxiv:\s*|https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/)?(\d{4}\.\d{4,5}|[a-z][\w.-]+\/\d{7})(?:v\d+)?(?:\.pdf)?$/i
  );
  if (arxiv) return { kind: "arxiv", value: arxiv[1] };
  const doi = q.match(/^(?:(?:https?:\/\/(?:dx\.)?doi\.org\/)|doi:\s*)?(10\.\d{4,9}\/[^\s<>"]+)$/i);
  if (doi) return { kind: "doi", value: doi[1].toLowerCase() };
  const oa = q.match(/^(?:https?:\/\/openalex\.org\/)?(W\d+)$/i);
  return oa ? { kind: "openalex", value: oa[1].toUpperCase() } : undefined;
}

export function discoveryPlan(input: string, translated?: string): DiscoveryPlan {
  const identifier = parseIdentifier(input);
  if (identifier) return { input, identifier, query: identifier.value, groups: [] };
  const focused = focusedTerms(input);
  if (focused) return { input, ...focused };
  const query = (translated || input).replace(/[\r\n\t]+/g, " ").trim();
  const groups = (query.split(/\bNOT\b/)[0].match(/"[^"]+"|[\p{L}\p{N}][\p{L}\p{N}+-]*/gu) || [])
    .map((term) => term.replace(/"/g, ""))
    .filter(
      (term) => term.length > 1 && !/^(?:AND|OR|of|for|in|to|the|on|is|an|as|and|with)$/.test(term)
    )
    .slice(0, 16)
    .map((term) => [term]);
  return { input, query, groups, literalCjk: /[\u3400-\u9fff]/.test(query) };
}
