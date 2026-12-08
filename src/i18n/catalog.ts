import type {
  CuratedPackCardMeta,
  FunnelLayerSeries,
  GalleryCategoryKey,
  MethodOverlayPreset,
  QuadrantLabel,
  UniversalLensReport,
  VenuePoolMeta,
} from "../types/lens";
import type { Locale } from "./context";
import { CONVERGENCE_TAG_BY_ID, REALM_BY_ID } from "../shared/realmsPreprints";

export const POOL_EN_MAP: Record<
  string,
  { shortName: string; name: string; disciplineTag: string; description: string }
> = {
  // Depth 0 Root
  "field-all-global": {
    shortName: "Global · All OpenAlex Disciplines",
    name: "OpenAlex Global All-Disciplines Corpus (All 26 Top-Level Fields)",
    disciplineTag: "Global 26 Fields",
    description:
      "Full 250M+ DOI-indexed literature spanning all 26 OpenAlex disciplines (Fields 11–36) as the universal top-level denominator.",
  },

  // Depth 1 Cross-Disciplinary Flagship
  "cns-flagship": {
    shortName: "CNS & Multidisciplinary Flagships",
    name: "CNS & General Science Flagships (Nature / Science / Cell / PNAS / Nat Commun / Sci Adv / NSR)",
    disciplineTag: "Multidisciplinary 15",
    description:
      "15 premier cross-disciplinary general science journals including Nature, Science, Cell, PNAS, Nat Commun, Sci Adv, NSR, Sci Bull, and eLife.",
  },

  // Realm I: Math & Formal Systems
  "field-math-formal": {
    shortName: "I · Math & Formal Systems",
    name: "I · OpenAlex Corpus: Mathematics, Statistics & Decision Sciences (Fields 26, 18)",
    disciplineTag: "Math & Stats (F26,18)",
    description:
      "Mutually exclusive OpenAlex corpus covering Mathematics (26) and Decision Sciences (18) worldwide.",
  },
  "math-stats-flagship": {
    shortName: "Math, Stats & OR Flagships (All 50)",
    name: "Mathematics, Probability, Statistics & OR Flagship Catalog (50 Venues)",
    disciplineTag: "Math / Stats / OR",
    description:
      "Combined 50 premier venues uniting Pure Math (18), Probability & Statistics (16), and Computational/Applied Math & Logic (16).",
  },
  "math-pure-alg": {
    shortName: "Pure Math & Algebraic Geometry",
    name: "Pure Mathematics, Algebra & Geometry Flagships (Annals / Inventiones / JAMS / Acta / Duke)",
    disciplineTag: "Pure Math & Geometry",
    description:
      "Top four pure mathematics journals plus IHES, Duke Math J, CPAM, GAFA, JEMS, Advances in Math, and J Differential Geometry.",
  },
  "math-prob-stats": {
    shortName: "Probability & Mathematical Stats",
    name: "Probability Theory & Mathematical Statistics Flagships (Ann Stat / JASA / JRSS-B / Biometrika / Ann Prob)",
    disciplineTag: "Probability & Stats",
    description:
      "Top four statistics journals paired with Annals of Probability, PTRF, Bernoulli, Statistical Science, Biostatistics, and Bayesian Analysis.",
  },
  "math-opt-applied": {
    shortName: "Computational Math, OR & Logic",
    name: "Computational Math, Optimization & Formal Logic Flagships (SIAM / Math Program / FoCM / ARMA / JSL)",
    disciplineTag: "Applied Math & OR",
    description:
      "SIAM flagship journals, Mathematical Programming, Math of OR, FoCM, Numerische Math, ARMA, Comm Math Phys, and Symbolic Logic.",
  },

  // Realm II: Computing & Intelligence
  "field-cs-eng": {
    shortName: "II · Computing & Intelligence",
    name: "II · OpenAlex Corpus: Computer Science (Field 17)",
    disciplineTag: "Computer Science (F17)",
    description:
      "Dedicated OpenAlex Computer Science (17) baseline isolated cleanly from traditional engineering (22).",
  },
  "ccf-a": {
    shortName: "CS Flagships (CCF-A Full 95)",
    name: "CCF-A Full Catalog (2026 7th Ed. · 95 Venues / 100 Deduplicated IDs)",
    disciplineTag: "All CS Subfields",
    description:
      "95 CCF-A flagship conferences and journals across AI, Vision, NLP, Systems, Security, Databases, SE, HCI, and Theory.",
  },
  "ai-core": {
    shortName: "AI Core Venues",
    name: "Core AI Conferences & Journals (NeurIPS / ICLR / ICML / TPAMI / AAAI / IJCAI)",
    disciplineTag: "Artificial Intelligence",
    description:
      "Premier AI and machine learning venues including ICLR, NeurIPS, ICML, TPAMI, AAAI, and IJCAI.",
  },
  "cv-cg-mm": {
    shortName: "Vision, Graphics & Multimedia",
    name: "Vision, Graphics & Multimedia Top Venues (CVPR / ICCV / SIGGRAPH / TIP / TVCG)",
    disciplineTag: "Vision & Graphics",
    description:
      "Premier venues in computer vision, computer graphics, multimedia, and spatial computing.",
  },
  "nlp-ir-web": {
    shortName: "NLP, IR & Web Venues",
    name: "Language, IR & Web Top Venues (ACL / SIGIR / WWW / TKDE / TOIS)",
    disciplineTag: "NLP & Retrieval",
    description:
      "Flagship conferences and journals in natural language processing, information retrieval, and web science.",
  },
  "sys-sec-db": {
    shortName: "Systems, Net, Security & DB",
    name: "Systems, Networking, Security & DB Top Venues (SIGCOMM / CCS / SIGMOD / VLDB)",
    disciplineTag: "Systems & Security",
    description:
      "43 CCF-A core infrastructure venues spanning architecture, systems, networking, security, and databases.",
  },
  "cs-se-hci-theory": {
    shortName: "SE, Compilers, HCI & CS Theory",
    name: "SE, Programming Languages, OS, HCI & CS Theory Top Venues (PLDI / POPL / ICSE / SOSP / OSDI / CHI / STOC)",
    disciplineTag: "SE / HCI / Theory",
    description:
      "36 remaining CCF-A flagships covering software engineering, PL, OS flagships (SOSP/OSDI), HCI (CHI), and CS theory (STOC/FOCS).",
  },

  // Realm III: Physical, Chemical & Earth Sciences
  "field-phys-earth": {
    shortName: "III · Phys, Chem & Earth",
    name: "III · OpenAlex Corpus: Physics, Chemistry & Earth Sciences (Fields 31, 16, 19)",
    disciplineTag: "Phys / Chem / Earth",
    description:
      "Mutually exclusive basic natural sciences corpus combining Physics & Astronomy (31), Chemistry (16), and Earth & Planetary Sciences (19).",
  },
  "phys-earth-flagship": {
    shortName: "Phys, Chem & Earth Flagships (All 72)",
    name: "Physics, Chemistry & Earth Science Flagship Catalog (72 Venues)",
    disciplineTag: "Phys / Chem / Earth",
    description:
      "Unified 72-journal benchmark across Physics & Astro (25), Chemistry & Catalysis (24), and Earth & Climate Sciences (23).",
  },
  "phys-astro-flagship": {
    shortName: "Physics, Quantum & Astrophysics",
    name: "Physics, Condensed Matter, Quantum & Astronomy Flagships (PRL / RMP / Nat Phys / PRX / ApJ / A&A)",
    disciplineTag: "Physics & Astro",
    description:
      "25 flagship physics journals spanning PRL, Rev Mod Phys, Nat Phys, Nat Astron, PRX, Phys Rev A–E, ApJ, MNRAS, and Optica.",
  },
  "phys-mat-chem": {
    shortName: "Chemistry, Catalysis & Molecular",
    name: "Chemistry, Catalysis & Molecular Science Flagships (Nat Chem / JACS / Angew / Chem Rev / Chem / ACS Catal)",
    disciplineTag: "Chem & Catalysis",
    description:
      "24 premier international chemistry journals covering synthesis, catalysis, electrochemistry, analytical chemistry, and macromolecules.",
  },
  "earth-climate-flagship": {
    shortName: "Earth, Oceans & Climate Science",
    name: "Earth System, Climate & Planetary Flagships (Nat Geosci / Nat Clim Change / GRL / EPSL / GCA / JGR)",
    disciplineTag: "Earth & Climate",
    description:
      "23 leading geoscience and climate journals tracking climate tipping points, planetary geology, oceanography, and biogeochemistry.",
  },

  // Realm IV: Engineering, Materials & Energy Systems
  "field-eng-traditional": {
    shortName: "IV · Eng, Materials & Energy",
    name: "IV · OpenAlex Corpus: Engineering, Materials, Energy & ChemEng (Fields 22, 25, 21, 15)",
    disciplineTag: "Eng / Mat / Energy",
    description:
      "Mutually exclusive engineering & industrial corpus spanning Engineering (22), Materials (25), Energy (21), and Chemical Engineering (15).",
  },
  "eng-mat-energy-flagship": {
    shortName: "Eng, IC, Mat & Energy Flagships (All 68)",
    name: "Engineering, Semiconductors, Materials & Clean Energy Flagships (68 Venues)",
    disciplineTag: "Eng / Mat / Energy",
    description:
      "Combined 68 hardware engineering flagships spanning IC/Photonics (17), Robotics/Control/Aero (18), Materials (17), and Energy/ChemEng (16).",
  },
  "eng-mfg-ic-flagship": {
    shortName: "IC, Semiconductors & Photonics",
    name: "Semiconductors, Solid-State Circuits & Photonics Flagships (Nat Electron / Nat Photon / JSSC / TED)",
    disciplineTag: "IC & Photonics",
    description:
      "17 flagship electronics and photonics journals covering Nature Electronics, Nature Photonics, Light S&A, JSSC, TED, and Proc IEEE.",
  },
  "eng-robotics-control": {
    shortName: "Robotics, Control & Aerospace",
    name: "Robotics, Control, Fluids & Aerospace Flagships (Sci Robot / T-RO / IJRR / TAC / Automatica / AIAA)",
    disciplineTag: "Robotics & Aero",
    description:
      "18 leading robotics, control systems, fluid mechanics, aerospace, and precision additive manufacturing journals.",
  },
  "eng-materials-flagship": {
    shortName: "Advanced Materials & Nanotech",
    name: "Advanced Materials, Nanoscience & Metallurgy Flagships (Nat Mater / Adv Mater / ACS Nano / Acta Mater)",
    disciplineTag: "Materials & Nano",
    description:
      "17 premier materials venues spanning Nature Materials, Nature Nanotech, Adv Mater, ACS Nano, Nano Letters, Matter, and Acta Materialia.",
  },
  "eng-energy-civil": {
    shortName: "Clean Energy, ChemEng & Civil",
    name: "Clean Energy, Power Electronics, ChemEng & Civil Flagships (Nat Energy / Joule / EES / AIChE / Water Res)",
    disciplineTag: "Energy & ChemEng",
    description:
      "16 flagship energy & process engineering journals including Nature Energy, Joule, EES, IEEE TPEL/TPWS, AIChE J, and Water Research.",
  },

  // Realm V: Life Sciences, Agriculture & Ecology
  "field-agri-ecology": {
    shortName: "V · Life, Agri & Ecology",
    name: "V · OpenAlex Corpus: Life Sciences, Agriculture & Ecology (Fields 13, 11, 23, 24, 34)",
    disciplineTag: "Life / Agri / Eco",
    description:
      "Mutually exclusive non-clinical biological corpus spanning Mol Biol (13), Agriculture (11), Ecology/Env (23), Microbiology (24), and Vet (34).",
  },
  "life-agri-flagship": {
    shortName: "Life Sci, Agri & Eco Flagships (All 58)",
    name: "Life Sciences, Agriculture & Ecology Flagship Catalog (58 Venues)",
    disciplineTag: "Life / Agri / Eco",
    description:
      "Unified 58-journal life science benchmark uniting Mol/Cell/Genetics (22), Micro/Evo/Ecology (18), and Agri/Plant/Food (18).",
  },
  "life-mol-cell-gen": {
    shortName: "Mol Biology, Genetics & SynBio",
    name: "Molecular Biology, Genetics & Synthetic Bio Flagships (Nat Biotech / Nat Genet / Mol Cell / NAR / EMBO)",
    disciplineTag: "MolBio & Genetics",
    description:
      "22 flagship molecular and cellular biology journals including Nat Biotech, Nat Genet, Nat Methods, Mol Cell, Genome Res, and NAR.",
  },
  "life-micro-evo-eco": {
    shortName: "Microbiology, Evolution & Ecology",
    name: "Microbiology, Evolution & Macroecology Flagships (Nat Microbiol / Nat Ecol Evol / ISME / GCB / TREE)",
    disciplineTag: "Micro & Ecology",
    description:
      "18 leading microbiology, evolutionary biology, and macroecology journals including Nat Microbiol, Nat Ecol Evol, ISME J, and MBE.",
  },
  "agri-eco-flagship": {
    shortName: "Agriculture, Plant, Food & Soil",
    name: "Agriculture, Plant Sciences, Food & Environmental Tech Flagships (Nat Plants / Nat Food / Plant Cell / ES&T)",
    disciplineTag: "Agri & Food Sci",
    description:
      "18 premier crop science, plant physiology, food systems, soil microbiology, and environmental engineering journals.",
  },

  // Realm VI: Medicine, Clinical Health & Neuroscience
  "field-med-life": {
    shortName: "VI · Medicine & Brain",
    name: "VI · OpenAlex Corpus: Medicine, Pharma & Brain Sciences (Fields 27, 30, 28, 32, 29, 35, 36)",
    disciplineTag: "Med / Pharma / Brain",
    description:
      "Mutually exclusive clinical & brain sciences corpus spanning Medicine (27), Pharma (30), Neuro (28), Psychology (32), Nursing/Health (29,35,36).",
  },
  "biomed-neuro": {
    shortName: "Med, Pharma & Brain Flagships (All 68)",
    name: "Clinical Medicine, Pharma, Neuroscience & Psychology Flagships (68 Venues)",
    disciplineTag: "Med / Neuro / Psych",
    description:
      "Combined 68 biomedical flagships uniting Clinical Med (20), Immuno/Pharma/Public Health (16), Neuroscience (16), and Psych (16).",
  },
  "med-clinical-general": {
    shortName: "Clinical Med, Oncology & Cardio",
    name: "General Clinical, Oncology & Cardiology Flagships (NEJM / Lancet / JAMA / BMJ / Nat Med / JCO / Circulation)",
    disciplineTag: "Clinical & Oncology",
    description:
      "20 top clinical medical journals including NEJM, The Lancet, JAMA, BMJ, Nat Med, Cancer Cell, JCO, Circulation, and STM.",
  },
  "med-immuno-pharma-pub": {
    shortName: "Immunology, Pharma & PubHealth",
    name: "Immunology, Drug Discovery & Public Health Flagships (Nat Immunol / Immunity / NRDD / Lancet Public Health)",
    disciplineTag: "Immuno & Pharma",
    description:
      "16 flagship immunology, drug delivery, translational pharmacology, and global epidemiology journals.",
  },
  "med-neuro-flagship": {
    shortName: "Neuroscience, Brain & Psychiatry",
    name: "Neuroscience, Neuroimaging & Psychiatry Flagships (Nat Neurosci / Neuron / Brain / NeuroImage / IEEE TMI)",
    disciplineTag: "Neuro & Imaging",
    description:
      "16 top basic and clinical neuroscience journals spanning Nat Neurosci, Neuron, Brain, Biol Psychiatry, NeuroImage, and IEEE TMI.",
  },
  "med-psych-cognitive": {
    shortName: "Psychology & Cognitive Science",
    name: "Psychology, Cognitive & Behavioral Science Flagships (Nat Hum Behav / Psychol Rev / TiCS / Psychol Sci / BBS)",
    disciplineTag: "Psych & CogSci",
    description:
      "16 premier psychology and cognitive science journals including Nat Hum Behav, Psychol Review, Psychol Bulletin, TiCS, and Cognition.",
  },

  // Realm VII: Economics, Management, Law & Social Sciences
  "field-econ-soc-hum": {
    shortName: "VII · Econ, Law & Social",
    name: "VII · OpenAlex Corpus: Economics, Management, Law & Social Sciences (Fields 20, 14, 33)",
    disciplineTag: "Econ / Law / Social",
    description:
      "Mutually exclusive social & economic corpus covering Economics (20), Business/Mgmt (14), and Law/Politics/Sociology (33), excluding Humanities (12).",
  },
  "econ-law-soc-flagship": {
    shortName: "Econ, Mgmt, Law & Soc Flagships (All 66)",
    name: "Economics, Business (UTD24), Law & Social Sciences Flagships (66 Venues)",
    disciplineTag: "Econ / Mgmt / Law / Soc",
    description:
      "Combined 66 social science flagships uniting Econ & Finance (18), UTD24 Business/OR/IS (18), Law & Politics (16), and Soc/Comm/Edu (14).",
  },
  "econ-mgmt-soc": {
    shortName: "Economics & Finance (Top5 + Fin3)",
    name: "Economics, Econometrics & Finance Flagships (AER / Econometrica / QJE / JPE / REStud / JF / JFE / RFS)",
    disciplineTag: "Econ & Finance",
    description:
      "18 premier economics and finance journals including Top 5 Econ, Top 3 Finance, AEJ Applied/Policy, J Econometrics, and REStat.",
  },
  "mgmt-mkt-is-flagship": {
    shortName: "Management, OR, IS & Acct (UTD24)",
    name: "Management, Operations, Information Systems & Accounting Flagships (Mgmt Sci / OR / AMJ / MISQ / TAR)",
    disciplineTag: "Mgmt & IS (UTD24)",
    description:
      "18 core UTD24 business & OR journals including Management Science, Operations Research, AMJ, AMR, ASQ, SMJ, MISQ, ISR, and TAR.",
  },
  "law-policy-flagship": {
    shortName: "Law Reviews, Politics & Policy",
    name: "Law Reviews, Political Science & Public Governance Flagships (HLR / YLJ / SLR / APSR / AJPS / PAR / Res Policy)",
    disciplineTag: "Law & Policy",
    description:
      "16 flagship legal, political science, public administration, and innovation policy journals across US Law Reviews and APSR/AJPS.",
  },
  "soc-comm-edu-flagship": {
    shortName: "Sociology, Comm & Education",
    name: "Sociology, Demography, Communication & Education Flagships (ASR / AJS / Demography / JOC / RER / AERJ)",
    disciplineTag: "Soc, Comm & Edu",
    description:
      "14 quantitative sociology, demography, communication science, and educational research flagship journals.",
  },

  // Realm VIII: Humanities, History, Philosophy & Arts
  "field-humanities-arts": {
    shortName: "VIII · Humanities & Arts",
    name: "VIII · OpenAlex Corpus: Arts, Humanities, History & Philosophy (Field 12)",
    disciplineTag: "Humanities (F12)",
    description:
      "Dedicated OpenAlex Arts & Humanities (12) corpus calibrated for long citation half-life (13.5y) across historical & textual scholarship.",
  },
  "humanities-arts-flagship": {
    shortName: "Humanities & Arts Flagships (All 54)",
    name: "Philosophy, History, Literature, Linguistics & Arts Flagships (54 Venues)",
    disciplineTag: "Phil / Hist / Lit / Arts",
    description:
      "Combined 54 AHCI flagships across Philosophy (14), History & Archaeology (14), Literature & Linguistics (14), and Arts & DH (12).",
  },
  "hum-phil-ethics": {
    shortName: "Philosophy, Logic & Ethics",
    name: "Philosophy, Logic, Ethics & Philosophy of Science Flagships (Philos Rev / Mind / Noûs / Ethics / BJPS)",
    disciplineTag: "Philosophy & Ethics",
    description:
      "14 premier philosophy journals covering analytic philosophy, ethics, political philosophy, and philosophy of science.",
  },
  "hum-hist-arch": {
    shortName: "History, Archaeology & SciHist",
    name: "Historiography, Archaeology & History of Science Flagships (AHR / Past & Present / Antiquity / JAS / Isis)",
    disciplineTag: "History & Arch",
    description:
      "14 premier global history, environmental history, archaeology, archaeometry, and history of science journals.",
  },
  "hum-lit-ling": {
    shortName: "Literature & Linguistics",
    name: "Comparative Literature, Literary Theory & Linguistics Flagships (PMLA / Critical Inquiry / Language / LI)",
    disciplineTag: "Lit & Linguistics",
    description:
      "14 premier literary criticism and theoretical/applied linguistics journals including PMLA, Critical Inquiry, NLH, and Language.",
  },
  "hum-art-design-dh": {
    shortName: "Digital Humanities, Art & Design",
    name: "Digital Humanities, Art History, Architecture & Design Flagships (DSH / Art Bulletin / October / Design Studies)",
    disciplineTag: "DH, Art & Design",
    description:
      "12 core venues spanning digital humanities, art history, architectural history, design research, aesthetics, and musicology.",
  },

  // 4 Legacy Hidden Overlapping Field Aliases (for backward compatibility with bookmarks/packs)
  "field-neuro-psych": {
    shortName: "Legacy · Neuro & Psych",
    name: "OpenAlex Legacy Domain · Neuroscience & Psychology",
    disciplineTag: "Neuro & Psych",
    description:
      "Legacy OpenAlex Neuroscience (28) and Psychology (32) baseline preserved for static packs; unified under VI Global Medicine & Brain in the main tree.",
  },
  "field-phys-math": {
    shortName: "Legacy · Phys & Math",
    name: "OpenAlex Legacy Domain · Physics & Astronomy",
    disciplineTag: "Physics & Math",
    description:
      "Legacy Physics & Mathematical Physics baseline preserved for static packs; partitioned into I Math & III Phys/Chem/Earth in the main tree.",
  },
  "field-earth-climate": {
    shortName: "Legacy · Earth & Climate",
    name: "OpenAlex Legacy Domain · Earth & Planetary Sciences",
    disciplineTag: "Earth & Planetary",
    description:
      "Legacy Earth & Planetary Sciences (19) baseline preserved for static packs; unified under III Global Phys, Chem & Earth in the main tree.",
  },
  "field-chem-mat-energy": {
    shortName: "Legacy · Chem/Mat/Energy",
    name: "OpenAlex Legacy Domain · Chemistry, Materials & Energy",
    disciplineTag: "Chem / Mat / Energy",
    description:
      "Legacy Chemistry/Materials/Energy baseline preserved for static packs; cleanly partitioned across III & IV in the main tree.",
  },
};

export const PACK_EN_MAP: Record<
  string,
  { title: string; shortPill: string; subtitle: string; highlightTag: string }
> = {
  "llm-reasoning-rl": {
    title: "Test-Time Compute, CoT & Reasoning RL",
    shortPill: "LLM Reasoning · RL",
    subtitle:
      "o1/o3-style inference-time scaling, process reward verification, and DeepSeek-R1/GRPO self-play trajectories.",
    highlightTag: "2024–2026* Core Surge",
  },
  "ai-agents": {
    title: "Autonomous AI Agents & Tool-Use Orchestration",
    shortPill: "AI Agents",
    subtitle:
      "Multi-agent planning, OSWorld / SWE-bench execution loops, memory architectures, and verifiable computer use.",
    highlightTag: "Fast-Growing Paradigm",
  },
  "embodied-vla": {
    title: "Embodied Intelligence & Vision-Language-Action (VLA)",
    shortPill: "Embodied VLA",
    subtitle:
      "Robot foundation policies, humanoid whole-body locomotion, tactile dexterous manipulation, and sim-to-real transfer.",
    highlightTag: "Physical AI Breakout",
  },
  "3d-gaussian-video": {
    title: "3D Gaussian Splatting & World Video Generation",
    shortPill: "3DGS & Video",
    subtitle:
      "Real-time 4D dynamic reconstruction, diffusion video transformers, and physically consistent world simulation.",
    highlightTag: "Visual Generation Wave",
  },
  "llm-serving-sys": {
    title: "LLM Serving Systems, KV Cache & Speculative Decoding",
    shortPill: "LLM Serving Systems",
    subtitle:
      "PagedAttention, FlashAttention-3, PD disaggregation, FP8/INT4 quantization kernels, and sparse Mixture-of-Experts serving.",
    highlightTag: "Infra Throughput Boom",
  },
  "llm-security-safety": {
    title: "Model Security, Jailbreak Defense & Red-Teaming",
    shortPill: "LLM Security & Safety",
    subtitle:
      "Prompt injection hardening, mechanistic interpretability alignment, unlearning, and cryptographic AI watermarking.",
    highlightTag: "Trust & Alignment Focus",
  },
  "rag-graph-data": {
    title: "GraphRAG, Long-Context Retrieval & Agent Memory",
    shortPill: "GraphRAG & Memory",
    subtitle:
      "Hybrid vector-knowledge graph indexing, agentic retrieval routing, and structured enterprise memory compression.",
    highlightTag: "Knowledge Systems Shift",
  },
  "bci-neural-decoding": {
    title: "High-Bandwidth BCIs & Neural Speech Decoding",
    shortPill: "BCI & Neural Decoding",
    subtitle:
      "Intracortical spike sorting, high-density microelectrode arrays, and real-time phoneme/handwriting brain decoding.",
    highlightTag: "Neuro-Tech Frontier",
  },
  "spatial-single-cell": {
    title: "Spatial Transcriptomics & Single-Cell Foundation Atlas",
    shortPill: "Spatial Single-Cell",
    subtitle:
      "Subcellular spatial proteomics, perturbation virtual cells, and multi-omic lineage tracing across tissues.",
    highlightTag: "Bio-Omics Standard",
  },
  "med-foundation-imaging": {
    title: "Clinical Multimodal Foundation Models & Radiology AI",
    shortPill: "Medical Foundation AI",
    subtitle:
      "Whole-slide digital pathology transformers, EHR predictive agents, and prospective randomized clinical decision trials.",
    highlightTag: "Clinical Translation",
  },
  "ai4science-protein": {
    title: "De Novo Protein Design & Structure Prediction",
    shortPill: "AI Protein Design",
    subtitle:
      "AlphaFold-3, RFdiffusion binders, inverse folding language models, and programmable enzyme catalysis.",
    highlightTag: "Nobel-Era Catalyst",
  },
  "perovskite-solid-battery": {
    title: "Perovskite-Silicon Tandems & Solid-State Batteries",
    shortPill: "Perovskite & Batteries",
    subtitle:
      "Sulfide/oxide solid electrolytes, dendrite-free lithium anodes, and ultra-stable >33% tandem photovoltaics.",
    highlightTag: "Clean Energy Acceleration",
  },
  "quantum-error-computing": {
    title: "Fault-Tolerant Quantum Error Correction & Logical Qubits",
    shortPill: "Quantum Error Correction",
    subtitle:
      "qLDPC surface codes, neutral-atom reconfigurable arrays, superconducting logical memory below threshold.",
    highlightTag: "Hardware Fault-Tolerance",
  },
  "genai-econ-labor": {
    title: "Generative AI Impact on Labor Economics & Productivity",
    shortPill: "GenAI Economics",
    subtitle:
      "Empirical productivity, employment & firm dynamics in AER, QJE, Management Science, MISQ & NHB.",
    highlightTag: "Econ Flagship Debate",
  },
  "misinfo-social-behavior": {
    title: "Platform Misinformation & Algorithmic Polarization",
    shortPill: "Misinfo & Polarization",
    subtitle:
      "Opinion dynamics, synthetic media governance & affective polarization across global Social Sciences.",
    highlightTag: "Computational Social Sci",
  },
  "e2e-autonomous-driving": {
    title: "End-to-End Autonomous Driving & BEV Planning",
    shortPill: "E2E Driving · BEV",
    subtitle:
      "Vision-based end-to-end driving policies, Occupancy Networks & trajectory planning across CS & Eng.",
    highlightTag: "Robotics & Autonomy",
  },
  "crispr-gene-editing": {
    title: "CRISPR & Prime Editing Gene Therapies",
    shortPill: "CRISPR · Gene Editing",
    subtitle:
      "In-vivo base editing, prime editing & CRISPR delivery breakthroughs across Nature, Science & Cell.",
    highlightTag: "CNS Life Sciences",
  },
  "glp1-clinical-trials": {
    title: "GLP-1 Agonists & Cardiometabolic Phase-3 Trials",
    shortPill: "GLP-1 Trials",
    subtitle:
      "Semaglutide, tirzepatide & multi-system clinical outcomes across NEJM, Lancet & JAMA.",
    highlightTag: "Premier Clinical Trials",
  },
  "math-formal-verification": {
    title: "Lean 4 Formal Verification & Automated Theorem Proving",
    shortPill: "Lean 4 Proofs",
    subtitle:
      "Interactive proof assistants, IMO-level neuro-symbolic provers, and formalization of modern algebraic geometry.",
    highlightTag: "Half-Life 11.0y · 1.85×",
  },
  "math-optimal-transport": {
    title: "Stochastic Optimal Transport & Wasserstein Statistics",
    shortPill: "Optimal Transport",
    subtitle:
      "Schrödinger bridges, flow-matching theory, high-dimensional minimax rates, and geometric measure transport.",
    highlightTag: "Theory Bedrock",
  },
  "phys-altermagnetism": {
    title: "Altermagnetism, Moiré Flat Bands & Topological Matter",
    shortPill: "Altermagnetism",
    subtitle:
      "Zero-net-magnetization spin splitting, twisted bilayer heterostructures, and unconventional fractional Chern states.",
    highlightTag: "Condensed Matter Breakout",
  },
  "earth-climate-tipping": {
    title: "Earth Climate Tipping Points & Direct Air Carbon Capture",
    shortPill: "Climate & Carbon",
    subtitle:
      "AMOC stability early warning, extreme compound heatwaves, ice-sheet feedbacks, and gigaton-scale carbon removal.",
    highlightTag: "Planetary Risk Watch",
  },
  "eng-chiplet-3dic": {
    title: "Chiplet Heterogeneous Integration & CFET Semiconductors",
    shortPill: "Chiplet & CFET",
    subtitle:
      "UCIe die-to-die interconnects, hybrid Cu-Cu bonding, backside power delivery, and monolithic nanosheet CFETs.",
    highlightTag: "Post-Moore Packaging",
  },
  "life-gene-editing": {
    title: "CRISPR Prime Editing, Bridge RNA & Epigenome Engineering",
    shortPill: "Prime & Epigenome Editing",
    subtitle:
      "Programmable recombinases, scarless kilobase gene insertion, and in-vivo lipid nanoparticle CRISPR delivery.",
    highlightTag: "Programmable Genetics",
  },
  "agri-crop-resilience": {
    title: "Climate-Resilient Crop Breeding & Soil Microbiomes",
    shortPill: "Crop Resilience",
    subtitle:
      "Pangenome gene editing for drought/heat tolerance, nitrogen-fixing symbiosis, and regenerative agroecosystems.",
    highlightTag: "Food Security Pillar",
  },
  "med-cell-therapy": {
    title: "CAR-T Therapies, Antibody-Drug Conjugates & Cancer Vaccines",
    shortPill: "CAR-T & ADC",
    subtitle:
      "In-vivo CAR engineering for autoimmune & solid tumors, next-gen linker ADCs, and personalized neoantigen mRNA.",
    highlightTag: "Biomedical Breakthrough",
  },
  "law-ai-governance": {
    title: "AI Regulation, Algorithmic Liability & Platform Antitrust",
    shortPill: "AI Governance Law",
    subtitle:
      "EU AI Act / compute thresholds, copyright fair-use litigation, open-weights liability, and competition law.",
    highlightTag: "Half-Life 8.8y · 1.66×",
  },
  "econ-causal-policy": {
    title: "Modern Difference-in-Differences & Machine Learning Causal Inference",
    shortPill: "Modern DiD & Causal",
    subtitle:
      "Staggered adoption estimators, synthetic DiD, double/debiased ML policy evaluation, and structural econometrics.",
    highlightTag: "Econometric Standard",
  },
  "hum-digital-heritage": {
    title: "Digital Humanities, Distant Reading & Cultural Heritage",
    shortPill: "Digital Humanities",
    subtitle:
      "Multi-century literary stylometry, multimodal archival OCR recovery, and computational cultural evolution.",
    highlightTag: "Half-Life 13.5y · 2.05×",
  },
  "hum-archaeogenetics": {
    title: "Archaeogenetics, Ancient DNA & Global Environmental History",
    shortPill: "Archaeogenetics",
    subtitle:
      "Palaeogenomic migration reconstructions paired with historical climate archives and ancient trade networks.",
    highlightTag: "Cross-Realm Convergence",
  },
  "hum-tech-philosophy": {
    title: "Philosophy of AI, Machine Epistemology & Generative Aesthetics",
    shortPill: "Philosophy of AI",
    subtitle:
      "Synthetic intentionality, normative agency in socio-technical systems, and computational theories of art.",
    highlightTag: "Normative & Critical Turn",
  },
};

export const DOMAIN_SHORT_EN_MAP: Record<string, string> = {
  体系结构与系统: "Systems & Arch",
  计算机网络: "Networking",
  网络与安全: "Security",
  软件与语言: "SE & PL",
  数据库与挖掘: "DB & Data Mining",
  计算机理论: "CS Theory",
  图形与多媒体: "Graphics & MM",
  人工智能: "AI",
  人机交互与普适: "HCI & UbiComp",
  交叉与综合: "Interdisciplinary",
  综合顶刊: "Multidisciplinary",
  生命综合: "Life Sciences",
  临床医学: "Clinical Medicine",
  神经科学: "Neuroscience",
  生物技术: "Biotechnology",
  医学影像: "Medical Imaging",
  物理科学: "Physics",
  材料科学: "Materials Sci",
  化学科学: "Chemistry",
  能源材料: "Energy Materials",
  催化化学: "Catalysis",
  经济学: "Economics",
  金融经济: "Finance",
  管理科学: "Management",
  信息管理: "Info Systems",
  行为科学: "Behavioral Sci",
  心理学: "Psychology",
  社会学: "Sociology",
  // New 8-Realm Chinese discipline tags
  "数学/统计/形式化": "Math & Stats",
  "地学/气候/行星": "Earth & Climate",
  "半导体/航空/制造": "Semi / Aero / Mfg",
  "农林/植物/生态": "Agri & Ecology",
  "法学/政管/政策": "Law & Policy",
  "哲学/历史/数字人文": "Humanities & DH",
  math_formal: "Math & Formal",
  cs_ai: "CS & AI",
  phys_earth: "Phys/Chem/Earth",
  eng_mat_energy: "Eng & Energy",
  life_agri: "Life & Agri",
  med_neuro: "Med & Neuro",
  econ_law_soc: "Econ/Law/Soc",
  humanities_arts: "Humanities & Arts",
};

export const EXCLUSION_REASON_EN_MAP: Record<string, string> = {
  "power grid":
    "Exclude electrical transformer / power grid papers across engineering venues",
  seizure:
    "Optional exclusion when focusing on affective/general EEG rather than clinical epilepsy",
  "chemical agent":
    "Exclude chemistry & biomedical reagent papers unrelated to autonomous agents",
  survey:
    "Optional exclusion to isolate original empirical & methodological papers",
};

export const POOL_GROUP_I18N: Record<
  VenuePoolMeta["group"],
  { zh: string; en: string; badgeZh: string; badgeEn: string }
> = {
  cs_venues: {
    zh: "计算机顶会与权威期刊",
    en: "CS Flagship Conferences & Journals",
    badgeZh: "CS / AI / Sys",
    badgeEn: "CS / AI / Sys",
  },
  cross_flagship: {
    zh: "八大总域旗舰顶刊与顶会",
    en: "Flagship Venues Across 8 Realms",
    badgeZh: "Math · CS · Phys · Med · Law · Hum",
    badgeEn: "Math · CS · Phys · Med · Law · Hum",
  },
  global_fields: {
    zh: "OpenAlex 开放全学科域",
    en: "OpenAlex Global Field Corpora",
    badgeZh: "全库域对比",
    badgeEn: "All-Field Baseline",
  },
};

export const CATEGORY_I18N: Record<
  GalleryCategoryKey,
  { zh: string; en: string }
> = {
  all: { zh: "全人类科学总览", en: "All Realms" },
  "math-systems": { zh: "I · 数学与形式", en: "I · Math & Formal" },
  "cs-ai": { zh: "II · 计算机与智能", en: "II · Computing & AI" },
  "phys-earth": { zh: "III · 物理化学地球", en: "III · Phys/Chem/Earth" },
  "eng-mat-energy": { zh: "IV · 工程材料能源", en: "IV · Eng & Energy" },
  "life-agri": { zh: "V · 生命农林生态", en: "V · Life & Agri" },
  "med-neuro": { zh: "VI · 医药与神经", en: "VI · Med & Neuro" },
  "econ-soc-law": { zh: "VII · 经济法政社管", en: "VII · Econ/Law/Soc" },
  "humanities-arts": { zh: "VIII · 文史哲艺术", en: "VIII · Humanities & Arts" },
  convergence: { zh: "IX · 跨界收敛矩阵", en: "IX · Convergence" },
  cs_ai: { zh: "计算机与 AI", en: "CS & AI" },
  bio_med_neuro: { zh: "生命与脑科学", en: "Bio, Med & Neuro" },
  nat_phys_mat_chem: { zh: "物理化学材料", en: "Phys, Chem & Mat" },
  econ_soc: { zh: "经管与社科", en: "Econ & Social" },
};

export const QUADRANT_I18N: Record<
  QuadrantLabel,
  { zh: string; zhShort: string; en: string; enShort: string }
> = {
  breakout: {
    zh: "爆发风口",
    zhShort: "爆发",
    en: "Breakout",
    enShort: "Breakout",
  },
  emerging: {
    zh: "早期萌芽",
    zhShort: "萌芽",
    en: "Emerging",
    enShort: "Emerging",
  },
  mainstream: {
    zh: "主流大盘",
    zhShort: "主流",
    en: "Mainstream",
    enShort: "Core",
  },
  cooling: {
    zh: "增速放缓",
    zhShort: "放缓",
    en: "Cooling",
    enShort: "Cooling",
  },
};

export const METHOD_GROUP_I18N: Record<
  MethodOverlayPreset["group"],
  { zh: string; en: string }
> = {
  ai_computing: { zh: "AI 与计算范式", en: "AI & Computing Paradigms" },
  science_methods: {
    zh: "跨学科研究方法",
    en: "Cross-Disciplinary Methods",
  },
};

const POOL_ZH_SHORT_OVERRIDE: Record<string, string> = {};

function stripLegacyFieldPrefix(poolId: string, label: string): string {
  if (poolId === "field-all-global") return label;
  return label.replace(/^全库[·：:]\s*/, "");
}

export function localizePool(pool: VenuePoolMeta, lang: Locale): VenuePoolMeta {
  if (lang === "zh") {
    const cleaned = stripLegacyFieldPrefix(
      pool.id,
      POOL_ZH_SHORT_OVERRIDE[pool.id] || pool.shortName
    );
    return cleaned !== pool.shortName ? { ...pool, shortName: cleaned } : pool;
  }
  const tr = POOL_EN_MAP[pool.id];
  if (!tr) return pool;
  return {
    ...pool,
    shortName: tr.shortName,
    name: tr.name,
    disciplineTag: tr.disciplineTag,
    description: tr.description,
  };
}

export function localizePoolShortName(
  poolId: string,
  fallback: string,
  lang: Locale
): string {
  if (lang === "zh") {
    return stripLegacyFieldPrefix(
      poolId,
      POOL_ZH_SHORT_OVERRIDE[poolId] || fallback
    );
  }
  return POOL_EN_MAP[poolId]?.shortName || fallback;
}

export function localizeCard(
  card: CuratedPackCardMeta,
  lang: Locale
): CuratedPackCardMeta {
  if (lang === "zh") {
    const cleanedPoolShort = stripLegacyFieldPrefix(
      card.poolId,
      card.poolShortName
    );
    return cleanedPoolShort !== card.poolShortName
      ? { ...card, poolShortName: cleanedPoolShort }
      : card;
  }
  const tr = PACK_EN_MAP[card.packId];
  const realm =
    card.realmId && card.realmId in REALM_BY_ID
      ? REALM_BY_ID[card.realmId]
      : undefined;
  const fallbackCat =
    card.category === ("bio_med" as unknown)
      ? CATEGORY_I18N.bio_med_neuro.en
      : card.categoryLabel;
  return {
    ...card,
    categoryLabel: realm
      ? `${realm.roman} · ${realm.shortEn}`
      : CATEGORY_I18N[card.category]?.en || fallbackCat,
    poolShortName: localizePoolShortName(card.poolId, card.poolShortName, lang),
    title: tr?.title || card.title,
    subtitle: tr?.subtitle || card.subtitle,
    highlightTag: tr?.highlightTag || card.highlightTag,
  };
}

export function localizeReportTopicTitle(
  report: UniversalLensReport,
  lang: Locale
): string {
  if (lang === "zh") return report.query.topicLabel || report.query.topicQuery;
  const packId = report.query.packId;
  if (packId && PACK_EN_MAP[packId]) {
    return PACK_EN_MAP[packId].title;
  }
  return report.query.topicLabel || report.query.topicQuery;
}

export function localizeFunnelLayerLabel(
  layer: FunnelLayerSeries,
  report: UniversalLensReport,
  lang: Locale
): string {
  if (lang === "zh") return layer.label;
  if (layer.layerIndex === 0 || layer.id === "pool") {
    return localizePoolShortName(report.poolMeta.id, layer.label, lang);
  }
  if (layer.layerIndex === 1 || layer.id === "topic") {
    return localizeReportTopicTitle(report, lang);
  }
  if (layer.id.startsWith("overlay-")) {
    return layer.label.replace(/^交叉\s*·\s*/, "Overlay · ");
  }
  return layer.label;
}

export function localizeDomainShort(raw: string, lang: Locale): string {
  if (lang === "zh") return raw;
  return DOMAIN_SHORT_EN_MAP[raw] || raw;
}

export function localizeExclusionReason(
  term: string,
  rawReason: string,
  lang: Locale
): string {
  if (lang === "zh") return rawReason;
  return EXCLUSION_REASON_EN_MAP[term.toLowerCase()] || rawReason;
}

export function localizeConvergenceTag(
  tagId: keyof typeof CONVERGENCE_TAG_BY_ID,
  lang: Locale
): string {
  const spec = CONVERGENCE_TAG_BY_ID[tagId];
  if (!spec) return tagId;
  return lang === "en" ? spec.labelEn : spec.labelZh;
}
