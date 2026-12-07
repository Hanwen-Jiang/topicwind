export interface R11ModelItem {
  name: string;
  citation: string;
  isCcfa: boolean;
  inputModality: string;
  archTag: string;
  note?: string;
}

export interface R11FamilyAudit {
  id: string;
  roman: string;
  name: string;
  axis: string;
  status: "clean" | "mixed" | "overlap";
  statusLabel: string;
  diagnosis: string;
  models: R11ModelItem[];
}

export interface ParadigmCoverageItem {
  paradigmKey: string;
  status: "covered" | "partial" | "out_of_scope";
  statusLabel: string;
  mappedR11Models: string[];
  rationale: string;
}

export interface VerifiedSurvey {
  id: string;
  authors: string;
  year: number;
  venue: string;
  isCcfa: boolean;
  citations: number;
  category: "general" | "emotion" | "architecture" | "foundation";
  title: string;
  taxonomySummary: string;
  relevanceToR11: string;
  doiUrl: string | null;
  openAlexUrl: string;
}

export const R11_LOCKED_FAMILIES: R11FamilyAudit[] = [
  {
    id: "fam1",
    roman: "I",
    name: "紧凑脑电卷积族 (Compact EEG CNNs)",
    axis: "纯粹局部时空深度卷积",
    status: "clean",
    statusLabel: "正交清晰 · 卷积锚点",
    diagnosis:
      "已将原混入的 LGGNet（归入家族 II GNN）与 EEG Conformer（归入家族 V Transformer）剥离，仅保留纯净无注意力卷积基线作为性能下限锚点。",
    models: [
      {
        name: "EEGNet",
        citation: "Lawhern et al., J. Neural Eng. 2018",
        isCcfa: false,
        inputModality: "原始波形",
        archTag: "Depthwise Separable CNN",
      },
      {
        name: "ShallowConvNet",
        citation: "Schirrmeister et al., Hum. Brain Mapp. 2017",
        isCcfa: false,
        inputModality: "原始波形",
        archTag: "Band-Power ConvNet",
      },
    ],
  },
  {
    id: "fam2",
    roman: "II",
    name: "脑区图神经网络族 (Brain GNNs)",
    axis: "离散电极拓扑 / 功能连接图",
    status: "clean",
    statusLabel: "正交清晰 · 离散图拓扑",
    diagnosis:
      "合并原跨组的 DGCNN、RGNN 与 LGGNet，统一审计“离散电极图卷积 / 半球子图聚合”在未见电影与 Clean-CSD 剥离后的真实边际贡献。",
    models: [
      {
        name: "DGCNN",
        citation: "Song et al., IEEE TAFFC 2020",
        isCcfa: false,
        inputModality: "5 频带 DE",
        archTag: "Dynamic Graph ConvNet",
      },
      {
        name: "RGNN",
        citation: "Zhong et al., IEEE TAFFC 2022",
        isCcfa: false,
        inputModality: "5 频带 DE（纯归纳监督）",
        archTag: "Regularized GNN",
      },
      {
        name: "LGGNet",
        citation: "Ding et al., IEEE TNNLS 2023",
        isCcfa: false,
        inputModality: "原始波形（17 半球子图）",
        archTag: "Local-Global GNN",
        note: "自原家族 I 归位至 GNN 正交轴",
      },
    ],
  },
  {
    id: "fam3",
    roman: "III",
    name: "黎曼流形 SPD 网络族 (Riemannian SPD)",
    axis: "正定协方差几何流形",
    status: "clean",
    statusLabel: "正交清晰 · 核心亮点",
    diagnosis:
      "直接呼应 R10-H2 CorrSPD41 冠军几何特征，以端到端 SPD 注意力（MAtt）与跨会次 SPDDSBN 对齐（TSMNet）填补主流综述的非欧几何盲区。",
    models: [
      {
        name: "MAtt",
        citation: "Pan et al., NeurIPS 2022",
        isCcfa: true,
        inputModality: "原始波形",
        archTag: "SPD Manifold Attention",
      },
      {
        name: "TSMNet",
        citation: "Kobler et al., NeurIPS 2022",
        isCcfa: true,
        inputModality: "原始波形（Col-4a 启用 SPDDSBN）",
        archTag: "SPD Tangent Mapping",
      },
    ],
  },
  {
    id: "fam4",
    roman: "IV",
    name: "跨被试对比与域泛化表征族 (Cross-Subject DG)",
    axis: "源被试不变表征 / 对抗混合重构",
    status: "clean",
    statusLabel: "正交清晰 · 新增 AAAI'24 DMMR",
    diagnosis:
      "将 CLISA 从原混装家族 II 独立出来，并正式纳入第 17 个模型 DMMR（AAAI 2024 CCF-A，去噪混合互重构 + GRL 跨被试域泛化），形成“对比不变性 + 对抗互重构”双代表纯归纳 DG 审计族。",
    models: [
      {
        name: "CLISA",
        citation: "Shen et al., IEEE TAFFC 2023",
        isCcfa: false,
        inputModality: "原始波形（折内跨被试对比）",
        archTag: "Contrastive SSL + LDS",
      },
      {
        name: "DMMR",
        citation: "Wang et al., AAAI 2024",
        isCcfa: true,
        inputModality: "5 频带 DE（严格源被试两阶段 DG）",
        archTag: "Denoising Mixed Mutual Recon + GRL",
        note: "第 17 个新增模型；Col-1..3 仅在训练折源被试上运行 Stage-1/2，禁用官方 test_loader 选轮",
      },
    ],
  },
  {
    id: "fam5",
    roman: "V",
    name: "脑电与通用多变量 Transformer 族",
    axis: "通道 / 时序自注意力机制",
    status: "clean",
    statusLabel: "正交清晰 · 5 臂完整谱系",
    diagnosis:
      "统一收拢 EEG 专用注意力（EEG Conformer、MAET 纯 EEG 分支）与 CCF-A 通用/物理先验时序骨干（Medformer、iTransformer、TeCh ICLR'26 Oral），完整覆盖注意力范式演化。",
    models: [
      {
        name: "EEG Conformer",
        citation: "Song et al., IEEE TNSRE 2023",
        isCcfa: false,
        inputModality: "原始波形",
        archTag: "CNN + Transformer",
        note: "自原家族 I 归位至 Transformer 正交轴",
      },
      {
        name: "MAET",
        citation: "Jiang et al., ACM MM 2023",
        isCcfa: true,
        inputModality: "5 频带 DE（纯 EEG 分支）",
        archTag: "Multimodal Transformer (EEG-only)",
        note: "自原家族 II 归位至 Transformer 正交轴",
      },
      {
        name: "Medformer",
        citation: "Wang et al., NeurIPS 2024",
        isCcfa: true,
        inputModality: "原始波形",
        archTag: "Cross-Channel Patching",
      },
      {
        name: "iTransformer",
        citation: "Liu et al., ICLR 2024",
        isCcfa: true,
        inputModality: "原始波形",
        archTag: "Inverted Channel Token",
      },
      {
        name: "TeCh",
        citation: "ICLR 2026 Oral",
        isCcfa: true,
        inputModality: "原始波形",
        archTag: "Volume-Conduction Centered",
      },
    ],
  },
  {
    id: "fam6",
    roman: "VI",
    name: "预训练脑电基础模型族 (EEG Foundation Models)",
    axis: "海量无标签预训练 + 微调",
    status: "clean",
    statusLabel: "正交清晰 · 泄漏防线严密",
    diagnosis:
      "覆盖 BIOT (NeurIPS'23 CLEAN)、CBraMod (ICLR'25 CLEAN) 与 LaBraM-Base (ICLR'24 SEED/IV 暴露隔离至 SEED-VII)，直接对齐 Yang et al. (ICLR 2026) 检验干净协议下的真实预训练增益。",
    models: [
      {
        name: "BIOT",
        citation: "Yang et al., NeurIPS 2023",
        isCcfa: true,
        inputModality: "原始 200 Hz（临床 6 库预训练）",
        archTag: "Biosignal Foundation Model",
      },
      {
        name: "LaBraM-Base",
        citation: "Jiang et al., ICLR 2024",
        isCcfa: true,
        inputModality: "原始 200 Hz，1 s patch",
        archTag: "Large Brain Model",
        note: "SEED / SEED-IV 预训练已暴露，仅在干净的 SEED-VII 上参与次要检验",
      },
      {
        name: "CBraMod",
        citation: "Wang et al., ICLR 2025",
        isCcfa: true,
        inputModality: "原始 200 Hz，1 s patch",
        archTag: "Criss-Cross Brain FM",
      },
    ],
  },
];

export const R11_LEGACY_FIVE_NOTE = [
  {
    oldFamily: "旧家族 I · 经典与紧凑脑电 (4)",
    issue: "包含 LGGNet（实为 GNN）与 EEG Conformer（CNN+Transformer）",
    resolution: "EEGNet / ShallowConvNet 留任新家族 I；LGGNet 归入家族 II；Conformer 归入家族 V",
  },
  {
    oldFamily: "旧家族 II · 情绪图网络/对比/跨被试 (4)",
    issue: "混装图网络 (DGCNN/RGNN)、对比自监督 (CLISA) 与多模态 Transformer (MAET)",
    resolution: "拆分为家族 II (GNN)、家族 IV (CLISA + 新增 DMMR) 与家族 V (MAET)",
  },
  {
    oldFamily: "旧家族 III–V (8)",
    issue: "分类轴本身正交，但原先缺少纯归纳跨被试域泛化顶会代表作",
    resolution: "保持黎曼 (III)、时序 Transformer (V) 与基础模型 (VI) 主体，在家族 IV 补入 DMMR (AAAI 2024)",
  },
];

export const PARADIGM_COVERAGE_MAP: Record<string, ParadigmCoverageItem> = {
  foundation_ssl: {
    paradigmKey: "foundation_ssl",
    status: "covered",
    statusLabel: "充分覆盖",
    mappedR11Models: ["BIOT", "LaBraM-Base", "CBraMod", "CLISA"],
    rationale:
      "以家族 VI（3 个自监督/掩码重构基础模型）+ 家族 IV 的 CLISA（跨被试对比自监督）全面覆盖；且严格控制了预训练数据暴露。",
  },
  cnn_hybrid: {
    paradigmKey: "cnn_hybrid",
    status: "covered",
    statusLabel: "充分覆盖",
    mappedR11Models: ["EEGNet", "ShallowConvNet", "EEG Conformer"],
    rationale:
      "家族 I 涵盖纯脑电紧凑卷积基线（外加家族 V Conformer 混合时空架构），作为所有复杂模型的下限锚点。",
  },
  gnn_topo: {
    paradigmKey: "gnn_topo",
    status: "covered",
    statusLabel: "充分覆盖",
    mappedR11Models: ["DGCNN", "RGNN", "LGGNet", "MAtt", "TSMNet"],
    rationale:
      "由家族 II（DGCNN / RGNN / LGGNet 离散电极图）与家族 III（MAtt / TSMNet 连续 SPD 流形几何）形成“欧氏图 + 黎曼几何”双轨覆盖。",
  },
  transformer: {
    paradigmKey: "transformer",
    status: "covered",
    statusLabel: "充分覆盖",
    mappedR11Models: ["EEG Conformer", "MAET", "Medformer", "iTransformer", "TeCh"],
    rationale:
      "家族 V 统一覆盖时空注意力（Conformer / MAET）、跨通道倒置注意力（iTransformer / Medformer）以及 2026 年物理先验注意力（TeCh）。",
  },
  domain_transfer: {
    paradigmKey: "domain_transfer",
    status: "covered",
    statusLabel: "充分覆盖（严格归纳式 DG + Col-4a TTA）",
    mappedR11Models: ["CLISA", "DMMR (AAAI'24)", "TSMNet (Col-4a)", "RGNN (归纳模式)"],
    rationale:
      "补入 DMMR（AAAI 2024 跨被试去噪混合互重构 DG）后，家族 IV 已完整覆盖纯归纳源域对齐与对比不变性，并在 Col-4a 结合 TSMNet SPDDSBN 与 CLISA running_norm 检验合法单次记录适应。",
  },
  ssm_snn_eff: {
    paradigmKey: "ssm_snn_eff",
    status: "partial",
    statusLabel: "未入 R11 17 臂（由 R4/R6 承接）",
    mappedR11Models: ["R4/R6 node_mamba16", "R4/R6 topo_mamba16"],
    rationale:
      "2024–2026 出现 Mamba/SSM 与脉冲网络方向（CCF-A EEG+DL 占比较小）。你们已在 R4/R6 验证 Mamba 相对 4 窗强线性基线无显著增量且打乱时间顺序无损，可在 Scope 声明中直接引用 R4/R6 结论。",
  },
  multimodal_llm: {
    paradigmKey: "multimodal_llm",
    status: "out_of_scope",
    statusLabel: "协议边界外（需显式申明）",
    mappedR11Models: ["MAET (仅纯 EEG)", "Col-4b Rep-LEACE (眼动擦除)"],
    rationale:
      "2026 年 CCF-A 多模态融合与大模型对齐跃居第一（包括 EEG+眼动/面部/文本），但 R11 旨在审计“纯皮层 EEG 是否可解码”，因此刻意关闭 MAET 眼动分支并通过 Col-4b LEACE 擦除眼动混杂，审稿时需清楚界定。",
  },
  generative_diff: {
    paradigmKey: "generative_diff",
    status: "out_of_scope",
    statusLabel: "协议边界外（非判别主任务）",
    mappedR11Models: [],
    rationale:
      "CCF-A 中的扩散模型/GAN 主体用于 EEG-to-Image/Text 重建或样本增广，而非纯解码器分类架构；可在 Related Work 中说明其与 R11 判别任务的区别。",
  },
};

export const VERIFIED_SURVEYS: VerifiedSurvey[] = [
  {
    id: "W2915893085",
    authors: "Craik et al.",
    year: 2019,
    venue: "Journal of Neural Engineering",
    isCcfa: false,
    citations: 2201,
    category: "general",
    title: "Deep learning for electroencephalogram (EEG) classification tasks: a review",
    taxonomySummary:
      "奠基性早期综述，按网络家族划分为 CNN、RNN、DBN、AE 与混合架构 5 大类，并按输入形态（原始信号/频谱/特征）归档。",
    relevanceToR11:
      "2019 年框架完全不包含 GNN、Transformer、黎曼流形网络与预训练基础模型，正说明 R11 不能沿用旧综述的“5 大类”。",
    doiUrl: "https://doi.org/10.1088/1741-2552/ab0ab5",
    openAlexUrl: "https://openalex.org/W2915893085",
  },
  {
    id: "W2909338255",
    authors: "Roy et al.",
    year: 2019,
    venue: "Journal of Neural Engineering",
    isCcfa: false,
    citations: 2042,
    category: "general",
    title: "Deep learning-based electroencephalography analysis: a systematic review",
    taxonomySummary:
      "系统梳理 154 篇早期 EEG 深度学习论文，首次强烈警告“被试内/随机切分泄露与不可复现”问题。",
    relevanceToR11:
      "可作为 R11 Motivation 中引证“协议卫生差距与可复现危机长期存在”的高引权威文献。",
    doiUrl: "https://doi.org/10.1088/1741-2552/ab260c",
    openAlexUrl: "https://openalex.org/W2909338255",
  },
  {
    id: "W4220866631",
    authors: "Xiang Li et al.",
    year: 2022,
    venue: "ACM Computing Surveys",
    isCcfa: false,
    citations: 667,
    category: "emotion",
    title: "EEG Based Emotion Recognition: A Tutorial and Review",
    taxonomySummary:
      "情绪脑电领域引用最高的技术教程与综述之一：把特征、经典 ML 与 DL 方法按“空间-频域-时间联合建模”与“跨被试迁移”系统梳理。",
    relevanceToR11:
      "你们在 R11 选用的 SEED / SEED-IV 协议基准与情绪 DL 主流模型演化背景，非常适合对标引用此文。",
    doiUrl: "https://doi.org/10.1145/3524499",
    openAlexUrl: "https://openalex.org/W4220866631",
  },
  {
    id: "W2602279467",
    authors: "Congedo et al.",
    year: 2017,
    venue: "Brain-Computer Interfaces",
    isCcfa: false,
    citations: 624,
    category: "architecture",
    title: "Riemannian geometry for EEG-based brain-computer interfaces; a primer and a review",
    taxonomySummary:
      "黎曼流形 SPD 路线的开山综述，系统阐述协方差矩阵流形上的测地距、切空间映射与跨会次几何对齐。",
    relevanceToR11:
      "直接支撑 R11 家族 III（MAtt / TSMNet）与 R10 CorrSPD41 的理论合法性。",
    doiUrl: "https://doi.org/10.1080/2326263x.2017.1297192",
    openAlexUrl: "https://openalex.org/W2602279467",
  },
  {
    id: "W3041698047",
    authors: "Dongrui Wu et al.",
    year: 2020,
    venue: "IEEE Trans. Cognitive & Developmental Systems",
    isCcfa: false,
    citations: 555,
    category: "architecture",
    title: "Transfer Learning for EEG-Based Brain–Computer Interfaces: A Review of Progress Made Since 2016",
    taxonomySummary:
      "确立脑电迁移学习经典四分法（欧氏对齐 EA / 黎曼对齐 RA / 域适应 / 迁移分类器），重点剖析无标签目标域校准边界。",
    relevanceToR11:
      "直接对应 R11 家族 IV（CLISA / DMMR）、Col-4a（strict_rec 单次记录对齐）与 Col-1..3 严格归纳式隔离的设计依据。",
    doiUrl: "https://doi.org/10.1109/tcds.2020.3007453",
    openAlexUrl: "https://openalex.org/W3041698047",
  },
  {
    id: "W4386570719",
    authors: "Jafari et al.",
    year: 2023,
    venue: "Computers in Biology and Medicine",
    isCcfa: false,
    citations: 294,
    category: "emotion",
    title: "Emotion recognition in EEG signals using deep learning methods: A review",
    taxonomySummary:
      "覆盖 CNN、RNN、DBN、GNN、Attention 与 CapsuleNet 6 大类深度学习方法在情绪识别上的对比，但几乎未覆盖流形网络与基础模型。",
    relevanceToR11:
      "可用来反向对比说明 R11 纳入 CCF-A 黎曼流形（家族 III）与基础模型（家族 VI）的先进性。",
    doiUrl: "https://doi.org/10.1016/j.compbiomed.2023.107450",
    openAlexUrl: "https://openalex.org/W4386570719",
  },
  {
    id: "W4390969131",
    authors: "Klepl et al.",
    year: 2024,
    venue: "IEEE TNSRE",
    isCcfa: false,
    citations: 195,
    category: "architecture",
    title: "Graph Neural Network-Based EEG Classification: A Survey",
    taxonomySummary:
      "GNN 脑电权威综述，系统按构图方式（电极空间距、功能连接、可学习自适应图）与图卷积算子分类。",
    relevanceToR11:
      "证明 LGGNet、DGCNN、RGNN 同属 GNN 体系，直接支撑将其归入正交家族 II（Brain GNNs）。",
    doiUrl: "https://doi.org/10.1109/tnsre.2024.3355750",
    openAlexUrl: "https://openalex.org/W4390969131",
  },
  {
    id: "W4407572492",
    authors: "Pillalamarri et al.",
    year: 2025,
    venue: "Artificial Intelligence Review",
    isCcfa: false,
    citations: 193,
    category: "emotion",
    title: "A review on EEG-based multimodal learning for emotion recognition",
    taxonomySummary:
      "2025 年高引多模态情绪综述，系统梳理 EEG 与眼动、面部表情、语音与外周生理信号的融合架构与特征级/决策级对齐。",
    relevanceToR11:
      "印证“多模态情感”在 2025–2026 CCF-A 的暴涨趋势，并反衬 R11 Col-4b 擦除同步眼动混杂（Rep-LEACE）的必要性。",
    doiUrl: "https://doi.org/10.1007/s10462-025-11126-9",
    openAlexUrl: "https://openalex.org/W4407572492",
  },
  {
    id: "W4407767392",
    authors: "Vafaei & Hosseini",
    year: 2025,
    venue: "Sensors",
    isCcfa: false,
    citations: 168,
    category: "architecture",
    title: "Transformers in EEG Analysis: A Review of Architectures and Applications",
    taxonomySummary:
      "全面梳理纯 Transformer 与 CNN-Transformer 混合架构在 EEG 切片（Patching）、时空位置编码与跨任务迁移上的演进。",
    relevanceToR11:
      "把正交家族 V 内的 EEG Conformer、MAET、Medformer、iTransformer、TeCh 串联成清晰的注意力演化谱系。",
    doiUrl: "https://doi.org/10.3390/s25051293",
    openAlexUrl: "https://openalex.org/W4407767392",
  },
  {
    id: "W4402722012",
    authors: "GNN4EEG Authors",
    year: 2024,
    venue: "UbiComp / IMWUT (CCF-A)",
    isCcfa: true,
    citations: 10,
    category: "emotion",
    title: "GNN4EEG: A Benchmark and Toolkit for Electroencephalography Classification with Graph Neural Network",
    taxonomySummary:
      "CCF-A 顶会出品的情绪 EEG 图网络标准化评测基准与开源工具包，重点对比 DGCNN、RGNN 等在 SEED 系列上的表现。",
    relevanceToR11:
      "作为 CCF-A 内部仅有的情绪图网络 Benchmark，R11 将其评测推进到未见电影与 Clean-CSD 剥离协议，形成直接超越。",
    doiUrl: null,
    openAlexUrl: "https://openalex.org/W4402722012",
  },
  {
    id: "W7128481443",
    authors: "Kuruppu et al.",
    year: 2026,
    venue: "Journal of Neural Engineering",
    isCcfa: false,
    citations: 67,
    category: "foundation",
    title: "EEG foundation models: a critical review of current progress and future directions",
    taxonomySummary:
      "2026 年批判性梳理第一代 EEG 基础模型（Tokenizer、掩码自编码 vs 对比预训练、电极异构对齐），直指预训练收益不明确与评测不一致痛点。",
    relevanceToR11:
      "与 R11-H5（在 Clean-CSD 协议下对比官方预训练微调 vs 随机初始化从头训练）研究动机高度共鸣。",
    doiUrl: "https://doi.org/10.1088/1741-2552/ae4455",
    openAlexUrl: "https://openalex.org/W7128481443",
  },
  {
    id: "W4417508330",
    authors: "Xinliang Zhou et al.",
    year: 2025,
    venue: "IEEE Signal Processing Magazine",
    isCcfa: false,
    citations: 60,
    category: "foundation",
    title: "Brain Foundation Models: A survey on advancements in neural signal processing and brain decoding",
    taxonomySummary:
      "从神经信号工程视角总结脑基础模型的四大技术支柱：跨导联拓扑编码、频-时掩码预训练、神经-语言跨模态对齐与下游适应策略。",
    relevanceToR11:
      "可作为 R11 论文定位家族 VI 基础模型架构分类的权威参考综述。",
    doiUrl: "https://doi.org/10.1109/msp.2025.3592356",
    openAlexUrl: "https://openalex.org/W4417508330",
  },
  {
    id: "W7172428723",
    authors: "Dingkun Liu et al.",
    year: 2026,
    venue: "National Science Review",
    isCcfa: false,
    citations: 41,
    category: "foundation",
    title: "EEG-FM-Compass: progress, benchmarking and future directions for EEG foundation models",
    taxonomySummary:
      "2026 年发表于 NSR 的大型 EEG 基础模型综述与罗盘评测，系统横向测试多种预训练范式跨疾病与情感任务的表现。",
    relevanceToR11:
      "R11 相比这类大而全横向基准的独特定位在于：率先引入“未见电影去重 + CSD 外周剥离 + 强线性基线”四级压力测试。",
    doiUrl: "https://doi.org/10.1093/nsr/nwag466",
    openAlexUrl: "https://openalex.org/W7172428723",
  },
  {
    id: "W7214566452",
    authors: "Liuyin Yang et al.",
    year: 2026,
    venue: "ICLR 2026 (CCF-A)",
    isCcfa: true,
    citations: 39,
    category: "foundation",
    title: "Are EEG Foundation Models Worth It? Comparative Evaluation with Traditional Models and Scaling Analysis",
    taxonomySummary:
      "ICLR 2026 CCF-A 关键实证审计：将 EEG 基础模型与传统强基线同台公平比较并做 Scaling 分析，质疑单纯堆预训练参数在 EEG 下游的实际净增益。",
    relevanceToR11:
      "正是 R11 PLAN.md §4 R11-H5 显式点名对齐的核心参考文献（验证干净协议下预训练微调是否真优于随机初始化或强线性基线）。",
    doiUrl: null,
    openAlexUrl: "https://openalex.org/W7214566452",
  },
  {
    id: "W7171523960",
    authors: "Zare et al.",
    year: 2026,
    venue: "arXiv 2026",
    isCcfa: false,
    citations: 7,
    category: "foundation",
    title: "A Negative-Control Protocol for Clinical EEG Foundation-Model Benchmarks",
    taxonomySummary:
      "提出针对 EEG 基础模型基准的“负对照协议”（标签打乱、零分布与混杂剥离），揭露基准高分背后隐藏的非神经捷径。",
    relevanceToR11:
      "与 R11 的“刺激记忆捷径（Clip-ID）+ 外周肌电 R² 探针 + LEACE 眼动擦除”方法论高度互补，适合在 Related Work 并列引证。",
    doiUrl: "https://doi.org/10.48550/arxiv.2607.24519",
    openAlexUrl: "https://openalex.org/W7171523960",
  },
];
