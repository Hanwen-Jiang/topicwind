# 人类当代全学科逻辑树与 TopicWind (`topicwind.com`) 板块规划蓝图
# Universal Taxonomy Tree of Human Academic Disciplines & TopicWind v2.0 Architecture Blueprint

> **定位 / Purpose**：本文档作为 TopicWind · 知风（`topicwind.com`）从当前「7 域 + 15 池」演进为**覆盖人类全部知识生产领域的中立学术趋势雷达**的核心学科本体论参考，系统融合五大国际与中国权威分类标准，构建「**8 大知识总域 + 第 9 跨界收敛矩阵 → 52 个一级学科群 → 252+ 个科研领域（逐一对齐 OpenAlex/ASJC）→ 1,000+ 个细分前沿子方向**」的五级逻辑树，并给出直接可落地的网站导航架构、刊会底座扩容清单、多预印本路由与学科半衰期自适应计量模型。

---

## 第一部分：五大国际与中国学科分类标准及交叉映射矩阵
## Part I: Synthesis of Five Authoritative Global & Chinese Taxonomies

为了避免任何单一数据库或国家目录的视角偏置，本逻辑树以 **五大权威分类标准** 为底座进行交叉校对与去重合并：

| 体系名称 / Standard | 层级结构 / Hierarchy | 核心优势 / Strengths | 局限与修正方式 / Limitations & Harmonization |
| :--- | :--- | :--- | :--- |
| **1. OpenAlex v2 / Scopus ASJC** | `4 Domains → 26 Fields (11–36) → 252 Subfields → 4,516 Topics` | 与 TopicWind 底层 API 原生同构；252 个 Subfield 直接对应 FWCI 归一化基线；覆盖全球 2.5 亿+ 文献与预印本 | 将工程技术、地球科学、农学、基础理学过度扁平化为 4 个 Domain，且人文艺术仅占 `Field 12` 单一宽域；需在其上重构均衡的 8 大知识总域 |
| **2. OECD Frascati Manual (FOS / FORD 2015)** | `6 Major Areas → 42 Fields` | 国际研发投入、科技政策与 UNESCO 统计的通用黄金标准（自然科学/工程技术/医药/农学/社科/人文） | 较偏重 R&D 实验科学，缺少当代新兴交叉门类（如 AI、具身智能、数据科学、交叉研究） |
| **3. UNESCO 学科标准命名法** | `24 两位数大类 → 4 位数学科 → 6 位数子学科` | 历史学、逻辑学、语言学、人类学、人文与数理基础分科极细且中立 | 诞生于 1970 年代，信息科学、分子生物与现代工程分支需按当代前沿增补 |
| **4. 中国教育部《研究生教育学科专业目录 (2022)》** | `14 学科门类 (01–14) → 117 一级学科` | 将「交叉学科 (`14`)」独立为第 14 门类（集成电路、智能科学、遥感、纳米、国家安全、设计学、区域国别学），并包含完整人文社科与农林医工门类 | 具有鲜明人才培养学位口径特征；需与国际期刊聚类口径对齐 |
| **5. 国家自然科学基金委 (NSFC) 九大学部 + 国家社科基金 (NSSFC)** | `NSFC A–H, T 九大学部 (100+ 二级代码) + NSSFC 26 学科` | 贴合科研一线真实资助与课题评审颗粒度（数学物理、化学、生命、地球、工材、信息、管理、医学、交叉科学部） | 需将「管理学部 (`G`)」与「国家社科基金」统一融入经管法政社科总域 |

### 1.1 OpenAlex 26 Fields 与国际/中国标准及 TopicWind 现状全量对照表

| OA Field ID | OpenAlex Field (EN / ZH) | 归属总域 (Realm) | OECD FOS | 中国教育部门类 | NSFC / NSSFC | 核心预印本生态 (Preprints) | TopicWind v1.0 现状 |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **1000** | Multidisciplinary / 综合科学 | 全域跨学科 | — | 综合顶刊 | 全学部 | arXiv / 全域 | ✅ 已覆盖 (`cns-flagship`) |
| **26** | Mathematics / 数学 | I. 形式与数理系统 | `1.1` | `0701, 0714` | `A` 数理 | arXiv (`math.*`) | ⚠️ 混入 `field-phys-math`，缺纯数顶刊池 |
| **18** | Decision Sciences / 决策与运筹 | I / VII 交叉 | `1.1, 5.2` | `0714, 1201` | `A, G` | arXiv (`stat.*`) / SSRN | ⚠️ 缺独立运筹/统计板块 |
| **17** | Computer Science / 计算机科学 | II. 计算与信息科学 | `1.2` | `0812, 0835, 0839, 1405` | `F` 信息 | arXiv (`cs.*`) | ✅ 强覆盖 (`ccf-a`, 4 子池) |
| **31** | Physics & Astronomy / 物理与天文 | III. 物质与地球空间 | `1.3` | `0702, 0704` | `A` 数理 | arXiv (`physics`, `astro-ph`, `quant-ph`, `cond-mat`) | ⚠️ 仅 `PRL/Nat Phys` + 混合大池 |
| **16** | Chemistry / 化学 | III. 物质与地球空间 | `1.4` | `0703` | `B` 化学 | ChemRxiv / arXiv (`physics.chem-ph`) | ⚠️ 与材料能源混编 |
| **19** | Earth & Planetary Sciences / 地球与行星 | III. 物质与地球空间 | `1.5` | `0705–0709, 1404` | `D` 地球 | EarthArXiv / ESS Open Archive | ❌ **盲区**：无独立地学/气候顶刊池 |
| **23** | Environmental Science / 环境科学 | III. 物质与地球空间 | `1.5, 2.7` | `0830, 0713` | `D, E` | EarthArXiv / ESSOAr | ⚠️ 混入 `field-chem-mat-energy` |
| **25** | Materials Science / 材料科学 | IV. 工程材料能源 | `2.5, 2.10` | `0805, 1406` | `E, B` | ChemRxiv / arXiv (`cond-mat.mtrl-sci`) | ⚠️ 与物理化学合池 (`phys-mat-chem`) |
| **21** | Energy / 能源科学 | IV. 工程材料能源 | `2.2, 2.4` | `0807, 0827, 0858` | `E` 工材 | ChemRxiv / SSRN | ⚠️ 偏重电池光伏，缺核能/电网 |
| **22** | Engineering / 工程学（通用工科） | IV. 工程材料能源 | `2.1–2.3, 2.6` | `08` 工学各一级学科 | `E, F` | arXiv (`eess.*`, `cs.RO`) / engrXiv | ⚠️ 混入 `field-cs-eng`，缺机械/土木/航空顶刊 |
| **15** | Chemical Engineering / 化学工程 | IV. 工程材料能源 | `2.4` | `0817` | `B, E` | ChemRxiv / engrXiv | ❌ **盲区**：未单列化工与过程工程 |
| **13** | Biochemistry, Genetics & Molecular Biology | V. 生命与农林生态 | `1.6` | `0710` | `C` 生命 | bioRxiv | ⚠️ 仅在 `cns-flagship` 与 `field-med-life` 中呈现 |
| **24** | Immunology & Microbiology / 免疫与微生物 | V / VI 交叉 | `1.6, 3.1` | `0710, 1001` | `C, H` | bioRxiv / medRxiv | ⚠️ 混入 `field-med-life` |
| **11** | Agricultural & Biological Sciences / 农学与生态生物 | V. 生命与农林生态 | `1.6, 4.1–4.5` | `09` 农学, `0713` | `C` 生命 | bioRxiv / agriRxiv / EcoEvoRxiv | ❌ **盲区**：完全缺失农林/育种/生态独立板块 |
| **34** | Veterinary / 兽医学 | V. 生命与农林生态 | `4.3` | `0906` | `C` 生命 | bioRxiv | ❌ **盲区**：未纳入分类与池 |
| **27** | Medicine / 临床与基础医学 | VI. 医学与脑健康 | `3.1–3.3` | `1001–1006, 1009` | `H` 医学 | medRxiv | ✅ 有 `biomed-neuro`（偏顶级综合与影像） |
| **28** | Neuroscience / 神经科学 | VI. 医学与脑健康 | `3.1, 1.6` | `0710, 1001, 0402` | `C, H` | bioRxiv / arXiv (`q-bio.NC`) | ✅ 覆盖 (`biomed-neuro`, `field-neuro-psych`) |
| **30** | Pharmacology, Toxicology & Pharmaceutics / 药学与毒理 | VI. 医学与脑健康 | `3.1, 3.4` | `1007, 1008` | `H` 医学 | bioRxiv / ChemRxiv / medRxiv | ⚠️ 混入 `field-med-life` |
| **29** | Nursing / 护理学 | VI. 医学与脑健康 | `3.3` | `1011` | `H` 医学 | medRxiv | ❌ **盲区** |
| **35** | Dentistry / 口腔医学 | VI. 医学与脑健康 | `3.2` | `1003` | `H` 医学 | medRxiv | ❌ **盲区** |
| **36** | Health Professions / 康复与健康技术 | VI. 医学与脑健康 | `3.3, 3.5` | `1058` | `H` 医学 | medRxiv | ❌ **盲区** |
| **20** | Economics, Econometrics & Finance / 经济与金融 | VII. 经管法政社科 | `5.2` | `02` 经济学 | `G` / NSSFC | NBER / SSRN / RePEc | ✅ 有 `econ-mgmt-soc` |
| **14** | Business, Management & Accounting / 商科与管理 | VII. 经管法政社科 | `5.2` | `12` 管理学 | `G` 管理 | SSRN | ✅ 有 `econ-mgmt-soc` |
| **32** | Psychology / 心理学 | VII. 经管法政社科 | `5.1` | `0402` | `C, H` / NSSFC | PsyArXiv | ⚠️ 与神经科学混池 |
| **33** | Social Sciences / 社会、法学、政管、教育与传播 | VII / VIII 交叉 | `5.3–5.8` | `03, 04, 0503, 1204, 1205, 1402, 1407` | NSSFC / `G` | SocArXiv / LawArXiv / EdArXiv | ⚠️ 过度混编，法学/教育/传播/公共政策缺旗舰池 |
| **12** | Arts & Humanities / 人文与艺术 | VIII. 人文历史艺设 | `6.1–6.5` | `01, 05, 06, 13, 1403` | NSSFC | PhilArchive / SocArXiv / Humanities Commons | ❌ **盲区**：仅混于 `field-econ-soc-hum`，无专池 |

---

## 第二部分：人类当代全学科五级逻辑树（8 大知识总域 + 第 9 跨界收敛层）
## Part II: Complete 5-Level Logical Tree of Human Academic Disciplines

> **树结构图例**：`总域 (Realm I–VIII + IX)` → `一级学科 (1.x)` → `科研领域 (Field · 附 OpenAlex Field/Subfield ID)` → `核心细分领域与当代研究前沿 (Subfields & Frontiers)`。

### 总域 I：形式科学、数学、统计与系统复杂性科学 (Formal, Mathematical, Statistical & Systems Sciences)
*知识属性：以公理演绎、抽象结构、不确定性量化与复杂系统规律为核心，为全人类自然科学、工程与社科提供形式化语言与推理基石。*

- **1.1 基础数学 / Pure Mathematics (`OA Field 26`)**
  - **数论与算术几何 / Number Theory & Arithmetic Geometry (`OA 2602`)**：解析数论（素数分布、L-函数、筛法）、代数数论（类域论、Langlands 纲领、p-adic Hodge 理论）、丢番图方程与椭圆曲线、模形式与自守表示
  - **代数学与表示论 / Algebra & Representation Theory (`OA 2602`)**：群论与有限单群、李群与李代数、量子群与顶点算子代数、交换代数与同调代数、范畴论与高阶范畴 (Higher Category Theory)
  - **几何学与拓扑学 / Geometry & Topology (`OA 2608`)**：代数几何（双有理几何、导出代数几何、镜像对称）、微分几何与几何分析（Ricci 流、Calabi-Yau 流形、极小曲面）、辛几何与切触几何、低维拓扑与纽结理论、代数拓扑与同伦论
  - **数学分析与偏微分方程 / Mathematical Analysis & PDE (`OA 2604`)**：实分析与调和分析、复分析与多复变函数、泛函分析与算子代数、非线性偏微分方程（Navier-Stokes、色散方程、流体自由边界）、遍历论与动力系统
- **1.2 数理逻辑与计算机数学基础 / Mathematical Logic & Foundations (`OA 2609`)**
  - 集合论与大基数、模型论、递归论/可计算性理论、证明论与构造性类型论（同伦类型论 HoTT、Lean/Coq 交互式定理证明、AI 形式化数学推理）
- **1.3 应用数学、计算数学与运筹优化 / Applied Math, Computational Math & Optimization (`OA 2604, 2605, 2606, 2612`)**
  - **数值分析与科学计算 (`OA 2612`)**：有限元/谱方法/无网格法、高维偏微分方程数值解、数值线性代数与张量分解、物理信息神经网络 (PINNs) 与神经算子 (Neural Operators)
  - **运筹学与最优化 (`OA 2606, 1803`)**：凸优化与非凸大规模一阶算法、整数/组合优化、随机优化与鲁棒优化、博弈论与机制设计、最优传输理论 (Optimal Transport)
  - **离散数学与组合学 (`OA 2607`)**：极值组合与 Ramsey 理论、图论与超图理论、拟阵与代数组合、编码理论与组合设计
  - **数学物理与建模 (`OA 2610, 2611`)**：可积系统与孤立子、随机矩阵理论、反问题与不确定性量化 (UQ)
- **1.4 概率论、统计学与决策科学 / Probability, Statistics & Decision Sciences (`OA 2613, 1804`)**
  - **概率论 (`OA 2613`)**：随机过程与随机微积分 (SDE/SPDE)、Markov 过程与混合时间、大偏差理论、概率极限与随机几何
  - **数理统计与高维统计**：贝叶斯统计与 MCMC/变分推断、高维推断与稀疏正则化、非参数统计、函数型数据分析
  - **现代因果推断与保形预测**：潜结果框架与结构因果模型 (SCM)、双重机器学习 (DML)、合成控制与政策评估、保形预测 (Conformal Prediction) 与分布外泛化统计理论
- **1.5 系统科学、控制论与复杂性科学 / Systems & Complexity Science (`中国 0711`)**
  - 复杂网络动力学、多智能体涌现行为、非线性动力学与混沌、信息论与热力学熵、社会-生态-技术耦合系统韧性建模

---

### 总域 II：计算机、人工智能与信息通信科学 (Computing, Artificial Intelligence & Information Sciences)
*知识属性：研究计算本质、智能表征、软硬件基础设施及人类信息交互，是当前科研增长最迅猛且全面向外学科辐射的引擎总域。*

- **2.1 计算机科学理论 / Theoretical Computer Science (`OA 1703, 2614`)**
  - 算法设计与分析（流算法、图算法、近似/在线/学习增强算法）、计算复杂性理论 (P vs NP、细粒度复杂性、量子复杂性 QMA)、自动机与形式语言、分布式计算理论、算法博弈论
- **2.2 人工智能与机器学习 / Artificial Intelligence & Machine Learning (`OA 1702`)**
  - **机器学习理论与基础架构**：统计学习理论、泛化与 Scaling Laws、Transformer/状态空间模型 (Mamba/RWKV)/MoE 架构、自监督与表征学习
  - **大语言模型与自然语言处理 (NLP)**：预训练与长上下文建模、思维链推理与 Test-Time Compute、强化微调 (RLHF / DPO / GRPO / 可验证奖励)、检索增强生成 (RAG / GraphRAG)、多语言与低资源语言处理、代码智能与自动编程
  - **计算机视觉与空间计算 (`OA 1707`)**：多模态视觉语言模型 (VLM)、扩散与流匹配生成 (Diffusion / Flow Matching)、可控视频与世界模型、神经辐射场与 3D/4D 高斯溅射 (3DGS)、目标检测/分割与开放词表感知
  - **自主智能体与强化学习**：离线/多智能体强化学习、LLM Agent 规划与工具调用 (Tool Use / MCP / GUI OS Agent)、环境交互与自我演化
  - **AI 安全、对齐与可解释性**：红队越狱与提示词注入防御、机理可解释性 (Mechanistic Interpretability)、机器遗忘与水印溯源、公平性与可信 AI
- **2.3 计算机体系结构、芯片与系统基础设施 / Architecture, Systems & HPC (`OA 1708`)**
  - 处理器微架构、Chiplet 芯粒互连与存算一体、GPU/NPU 编译器与算子调度 (Triton / TVM / CUDA)、分布式训练与大模型高效推理系统 (KV-Cache / PagedAttention / 投机解码)、操作系统与虚拟化、云原生存储与超级计算 (HPC)
- **2.4 软件工程与程序设计语言 / Software Engineering & Programming Languages (`OA 1712`)**
  - 编程语言设计与类型系统、程序分析/形式化验证与模型检测、软件测试与模糊测试 (Fuzzing)、AI4SE（代码生成、自动化漏洞修复、智能体软件工程）、DevOps 与可观测性
- **2.5 数据库、信息检索与数据挖掘 / Databases, IR & Data Mining (`OA 1710`)**
  - 事务与分析型数据库 (HTAP)、向量数据库与近似最近邻检索、图数据库与知识图谱、推荐系统与计算广告、Web 信息检索与多模态搜索引擎
- **2.6 计算机网络与通信技术 / Computer Networks & Telecommunications (`OA 1705`)**
  - 智算数据中心网络 (RoCE / RDMA / 光互连)、软件定义网络 (SDN) 与可编程数据面、卫星互联网与空天地一体化网络、5G/6G 无线通信与语义通信、边缘计算与物联网 (IoT)
- **2.7 网络空间安全与密码学 / Cybersecurity & Cryptography (`中国 0839, 1452`)**
  - 现代密码学（全同态加密 FHE、零知识证明 ZKP、后量子密码 PQC、多方安全计算 MPC）、系统与二进制漏洞挖掘、硬件侧信道安全、隐私计算与联邦安全、AI 系统对抗攻防
- **2.8 图形学、人机交互与图书馆情报信息科学 / Graphics, HCI & Information Science (`OA 1704, 1709, 3309`)**
  - 物理渲染与几何处理、空间计算与 XR/VR 交互、生成式人机协同与脑机交互 UI、知识组织与科学计量学 (Scientometrics / Altmetrics)、数字人文信息系统

---

### 总域 III：物理、天文、化学与地球空间环境科学 (Physical, Astronomical, Chemical, Earth & Environmental Sciences)
*知识属性：探索从夸克、原子分子到凝聚态物质、行星气候系统乃至宇宙大尺度演化的客观自然规律。*

- **3.1 物理学与天文学 / Physics & Astronomy (`OA Field 31`)**
  - **高能物理与核物理 (`OA 3106`)**：粒子物理标准模型与超越标准模型 (BSM)、量子场论与弦论、格点 QCD、重离子碰撞与核结构物理
  - **凝聚态物理与量子物态 (`OA 3104, 3110`)**：高温超导与强关联电子系统、拓扑绝缘体与量子反常霍尔效应、莫尔超晶格 (Moiré) 与二维范德华材料、自旋电子学
  - **原子分子光物理与量子信息 (`OA 3107`)**：超冷原子与光晶格量子模拟、超快阿秒激光物理、非线性光学与微纳光子学、精密测量与原子钟、量子计算与容错量子纠错（超导/离子阱/中性原子/光量子）
  - **统计物理、软物质与声学 (`OA 3102, 3109`)**：非平衡统计力学、活性物质与生物物理、非线性和复杂流变学、声学超材料与超声物理
  - **天文学与天体物理 (`OA 3103`)**：观测宇宙学与暗物质/暗能量、引力波天文学、黑洞物理与高能天体、系外行星大气探测 (JWST)、太阳与空间等离子体物理
- **3.2 化学科学 / Chemistry (`OA Field 16`)**
  - **无机化学与配位化学 (`OA 1604`)**：金属有机框架 (MOFs) 与共价有机框架 (COFs)、稀土与主族元素化学、生物无机化学与金属酶模拟
  - **有机化学与化学生物学 (`OA 1605`)**：不对称催化合成、C–H 键活化与光/电化学合成、超分子组装、点击化学与生物正交反应、AI 逆合成路线规划
  - **物理化学与理论计算化学 (`OA 1606`)**：量子化学电子结构方法、激发态动力学、界面电化学与表面催化机理、AI 机器学习力场 (MLFF) 与从头算分子动力学
  - **分析化学与化学测量 (`OA 1602, 1607`)**：高分辨质谱与单分子检测、微流控与单细胞化学分析、原位 (In-situ / Operando) 谱学表征、生物电化学传感
  - **高分子与化学生物物理**：可控活性聚合、动态共价高分子与自修复网络、生物相容高分子
- **3.3 地球、大气、海洋与行星科学 / Earth & Planetary Sciences (`OA Field 19`)**
  - **固体地球与地质学 (`OA 1906–1909, 1911`)**：板块构造与深部地幔动力学、地震学与震源反演、矿产资源与关键金属成矿机理、古生物学与生命演化史
  - **大气科学与气候变化 (`OA 1902`)**：全球气候模式 (GCM) 与 AI 气象大模型、极端天气与灾害归因、气溶胶-云-气候反馈、古气候重建与碳循环
  - **海洋科学与极地科学 (`OA 1910`)**：物理海洋与经向翻转环流、海洋碳汇与酸化、深海热液生态系统、极地冰盖动力学与海平面变化
  - **地理学、测绘遥感与行星科学 (`OA 1903, 1912`)**：GIS 空间智能、合成孔径雷达 (InSAR) 与高光谱遥感、城市与自然地理过程、月球/火星采样与深空行星地质
- **3.4 环境科学、污染治理与行星边界 / Environmental Science (`OA Field 23`)**
  - **环境化学与新污染物 (`OA 2304, 2307`)**：PFAS/微塑料迁移转化、环境毒理学、大气 PM2.5 与臭氧协同控制
  - **生态水文与固废资源化 (`OA 2311, 2312`)**：高级氧化水处理与海水淡化、土壤重金属与微生态修复、循环经济与全生命周期评估 (LCA)
  - **全球变化与可持续发展 (`OA 2306, 2308–2309`)**：碳捕集利用与封存 (CCUS)、生物多样性保护规划、自然气候解决方案与环境政策评估

---

### 总域 IV：工程技术、材料、能源与先进建造科学 (Engineering, Materials, Energy & Built Environment)
*知识属性：将科学原理转化为器件、材料、基础设施、装备制造与可持续能源系统的实践型创新学科集群。*

- **4.1 材料科学与纳米技术 / Materials Science & Nanotechnology (`OA Field 25, 中国 0805, 1406`)**
  - **半导体、光电与磁性功能材料 (`OA 2504`)**：宽禁带半导体 (SiC / GaN / Ga₂O₃)、二维半导体与磁性拓扑材料、钙钛矿光伏与发光材料、超导材料
  - **先进结构材料与冶金 (`OA 2505, 2506`)**：高熵合金 (HEA)、增材制造金属与航空高温合金、陶瓷基与碳纤维复合材料
  - **能源存储与催化材料 (`OA 2505`)**：固态电池电解质与高比能正负极、钠/钾/锌离子电池、绿氢电解水与燃料电池电催化剂、CO₂ 电化学还原催化剂
  - **生物医用与智能高分子 (`OA 2502, 2507`)**：可降解组织工程支架、刺激响应智能水凝胶、柔性电子皮肤材料
  - **AI 驱动材料基因组 (`MGI`)**：高通量计算筛选、自主合成实验室 (Self-Driving Labs)、材料知识图谱
- **4.2 电子信息、微电子集成电路与光电仪器 / EE, Microelectronics & Photonics (`OA 2208, 中国 0803–0804, 0809, 1401`)**
  - **集成电路科学与工程**：先进工艺器件 (GAAFET / CFET)、存内计算与类脑神经形态芯片、模拟与射频毫米波芯片、EDA 电子设计自动化算法、先进封装 (2.5D/3D)
  - **电力系统与智能电网**：高比例新能源电力电子并网、特高压与直流微电网、储能调度与电碳市场协同
  - **光学工程与精密仪器**：EUV 光刻光学、激光雷达 (LiDAR) 与硅光集成芯片、量子精密磁力/重力传感、太赫兹探测与超分辨显微仪器
- **4.3 力学、机械工程、机器人与智能控制 / Mechanics, Mechanical, Robotics & Control (`OA 2206, 2207, 2210, 2211`)**
  - **工程力学与计算力学 (`OA 2206, 2211`)**：断裂损伤与多尺度力学、高超声速空气动力学、流固耦合与微纳流体力学
  - **机械制造与精密工程 (`OA 2210`)**：五轴联动与超精密加工、工业机器人、增材制造 (3D/4D 打印)、数字孪生与智能运维 (PHM)
  - **机器人与具身智能工程 (`OA 2207`)**：视觉-语言-动作 (VLA) 策略、灵巧手与人形机器人运动控制、Sim-to-Real 迁移、SLAM 与多传感器融合、柔性与微型医疗机器人
  - **控制科学与自动驾驶**：最优控制、非线性与自适应控制、端到端自动驾驶与 BEV 决策规划、无人机集群协同控制
- **4.4 能源工程、核科学与化学工程 / Energy, Nuclear & Chemical Engineering (`OA Field 21, Field 15`)**
  - **化学与过程工程 (`OA 1501–1508`)**：多相流反应工程、膜分离与碳捕集工艺、介科学 (Mesoscience) 与智能化工、生物化工与微化工装备
  - **可再生能源与动力热物理 (`OA 2102, 2105`)**：高效风电与聚光太阳能、氢能储运与氨燃料动力、地热与海洋波浪能、先进燃气轮机与热管理芯片散热
  - **核科学与聚变能源 (`OA 2104`)**：托卡马克磁约束聚变 (ITER/高温超导聚变)、激光惯性约束聚变、小型模块化反应堆 (SMR) 与核废料嬗变处理
- **4.5 航空航天、交通、海洋装备与土木建筑人居 / Aerospace, Transport & Civil Built Environment (`OA 2202–2205, 2212, 2214–2216`)**
  - **航空航天与兵器 (`OA 2202`)**：可重复使用运载火箭与电推进、高超声速飞行器、低空经济 eVTOL 飞行器、航天器自主交会对接
  - **交通运输与船舶海工 (`OA 2203, 2212, 3313`)**：智慧交通流与车路云一体化、绿色甲醇/氨动力船舶、深海潜器与海上风电平台
  - **土木水利、矿业与城乡建筑 (`OA 2205, 2215, 2216`)**：智能建造与低碳超高性能混凝土、工程抗震与城市韧性防灾、智慧水网、绿色被动式建筑、低碳城市规划与景观生态设计

---

### 总域 V：生命科学、基因组、生物工程与现代农林生态科学 (Life Sciences, Genomics, Bioengineering & Agricultural Sciences)
*知识属性：揭示生命分子机器、细胞发育调控、物种演化与生态系统规律，并驱动合成生物制造与全球粮食安全升级。*

- **5.1 生物化学、结构生物学与生物物理 / Biochemistry, Structural Biology & Biophysics (`OA 1303, 1304, 1315`)**
  - 冷冻电镜 (Cryo-EM / Cryo-ET) 原位结构解析、AI 蛋白复合物预测与扩散从头蛋白设计 (De Novo Protein Design)、酶动力学与定向进化、生物分子相分离 (LLPS) 与单分子生物物理
- **5.2 遗传学、基因组学与生物信息学 / Genetics, Genomics & Bioinformatics (`OA 1311, 1312, 中国 0710`)**
  - **单细胞与空间多组学**：scRNA-seq / scATAC-seq、空间转录组与空间蛋白组、多模态细胞基础模型 (Cell Foundation Models)
  - **基因编辑与合成生物学 (`OA 1305`)**：CRISPR-Cas9/Cas12/Cas13、碱基编辑与先导编辑 (Prime Editing)、大片段基因写入、最小人工基因组与无细胞合成生物制造
  - **表观遗传与 RNA 生物学**：DNA/组蛋白修饰、3D 染色质构象、环形 RNA / mRNA 修饰调控与非编码 RNA
- **5.3 细胞、发育、衰老与生理学 / Cell, Developmental, Aging & Systems Biology (`OA 1302, 1307–1310, 1314`)**
  - 多能干细胞与类器官 (Organoids) 芯片、胚胎发育与器官再生、衰老时钟与长寿干预 (Senolytics / 细胞重编程)、细胞自噬/铁死亡等程序性死亡机制、代谢稳态调控
- **5.4 微生物学、病毒学与免疫学 / Microbiology, Virology & Immunology (`OA Field 24`)**
  - **免疫学 (`OA 2403`)**：先天与适应性免疫应答、肿瘤免疫微环境与 T 细胞耗竭、自身免疫耐受、黏膜免疫与新型佐剂设计
  - **微生物组与病毒学 (`OA 2404–2406`)**：肠道/环境微生物组与肠-脑轴、噬菌体疗法与抗菌素耐药性 (AMR)、新发传染病病毒结构与广谱疫苗设计
- **5.5 生态学与演化生物学 / Ecology & Evolutionary Biology (`OA 1105, 中国 0713`)**
  - 系统发育基因组学与古 DNA (aDNA)、物种形成与适应性演化、生物多样性与生态系统服务、宏观生态学与食物网稳定性
- **5.6 现代农学、林学、水产、食品与兽医学 / Agricultural, Forestry, Food & Veterinary Sciences (`OA Field 11, Field 34`)**
  - **作物与园艺学 (`OA 1102, 1108`)**：全基因组选择育种 (GS) 与抗逆分子设计育种、植物免疫与光合效率工程、智慧农业与表型组学
  - **土壤、植物保护与林草水保 (`OA 1107, 1109–1111`)**：土壤碳汇与微生物互作、绿色靶向生物农药、森林碳汇遥感与荒漠化防治
  - **畜牧、水产与兽医学 (`OA 1103–1104, 3401–3404`)**：动物精准营养与抗病育种、水产健康养殖、人兽共患病跨物种传播防控
  - **食品科学与营养工程 (`OA 1106`)**：未来蛋白与细胞培育肉、食品风味组学与精准营养、智能保鲜与食品安全快速检测

---

### 总域 VI：临床医学、脑与神经科学、药学与公共卫生 (Clinical Medicine, Neuroscience, Pharmacy & Global Health)
*知识属性：聚焦人类神经认知机理、疾病发生演进、精准诊疗技术、创新药物研发与全人群健康治理。*

- **6.1 脑与神经科学 / Neuroscience (`OA Field 28`)**
  - **分子与细胞神经科学 (`OA 2803`)**：突触可塑性与神经递质释放、神经胶质细胞与血脑屏障、神经退行性蛋白错误折叠机理
  - **环路、认知与系统神经科学 (`OA 2801, 2804, 2805, 2809`)**：记忆编码与决策神经环路、全脑介观联结组图谱 (Connectome)、语言/情绪/视觉感知的神经编码
  - **计算神经科学、神经工程与脑机接口 (BCI)**：脉冲神经网络与脑启计算、侵入式言语/运动神经假体、无创 EEG/fMRI 神经解码与情感计算、NeuroAI（脑科学 × 大模型对齐）
- **6.2 基础医学与病理检验 / Basic & Translational Medicine (`OA 2702–2704, 2722, 2734, 2737`)**
  - 人体系统解剖与组织胚胎、肿瘤微环境与免疫病理、数字全切片病理 (Whole-Slide Computational Pathology)、法医学与分子鉴识
- **6.3 临床医学各专科 / Clinical Specialties (`OA Field 27`)**
  - **肿瘤学 (`OA 2730`)**：精准靶向与耐药克服、免疫检查点抑制剂 (PD-1/PD-L1)、CAR-T/TCR-T/NK 细胞治疗、肿瘤疫苗与液体活检早筛 (ctDNA)
  - **心脑血管与代谢内分泌 (`OA 2705, 2712, 2728`)**：GLP-1/GIP 多靶点减重与心血管结局试验 (Semaglutide / Tirzepatide)、心力衰竭与心律失常微创介入、脑卒中急性期取栓与神经保护
  - **呼吸、消化、血液、风湿与感染 (`OA 2715, 2720, 2721, 2723–2727, 2740, 2745`)**：自身免疫病 CAR-T 突破、器官纤维化逆转、慢性乙肝功能性治愈、多重耐药菌临床方案、重症监护与 ARDS
  - **外科学、移植、妇儿与五官骨科 (`OA 2708, 2729, 2731–2733, 2735, 2746–2748`)**：达芬奇/自主腔镜手术机器人、异种器官移植与免疫耐受、眼科基因治疗、辅助生殖与出生缺陷干预、运动医学与骨关节再生
  - **精神病学与心理健康 (`OA 2738`)**：抑郁症/精神分裂症生物标志物、数字疗法与经颅磁/电神经调控 (TMS/DBS)
- **6.4 医学影像、生物医学工程与医疗 AI / Medical Imaging, BME & Health Informatics (`OA 2718, 2741, 2204`)**
  - 超高场 MRI 与多模态分子影像、放射组学与多模态医学基础模型 (Med-VLM / 临床决策 Copilot)、可穿戴生理监护与电子健康档案 (EHR) 联邦分析
- **6.5 药学、创新药物研发与传统医学现代化 / Pharmacology, Drug Discovery & Traditional Medicine (`OA Field 30, 中国 1005–1008`)**
  - **创新药物化学与 AI 制药 (`OA 3002, 3003`)**：生成式分子对接与靶点发现、PROTAC 蛋白降解靶向嵌合体、ADC 抗体偶联药物、mRNA/LNP 递送与基因治疗载体 (AAV)
  - **药理毒理与临床药学 (`OA 3004, 3005`)**：器官芯片药物毒理替代测试、定量系统药理 (QSP)、个体化精准用药
  - **中西医结合与传统医学现代化**：中药复方复杂成分网络药理、循证临床评价、针灸神经调节机制解码
- **6.6 公共卫生、预防医学、口腔、护理与健康康复 / Public Health, Dentistry, Nursing & Rehabilitation (`OA 2713, 2719, 2739, Field 29, Field 35, Field 36`)**
  - **流行病学与全球健康政策 (`OA 2713, 2719, 2739`)**：传染病数理建模与大流行预警、环境与职业暴露队列、药物经济学与医保支付改革、数字公共卫生
  - **口腔医学 (`OA 3501–3506`)**：牙颌面组织再生、数字化口腔种植与正畸生物力学
  - **护理学、老年学与康复医学 (`OA 2901–2923, 3601–3616, 2717, 2742`)**：老龄化衰弱与失能照护体系、脑卒中与脊髓损伤外骨骼康复、姑息医学与数字护理管理

---

### 总域 VII：经济学、商科管理、心理学、法政与社会科学 (Economics, Management, Psychology, Law & Social Sciences)
*知识属性：研究个体心智行为、市场配置效率、组织创新、制度治理、社会结构变迁与教育传播规律。*

- **7.1 经济学与金融学 / Economics, Econometrics & Finance (`OA Field 20`)**
  - **理论与宏观/微观经济学 (`OA 2002`)**：博弈论与契约机制设计、货币政策/通胀与宏观动态随机一般均衡 (DSGE)、劳动经济学与 AI 对生产率及就业结构的冲击、产业组织与反垄断、国际贸易与地缘供应链重构、气候与碳定价经济学
  - **计量经济学**：高维面板因果识别、合成双重差分 (SDID)、结构计量模型、空间计量
  - **金融学与金融科技 (`OA 2003`)**：资产定价与因子动物园、公司金融与 ESG 治理、系统性金融风险、量化机器学习交易、DeFi/央行数字货币 (CBDC) 与数字经济
- **7.2 工商管理、管理科学与信息系统 / Business, Management & Operations (`OA Field 14, Field 18`)**
  - **管理科学与供应链 (`OA 1802, 1803`)**：供应链韧性与智能调度、收益管理与平台匹配算法、工程管理与复杂项目决策
  - **信息系统 (MIS) 与技术管理 (`OA 1404, 1405`)**：平台经济与双边市场、生成式 AI 采纳与人机协同绩效、数字化转型与数据要素定价
  - **战略、组织行为、市场营销与会计 (`OA 1402, 1406–1408`)**：创新战略与生态竞争、组织行为与算法管理伦理、数字营销归因、ESG 审计与信息披露
- **7.3 心理学 / Psychology (`OA Field 32`)**
  - **认知与实验心理学 (`OA 3205`)**：注意力、工作记忆、决策偏差与元认知、贝叶斯心智模型
  - **发展、教育与社会心理学 (`OA 3204, 3207`)**：全生命周期认知发展、社会规范与群体极化、道德心理与亲社会行为
  - **临床、健康与工程心理学 (`OA 3202, 3203, 3206, 3307`)**：心理障碍计算精神病学建模、人因工程与人机信任校准
- **7.4 社会学、人类学、人口学与人文地理 / Sociology, Anthropology, Demography & Geography (`OA 3302, 3305, 3312, 3314, 3317–3319, 3322`)**
  - **社会学与计算社会科学 (`OA 3312`)**：社会分层与流动性、组织与经济社会学、基于大数据的舆论极化/虚假信息扩散与 Agent 社会模拟
  - **人口学、人类学与城乡研究 (`OA 3314, 3317, 3322`)**：老龄化与少子化转型、民族志与数字人类学、全球迁徙与智慧可持续城市治理
- **7.5 政治学、公共管理、国际关系与国家安全 / Political Science, Public Admin & Security Studies (`OA 3320, 3321, 中国 0302, 11, 1402, 1407`)**
  - 比较政治与选举行为、公共政策实验与数字政府治理、国际关系与区域国别学 (`中国 1407`)、气候地缘政治与科技主权竞争、国家安全学与国防智能 (`中国 11, 1402`)
- **7.6 法学与科技治理 / Law & Governance (`OA 3308`)**
  - 宪政与行政法、民商法与数字产权、国际法与跨境数据规则、计算法学与 Legal AI、人工智能监管与算法问责、知识产权与生物伦理法
- **7.7 教育学、新闻传播学与体育科学 / Education, Communication & Sports Science (`OA 3304, 3315, 中国 0401, 0403, 0503`)**
  - **教育学与学习科学 (`OA 3304`)**：教育神经科学、AI 自适应个性化导师、STEM 教育公平与教育测量评价
  - **新闻传播与媒介研究 (`OA 3315`)**：算法分发与信息茧房、计算传播学、深度伪造与平台内容治理、科学传播
  - **体育科学 (`中国 0403`)**：运动生物力学、运动生理与竞技表现大数据、全民健康促进

---

### 总域 VIII：人文学科、哲学、历史考古、语言文学与艺术设计 (Humanities, Philosophy, History, Linguistics, Literature & Arts)
*知识属性：探究人类价值伦理、逻辑意义、文明历史脉络、语言符号系统、文学表达与审美设计创造。*

- **8.1 哲学、伦理学与宗教学 / Philosophy, Ethics & Religious Studies (`OA 1211, 1212, 1207`)**
  - **核心哲学分支**：形而上学与本体论、认识论、心灵哲学与意识研究、语言哲学与分析哲学、中国哲学/东方哲学与比较哲学、现象学与大陆哲学
  - **科技哲学与AI伦理 (`OA 1207`)**：科学哲学与方法论演进、AI 机器伦理与对齐价值哲学、生物与神经伦理学
  - **宗教学 (`OA 1212`)**：比较宗教学、宗教史与世俗化研究
- **8.2 历史学、考古学、博物馆与文化遗产保护 / History, Archaeology & Conservation (`OA 1202, 1204–1206, 1209, 1451`)**
  - **历史学 (`OA 1202`)**：全球史与跨文明互动、经济史与社会文化史、科学技术史、口述史与记忆研究、计算历史学与古籍大模型 (OCR/知识抽取)
  - **考古学与科技考古 (`OA 1204, 3302`)**：田野与水下考古、同位素/古蛋白/古 DNA 科技考古、遥感 LiDAR 遗址探测、博物馆学与文物数字化保护 (`OA 1206, 1209, 中国 1451`)
- **8.3 语言学与文学 / Linguistics & Literature (`OA 1203, 1208, 3310`)**
  - **语言学 (`OA 1203, 3310`)**：形式句法学与语义学、语音学与音系学、心理/神经语言学、语料库与计算语言学、历史比较语言学与濒危语言保护、翻译学与跨文化传播
  - **文学与文化研究 (`OA 1208, 3316`)**：本国文学与古典文献学、比较文学与世界文学、文学批评理论、数字文学与计算叙事学
- **8.4 艺术学与设计学 / Arts & Design (`OA 1210, 1213, 中国 13, 1403`)**
  - **艺术史、美术与表演艺术 (`OA 1210, 1213`)**：艺术史与视觉文化、音乐学与计算音乐生成、戏剧影视与新媒体艺术
  - **设计学 (`中国 1403`)**：人机交互与服务设计、工业产品与可持续设计、生成式 AI 辅助建筑/空间/视觉设计

---

### 第 9 跨界收敛层（Meta-Realm IX）：21 世纪七大高增长跨学科收敛矩阵
*设计理念：当代科研最大增量往往发生在总域之间的边界地带。这些方向不应被任何单一学院割裂，而应作为 TopicWind 的横切交叉透视标签（Cross-Cutting Matrix Tags）。*

1. **AI for Science (AI4Science / 科学智能)**：`总域 II × 总域 III/IV/V` — 蛋白结构与扩散设计、分子模拟力场、材料基因组自主实验室、AI 气象预报、AI 数学定理证明。
2. **NeuroAI & 脑机智能融合**：`总域 II × 总域 VI (6.1) × 总域 VII (7.3)` — 类脑计算、大脑表征与大模型表征对齐、临床言语/视觉神经假体。
3. **量子科技与信息物质前沿**：`总域 I × 总域 II (2.7) × 总域 III (3.1)` — 量子纠错码、量子精密测量、量子模拟、后量子密码标准。
4. **碳中和、气候韧性与行星健康 (Planetary Health)**：`总域 III (3.3–3.4) × 总域 IV (4.1, 4.4) × 总域 VI (6.6) × 总域 VII (7.1)` — 固态电池/绿氢、CCUS、气候归因、碳金融与能源转型政策。
5. **合成生物制造与精准长寿医学**：`总域 IV (4.4) × 总域 V (5.2–5.3) × 总域 VI (6.3, 6.5)` — 基因编辑、类器官、AI 制药、GLP-1 代谢干预与衰老时钟。
6. **具身智能与物理世界自主体 (Physical AI)**：`总域 II (2.2) × 总域 IV (4.3, 4.5)` — VLA 操作大模型、人形机器人、端到端自动驾驶与低空飞行器。
7. **计算社会科学与 AI 社会治理**：`总域 II × 总域 VII (7.1–7.6) × 总域 VIII (8.1–8.3)` — 劳动经济生产率冲击、平台极化、计算法学、AI 监管与数字人文。

---

## 第三部分：面向 TopicWind (`topicwind.com`) 未来板块划分与架构升级蓝图
## Part III: Actionable Product Architecture & Website Sectioning Blueprint for TopicWind v2.0

### 3.1 当前基线（v1.0）诊断与结构性缺口

1. **分类粒度失衡**：现有 7 域 (`ACADEMIC_DOMAINS`) 中计算机占据 2.5 个域（`ai_ml`, `cs_sys`, 含部分 `robotics_eng`），而数理地学化工、农林生态、法政人文心理却高度压缩或缺失。
2. **底座池盲区（Curated Venue Pools Gap）**：现有 15 池缺乏纯数、化学、地球气候、工程制造（机械/土木/航空/集成电路）、农林生态、医学细分专科、心理学、法学/政策以及人文历史语言学的**精选顶刊底座**。
3. **预印本数据源单一**：当前 `preprintLeadLag` 仅对照 `arXiv`，对于生命科学 (`bioRxiv`)、临床医学 (`medRxiv`)、化学 (`ChemRxiv`)、经管法政 (`SSRN / NBER`)、心理社会 (`PsyArXiv / SocArXiv`) 与地球科学 (`EarthArXiv`) 而言，仅看 arXiv 会出现严重漏检或“零基线误判”。
4. **科学计量指标的学科半衰期偏差**：当前 `impactScoring.ts` 对 `2Y-IF` 与指数时间衰减 `exp(-0.28 * age)` 赋予高权重，这在 AI 与临床医学非常有效，但在**纯数学、机械土木、经济学、法学与人文学科**（引文半衰期长达 5–15 年、且人文重视专著与顶刊口碑）会系统性压低真实学术价值。

### 3.2 推荐网站信息架构（三层导航 + 双维穿透）

```mermaid
flowchart TB
    HOME["TopicWind 首页风向广场 (Trends Home)"] --> L1["一级频道: 8 大均衡知识总域 + 9 跨界收敛矩阵"]
    L1 --> L2["二级板块: 32 个学科面板 (Discipline Boards) 与精选顶刊/顶会池"]
    L2 --> L3["三级透镜: 252 OpenAlex Subfield 原生透视 + 自定义布尔检索"]
    L3 --> MOD["4 大核心分析引擎升级"]
    MOD --> M1["多预印本时滞路由器 (arXiv / bioRxiv / medRxiv / ChemRxiv / SSRN / PsyArXiv)"]
    MOD --> M2["学科半衰期自适应计量模型 (2Y-IF × 5Y-Cit × FWCI × 半衰期校准)"]
    MOD --> M3["方法 × 领域二维交叉穿透 (Method Overlay Presets 扩充至全学科)"]
    MOD --> M4["白盒审计与反通胀基线 (Deduplicated Venue Share % / Base-100)"]
```

#### 建议网站一级频道与 URL 路由规划 (`/realm/:slug`)

| 频道 / Channel | URL 路由 | 对齐总域 | 优先新增精选顶刊池 (`venue_curated`) 建议 | 默认预印本前哨源 | 计量半衰期档位 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **数理与复杂系统** | `/realm/math-systems` | 总域 I | `math-pure-applied` (*Annals of Math*, *Inventiones*, *JAMS*, *Acta Math*, *SIAM Rev*, *JASA*, *Ann. Stat.*) | `arXiv (math/stat)` | 长半衰期 (8–15y) |
| **计算与智能科学** | `/realm/cs-ai` | 总域 II | 保留并细化 `ccf-a`, `ai-core`, `cv-cg-mm`, `nlp-ir-web`, `sys-sec-db` | `arXiv (cs)` | 极短半衰期 (1.5–3y) |
| **物质、地球与环境** | `/realm/phys-earth` | 总域 III | 拆分 `phys-astro` (*PRL/Nat Phys/ApJ*), `chem-core` (*JACS/Angew/Nat Chem*), 新增 `earth-climate` (*Nat Clim Chang/Nat Geosci/ES&T/GRL*) | `arXiv` + `ChemRxiv` + `EarthArXiv` | 中半衰期 (4–7y) |
| **工程、材料与能源** | `/realm/eng-mat-energy` | 总域 IV | 独立 `mat-energy` (*Nat Mater/Adv Mater/Nat Energy/Joule*), 新增 `eng-robotics-ic` (*Nat Electron/JSSC/IJRR/TRO/ASME/AIAA*) | `arXiv (eess/ro)` + `engrXiv` + `ChemRxiv` | 中短半衰期 (3–5y) |
| **生命与农林生态** | `/realm/life-agri` | 总域 V | 新增 `bio-molecular` (*Cell/Nat Cell Biol/Nat Genet/Nat Biotechnol/Nucleic Acids Res*), `agri-eco` (*Nat Food/Nat Plants/Ecology Letters/GCB*) | `bioRxiv` + `EcoEvoRxiv` | 中半衰期 (3–6y) |
| **医学与脑健康** | `/realm/med-neuro` | 总域 VI | 保留 `biomed-neuro`, 扩展 `med-clinical-pharma` (*NEJM/Lancet/JAMA/BMJ/Nat Med/Nat Rev Drug Discov/Cell Stem Cell*) | `medRxiv` + `bioRxiv` | 短半衰期 (2–4y) |
| **经管、心理、法政社科** | `/realm/econ-soc-law` | 总域 VII | 拆出 `econ-mgmt`, 新增 `psych-edu` (*Psychol Bull/Annual Rev Psychol/Nat Hum Behav*), `law-policy` (*Harvard/Yale Law Rev/APSR/AJPS/Nat Sustain*) | `SSRN` + `NBER` + `PsyArXiv` + `SocArXiv` | 长半衰期 (6–10y) |
| **人文、历史与艺术设计** | `/realm/humanities-arts` | 总域 VIII | 新增 `humanities-flagship` (*Mind/Phil Rev/AHR/Past & Present/Language/PMLA/Design Studies*) | `PhilArchive` + `Humanities Commons` | 超长半衰期 (10–20y) |
| **跨界收敛风口矩阵** | `/realm/convergence` | 第 9 层 | 横切聚合上述各池，按 `AI4Science` / `NeuroAI` / `Quantum` / `Carbon-Neutral` / `Bio-Manuf` / `Physical-AI` / `Comp-Soc` 组织 | 多预印本联合路由 | 自适应融合权重 |

### 3.3 工程实施路线图（v1.x → v2.0）

1. **Phase 1（数据结构向后兼容扩容）**：
   - 将 `src/types/lens.ts` 中的 `AcademicDomainId` 从 7 个平滑升级为支持 8 大总域 + 32 个二级学科 ID 的层级结构（保留旧 7 域向新树的映射表以免破坏已有 URL 参数）。
   - 在 `src/shared/domainClassifier.ts` 引入「OpenAlex `primary_topic.field.id` (`11–36`) 与 `subfield.id` (`1101–3616`) 原生映射表」作为强先验，降低关键词词表维护成本。
2. **Phase 2（顶刊底座池扩建与多预印本路由）**：
   - 升级 `scripts/build_fieldpulse.py`，分批验证并注入数学、化学、地球气候、工程制造、农林生态、心理、法政、人文艺术的 OpenAlex Source ID，把底座池从 **15 个扩展至 28–32 个**。
   - 在 `worker/openalex.ts` 中将 `ARXIV_SOURCE_ID` 泛化为 `PREPRINT_SOURCE_MAP`（按所选底座池自动匹配 `arXiv`、`bioRxiv`、`medRxiv`、`ChemRxiv`、`SSRN`、`PsyArXiv` 等对应 Source ID）。
3. **Phase 3（半衰期自适应计量与页面交互改版）**：
   - 在 `src/shared/impactScoring.ts` 引入学科半衰期修正系数（Half-Life Calibration Factor），使数学、工程、经济与人文学科在「跨学科总榜」中不再因 `2Y-IF` 绝对值偏低而被淹没。
   - 在前端首屏增加「全学科逻辑树导航抽屉 / 板块切换器」，既保留极简纯白/纯黑搜索入口，又支持任意学科研究者直接一键直达本学科的权威刊会基线与风口榜。
