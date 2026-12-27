# TopicWind 检索与学科指标复核

本轮复核日期为 2026-12-27 UTC。线上基准版本为 `21a6a3f`。运行时首页入口与该版本的构建产物相符，线上目录列出的 28 份 JSON 报告与仓库逐份比对一致。

## 为什么好论文容易漏掉

1. 首页原先默认选中 `cns-flagship` 的 7 个来源，时间范围为 2022–2026。趋势分析限定期刊和时期有统计意义，直接拿这套条件找文献会漏掉 2017 年的 [Transformer 论文](https://papers.nips.cc/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html)和 2020 年的 [RAG 论文](https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html)。开放学科池还要求 DOI。
2. 旧版把百科模糊搜索排在前面的条目直接当译名。线上输入“高阶拓扑与后训练”时，实际检索式变成 `("Speech recognition" OR "Nonlinear dimensionality reduction")`，在原默认池命中 56 篇，第一篇讨论神经形态芯片。其他词也会被过度扩展，双重差分被混入合成控制和断点回归。
3. 旧报告从按被引排的 35 篇和按时间排的 25 篇中选代表作，后续加权只能在这批候选里排序。引用高的文章可能仅在摘要里顺带提到目标方法。旧代码还会用 FWCI 阈值补推前 10% 和前 1%，造成指标混用。
4. 直接查文献时还可改写检索词、对照会议论文集、作者稿、出版更新并核读方法。新版自动检索只读取题录与可用摘要，不代替阅读全文、核查数据或复现实验。

## 复杂查询的限流复现

切换到实时趋势时，聚合服务需要对同一检索式执行多项分组。旧实现把包含 `daily budget` 的任何 429 说明都当作当天额度用尽。复测时服务实际返回 `reason=broad_boolean_query` 和 `Retry-After: 1`，计费额度仍然充足。按 [OpenAlex 的频率限制](https://help.openalex.org/api/authentication/#rate-limits)错开发送超过五个布尔运算符的请求，并读取结构化原因后，同一检索的八个上游请求均成功。多个不同用户共用项目额度，因此仍有可能短暂限流。

## 对照方法和结果

原站请求为 `GET /api/lens?pool=cns-flagship&arxiv=0&q=…`，核对 `query.topicQuery`、`topCitedPapers` 和 `latestPapers`。关闭的是预印本对照曲线。新接口为 `GET /api/papers?q=…`，以排除已知撤稿和撤回后的首批综合候选计名次。两者范围有意不同，测的是默认用户路径，不能把提升全归给排序。

### 中文调试集

下表包含开发时看过的结果。其中一个用例来自用户，其余覆盖八个学科板块。旧版“未入选”表示目标未出现在两组代表作中。新名次来自本地 Worker 连接真实文献源的复测，气候用例中 Crossref 题名补查超时，OpenAlex 正常。数据库、引用数据与排序会变化。

| 检索词 | 核对的作品 | 旧默认范围 | 新名次 |
| --- | --- | --- | ---: |
| 高阶拓扑与后训练 | [HPFA](https://arxiv.org/abs/2608.02026) | 未入选 | 1 |
| 最优传输与熵正则化 | [Sinkhorn Distances](https://proceedings.neurips.cc/paper/2013/hash/af21d0c97db2e27e13572cbf59eb343d-Abstract.html) | 未入选 | 1 |
| 检索增强生成 | [Lewis 等的 RAG 论文](https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) | 未入选 | 1 |
| 气候临界点 | [Armstrong McKay 等](https://www.science.org/doi/10.1126/science.abn7950) | 高引第 1 | 2 |
| 钙钛矿太阳能电池 | [The emergence of perovskite solar cells](https://www.nature.com/articles/nphoton.2014.134) | 未入选 | 1 |
| 单细胞空间转录组 | [人肝单细胞空间转录组研究](https://doi.org/10.1038/s41467-024-55325-4) | 未入选 | 1 |
| 脑电情绪识别 | [脑电微分熵特征研究](https://doi.org/10.1109/ner.2013.6695876) | 未入选 | 2 |
| 双重差分法 | [Callaway 和 Sant’Anna](https://www.sciencedirect.com/science/article/pii/S0304407620303948) | 未入选 | 2 |
| 数字文化遗产 | [文化遗产三维数字化方法](https://doi.org/10.1016/j.culher.2006.10.007) | 未入选 | 1 |

### 独立英文核对集

在第一轮检索与排序完成后，另选 8 个目标再查询。初测 6 个按预设 DOI 或题名直接进入前两位。另有一篇合并发表版本和一本同名专著。保留两个未按原条件命中的结果。这是小规模已知作品查找测试，无法估计广泛查询的召回率或研究质量。

| 检索词 | 预设目标 | 初测 |
| --- | --- | --- |
| conformal prediction | [Angelopoulos 与 Bates 的预印本](https://arxiv.org/abs/2107.07511) | 原题名未命中。首条为[正式版](https://doi.org/10.1561/2200000101)，同一 OpenAlex 记录关联该 arXiv 编号 |
| graph neural networks | [Wu 等的综述](https://arxiv.org/abs/1901.00596) | 2 |
| gravitational waves | [双黑洞并合的引力波观测](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.116.061102) | 1 |
| rechargeable lithium batteries | [Tarascon 与 Armand](https://www.nature.com/articles/35104644) | 1 |
| biodiversity loss | [Cardinale 等](https://www.nature.com/articles/nature11148) | 1 |
| brain computer interface | [Wolpaw 等](https://doi.org/10.1016/S1388-2457(02)00057-3) | 1 |
| synthetic control methods | [Abadie 等](https://doi.org/10.1198/jasa.2009.ap08746) | 1 |
| distant reading | [Moretti 的专著](https://www.versobooks.com/products/2309-distant-reading) | 论文结果未命中。按书名补查后[匹配作者、2013 年和出版社](https://openlibrary.org/works/OL22320282W) |

### 如何理解“高阶拓扑与后训练”

- [HPFA](https://arxiv.org/abs/2608.02026)比较推理路径中的超边，合成归因训练数据，用监督微调与强化学习训练轻量归因模型。它切中“超图参与后训练”，并未证明任意高阶拓扑结构均能增强大模型。
- [Malhotra 等](https://proceedings.mlr.press/v334/malhotra26a.html)跟踪监督微调中的表示变化。[方法部分](https://arxiv.org/html/2606.19542v1)计算了 H₀ 和 H₁，适合研究拓扑结构如何随训练演变。
- [Pan 等](https://aclanthology.org/2026.findings-acl.1242/)把拓扑约束用于 SFT 和偏好优化，核心使用零维持久同调。它作为相邻研究展示。
- 主检索按大语言模型的后训练来解释。主路径包含超图、单纯复形等词，相关路径补查持久同调与对齐。代码按词组和题录证据匹配，不读入目标论文白名单。词组共现仍可能只是提到某个训练集或对比方法。

## 统计范围

- 首页按 [OpenAlex](https://help.openalex.org/data/works/attributes/) 主学科归类。26 个一级学科各出现一次。2021–2025 年共 34,305,030 条已归类的文章、综述和会议论文，包含后来撤下的论文，未分类记录与其他文献类型不在分母。2026 年单列。年增速用 2025 年对 2024 年，零基数不算增速。
- 同组高引为 OpenAlex 在相同年份、类型和子学科内标记被引前 10% 且未撤下的论文。其占比反映引用影响。新文章的观察期更短。色阶按板块内排名，不能把色差解释为统计显著性。
- 撤稿数来自 `is_retracted`，按原文发表年归类。每万篇撤稿数为撤稿数乘一万再除以同口径总量。索引有更新延迟，暂无标记不保证可靠。更正、撤稿和撤回分别处理，通知与原文关系参考 [Crossref](https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/)。
- 28 个专题按专题自身的刊会或学科过滤条件另做固定期核查。7 个专题共查到 30 个不同的已标记撤稿 ID，23 个有关联通知。各专题范围可能重叠，其篇数不可加总为全球总量。
- 28 个索引专题共有 1,489 个不同的代表作 ID，连同保留的旧 EEG 包共 1,545 个。直接按 ID 复核时 1,542 个有状态数据，另 3 个未确认。代表作样本偏向高引和近期论文，不能外推。
- 旧趋势包的发文曲线沿用原快照，重算完整期增长。固定期质量核查使用更新的 OpenAlex 快照和三类出版物，数值与曲线不一定相同。月度分布是估计值。原有综合分仍是启发式选题排序，不能作为论文质量分数。

对于占比低于 0.01% 的非零方向，报告按每百万篇显示命中率，并默认显示绝对篇数。以“高阶拓扑与后训练”为例，2022–2026 年全学科 DOI 主检索有 6 条命中，按百分比保留两位小数会显示为 0.00%。先保留原始统计精度再换算，结果是每百万篇约 0.10 篇。找论文页使用更宽的检索范围，另列相邻研究，两处数量含义不同。

## 复核和维护

`npm test` 只读仓库数据。下面两个脚本会实际访问所选实例。可用 `--save <目录>` 留存响应，避免重复调用。上游限流或超时需单独记录。

```sh
python3 scripts/check_paper_search.py --set development --url http://127.0.0.1:8788
python3 scripts/check_paper_search.py --set verification --url http://127.0.0.1:8788
```

需要更新证据快照时手动运行以下命令。前两个脚本会使用 OpenAlex 查询额度，可读取环境变量 `OPENALEX_API_KEY`。同日请求缓存在忽略的 `scripts/cache/` 内。跨年更新时还需同步时间轴与趋势包年份。

```sh
python3 scripts/build_field_evidence.py
python3 scripts/build_topic_evidence.py
node scripts/recompute_static_packs_2026.mjs
node scripts/build_seo_assets.mjs --data-only
npm test
npm run build
npx tsc -p tsconfig.worker.json --noEmit
```

检索通过题名摘要相关性、高引及近期通道取回有限候选，特殊交叉查询另查相关方向。部分查询补充 Crossref 题名记录。检索页可按需每次扩展 40 条主查询记录，遵守 [OpenAlex 基础分页上限](https://help.openalex.org/api/paging/)。完整查询结果最多缓存六小时，缺失通道不会写入完整结果缓存。书名补查按需使用 [Open Library](https://openlibrary.org/dev/docs/api/search)，单列展示。
