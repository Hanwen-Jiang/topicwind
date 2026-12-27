# TopicWind · 知风 (`topicwind.com`)

面向全学科科研人员的**跨学科顶会顶刊与前沿学术趋势雷达**（Multi-Discipline Academic Research Trend Radar），基于 **OpenAlex**、**affectUI / 21st** 与 **Cloudflare Workers + Static Assets + KV** 零数据库全栈边缘架构构建。

> **Live Site**: https://topicwind.com  
> **Architecture Spec**: [docs/FIELD_PULSE_DESIGN.md](docs/FIELD_PULSE_DESIGN.md)

---

## 论文发现与学科全景

- [找论文](https://topicwind.com/?papers=高阶拓扑与后训练)支持中文概念组合、英文题名、DOI、OpenAlex ID 和 arXiv 编号。结果按主题相关性与引用证据综合排序。可筛选、补查版本、核对出版状态、继续扩展候选或下载 CSV。
- [学科全景](https://topicwind.com/#section-atlas)支持按学科、年份和文献类型逐层展开，查看对应的真实论文、引用和撤稿通知。点击“26 个一级学科”可下载明细。详见[矩阵说明](docs/ATLAS.md)。
- 看趋势保留原有刊会与方法筛选。专题页分别展示固定期质量指标和代表作样本。
- [检索对照、数据定义和复核步骤](docs/SEARCH_AUDIT.md)记录已知作品的检索测试、口径与局限。

## 核心特性

1. **双模态跨学科底座池（15 个可插拔池）**
   - **计算机顶级池**：`CCF-A 全集`、`AI 核心顶会 (含 ICLR)`、`视觉与图形`、`NLP 与 Web`、`系统/安全/数据库`
   - **跨学科旗舰顶刊池**：`CNS 综合顶刊` (*Nature/Science/Cell/PNAS/Nat Commun/Sci Adv/NSR*)、`医学与脑科学顶刊`、`物化材料能源顶刊`、`经管与社科顶刊`
   - **OpenAlex 全学科开放域**：计算机与工程、脑科学与心理、临床医学与生科、物理与数学、化材与能源环境、经管社科人文
2. **三槽位自由研究透镜**
   - `底座刊会池` × `英文布尔检索式 + OpenAlex 话题联想` × `12 类跨学科方法范式（可自定义）` + `arXiv 前哨剪刀差对比`
3. **去通胀指标与六维分析视图**
   - **全景漏斗与基期 100 趋势**：展示真实池内渗透率（Share %）而非虚高发文总数，严格区分完整自然年与当期在途年份
   - **子方向四象限风向盘**：基于 `log2(Share_recent / Share_prior)` 划分为爆发风口、早期萌芽、主流大盘与增速放缓
   - **arXiv vs 正刊前哨剪刀差（PSR）**：基于 `locations.source.id:S4306400194` 识别 6–12 个月领先信号
   - **方法渗透与 Benchmark 雷达**：自动从代表作摘要提取高频共现方法与评测基准
   - **投稿选会亲和度榜**：按题材浓度（Affinity %）与近 2 年变化幅度 $\Delta\text{pp}$ 排序
   - **白盒口径审计与 16:9 组会汇报卡**：公开 OpenAlex 过滤表达式、支持一键排除歧义词重算，并导出 PNG 汇报卡
4. **R11 专题深度扩展**
   - 内置原 `CCF-A × EEG 情绪识别 R11` 8-Tab 深度专题（按需懒加载）。

---

## 本地开发与 Cloudflare 部署

### 1. 使用仓库内的预聚合快照

```bash
npm ci
npm test
```

### 2. 本地全栈联调（React SPA + Edge Worker）

```bash
npm run build
npx wrangler dev --port 8788 --ip 127.0.0.1
```

### 3. 部署至 Cloudflare Workers

```bash
# 创建 KV 命名空间并填入 wrangler.jsonc
npx wrangler kv namespace create LENS_CACHE

# 配置可选的 OpenAlex 免费个人 Key（将每日实时聚合额度提升至 $1/天）
npx wrangler secret put OPENALEX_API_KEY

# 构建并一键部署
npm run build && CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" npx wrangler deploy
```

---

## 技术栈

- **Frontend**: React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + `affectUI` + Recharts + Hugeicons
- **Edge Compute & Cache**: Cloudflare Workers + Static Assets + Cache API (L1 24h) + Workers KV (L2 7d)
- **Data Pipeline**: Python + OpenAlex REST API (`group_by` aggregation & inverted abstract reconstruction)
