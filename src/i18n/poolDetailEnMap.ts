import { registerPoolDetailEnMap, type PoolDetailEnEntry } from "./catalog";

export const POOL_DETAIL_EN_MAP: Record<string, PoolDetailEnEntry> = {
  "field-all-global": {
    name: "OpenAlex Global All-Disciplines Corpus (All 26 Top-Level Fields)",
    disciplineTag: "Global 26 Fields",
    description:
      "Full 250M+ DOI-indexed literature spanning all 26 OpenAlex disciplines (Fields 11–36) as the universal top-level denominator.",
  },
  "cns-flagship": {
    name: "CNS & General Science Flagships (Nature / Science / Cell / PNAS / Nat Commun / Sci Adv / NSR)",
    disciplineTag: "Multidisciplinary 15",
    description:
      "15 premier cross-disciplinary general science journals including Nature, Science, Cell, PNAS, Nat Commun, Sci Adv, NSR, Sci Bull, and eLife.",
  },
  "field-math-formal": {
    name: "I · OpenAlex Corpus: Mathematics, Statistics & Decision Sciences (Fields 26, 18)",
    disciplineTag: "Math & Stats (F26,18)",
    description:
      "Mutually exclusive OpenAlex corpus covering Mathematics (26) and Decision Sciences (18) worldwide.",
  },
  "math-stats-flagship": {
    name: "Mathematics, Probability, Statistics & OR Flagship Catalog (50 Venues)",
    disciplineTag: "Math / Stats / OR",
    description:
      "Combined 50 premier venues uniting Pure Math (18), Probability & Statistics (16), and Computational/Applied Math & Logic (16).",
  },
  "math-pure-alg": {
    name: "Pure Mathematics, Algebra & Geometry Flagships (Annals / Inventiones / JAMS / Acta / Duke)",
    disciplineTag: "Pure Math & Geometry",
    description:
      "Top four pure mathematics journals plus IHES, Duke Math J, CPAM, GAFA, JEMS, Advances in Math, and J Differential Geometry.",
  },
  "math-prob-stats": {
    name: "Probability Theory & Mathematical Statistics Flagships (Ann Stat / JASA / JRSS-B / Biometrika / Ann Prob)",
    disciplineTag: "Probability & Stats",
    description:
      "Top four statistics journals paired with Annals of Probability, PTRF, Bernoulli, Statistical Science, Biostatistics, and Bayesian Analysis.",
  },
  "math-opt-applied": {
    name: "Computational Math, Optimization & Formal Logic Flagships (SIAM / Math Program / FoCM / ARMA / JSL)",
    disciplineTag: "Applied Math & OR",
    description:
      "SIAM flagship journals, Mathematical Programming, Math of OR, FoCM, Numerische Math, ARMA, Comm Math Phys, and Symbolic Logic.",
  },
  "field-cs-eng": {
    name: "II · OpenAlex Corpus: Computer Science (Field 17)",
    disciplineTag: "Computer Science (F17)",
    description:
      "Dedicated OpenAlex Computer Science (17) baseline isolated cleanly from traditional engineering (22).",
  },
  "ccf-a": {
    name: "CCF-A Full Catalog (2026 7th Ed. · 95 Venues / 100 Deduplicated IDs)",
    disciplineTag: "All CS Subfields",
    description:
      "95 CCF-A flagship conferences and journals across AI, Vision, NLP, Systems, Security, Databases, SE, HCI, and Theory.",
  },
  "ai-core": {
    name: "Core AI Conferences & Journals (NeurIPS / ICLR / ICML / TPAMI / AAAI / IJCAI)",
    disciplineTag: "Artificial Intelligence",
    description:
      "Premier AI and machine learning venues including ICLR, NeurIPS, ICML, TPAMI, AAAI, and IJCAI.",
  },
  "cv-cg-mm": {
    name: "Vision, Graphics & Multimedia Top Venues (CVPR / ICCV / SIGGRAPH / TIP / TVCG)",
    disciplineTag: "Vision & Graphics",
    description:
      "Premier venues in computer vision, computer graphics, multimedia, and spatial computing.",
  },
  "nlp-ir-web": {
    name: "Language, IR & Web Top Venues (ACL / SIGIR / WWW / TKDE / TOIS)",
    disciplineTag: "NLP & Retrieval",
    description:
      "Flagship conferences and journals in natural language processing, information retrieval, and web science.",
  },
  "sys-sec-db": {
    name: "Systems, Networking, Security & DB Top Venues (SIGCOMM / CCS / SIGMOD / VLDB)",
    disciplineTag: "Systems & Security",
    description:
      "43 CCF-A core infrastructure venues spanning architecture, systems, networking, security, and databases.",
  },
  "cs-se-hci-theory": {
    name: "SE, Programming Languages, OS, HCI & CS Theory Top Venues (PLDI / POPL / ICSE / SOSP / OSDI / CHI / STOC)",
    disciplineTag: "SE / HCI / Theory",
    description:
      "36 remaining CCF-A flagships covering software engineering, PL, OS flagships (SOSP/OSDI), HCI (CHI), and CS theory (STOC/FOCS).",
  },
  "field-phys-earth": {
    name: "III · OpenAlex Corpus: Physics, Chemistry & Earth Sciences (Fields 31, 16, 19)",
    disciplineTag: "Phys / Chem / Earth",
    description:
      "Mutually exclusive basic natural sciences corpus combining Physics & Astronomy (31), Chemistry (16), and Earth & Planetary Sciences (19).",
  },
  "phys-earth-flagship": {
    name: "Physics, Chemistry & Earth Science Flagship Catalog (72 Venues)",
    disciplineTag: "Phys / Chem / Earth",
    description:
      "Unified 72-journal benchmark across Physics & Astro (25), Chemistry & Catalysis (24), and Earth & Climate Sciences (23).",
  },
  "phys-astro-flagship": {
    name: "Physics, Condensed Matter, Quantum & Astronomy Flagships (PRL / RMP / Nat Phys / PRX / ApJ / A&A)",
    disciplineTag: "Physics & Astro",
    description:
      "25 flagship physics journals spanning PRL, Rev Mod Phys, Nat Phys, Nat Astron, PRX, Phys Rev A–E, ApJ, MNRAS, and Optica.",
  },
  "phys-mat-chem": {
    name: "Chemistry, Catalysis & Molecular Science Flagships (Nat Chem / JACS / Angew / Chem Rev / Chem / ACS Catal)",
    disciplineTag: "Chem & Catalysis",
    description:
      "24 premier international chemistry journals covering synthesis, catalysis, electrochemistry, analytical chemistry, and macromolecules.",
  },
  "earth-climate-flagship": {
    name: "Earth System, Climate & Planetary Flagships (Nat Geosci / Nat Clim Change / GRL / EPSL / GCA / JGR)",
    disciplineTag: "Earth & Climate",
    description:
      "23 leading geoscience and climate journals tracking climate tipping points, planetary geology, oceanography, and biogeochemistry.",
  },
  "field-eng-traditional": {
    name: "IV · OpenAlex Corpus: Engineering, Materials, Energy & ChemEng (Fields 22, 25, 21, 15)",
    disciplineTag: "Eng / Mat / Energy",
    description:
      "Mutually exclusive engineering & industrial corpus spanning Engineering (22), Materials (25), Energy (21), and Chemical Engineering (15).",
  },
  "eng-mat-energy-flagship": {
    name: "Engineering, Semiconductors, Materials & Clean Energy Flagships (68 Venues)",
    disciplineTag: "Eng / Mat / Energy",
    description:
      "Combined 68 hardware engineering flagships spanning IC/Photonics (17), Robotics/Control/Aero (18), Materials (17), and Energy/ChemEng (16).",
  },
  "eng-mfg-ic-flagship": {
    name: "Semiconductors, Solid-State Circuits & Photonics Flagships (Nat Electron / Nat Photon / JSSC / TED)",
    disciplineTag: "IC & Photonics",
    description:
      "17 flagship electronics and photonics journals covering Nature Electronics, Nature Photonics, Light S&A, JSSC, TED, and Proc IEEE.",
  },
  "eng-robotics-control": {
    name: "Robotics, Control, Fluids & Aerospace Flagships (Sci Robot / T-RO / IJRR / TAC / Automatica / AIAA)",
    disciplineTag: "Robotics & Aero",
    description:
      "18 leading robotics, control systems, fluid mechanics, aerospace, and precision additive manufacturing journals.",
  },
  "eng-materials-flagship": {
    name: "Advanced Materials, Nanoscience & Metallurgy Flagships (Nat Mater / Adv Mater / ACS Nano / Acta Mater)",
    disciplineTag: "Materials & Nano",
    description:
      "17 premier materials venues spanning Nature Materials, Nature Nanotech, Adv Mater, ACS Nano, Nano Letters, Matter, and Acta Materialia.",
  },
  "eng-energy-civil": {
    name: "Clean Energy, Power Electronics, ChemEng & Civil Flagships (Nat Energy / Joule / EES / AIChE / Water Res)",
    disciplineTag: "Energy & ChemEng",
    description:
      "16 flagship energy & process engineering journals including Nature Energy, Joule, EES, IEEE TPEL/TPWS, AIChE J, and Water Research.",
  },
  "field-agri-ecology": {
    name: "V · OpenAlex Corpus: Life Sciences, Agriculture & Ecology (Fields 13, 11, 23, 24, 34)",
    disciplineTag: "Life / Agri / Eco",
    description:
      "Mutually exclusive non-clinical biological corpus spanning Mol Biol (13), Agriculture (11), Ecology/Env (23), Microbiology (24), and Vet (34).",
  },
  "life-agri-flagship": {
    name: "Life Sciences, Agriculture & Ecology Flagship Catalog (58 Venues)",
    disciplineTag: "Life / Agri / Eco",
    description:
      "Unified 58-journal life science benchmark uniting Mol/Cell/Genetics (22), Micro/Evo/Ecology (18), and Agri/Plant/Food (18).",
  },
  "life-mol-cell-gen": {
    name: "Molecular Biology, Genetics & Synthetic Bio Flagships (Nat Biotech / Nat Genet / Mol Cell / NAR / EMBO)",
    disciplineTag: "MolBio & Genetics",
    description:
      "22 flagship molecular and cellular biology journals including Nat Biotech, Nat Genet, Nat Methods, Mol Cell, Genome Res, and NAR.",
  },
  "life-micro-evo-eco": {
    name: "Microbiology, Evolution & Macroecology Flagships (Nat Microbiol / Nat Ecol Evol / ISME / GCB / TREE)",
    disciplineTag: "Micro & Ecology",
    description:
      "18 leading microbiology, evolutionary biology, and macroecology journals including Nat Microbiol, Nat Ecol Evol, ISME J, and MBE.",
  },
  "agri-eco-flagship": {
    name: "Agriculture, Plant Sciences, Food & Environmental Tech Flagships (Nat Plants / Nat Food / Plant Cell / ES&T)",
    disciplineTag: "Agri & Food Sci",
    description:
      "18 premier crop science, plant physiology, food systems, soil microbiology, and environmental engineering journals.",
  },
  "field-med-life": {
    name: "VI · OpenAlex Corpus: Medicine, Pharma & Brain Sciences (Fields 27, 30, 28, 32, 29, 35, 36)",
    disciplineTag: "Med / Pharma / Brain",
    description:
      "Mutually exclusive clinical & brain sciences corpus spanning Medicine (27), Pharma (30), Neuro (28), Psychology (32), Nursing/Health (29,35,36).",
  },
  "biomed-neuro": {
    name: "Clinical Medicine, Pharma, Neuroscience & Psychology Flagships (68 Venues)",
    disciplineTag: "Med / Neuro / Psych",
    description:
      "Combined 68 biomedical flagships uniting Clinical Med (20), Immuno/Pharma/Public Health (16), Neuroscience (16), and Psych (16).",
  },
  "med-clinical-general": {
    name: "General Clinical, Oncology & Cardiology Flagships (NEJM / Lancet / JAMA / BMJ / Nat Med / JCO / Circulation)",
    disciplineTag: "Clinical & Oncology",
    description:
      "20 top clinical medical journals including NEJM, The Lancet, JAMA, BMJ, Nat Med, Cancer Cell, JCO, Circulation, and STM.",
  },
  "med-immuno-pharma-pub": {
    name: "Immunology, Drug Discovery & Public Health Flagships (Nat Immunol / Immunity / NRDD / Lancet Public Health)",
    disciplineTag: "Immuno & Pharma",
    description:
      "16 flagship immunology, drug delivery, translational pharmacology, and global epidemiology journals.",
  },
  "med-neuro-flagship": {
    name: "Neuroscience, Neuroimaging & Psychiatry Flagships (Nat Neurosci / Neuron / Brain / NeuroImage / IEEE TMI)",
    disciplineTag: "Neuro & Imaging",
    description:
      "16 top basic and clinical neuroscience journals spanning Nat Neurosci, Neuron, Brain, Biol Psychiatry, NeuroImage, and IEEE TMI.",
  },
  "med-psych-cognitive": {
    name: "Psychology, Cognitive & Behavioral Science Flagships (Nat Hum Behav / Psychol Rev / TiCS / Psychol Sci / BBS)",
    disciplineTag: "Psych & CogSci",
    description:
      "16 premier psychology and cognitive science journals including Nat Hum Behav, Psychol Review, Psychol Bulletin, TiCS, and Cognition.",
  },
  "field-econ-soc-hum": {
    name: "VII · OpenAlex Corpus: Economics, Management, Law & Social Sciences (Fields 20, 14, 33)",
    disciplineTag: "Econ / Law / Social",
    description:
      "Mutually exclusive social & economic corpus covering Economics (20), Business/Mgmt (14), and Law/Politics/Sociology (33), excluding Humanities (12).",
  },
  "econ-law-soc-flagship": {
    name: "Economics, Business (UTD24), Law & Social Sciences Flagships (66 Venues)",
    disciplineTag: "Econ / Mgmt / Law / Soc",
    description:
      "Combined 66 social science flagships uniting Econ & Finance (18), UTD24 Business/OR/IS (18), Law & Politics (16), and Soc/Comm/Edu (14).",
  },
  "econ-mgmt-soc": {
    name: "Economics, Econometrics & Finance Flagships (AER / Econometrica / QJE / JPE / REStud / JF / JFE / RFS)",
    disciplineTag: "Econ & Finance",
    description:
      "18 premier economics and finance journals including Top 5 Econ, Top 3 Finance, AEJ Applied/Policy, J Econometrics, and REStat.",
  },
  "mgmt-mkt-is-flagship": {
    name: "Management, Operations, Information Systems & Accounting Flagships (Mgmt Sci / OR / AMJ / MISQ / TAR)",
    disciplineTag: "Mgmt & IS (UTD24)",
    description:
      "18 core UTD24 business & OR journals including Management Science, Operations Research, AMJ, AMR, ASQ, SMJ, MISQ, ISR, and TAR.",
  },
  "law-policy-flagship": {
    name: "Law Reviews, Political Science & Public Governance Flagships (HLR / YLJ / SLR / APSR / AJPS / PAR / Res Policy)",
    disciplineTag: "Law & Policy",
    description:
      "16 flagship legal, political science, public administration, and innovation policy journals across US Law Reviews and APSR/AJPS.",
  },
  "soc-comm-edu-flagship": {
    name: "Sociology, Demography, Communication & Education Flagships (ASR / AJS / Demography / JOC / RER / AERJ)",
    disciplineTag: "Soc, Comm & Edu",
    description:
      "14 quantitative sociology, demography, communication science, and educational research flagship journals.",
  },
  "field-humanities-arts": {
    name: "VIII · OpenAlex Corpus: Arts, Humanities, History & Philosophy (Field 12)",
    disciplineTag: "Humanities (F12)",
    description:
      "Dedicated OpenAlex Arts & Humanities (12) corpus calibrated for long citation half-life (13.5y) across historical & textual scholarship.",
  },
  "humanities-arts-flagship": {
    name: "Philosophy, History, Literature, Linguistics & Arts Flagships (54 Venues)",
    disciplineTag: "Phil / Hist / Lit / Arts",
    description:
      "Combined 54 AHCI flagships across Philosophy (14), History & Archaeology (14), Literature & Linguistics (14), and Arts & DH (12).",
  },
  "hum-phil-ethics": {
    name: "Philosophy, Logic, Ethics & Philosophy of Science Flagships (Philos Rev / Mind / Noûs / Ethics / BJPS)",
    disciplineTag: "Philosophy & Ethics",
    description:
      "14 premier philosophy journals covering analytic philosophy, ethics, political philosophy, and philosophy of science.",
  },
  "hum-hist-arch": {
    name: "Historiography, Archaeology & History of Science Flagships (AHR / Past & Present / Antiquity / JAS / Isis)",
    disciplineTag: "History & Arch",
    description:
      "14 premier global history, environmental history, archaeology, archaeometry, and history of science journals.",
  },
  "hum-lit-ling": {
    name: "Comparative Literature, Literary Theory & Linguistics Flagships (PMLA / Critical Inquiry / Language / LI)",
    disciplineTag: "Lit & Linguistics",
    description:
      "14 premier literary criticism and theoretical/applied linguistics journals including PMLA, Critical Inquiry, NLH, and Language.",
  },
  "hum-art-design-dh": {
    name: "Digital Humanities, Art History, Architecture & Design Flagships (DSH / Art Bulletin / October / Design Studies)",
    disciplineTag: "DH, Art & Design",
    description:
      "12 core venues spanning digital humanities, art history, architectural history, design research, aesthetics, and musicology.",
  },
  "field-neuro-psych": {
    name: "OpenAlex Legacy Domain · Neuroscience & Psychology",
    disciplineTag: "Neuro & Psych",
    description:
      "Legacy OpenAlex Neuroscience (28) and Psychology (32) baseline preserved for static packs; unified under VI Global Medicine & Brain in the main tree.",
  },
  "field-phys-math": {
    name: "OpenAlex Legacy Domain · Physics & Astronomy",
    disciplineTag: "Physics & Math",
    description:
      "Legacy Physics & Mathematical Physics baseline preserved for static packs; partitioned into I Math & III Phys/Chem/Earth in the main tree.",
  },
  "field-earth-climate": {
    name: "OpenAlex Legacy Domain · Earth & Planetary Sciences",
    disciplineTag: "Earth & Planetary",
    description:
      "Legacy Earth & Planetary Sciences (19) baseline preserved for static packs; unified under III Global Phys, Chem & Earth in the main tree.",
  },
  "field-chem-mat-energy": {
    name: "OpenAlex Legacy Domain · Chemistry, Materials & Energy",
    disciplineTag: "Chem / Mat / Energy",
    description:
      "Legacy Chemistry/Materials/Energy baseline preserved for static packs; cleanly partitioned across III & IV in the main tree.",
  },
};

registerPoolDetailEnMap(POOL_DETAIL_EN_MAP);
