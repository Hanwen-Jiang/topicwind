# 学科矩阵与原始论文

[打开学科全景](https://topicwind.com/#section-atlas) · [计算机子学科](https://topicwind.com/?atlas=realm%3Acs-ai#section-atlas) · [人工智能下的主题](https://topicwind.com/?atlas=realm%3Acs-ai~subfield%3A1702#section-atlas) · [逐篇查看](https://topicwind.com/?atlas=realm%3Acs-ai~subfield%3A1702~topic%3AT10028&atlasRead=all#section-atlas)

## 浏览方法

在首页“精选速达”中打开“学科全景”。在全景搜索框输入“拓扑”“脑电”或主题编号，可以直接定位分类并打开对应论文。先选学科板块、一级学科、发表年份或文献类型，再点方块。嵌套的小矩形预览下一层规模。系统会跳过只有一个一级学科的中间层。计算机板块会直接展示人工智能、软件、人机交互等子学科。

- 顶部路径可以返回任意上层。切换下一层的划分方式会保留已选范围。可以按本层中文名、英文原名或 OpenAlex 编号筛选。
- 方块面积表示篇数，颜色表示当前指标在本层的相对位置。小分区合并为可点开的“其余”块。切到对比表能一次浏览本层所有分区。
- 研究主题的下一层直接列出 OpenAlex 记录。也可在中间层点击“逐篇查看论文”，或者点发文量、高引占比和每万篇撤稿对应的数字查看相应记录。
- 每个论文格对应一个独立的 OpenAlex Work ID。点击显示原题、作者、出版信息、引用情况及可用的来源链接。可切换列表、翻页并下载本页 CSV。论文格等大，颜色表示同组被引百分位。红色单列撤稿或撤回，缺分位的记录用灰色。引用不能判断真伪。
- 链接图标复制当前路径和统计指标。实时列表按选择的条件重新请求，索引更新可能改变顺序。

## 口径与核验

按 [OpenAlex 主主题分类](https://help.openalex.org/data/topics/) 把一篇论文分到唯一的主题、子学科和一级学科。TopicWind 把 26 个一级学科组合成 8 个板块。无主学科的记录不在统计范围内。文章、综述和会议论文分别计数。快照对齐上次核查的 2021–2025 年 34,305,030 篇，涉及 250 个子学科和 4,420 个有发文的主题。

2020 年用作第一个完整年度的同比基数。2026 年单独提供，标记为在途，禁用全年增速。高引和撤稿定义与[数据核查报告](SEARCH_AUDIT.md)一致。每一级按原始篇数求和后计算比例。

[分组统计接口](https://help.openalex.org/api/grouping/)每次最多返回 200 个分组。构建脚本先遍历主题分类，再将子学科拆成不超过 200 个主题的批次。每批分别按主主题、发表年和出版类型分组。脚本逐层核对合计，确认每个一级学科每年的发文量、高引数和撤稿数都和首页相同，再写入快照。

论文页使用 `/api/atlas/papers` 读取实时数据。每次传递已选分类编号、时间和文献类型，不使用标题关键词来近似分类。按需读取 12 篇，通过 [OpenAlex 游标](https://help.openalex.org/api/paging/) 翻页。只缓存正常响应。上游暂不可用时可重试，不用虚构记录填充。矩阵按标识符配有中文短名，供浏览使用。英文原名、主题标识符和论文题名保留来源记录。切换英文或在桌面上悬停可核对原名。

## 维护

运行 `python3 scripts/build_field_evidence.py` 更新基础快照，再用 `python3 scripts/build_atlas_tree.py` 生成矩阵数据。主题目录翻页需要项目的 `OPENALEX_API_KEY`。同日的中间文件只保存在忽略的缓存目录。分类更新后需复核 `src/data/topics.zh.json` 和 `src/data/subfields.zh.json` 与 OpenAlex 标识符的对应关系。更新后运行 `npm test`、`npm run build` 和 `npx tsc -p tsconfig.worker.json --noEmit`。
