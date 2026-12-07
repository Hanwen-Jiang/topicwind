# TopicWind · 知风 (`topicwind.com`, 原代号 FieldPulse) 产品设计与 Cloudflare 全栈技术方案

> **版本**：v1.0 Architecture & Product Spec  
> **基准工程**：`ccfa_radar`（CCF-A Pulse 现有单领域看板）  
> **目标形态**：面向全网科研人员的「高质量刊会底座 + 可自定义方向透镜 + 白盒可审计」公开学术趋势分析平台，基于 Cloudflare 全栈边缘免费生态零库运维部署。

---

## 一、 产品定位与核心价值主张（Executive Summary & Positioning）

### 1.1 演进背景

现有的 [ccfa_radar](file:///Users/haven/Documents/High-Order/ccfa_radar)（`CCF-A Pulse`）已经完整跑通了一条高可信度的文献计量分析管线：基于 OpenAlex 学术图谱与 CCF 2026 第七版官方目录（[fetch_ccfa_data.py](file:///Users/haven/Documents/High-Order/ccfa_radar/scripts/fetch_ccfa_data.py)），实现了从 **CCF-A 总体 → 深度学习 → EEG 脑电 → 情绪识别** 的五层漏斗、逐年同比增长与未完结年份对齐（[build_dataset.py](file:///Users/haven/Documents/High-Order/ccfa_radar/scripts/build_dataset.py)）、以及严格防假阳性的白盒审查（[TaxonomyAuditTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/TaxonomyAuditTab.tsx)）。

然而当前版本存在两个根本局限：
1. **领域写死**：数据 Schema（[ccfa.ts](file:///Users/haven/Documents/High-Order/ccfa_radar/src/types/ccfa.ts)）与前端组件强绑定 `DL / EEG / Emotion`；
2. **仅支持离线静态全量打包**：无法让不同方向的访客（如 CV、NLP、系统、安全、AI4Science、机器人等）自主选择自己关心的赛道或实时输入关键词探索趋势。

**FieldPulse（顶会风向标）** 的升级目标，是将这套“高质量刊会底座过滤 + 多级交叉漏斗 + 口径可审计”的分析范式抽象成**人人可自由拼装的通用学术趋势透镜（Research Lens）**。

### 1.2 核心痛点与竞品差异化对照

科研人员在开题、追热点、写综述和选投稿期刊/会议时，往往面临“全网搜索噪音大、黑盒工具不敢放进开题报告”的问题。下表总结了 FieldPulse 与主流工具的核心差异：

| 对比维度 | Google Scholar / 普通关键词趋势 | Connected Papers / 引文图谱 | 传统静态综述 / 个人博客盘点 | **FieldPulse（本方案）** |
| :--- | :--- | :--- | :--- | :--- |
| **统计口径** | 全网泛搜，受水刊与扩招通胀严重扭曲 | 围绕单篇种子论文的局部邻域 | 作者主观挑拣，覆盖不全 | **CCF-A / 顶会顶刊底座去通胀**，看真实份额（Share % / ‰） |
| **增长衡量** | 仅给绝对论文数曲线 | 无连续年度渗透率对比 | 缺乏量化同比与复合增速 | **Base-100 相对增长指数 + 完整自然年 CAGR + 未完结年份标注** |
| **交叉分析能力** | 仅平面关键词检索 | 不支持范式渗透分析 | 手工统计、难以跨领域 | **三槽位多级漏斗**（`刊会池 × 研究领域 × 方法范式`） |
| **前瞻性信号** | 无预印本与顶会对照 | 仅滞后引文网络 | 出版时已滞后 1–2 年 | **`arXiv vs 顶会` 6–12 个月时滞剪刀差前哨** |
| **可信度与复用** | 检索黑盒，无法证明无误检 | 黑盒相似度计算 | 无可交互原数据校验 | **白盒检索式抽屉 + 假阳性抽样审计 + 一键排除词重算** |
| **传播与协作** | 无结构化分享视图 | 静态导出图谱 | 静态文章 | **URL 状态即分享 + 一页 16:9 组会汇报卡导出** |

### 1.3 五大核心差异化卖点

1. **看“顶会份额渗透率”，而非绝对发文量**：全球论文总量每年均在膨胀，单看柱状图增高毫无意义。FieldPulse 强制将子方向发文量除以选定顶会底座的同期总发文分母，用**渗透率变化（$\Delta\text{pp}$）**与 **Base-100 相对指数**区分“真风口”与“全体扩招”。
2. **交叉范式穿透（`方法 × 领域` 视角）**：直击科研高频问题——*“Diffusion / Mamba / LLM Agent / RL Post-training 到底有没有实质性渗透进我的小领域？”*
3. **`arXiv vs 顶会` 时滞前哨监测**：由于顶会审稿录用存在 6–12 个月的滞后性，同屏叠加 arXiv 预印本归一化曲线，一眼识别正在爆发但尚未集中见刊的早鸟赛道。
4. **白盒可审计口径（敢放进开题报告与组会 PPT）**：继承并泛化 [TaxonomyAuditTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/TaxonomyAuditTab.tsx) 与 [MethodologyDrawer.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/MethodologyDrawer.tsx)，公开完整 Source ID 清单、布尔检索式、学科纯度与疑似歧义缩写抽样，支持一键添加排除词修正口径。
5. **URL 即报告 & 组会汇报卡**：任意透镜组合均可序列化为分享 URL，支持一键生成自带数据源说明的高清 16:9 组会幻灯片摘要图。

### 1.4 三大核心用户场景

- **场景 ①：博士/硕士新生开题排雷与找风口**——进入“风向广场”浏览所属 CCF 大类下的四象限风向盘，快速避开“高占比但增速停滞/退潮”的红海内卷区，锁定“早期萌芽/爆发风口”子方向与主流 Benchmark。
- **场景 ②：跨领域方法迁移探测**——使用三槽位构建器，选择 `领域 = 医学影像 / 推荐系统 / 图编译` + `方法叠加 = Flow Matching / SSM Mamba`，验证新范式在目标领域的实际渗透曲线与代表作。
- **场景 ③：论文投稿选会/选刊决策**——查看“投稿亲和度榜单（Venue Affinity）”，不仅看某顶会收了多少篇，更看**题材浓度（占该会总录用比例）与近两年倾向变化**，避免盲目投递不友好的刊会。

---

## 二、 系统总体架构（Hybrid Static + Serverless Edge Architecture）

为了在不租用任何数据库服务器、总运行成本控制在 **\$0/月（Cloudflare 免费额度内）** 的前提下同时实现“热门赛道秒开”与“全网任意方向实时查询”，系统采用**动静混合边缘全栈架构（Cloudflare Workers + Static Assets + KV + Cache API）**。

### 2.1 总体架构拓扑

```mermaid
flowchart TB
    subgraph BuildLayer ["离线构建层（GitHub Actions 每周定时）"]
        PY1["Python Pipeline（基于 fetch_ccfa_data.py 升级）"]
        OA_BATCH["OpenAlex 批量预聚合（分母表 + 24个预设包）"]
        ASSETS_OUT["静态产物输出（public/catalog 与 public/packs）"]
        PY1 --> OA_BATCH --> ASSETS_OUT
    end

    subgraph CFEdge ["Cloudflare 同域全栈边缘层（Workers + Static Assets）"]
        CDN["Static Assets CDN（React SPA / 静态目录与预设 JSON）"]
        WORKER["Edge API Worker（/api/catalog, /api/suggest, /api/lens）"]
        L1["L1 边缘节点 Cache API（TTL 24h + SWR 7d）"]
        L2["L2 全球共享 Workers KV（TTL 7d 规范化缓存）"]
        AGG["OpenAlex 并发聚合引擎（每批 <=55 Source ID, concurrency=5）"]
        BASE["静态分母基线表（venue_pools_baseline.json）"]

        WORKER --> L1
        L1 -->|未命中| L2
        L2 -->|未命中| AGG
        AGG --> BASE
    end

    subgraph Upstream ["上游开放学术数据源"]
        OA_API["OpenAlex REST API（group_by + top-works + autocomplete）"]
    end

    USER["科研用户浏览器（PC / 移动端）"] -->|访问页面或预设包| CDN
    USER -->|自定义透镜实时查询| WORKER
    ASSETS_OUT -->|静态部署| CDN
    AGG -->|HTTPS Polite Pool| OA_API
```

### 2.2 动态自定义查询时序（Cache-Aside + Static Baseline Join）

当用户构建了任意非预设的“自定义研究透镜”并点击分析时，请求生命周期如下图所示：

```mermaid
sequenceDiagram
    participant U as 浏览器前端
    participant W as Cloudflare Worker (/api/lens)
    participant C as L1 Cache API / L2 KV
    participant O as OpenAlex REST API

    U->>W: GET /api/lens?pool=ccf-a&q=embodied+AI&overlay=diffusion
    W->>W: 参数清洗 + 词序规范化 -> 生成 canonicalKey
    W->>C: 查询 L1 Cache API 与 L2 KV
    alt 命中边缘缓存
        C-->>W: 返回缓存的 UniversalLensReport JSON
        W-->>U: 200 OK (X-Cache: HIT, 20-50ms)
    else 缓存未命中（冷查询）
        W->>W: 读取本地打包的 venue_pools_baseline.json 分母表
        par 并发池限流 concurrency=5
            W->>O: group_by=publication_year（目标领域分批统计）
            W->>O: group_by=primary_location.source.id（近2年与前2年刊会分布）
            W->>O: group_by=primary_topic.id（子方向聚类）
            W->>O: works?sort=cited_by_count:desc（Top 100 代表作与倒排摘要）
            W->>O: arXiv 源 group_by=publication_year（若开启前哨对比）
        end
        O-->>W: 返回紧凑聚合计数与代表作元信息
        W->>W: 对齐分母表计算 Share%/Base-100/四象限动量 + 还原摘要提取 Benchmark & 审计词频
        W->>C: 异步写入 L1 Cache API (24h) 与 L2 KV (7d)
        W-->>U: 200 OK (X-Cache: MISS, 450-900ms)
    end
```

### 2.3 为什么不需要自建千万级论文数据库？

1. **OpenAlex 原生聚合算子足够强**：OpenAlex 的 `group_by=publication_year`、`group_by=primary_location.source.id` 与 `group_by=primary_topic.id` 直接在服务端完成百万级文献的倒排索引统计，每次返回体积仅 **2–15 KB**。
2. **分母静态化**：100+ 顶会顶刊每年的总发文量（分母）每周变化极小，由离线脚本提前算好放进 `venue_pools_baseline.json`（约 40 KB），边缘计算完全免除“查全库分母”的网络开销。
3. **双层缓存收敛长尾**：L1 `Cache API` 吸收单地域突发重复刷新（免费不计 KV 读写），L2 `KV` 跨全球机房复用热门自定义词条，大幅压低上游 API 调用与 KV 写入次数。

---

## 三、 交互模型与“三槽位研究透镜（3-Slot Research Lens）”设计

为了让新访客**“前 5 秒看懂热门风口，30 秒查出自己方向的真实曲线”**，首页采用**“风向广场 + 自由构建器”双入口**。

### 3.1 入口 A：风向广场（Curated Topic Gallery）

直接复用 [fetch_ccfa_data.py](file:///Users/haven/Documents/High-Order/ccfa_radar/scripts/fetch_ccfa_data.py) 中已校对完成的 **CCF 10 大官方领域分类**作为一级目录标签，首期预置 **24 个热门静态赛道包**（开箱即看、0ms 加载）：

| CCF 一级领域 | 预置代表性赛道包（静态 JSON 托管于 `/packs/*.json`） | 说明 / 核心交叉亮点 |
| :--- | :--- | :--- |
| **人工智能 (`ai`)** | `llm-reasoning`（大模型推理与对齐）、`ai-agents`（自主智能体）、`embodied-ai`（具身智能 / VLA）、`multimodal-gen`（多模态生成与世界模型） | 覆盖当前顶会最密集爆发区 |
| **计算机图形学与多媒体 (`cg`)** | `3d-gaussian-nerf`（3D 重建与空间计算）、`video-diffusion`（可控视频生成） | 对比 CVPR/SIGGRAPH/TVCG 差异 |
| **人机交互与普适 (`hci`)** | `bci-wearable`（无创脑机与穿戴交互）、`llm-ui-ux`（生成式人机协同） | 展示 CHI / UbiComp / IMWUT 趋势 |
| **网络与信息安全 (`sec`)** | `llm-security`（大模型越狱与安全对齐）、`privacy-federated`（隐私计算与联邦安全） | 对比四大安全顶会 CCS/S&P/USENIX/NDSS |
| **计算机体系结构 (`arch`)** | `llm-serving-sys`（大模型推理系统与量化加速）、`ai-chip-compiler`（AI 编译器与存算一体） | OSDI / SOSP / ASPLOS / ISCA 核心热词 |
| **软件工程与语言 (`se`)** | `ai4se-code-agent`（代码大模型与自动修复）、`rust-formal-verif`（形式化验证与内存安全） | ICSE / FSE / PLDI / POPL |
| **数据库与数据挖掘 (`db`)** | `rag-vector-db`（RAG 与向量检索系统）、`graph-foundation`（图基础模型与推荐） | SIGMOD / VLDB / KDD / SIGIR |
| **计算机网络 (`net`)** | `ai-networking`（智算集群网络与 RoCE/RDMA）、`6g-edge-sensing`（边缘智能与无线感知） | SIGCOMM / NSDI / INFOCOM / MobiCom |
| **计算机理论 (`theory`)** | `quantum-algo`（量子算法与复杂性）、`learning-augmented-algo`（学习增强在线算法） | STOC / FOCS / SODA |
| **交叉/综合/新兴 (`cross`)** | **`eeg-emotion`（EEG 脑电 × 深度学习 × 情绪识别）**、`ai4science-bio`（AI4Science 蛋白与分子生成） | **完整保留原 CCF-A Pulse 的 R11 深度标杆包** |

每张广场卡片紧凑呈现 4 项核心摘要信息：**5 年迷你火花线**、**当前刊会池份额**、**完整年同比增速徽章**、**自动象限标签（🔥 爆发 / 🌊 主流 / 🌱 萌芽 / 📉 退潮）**。

### 3.2 入口 B：三槽位自由透镜构建器（Custom Lens Builder）

位于顶部吸顶操作区，将原本写死的层级重构为三个可自由插拔的组合槽位：

1. **槽位 ① 双模态跨学科底座池（Dual-Mode Multi-Discipline Base Pool）**：
   - **模式 A（`kind: "venue_curated"` — 精选顶会/顶刊底座）**：
     - **计算机顶级池**：`ccf-a`（CCF 2026 第七版 A 类全集 95 刊会 / 100 规范 Source ID）、`ai-core`（NeurIPS / ICLR / ICML / AAAI / IJCAI / TPAMI / JMLR）、`cv-cg-mm`（CVPR / ICCV / ECCV / SIGGRAPH / TIP / TVCG）、`nlp-ir-web`（ACL / EMNLP / SIGIR / WWW / TKDE）、`sys-sec-db`（OSDI / SOSP / ASPLOS / SIGCOMM / CCS / S&P / SIGMOD / VLDB）；
     - **跨学科旗舰顶刊池**：`cns-flagship`（*Nature* / *Science* / *Cell* / *PNAS* / *Nature Communications* / *Science Advances* / *National Science Review*）、`biomed-neuro`（*NEJM* / *The Lancet* / *JAMA* / *Nature Medicine* / *Nature Neuroscience* / *Neuron* / *Nature Biotechnology* / *IEEE TMI* / *MedIA* / *NeuroImage* / *Bioinformatics*）、`phys-mat-chem`（*PRL* / *Nature Physics* / *Nature Materials* / *Advanced Materials* / *JACS* / *Angewandte Chemie* / *Nature Energy* / *Joule* / *Nature Chemistry* / *Nature Catalysis*）、`econ-mgmt-soc`（*AER* / *QJE* / *Econometrica* / *JPE* / *JF* / *Management Science* / *MISQ* / *Nature Human Behaviour* / *Psychological Science* / *ASR*）；
   - **模式 B（`kind: "openalex_field"` — 全学科开放大盘域，`primary_topic.field.id:<ids>,has_doi:true`）**：
     - 覆盖 `field-cs-eng`（计算机与工程）、`field-neuro-psych`（脑科学与心理学）、`field-med-life`（临床医学与生命科学）、`field-phys-math`（物理、天文与数学）、`field-chem-mat-energy`（化学、材料、能源与地学）、`field-econ-soc-hum`（经济、商管、社科与人文）六大全学科池；
   - **前哨开关**：`[✓ 同时叠加 arXiv 预印本前哨对比]`（统一使用 OpenAlex `locations.source.id:S4306400194`，避免往年预印本正式见刊后 `primary_location` 被替换为期刊而产生反向幸存者偏差）。
   - **配置驱动扩展**：后续只需向配置文件追加 `CCF-B/C` 或 `CAS Q1` 列表即可零代码扩容。

2. **槽位 ② 研究领域 / 任务（Domain / Task Query）**
   - **OpenAlex 话题树联想（推荐）**：调用 `/api/suggest` 对接 OpenAlex Topics / Concepts 自动补全，减少拼写遗漏。
   - **布尔检索式 + 负向排除词标签**：支持 `AND` / `OR` 与引号短语（如 `"motor imagery" OR "SSVEP"`），独立设置 **排除词芯片（Exclusion Terms）**（例如输入 `-seizure -epilepsy` 剔除纯临床癫痫干扰）。

3. **槽位 ③ 交叉方法范式（Method Overlay，可选）**
   - 一键单选或自定义第二检索词，将 2 层漏斗即时扩展为 3 层漏斗（`刊会池 → 研究领域 → 领域 × 方法`）：
     - 内置 10 大标准方法包：`LLM / Foundation Model`、`Autonomous Agent`、`Diffusion / Flow Matching`、`SSM / Mamba`、`Transformer & Attention`、`GNN & Topology`、`Reinforcement Learning`、`Self-Supervised / Contrastive`、`Causal Inference`、`Federated & Privacy`；
     - 支持切换为**任意自定义第二词条**（实现完全通用的 `Topic A × Topic B` 交叉分析）。

### 3.3 时间窗口与未完结年份防误导规范

严格保留并继承现有 [Header.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/Header.tsx) 验证有效的时间防呆设计：
- **双窗口一键切换**：`2022–2026（含当期在途）` vs `2021–2025（完整五年自然年）`；
- **单年下钻条**：支持按单一自然年查看同比变化与当年高引代表作；
- **完整年基准锁**：所有 CAGR 复合增长率、四象限纵轴动量、以及跨年 $\Delta\text{pp}$ 比较**强制仅使用最近完整自然年（如 2022–2025）计算**；当前未完结年份（如 2026 至今）统一使用虚线/半透明柱体与黄色提示角标明确隔离，杜绝“年底收录不全导致看似暴跌”的误读。

---

## 四、 六大通用可视化模块与现有组件复用映射

在前端架构上，不推翻重写 UI 视觉体系，而是将 [ccfa_radar/src/components/](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components) 中已打磨成熟的组件泛化升级。

### 4.1 现有组件复用与升级映射表

| 现有文件 | 现阶段职责 | FieldPulse 升级定位与改造策略 |
| :--- | :--- | :--- |
| [Header.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/Header.tsx) | 顶部标题、时间窗切换、单年聚焦条 | 升级为 **品牌导航 + 广场/自定义视图切换 + 三槽位透镜配置栏 + 时间窗/分享栏** |
| [KpiCard.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/KpiCard.tsx) | 核心指标卡片 | **直接复用**，增加象限徽章与份额变化 $\Delta\text{pp}$ 副标签 |
| [OverviewTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/OverviewTab.tsx) | 5 层固定漏斗 + CCF 领域柱状图 + Base-100 折线 | 泛化为 **`OverviewFunnelTab.tsx`**：支持动态 2–4 层漏斗、`Topic × 10 大领域` 渗透图与 Base-100 指数线 |
| [AnnualBreakdownTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/AnnualBreakdownTab.tsx) | 2021–2026 逐年拆解 | 泛化为 **`AnnualTrendTab.tsx`**：动态适配任意透镜的逐年 YoY 拆解与当期对比 |
| [DeepLearningTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/DeepLearningTab.tsx) + [EegDlTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/EegDlTab.tsx) | 固定 10 类 DL 与 8 类 EEG+DL 共现 | 合并泛化为 **`MethodBenchmarkTab.tsx`**：通用 10 大方法范式渗透榜 + 自动提取 Benchmark/数据集榜 |
| [EegTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/EegTab.tsx) + [EmotionTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/EmotionTab.tsx) | 固定 8 类 EEG 与 7 类情绪细分 | 泛化为 **`SubTopicQuadrantTab.tsx`**（新增四象限风向盘）；同时保留可选扩展 Tab 以承载 `eeg-emotion` 标杆包的深度子视图 |
| [TaxonomyAuditTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/TaxonomyAuditTab.tsx) | R11 正交家族与综述审计 | 泛化为 **`WhiteBoxAuditTab.tsx`**：实时关键词命中分布、学科纯度、疑似假阳性抽样与一键排除词重算 |
| [ExplorerTab.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/ExplorerTab.tsx) | EEG 论文检索与 109 刊会覆盖审计 | 拆分为 **`VenueAffinityTab.tsx`**（刊会浓度与投稿亲和度榜）+ **`PaperExplorerTab.tsx`**（Top 高引/最新代表作浏览器） |
| [MethodologyDrawer.tsx](file:///Users/haven/Documents/High-Order/ccfa_radar/src/components/MethodologyDrawer.tsx) | 方法论与口径抽屉 | 升级为 **动态口径复现抽屉**：展示本次请求真实的 OpenAlex URL、Source ID 列表、分母口径与一键复制 BibTeX/检索式 |

### 4.2 六大核心分析模块功能详述

#### 模块 1：全景漏斗与基期 100 增长对比（`OverviewFunnelTab`）
- **动态漏斗**：根据用户是否选择“方法叠加”，自动呈现 2 层（`刊会池 → 领域`）或 3 层（`刊会池 → 领域 → 领域 × 方法`）转化漏斗；预设的标杆包如 `eeg-emotion` 可支持 4 层。
- **跨领域分布条形图**：在选择了跨领域池（如 `ccf-a`）时，横向展示该方向在 CCF 10 大领域的分布与渗透率。
- **Base-100 相对指数曲线**：以窗口首年为 100，同屏对比“底座大盘 vs 目标领域 vs 方法交叉子集”的相对加速度。

#### 模块 2：子方向四象限风向盘（`SubTopicQuadrantTab` — 核心新增）
利用 OpenAlex 原生 `group_by=primary_topic.id` 提取目标领域内排名前 12–15 的自动聚簇子方向，以绝对份额与相对份额动量构建二维四象限散点气泡图：

- **横轴（当前体量份额 $S_i$）**：子方向在完整评估窗口内占所选刊会池的总百分比
  $$S_i = \frac{C_{i, \text{window}}}{N_{\text{pool, window}}} \times 100\%$$
- **纵轴（去通胀动量增速 $M_i$）**：对比近两年完整自然年 $[t-1, t]$ 与前两年 $[t-3, t-2]$ 的**池内份额对数比**（避免总体扩招引起的虚假高增长）
  $$M_i = \log_2 \left( \frac{\text{Share}_{i, [t-1, t]} + \epsilon}{\text{Share}_{i, [t-3, t-2]} + \epsilon} \right), \quad \epsilon = 10^{-5}$$
- **气泡面积**：子方向在样本集内的平均被引用量或总论文数；
- **四象限智能分区**（以 $S_{\text{median}}$ 与 $M = 0$ 为基准十字线）：
  1. **🔥 爆发风口（右上：高份额 + 正动量）**：已形成规模且仍在加速抢占顶会版面；
  2. **🌱 早期萌芽（左上：低份额 + 高动量）**：体量尚小但份额翻倍增长，最适合新生开题切入；
  3. **🌊 主流红海（右下：高份额 + 低/负动量）**：基数庞大但边际占比见顶，竞争激烈；
  4. **📉 退潮预警（左下：低份额 + 负动量）**：关注度持续流失，谨慎立项。

#### 模块 3：`arXiv vs 顶会` 时滞前哨监测（`PreprintLeadLagCard` — 核心新增）
当开启“叠加 arXiv 对比”时，计算目标方向在 **arXiv（`S4306400194`）** 与 **所选顶会池** 最近两个完整年度的增速剪刀差（Preprint Surge Ratio）：

$$\text{PSR} = \frac{\text{Growth}_{\text{arXiv}, (t-1 \to t)} + 1}{\text{Growth}_{\text{VenuePool}, (t-1 \to t)} + 1}$$

- 当 $\text{PSR} > 1.35$ 且 arXiv 当期仍在陡增时，前端亮起 **“早鸟前哨预警”** 徽章，提示该方向大量工作仍处于审稿或预印本冲刺期，未来 6–12 个月极可能涌现于顶会正刊。

#### 模块 4：方法范式渗透与高频 Benchmark 雷达（`MethodBenchmarkTab`）
- **方法渗透分布**：统计目标方向内部共现的 10 大通用 AI/计算方法词（如 `Diffusion`、`RL`、`GNN`、`LLM Agent`、`Mamba/SSM`），展示各自占比与近两年变化；
- **高频 Datasets / Benchmarks 自动抽取**：后端从 Top 100 高引与最新代表作的倒排摘要中，结合学术大写词组与正则模式（如 `evaluated on [X]`, `benchmark [X]`, `dataset [X]` + 内置千级知名数据集白名单）实时提取当前领域公认刷榜基准，帮助新手 1 分钟摸清实验标配。

#### 模块 5：投稿选会 / 选刊亲和度画像（`VenueAffinityTab`）
提供**“绝对录用体量榜”**与**“题材浓度榜（Affinity）”**双视角切换：

$$\text{Affinity}_v = \frac{C_{\text{topic}, v}}{N_{\text{total}, v}} \times 100\%$$

同时展示每个期刊/会议的近 2 年浓度变化 $\Delta\text{pp}$（例如“某方向在 ICLR 的接收占比近两年上升 $+1.8\text{ pp}$，但在 CVPR 持平”），直接服务投稿选会决策。

#### 模块 6：白盒论文证据库、审计闭环与组会导出（`PaperExplorerTab` + `WhiteBoxAuditTab`）
- **双排序代表作列表**：一键切换 `总被引最高（领域基石）` 与 `近两年高增速/最新发表（前沿风向）`，保留完整标题、刊会简称、年份、引用数、摘要命中高亮及直达 OpenAlex/DOI 链接；
- **白盒防假阳性审计台**：
  - 展示本次命中论文的首要 OpenAlex 学科分布（**学科纯度 %**——例如检索 `transformer` 若出现大量电力系统变压器论文，系统立即发出“跨学科歧义高风险”告警）；
  - 展示高频命中词根占比，并直接提供推荐排除词按钮（如 `[- power grid] [- electrical] [- voltage]`），用户点击即可**即时重算**并更新 URL；
- **URL 分享与 16:9 组会汇报卡导出**：前端使用轻量 Canvas/SVG 序列化（免重型依赖）将关键 KPI、趋势折线、Top 3 子方向与检索口径渲染为一张高分辨率 PNG 图片，方便直接粘贴进每周组会 PPT 或微信群交流。

---

## 五、 统一数据模型（Universal TypeScript Schema）

为保证“离线 Python 生成的静态包”与“Cloudflare Worker 实时返回的查询结果”在前端渲染层**100% 同构兼容**，定义统一数据契约 `src/types/lens.ts`：

```typescript
export type WindowKey = "2022-2026" | "2021-2025";

export type QuadrantLabel = "breakout" | "emerging" | "mainstream" | "cooling";

/** 刊会底座池元数据 */
export interface VenuePoolMeta {
  id: string; // e.g. "ccf-a", "ai-top3", "ccf-a-ai"
  name: string; // e.g. "CCF-A 全集 (2026 第七版)"
  shortName: string;
  description: string;
  edition: string;
  venueCount: number;
  uniqueSourceIds: string[]; // 去重后的 OpenAlex Source IDs
  hasDomainsBreakdown: boolean;
}

/** 静态基线分母目录（打包于 public/catalog/venue_pools_baseline.json） */
export interface VenueBaselineCatalog {
  generatedAt: string;
  years: string[]; // ["2021", "2022", "2023", "2024", "2025", "2026"]
  partialYear: string; // "2026"
  pools: VenuePoolMeta[];
  sourceOwner: Record<
    string,
    {
      abbr: string;
      full: string;
      domain: string;
      domainShort: string;
      type: "journal" | "conference";
      poolIds: string[];
    }
  >;
  /** 每个 Source ID 按年份的总发文分母 */
  sourceYearCounts: Record<string, Record<string, number>>;
  /** CCF 10 大领域按年份的总发文分母 */
  domainYearCounts: Record<string, Record<string, number>>;
  /** arXiv (S4306400194) 按年份的总发文分母（用于归一化前哨比） */
  arxivYearCounts: Record<string, number>;
}

/** 用户的三槽位透镜查询配置（可完整序列化至 URL Query） */
export interface LensQuerySpec {
  packId?: string; // 若来自预设广场，则携带 packId
  poolId: string; // Slot 1: 刊会池 ID
  topicQuery: string; // Slot 2: 领域关键词/布尔表达式
  topicLabel?: string; // 展示名称
  excludeTerms: string[]; // 负向排除词列表
  overlayMethodId?: string; // Slot 3: 预设方法包 ID（或 "custom"）
  overlayQuery?: string; // Slot 3: 实际方法布尔串
  includeArxiv: boolean; // 是否开启 arXiv 前哨对比
  windowKey: WindowKey;
}

/** 通用漏斗层级序列（取代原先硬编码的 ccfa / dl / eeg / emotion） */
export interface FunnelLayerSeries {
  layerIndex: number; // 0=底座总盘, 1=目标领域, 2=领域×方法...
  id: string;
  label: string;
  color: string;
  totalCount: number;
  shareOfPoolPct: number; // 占刊会池总量的百分比
  shareOfParentPct: number; // 占上一层级的转化率 (%)
  cagrFullYearsPct: number | null; // 完整自然年复合增速
  yoyLatestFullPct: number | null; // 最近完整自然年同比 (%)
  shareDeltaLatestPp: number | null; // 份额变化百分点 (pp)
  byYearCount: Record<string, number>;
  byYearSharePct: Record<string, number>;
  byYearBase100: Record<string, number>;
}

/** 四象限子方向散点数据 */
export interface SubTopicQuadrantItem {
  topicId: string; // OpenAlex Topic ID
  name: string;
  count: number;
  shareOfPoolPct: number; // 横轴: 窗口期总占比 (%)
  momentumLog2: number; // 纵轴: log2(近期完整2年份额 / 前期完整2年份额)
  recentSharePct: number;
  priorSharePct: number;
  quadrant: QuadrantLabel;
}

/** arXiv vs 顶会前哨剪刀差数据 */
export interface PreprintLeadLagMetrics {
  enabled: boolean;
  arxivTotal: number;
  arxivSharePct: number; // 占 arXiv 同年总量比例
  arxivByYearCount: Record<string, number>;
  arxivByYearBase100: Record<string, number>;
  venueByYearBase100: Record<string, number>;
  preprintSurgeRatio: number | null; // PSR 剪刀差指数
  leadSignal: "strong_lead" | "aligned" | "venue_dominant";
}

/** 投稿选会亲和度项 */
export interface VenueAffinityItem {
  sourceId: string;
  abbr: string;
  full: string;
  type: "journal" | "conference";
  domainShort: string;
  topicCount: number; // 命中文献数
  poolTotalCount: number; // 该刊会同期总发文量
  affinityPct: number; // 题材浓度 = topicCount / poolTotalCount * 100
  recentAffinityDeltaPp: number | null; // 近2年浓度变化趋势
}

/** 方法共现与 Benchmark 提取统计 */
export interface ExtractedTermStat {
  key: string;
  label: string;
  count: number;
  shareOfHitsPct: number; // 在代表作或检索命中集中的占比
  sampleTitles?: string[];
}

/** 代表作条目 */
export interface RepresentativePaper {
  id: string;
  openAlexUrl: string;
  doiUrl: string | null;
  title: string;
  abstractSnippet: string;
  matchedTerms: string[]; // 高亮命中词
  year: number;
  citations: number;
  venueAbbr: string;
  domainShort: string;
  primaryTopicName: string;
  isOverlayMatched: boolean;
}

/** 白盒审计与口径透明度汇总 */
export interface WhiteBoxAuditSummary {
  compiledOpenAlexFilter: string;
  resolvedVenuesCount: number;
  uniqueSourceIdsCount: number;
  primaryDomainPurityPct: number; // 首要学科吻合度 (%)
  topMatchedTerms: { term: string; docCount: number }[];
  suggestedExclusions: { term: string; reason: string }[]; // 疑似跨学科歧义告警词
  topPrimaryDomains: { name: string; count: number; sharePct: number }[];
}

/** 前端消费的唯一统一报告契约（静态包与 Worker 动态接口完全一致） */
export interface UniversalLensReport {
  schemaVersion: "2.0";
  mode: "static_pack" | "live_edge";
  generatedAt: string;
  cacheStatus?: "HIT_L1" | "HIT_L2" | "MISS" | "STATIC";
  query: LensQuerySpec;
  years: string[];
  partialYear: string;
  funnel: FunnelLayerSeries[];
  domainsBreakdown: {
    domainKey: string;
    name: string;
    short: string;
    poolTotal: number;
    topicCount: number;
    penetrationPct: number;
    overlayCount: number;
  }[];
  quadrantTopics: SubTopicQuadrantItem[];
  preprintLeadLag: PreprintLeadLagMetrics;
  venueAffinity: VenueAffinityItem[];
  methodPenetration: ExtractedTermStat[];
  extractedBenchmarks: ExtractedTermStat[];
  topCitedPapers: RepresentativePaper[];
  latestPapers: RepresentativePaper[];
  audit: WhiteBoxAuditSummary;
  /** 可选钩子：为 eeg-emotion 等标杆深度预设包保留原有 R11 正交家族与细粒度数据 */
  legacyDeepExtension?: Record<string, unknown>;
}
```

---

## 六、 OpenAlex 实时聚合引擎与关键工程防坑设计

从现有 [fetch_ccfa_data.py](file:///Users/haven/Documents/High-Order/ccfa_radar/scripts/fetch_ccfa_data.py) 的实践经验中，提炼出 5 条在迁移到 Cloudflare Worker 时必须严格遵守的工程防坑规则：

### 6.1 共享刊源去重（`source_owner` Deduplication）
在 CCF 目录中，部分期刊承载多个顶会论文（典型如 `PACMPL` 同时承载 `POPL / PLDI / OOPSLA`，`PVLDB` 承载 `VLDB`）。如果分别统计会议再直接相加，全局总量会出现翻倍误算。
- **规则**：`VenuePoolMeta.uniqueSourceIds` 必须经过全局去重；按域聚合时由 `sourceOwner[sid].domain` 指定唯一归属，保证任意子集之和不越界。

### 6.2 严格 `<= 55` Source ID 分批红线与 Workers 子请求预算
OpenAlex URL 查询字符串存在长度与过滤器项数上限，现有代码经验证最稳妥的批次大小为 **每批不超过 55 个 Source ID**（`chunk_list(unique_ids, 55)`）：
- 单领域池（如 `ai-top3`、`cv-top`、`ccf-a-ai`）：仅 **1 个 batch**；
- CCF-A 全集（约 109 个去重 Source ID）：稳定拆为 **2 个 batch**。

下面精确核算一次**冷缓存 `/api/lens` 请求**在 Worker 内的上游 HTTP 子请求数（完全满足 Cloudflare Free Plan **单次调用最多 50 次 subrequests** 与 OpenAlex Polite Pool **10 req/s** 限速）：

| 子查询目的 | OpenAlex 请求参数摘要 | 单领域池 (1 batch) | CCF-A 全集 (2 batches) |
| :--- | :--- | :---: | :---: |
| ① 领域逐年总量（含基期） | `group_by=publication_year` | 1 | 2 |
| ② 刊会亲和度（各 Source 命中数） | `group_by=primary_location.source.id` | 1 | 2 |
| ③ 子方向四象限（近期 2 年 vs 前期 2 年） | `group_by=primary_topic.id` × 2 窗 | 2 | 4 |
| ④ 交叉方法范式逐年总量（若开启 Slot 3） | `group_by=publication_year`（加方法词） | 1 | 2 |
| ⑤ arXiv 前哨逐年对比（若开启开关） | `locations.source.id:S4306400194`, `group_by=publication_year` | 1 | 1 |
| ⑥ 代表作与摘要抽取（Top Cited + Latest） | `per-page=60` × 2 排序（含 `abstract_inverted_index`） | 2 | 2 |
| **合计子请求数** | 经 Worker 内置信号量限流 `concurrency = 5` | **6–8 次** | **11–13 次** |

> **性能预算结论**：最多仅需 **13 次** 轻量 HTTP 请求（远低于 50 次硬上限），配合 `concurrency = 5` 与 `keep-alive` 连接复用，冷缓存全流程端到端耗时可稳定控制在 **450 ms – 900 ms**。

### 6.3 静态分母表零开销连接
Worker 启动时直接静态导入精简后的 `venue_pools_baseline.json`（仅约 40 KB 文本），直接内存索引获取每家刊会 2021–2026 的分母 `sourceYearCounts` 与 `domainYearCounts`，**0 网络 I/O** 完成所有渗透率计算与 $\Delta\text{pp}$ 排序。

### 6.4 检索式安全编译器（Query Compiler & Canonicalizer）
禁止将用户输入原文直接透传拼接进 OpenAlex URL，必须经过安全编译器：
1. **词法规范化与长度熔断**：裁剪首尾空格、折叠连续空白、移除危险控制字符；限制主查询 `<= 160` 字符、最多 `6` 个布尔子句、最多 `5` 个负向排除词；
2. **OpenAlex 语法转换**：将用户勾选的排除词 `["seizure", "epilepsy"]` 自动编译为 OpenAlex `title_and_abstract.search` 语法 `(query) NOT (seizure OR epilepsy)`；
3. **Cache Key 归一化**：对词条按小写字典序排序后再计算 `SHA-256` 前 16 位作为 KV Key（例如 `pool=ccf-a|q=mamba|ex=survey` 与大小写变体命中同一份缓存），最大化跨用户缓存命中率。

### 6.5 在线倒排摘要还原与实体提取器
OpenAlex `works` 接口返回 `abstract_inverted_index`（词位置映射字典），Worker 只需几十行纯 TypeScript（< 5 ms CPU 时间）即可还原出前 120 篇高引与最新代表作摘要文本，单次正则扫描同时完成三项工作：
1. 计算 10 大通用方法范式的共现率（`methodPenetration`）；
2. 提取高置信度大写/带连字符的评测基准名称（`extractedBenchmarks`）；
3. 统计各学科 `primary_topic.domain.display_name` 占比，生成白盒审计告警与推荐排除词。

---

## 七、 Cloudflare 全栈部署架构、成本核算与运维规范

### 7.1 技术选型：Workers + Static Assets 一体化同域部署

采用 Cloudflare 官方现代架构 **Workers with Static Assets**（基于 `wrangler.jsonc`），前端 React Vite 打包产物（`dist/`）与后端边缘 Worker 部署在**同一个 Worker 实例与同一域名下**：
- **优势 1（免跨域开销）**：前端直接请求同源 `/api/*`，省去 CORS `OPTIONS` 预检请求，延迟减半；
- **优势 2（静态资源完全免费不占额度）**：在配置 `run_worker_first = ["/api/*"]` 后，所有 `/index.html`、JS/CSS、`/catalog/*` 与 `/packs/*.json` **直接由 Cloudflare 全球 CDN 静态分发，不触发 Worker 调用计数**；
- **优势 3（单命令原子发布）**：`npm run build && npx wrangler deploy` 一条命令同时更新前后端，无版本号漂移风险。

### 7.2 升级后目标目录结构

```text
ccfa_radar/
├── docs/
│   └── FIELD_PULSE_DESIGN.md         # 本设计方案文档
├── public/
│   ├── catalog/
│   │   └── venue_pools_baseline.json # 刊会池与2021-2026全量分母基线 (~40KB)
│   └── packs/
│       ├── index.json                # 广场24个预设赛道索引元数据
│       ├── llm-reasoning.json        # 各预设赛道 UniversalLensReport 静态包
│       └── eeg-emotion.json          # 保留完整 R11 深度扩展的 EEG+情绪标杆包
├── scripts/
│   ├── fetch_ccfa_data.py            # 现有OpenAlex采集器（复用CCF-A目录与Source映射）
│   ├── build_baseline.py             # 抽取输出 venue_pools_baseline.json
│   └── build_packs.py                # 批量生成 public/packs/*.json
├── src/
│   ├── types/
│   │   ├── ccfa.ts                   # 原有类型（供 legacyDeepExtension 兼容）
│   │   └── lens.ts                   # 新统一 UniversalLensReport 契约
│   ├── components/                   # 渐进重构为通用可视化模块 + 广场 + 构建器
│   ├── utils/                        # URL编解码、卡片PNG导出、格式化工具
│   └── App.tsx
├── worker/
│   ├── index.ts                      # Edge Router (/api/catalog, /api/suggest, /api/lens)
│   ├── openalex.ts                   # OpenAlex 并发聚合器 + 55-ID分批 + 限流器
│   ├── compiler.ts                   # 查询编译、安全校验与归一化 Cache Key
│   ├── analyzer.ts                   # 分母连接、四象限动量、PSR、倒排摘要提取
│   └── ratelimit.ts                  # 基于 Cache API 的轻量 Per-IP 防刷保护
├── package.json
├── vite.config.ts
└── wrangler.jsonc                    # Cloudflare Workers + Static Assets 部署配置
```

### 7.3 可直接落地的 `wrangler.jsonc` 配置草案

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "fieldpulse",
  "account_id": "60a1944efd471ed11fad60eaba55e59c",
  "main": "worker/index.ts",
  "compatibility_date": "2026-12-01",
  "workers_dev": true,
  "observability": {
    "enabled": true
  },
  // 静态资源直出配置：仅 /api/* 进入 Worker，其余全走免费 CDN 缓存
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  // L2 全球共享 KV 缓存（创建后填入实际 namespace id）
  "kv_namespaces": [
    {
      "binding": "LENS_CACHE",
      "id": "<KV_NAMESPACE_ID>"
    }
  ],
  "vars": {
    "OPENALEX_POLITE_EMAIL": "your-email@example.com",
    "CACHE_L1_TTL_SECONDS": "86400",
    "CACHE_L2_TTL_SECONDS": "604800",
    "MAX_CONCURRENT_OA": "5"
  }
}
```

> **秘钥托管**：若未来配置付费/高配额 `OPENALEX_API_KEY`，严禁写入 `wrangler.jsonc`，必须通过 `npx wrangler secret put OPENALEX_API_KEY` 安全注入。

### 7.4 Edge API 路由契约表

| 路由与方法 | 参数规范 | 缓存策略 | 职责与返回体 |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | 无 | 不缓存 | 返回 Worker 版本、KV 连通状态与基准数据生成时间戳 |
| `GET /api/catalog` | 无 | Edge Cache `24h` | 读取静态 `/catalog/venue_pools_baseline.json` 与 `/packs/index.json` 元数据 |
| `GET /api/suggest` | `?q=<prefix>&type=topic\|source` | L1 Cache `7d` | 代理 OpenAlex Autocomplete API，为槽位②提供秒级中英文关联话题提示 |
| `GET /api/lens` | `?pool=...&q=...&ex=...&overlay=...&arxiv=0\|1&w=2022-2026` | L1 Cache `24h` + L2 KV `7d` | 执行安全编译 → 查缓存 → 并发聚合 OpenAlex → 返回完整 `UniversalLensReport` |

**防滥用与配额保护**：在 `/api/lens` 入口对未命中缓存的“冷查询（Miss）”实施单 IP 滑动窗口限流（例如每分钟最多 12 次冷查询）；命中 L1/L2 缓存的查询完全放行，防止恶意爬虫刷爆 KV 写入或 OpenAlex 日限额。

### 7.5 \$0 免费额度容量测算表

以 Cloudflare Workers Free Plan（\$0/月）为准，评估站点对外开放后的真实承载力：

| 资源项 | Cloudflare Free Plan 每日限额 | FieldPulse 日均 10,000 PV 预估消耗 | 安全冗余与应对策略 |
| :--- | :--- | :--- | :--- |
| **静态页面与预设赛道包流量** | **不限请求数（Unlimited）** | ~9,000 PV 直走 Static Assets CDN | **0 消耗**，即使在知乎/小红书爆火亦不计入 Worker 额度 |
| **Worker API 请求数** | **100,000 次 / 天** | ~3,000 次（假设 30% 用户使用实时自定义/联想） | **余量 > 97%** |
| **KV 读取（Reads）** | **100,000 次 / 天** | ~1,500 次（L1 Cache API 先拦截同机房重复请求） | **余量 > 98%** |
| **KV 写入（Writes）** | **1,000 次 / 天**（最需保护项） | ~150–300 次（仅冷查询写入，且 Canonical Key 归一化去重） | 当日写入超 800 次时自动降级为“仅写 L1 Cache API”，保证**永不超限报错** |
| **Worker CPU 时间** | **10 ms / 请求**（注意是纯 CPU 计算，不含等待网络 I/O） | 约 2–4 ms（聚合计数相加 + 120 篇倒排摘要正则扫描） | 若单次扫描超过 80 篇耗时偏高，上限收紧至 `per-page=60` |

### 7.6 Cloudflare 部署与自动化刷新流程

遵循仓库规范：在未建立 `wrangler.jsonc` 前，如仅需查询账号与域名状态可优先使用 `cf` CLI 或 Cloudflare 官方插件；一旦项目创建 `wrangler.jsonc` 并进入工程化发布阶段，统一采用官方 `wrangler` 工作流：

1. **令牌部署配置（使用标准 `$CLOUDFLARE_API_TOKEN`）**：
   ```bash
   cd ccfa_radar
   export CLOUDFLARE_API_TOKEN="<your-cloudflare-api-token>"
   export CLOUDFLARE_ACCOUNT_ID="60a1944efd471ed11fad60eaba55e59c"
   npx wrangler kv namespace create LENS_CACHE
   # 将返回的 namespace id 填入 wrangler.jsonc
   ```
2. **本地全栈联调（Vite 前端 + 本地模拟 Worker & KV）**：
   ```bash
   npm run build
   npx wrangler dev --port 8788 --ip 127.0.0.1
   ```
3. **正式一键部署至 `https://fieldpulse.root-60a.workers.dev`**：
   ```bash
   npm run build && npx wrangler deploy
   ```
4. **周级自动化数据保鲜（GitHub Actions Cron）**：
   - 每周日凌晨触发 GitHub Actions 工作流：运行 `scripts/build_baseline.py` 与 `scripts/build_packs.py`（带本地缓存仅增量拉取最新论文）→ 自动提交更新后的 `public/packs/*.json` 与 `venue_pools_baseline.json` → 自动调用 `wrangler deploy` 完成全站数据刷新（保持 2026 等当前年份与最新引用数始终鲜活）。

---

## 八、 分阶段开发与上线路线图（Phased Roadmap）

建议分 **3 个清晰可验证的阶段** 推进重构与上线，全过程不破坏现有的分析口径与历史归档：

### Phase 1：Schema 解耦与多赛道风向广场（预计 1–2 天）
- **目标**：把“硬编码单方向看板”改造为“多赛道通用静态看板”，跑通新 UI 与交互体验。
- **核心交付物**：
  1. 新建 `src/types/lens.ts` 定义 `UniversalLensReport`；
  2. 编写 `scripts/build_baseline.py` 与 `scripts/build_packs.py`，基于现有 [fetch_ccfa_data.py](file:///Users/haven/Documents/High-Order/ccfa_radar/scripts/fetch_ccfa_data.py) 缓存与补充采集生成 `venue_pools_baseline.json` 及首批 10–24 个预设赛道包（包含完整保留 R11 能力的 `eeg-emotion`）；
  3. 完成广场首页、通用漏斗、四象限风向盘、刊会亲和度榜、URL Query 同步重构；
  4. 通过 `npm run build` 严格 TypeScript 校验并在本地浏览器验收全流程。

### Phase 2：Cloudflare Worker 实时引擎与白盒审计闭环（预计 1–2 天）
- **目标**：上线三槽位自由透镜构建器，实现“全网任意关键词实时查趋势 + 防假阳性一键排除”。
- **核心交付物**：
  1. 实现 `worker/` 目录下路由、安全检索编译器、55-ID 批处理聚合器、倒排摘要实体提取器及 L1+L2 缓存；
  2. 前端接入 `/api/suggest` 话题联想与 `/api/lens` 实时查询（带加载骨架屏与缓存来源提示）；
  3. 接入 `arXiv` 时滞前哨对比与白盒审计“一键添加排除词重算”闭环；
  4. 使用 `npx wrangler dev` 完成冷/热缓存、异常检索式、CCF-A 全集双批并发压测。

### Phase 3：组会汇报卡导出与 Cloudflare 正式上线（预计 0.5–1 天）
- **目标**：完成传播功能闭环与公网正式部署。
- **核心交付物**：
  1. 实现 16:9 组会汇报摘要卡 PNG 导出与动态页面标题 / SEO Meta；
  2. 创建 Cloudflare 线上 `LENS_CACHE` KV 命名空间并执行 `npx wrangler deploy`；
  3. 线上实测至少 5 组跨领域冷查询（耗时、缓存命中、KV 写入防护降级均达标），配置周级 GitHub Actions 自动刷新。

---

### 九、 已确认的产品与部署决策（Locked Decisions）

1. **网站正式品牌名**：**`FieldPulse · 顶会风向标`**。
2. **多学科扩展定位**：首批即覆盖 **15 个双模态底座池**（5 个计算机顶会池 + 4 个跨学科 CNS/医学/物理化学/经管社科旗舰刊池 + 6 个 OpenAlex 开放全学科域）与 **16 个跨学科预设赛道包**（含完整保留 R11 能力的 `eeg-emotion` 标杆包）。
3. **Cloudflare 部署目标**：使用 Cloudflare API Token（`$CLOUDFLARE_API_TOKEN`）免交互部署至 `Root@nsnzd.com's Account`（`60a1944efd471ed11fad60eaba55e59c`）的 **`https://fieldpulse.root-60a.workers.dev`**。
