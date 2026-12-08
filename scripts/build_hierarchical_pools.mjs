import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FILES = [
  path.join(ROOT, "public/catalog/venue_pools_baseline.json"),
  path.join(ROOT, "worker/baseline_data.json"),
];

function isValidIssn(raw) {
  const clean = String(raw || "").trim().toUpperCase();
  if (!/^\d{4}-\d{3}[\dX]$/.test(clean)) return false;
  const digits = clean.replace("-", "");
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    const ch = digits[i];
    const val = ch === "X" ? 10 : Number(ch);
    sum += (8 - i) * val;
  }
  return sum % 11 === 0;
}

const makeGlossary = (pairs) =>
  pairs.map(([issn, name]) => ({ issn, name }));

const CNS_VENUES = [
  ["0028-0836", "Nature"],
  ["0036-8075", "Science"],
  ["0092-8674", "Cell"],
  ["0027-8424", "Proceedings of the National Academy of Sciences"],
  ["2041-1723", "Nature Communications"],
  ["2375-2548", "Science Advances"],
  ["2095-5138", "National Science Review"],
  ["2095-9273", "Science Bulletin"],
  ["2639-5274", "Research"],
  ["2666-6758", "The Innovation"],
  ["2050-084X", "eLife"],
  ["1545-7885", "PLOS Biology"],
  ["1364-5021", "Proceedings of the Royal Society A"],
  ["0962-8452", "Proceedings of the Royal Society B"],
  ["0962-8436", "Philosophical Transactions of the Royal Society B"],
];

const REALM_SUBFIELDS = {
  // I. Mathematics & Formal Systems (50 = 18 + 16 + 16)
  "math-pure-alg": {
    parentId: "math-stats-flagship",
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    fieldIds: ["26"],
    name: "基础数学、几何与代数数论顶刊池 (Annals / Inventiones / JAMS / Acta / Duke / JDG)",
    shortName: "基础数学与代数几何顶刊",
    disciplineTag: "基础数学/几何",
    description:
      "涵盖四大数学天王（Annals / Inventiones / JAMS / Acta）、IHÉS、Duke、CPAM、GAFA 与 JEMS 等纯粹数学核心旗舰。",
    edition: "Pure Math 18",
    totalByYear: { "2021": 1180, "2022": 1210, "2023": 1245, "2024": 1290, "2025": 1340, "2026": 1260 },
    venues: [
      ["0003-486X", "Annals of Mathematics"],
      ["0020-9910", "Inventiones Mathematicae"],
      ["0894-0347", "Journal of the American Mathematical Society"],
      ["0001-5962", "Acta Mathematica"],
      ["0073-8301", "Publications Mathématiques de l'IHÉS"],
      ["0012-7094", "Duke Mathematical Journal"],
      ["0010-3640", "Communications on Pure and Applied Mathematics"],
      ["1016-443X", "Geometric and Functional Analysis"],
      ["2050-5086", "Forum of Mathematics, Pi"],
      ["1435-9855", "Journal of the European Mathematical Society"],
      ["0002-9327", "American Journal of Mathematics"],
      ["0025-5831", "Mathematische Annalen"],
      ["0001-8708", "Advances in Mathematics"],
      ["0024-6115", "Proceedings of the London Mathematical Society"],
      ["0010-437X", "Compositio Mathematica"],
      ["0002-9947", "Transactions of the American Mathematical Society"],
      ["0075-4102", "Journal für die reine und angewandte Mathematik (Crelle)"],
      ["0022-040X", "Journal of Differential Geometry"],
    ],
  },
  "math-prob-stats": {
    parentId: "math-stats-flagship",
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    fieldIds: ["26", "18"],
    name: "概率论与数理统计顶刊池 (Ann Stat / JASA / JRSS-B / Biometrika / Ann Prob / PTRF)",
    shortName: "概率论与数理统计顶刊",
    disciplineTag: "概率/数理统计",
    description:
      "涵盖数理统计四大顶刊（Ann Stat / JASA / JRSS-B / Biometrika）与概率论权威旗舰（Ann Prob / PTRF / Bernoulli / Stat Sci）。",
    edition: "Prob & Stats 16",
    totalByYear: { "2021": 1490, "2022": 1530, "2023": 1590, "2024": 1650, "2025": 1720, "2026": 1630 },
    venues: [
      ["0090-5364", "The Annals of Statistics"],
      ["0162-1459", "Journal of the American Statistical Association"],
      ["1369-7412", "Journal of the Royal Statistical Society Series B"],
      ["0006-3444", "Biometrika"],
      ["0091-1798", "The Annals of Probability"],
      ["0178-8051", "Probability Theory and Related Fields"],
      ["1350-7265", "Bernoulli"],
      ["1050-5164", "The Annals of Applied Probability"],
      ["0883-4237", "Statistical Science"],
      ["1465-4644", "Biostatistics"],
      ["0006-341X", "Biometrics"],
      ["0040-1706", "Technometrics"],
      ["1061-8600", "Journal of Computational and Graphical Statistics"],
      ["0304-4149", "Stochastic Processes and their Applications"],
      ["1936-0975", "Bayesian Analysis"],
      ["0303-6898", "Scandinavian Journal of Statistics"],
    ],
  },
  "math-opt-applied": {
    parentId: "math-stats-flagship",
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    fieldIds: ["26", "18"],
    name: "计算数学、运筹优化与形式逻辑顶刊池 (SIAM / Math Program / FoCM / ARMA / JSL)",
    shortName: "计算数学、运筹与形式逻辑顶刊",
    disciplineTag: "计算数学/运筹/逻辑",
    description:
      "汇聚 SIAM 系列旗舰期刊、Math Programming、Math of OR、FoCM、ARMA、CMP 与形式数理逻辑顶尖期刊。",
    edition: "Applied & Opt 16",
    totalByYear: { "2021": 1950, "2022": 2010, "2023": 2120, "2024": 2230, "2025": 2360, "2026": 2210 },
    venues: [
      ["0036-1445", "SIAM Review"],
      ["0036-1429", "SIAM Journal on Numerical Analysis"],
      ["1052-6234", "SIAM Journal on Optimization"],
      ["0036-1399", "SIAM Journal on Applied Mathematics"],
      ["0895-4798", "SIAM Journal on Matrix Analysis and Applications"],
      ["0097-5397", "SIAM Journal on Computing"],
      ["0025-5610", "Mathematical Programming"],
      ["0364-765X", "Mathematics of Operations Research"],
      ["1615-3375", "Foundations of Computational Mathematics"],
      ["0025-5718", "Mathematics of Computation"],
      ["0029-599X", "Numerische Mathematik"],
      ["0003-9527", "Archive for Rational Mechanics and Analysis"],
      ["0010-3616", "Communications in Mathematical Physics"],
      ["0022-4812", "The Journal of Symbolic Logic"],
      ["0168-0072", "Annals of Pure and Applied Logic"],
      ["0209-9683", "Combinatorica"],
    ],
  },

  // III. Physical, Chemical & Earth Sciences (72 = 25 + 24 + 23)
  "phys-astro-flagship": {
    parentId: "phys-earth-flagship",
    realmId: "phys-earth",
    defaultPreprint: "arxiv",
    fieldIds: ["31"],
    name: "物理学、量子多体与天体物理顶刊池 (PRL / RMP / Nat Phys / PRX / ApJ / Optica)",
    shortName: "物理学、量子与天体物理顶刊",
    disciplineTag: "物理/量子/天文",
    description:
      "覆盖 PRL、Rev Mod Phys、Nature Physics、Nature Astronomy、PRX、Phys Rev A–E、ApJ、A&A、MNRAS 与 Optica 旗舰期刊。",
    edition: "Physics & Astro 25",
    totalByYear: { "2021": 24800, "2022": 25300, "2023": 26400, "2024": 27600, "2025": 28900, "2026": 27400 },
    venues: [
      ["0031-9007", "Physical Review Letters"],
      ["0034-6861", "Reviews of Modern Physics"],
      ["1745-2473", "Nature Physics"],
      ["2397-3366", "Nature Astronomy"],
      ["2160-3308", "Physical Review X"],
      ["2469-9926", "Physical Review A"],
      ["2469-9950", "Physical Review B"],
      ["2469-9985", "Physical Review C"],
      ["2470-0010", "Physical Review D"],
      ["2470-0045", "Physical Review E"],
      ["0034-4885", "Reports on Progress in Physics"],
      ["0004-637X", "The Astrophysical Journal"],
      ["2041-8205", "The Astrophysical Journal Letters"],
      ["0004-6361", "Astronomy & Astrophysics"],
      ["0035-8711", "Monthly Notices of the Royal Astronomical Society"],
      ["0066-4146", "Annual Review of Astronomy and Astrophysics"],
      ["1947-5454", "Annual Review of Condensed Matter Physics"],
      ["2056-6387", "npj Quantum Information"],
      ["2521-327X", "Quantum"],
      ["2334-2536", "Optica"],
      ["0370-1573", "Physics Reports"],
      ["1367-2630", "New Journal of Physics"],
      ["1029-8479", "Journal of High Energy Physics"],
      ["2331-7019", "Physical Review Applied"],
      ["1863-8880", "Laser & Photonics Reviews"],
    ],
  },
  "phys-mat-chem": {
    parentId: "phys-earth-flagship",
    realmId: "phys-earth",
    defaultPreprint: "chemrxiv",
    fieldIds: ["16"],
    name: "化学、催化与分子科学顶刊池 (Nat Chem / JACS / Angew / Chem Rev / Chem / ACS Catal)",
    shortName: "化学、催化与分子科学顶刊",
    disciplineTag: "化学/催化/分子",
    description:
      "覆盖 Nature Chemistry、Nature Catalysis、JACS、Angew Chem、Chem Rev、Chem Soc Rev、Chem Sci 与 ACS Catalysis 化学旗舰。",
    edition: "Chem & Catalysis 24",
    totalByYear: { "2021": 21200, "2022": 21900, "2023": 22800, "2024": 23900, "2025": 25100, "2026": 23800 },
    venues: [
      ["1755-4330", "Nature Chemistry"],
      ["2520-1158", "Nature Catalysis"],
      ["2731-0582", "Nature Synthesis"],
      ["0002-7863", "Journal of the American Chemical Society"],
      ["1433-7851", "Angewandte Chemie International Edition"],
      ["0009-2665", "Chemical Reviews"],
      ["0306-0012", "Chemical Society Reviews"],
      ["0001-4842", "Accounts of Chemical Research"],
      ["2041-6520", "Chemical Science"],
      ["2451-9294", "Chem"],
      ["1948-7185", "Journal of Physical Chemistry Letters"],
      ["2155-5435", "ACS Catalysis"],
      ["2374-7943", "ACS Central Science"],
      ["0003-2700", "Analytical Chemistry"],
      ["0020-1669", "Inorganic Chemistry"],
      ["0022-3263", "Journal of Organic Chemistry"],
      ["1523-7060", "Organic Letters"],
      ["0021-9606", "Journal of Chemical Physics"],
      ["0024-9297", "Macromolecules"],
      ["1864-5631", "ChemSusChem"],
      ["0010-8545", "Coordination Chemistry Reviews"],
      ["0066-426X", "Annual Review of Physical Chemistry"],
      ["0022-2623", "Journal of Medicinal Chemistry"],
      ["0897-4756", "Chemistry of Materials"],
    ],
  },
  "earth-climate-flagship": {
    parentId: "phys-earth-flagship",
    realmId: "phys-earth",
    defaultPreprint: "arxiv",
    fieldIds: ["19"],
    name: "地球科学、大气海洋与气候顶刊池 (Nat Geosci / Nat Clim Change / GRL / EPSL / GCA / JGR)",
    shortName: "地球科学、大气海洋与气候顶刊",
    disciplineTag: "地学/气候/海洋",
    description:
      "覆盖 Nature Geoscience、Nature Climate Change、GRL、EPSL、JGR 系列、Geology、GCA 与 ACP 等地球气候旗帜期刊。",
    edition: "Earth & Climate 23",
    totalByYear: { "2021": 10800, "2022": 11200, "2023": 11700, "2024": 12200, "2025": 12900, "2026": 12400 },
    venues: [
      ["1752-0894", "Nature Geoscience"],
      ["1758-678X", "Nature Climate Change"],
      ["2398-9629", "Nature Sustainability"],
      ["0012-821X", "Earth and Planetary Science Letters"],
      ["0094-8276", "Geophysical Research Letters"],
      ["0894-8755", "Journal of Climate"],
      ["0886-6236", "Global Biogeochemical Cycles"],
      ["2328-4277", "Earth's Future"],
      ["0003-0007", "Bulletin of the American Meteorological Society"],
      ["0091-7613", "Geology"],
      ["8755-1209", "Reviews of Geophysics"],
      ["0084-6597", "Annual Review of Earth and Planetary Sciences"],
      ["2169-9313", "Journal of Geophysical Research: Solid Earth"],
      ["2169-897X", "Journal of Geophysical Research: Atmospheres"],
      ["2169-9275", "Journal of Geophysical Research: Oceans"],
      ["0016-7037", "Geochimica et Cosmochimica Acta"],
      ["0930-7575", "Climate Dynamics"],
      ["1680-7316", "Atmospheric Chemistry and Physics"],
      ["0034-4257", "Remote Sensing of Environment"],
      ["0043-1397", "Water Resources Research"],
      ["2169-8953", "Journal of Geophysical Research: Biogeosciences"],
      ["0012-8252", "Earth-Science Reviews"],
      ["0024-3590", "Limnology and Oceanography"],
    ],
  },

  // IV. Engineering, Materials & Energy Systems (68 = 17 + 18 + 17 + 16)
  "eng-mfg-ic-flagship": {
    parentId: "eng-mat-energy-flagship",
    realmId: "eng-mat-energy",
    defaultPreprint: "arxiv",
    fieldIds: ["22"],
    name: "芯片半导体、集成电路与光电子顶刊池 (Nat Electron / Nat Photon / JSSC / TED / Proc IEEE)",
    shortName: "芯片半导体、集成电路与光电子顶刊",
    disciplineTag: "半导体/电路/光电子",
    description:
      "覆盖 Nature Electronics、Nature Photonics、Light: S&A、IEEE JSSC、TED、EDL、Proceedings of the IEEE 等微电子与光子旗舰。",
    edition: "IC & Photonics 17",
    totalByYear: { "2021": 9400, "2022": 9850, "2023": 10300, "2024": 10900, "2025": 11600, "2026": 11100 },
    venues: [
      ["2520-1131", "Nature Electronics"],
      ["1749-4885", "Nature Photonics"],
      ["2047-7538", "Light: Science & Applications"],
      ["0018-9200", "IEEE Journal of Solid-State Circuits"],
      ["0018-9383", "IEEE Transactions on Electron Devices"],
      ["0741-3106", "IEEE Electron Device Letters"],
      ["0018-9219", "Proceedings of the IEEE"],
      ["0018-9480", "IEEE Transactions on Microwave Theory and Techniques"],
      ["1041-1135", "IEEE Photonics Technology Letters"],
      ["1931-9401", "Applied Physics Reviews"],
      ["1077-260X", "IEEE Journal of Selected Topics in Quantum Electronics"],
      ["0038-1101", "Solid-State Electronics"],
      ["2330-4022", "ACS Photonics"],
      ["0894-6507", "IEEE Transactions on Semiconductor Manufacturing"],
      ["0272-1732", "IEEE Micro"],
      ["0146-9592", "Optics Letters"],
      ["1094-4087", "Optics Express"],
    ],
  },
  "eng-robotics-control": {
    parentId: "eng-mat-energy-flagship",
    realmId: "eng-mat-energy",
    defaultPreprint: "arxiv",
    fieldIds: ["22"],
    name: "机器人、自动化控制与机械航空顶刊池 (T-RO / IJRR / Sci Robot / TAC / Automatica / AIAA)",
    shortName: "机器人、自动化控制与机械航空顶刊",
    disciplineTag: "机器人/控制/航空机械",
    description:
      "覆盖 Science Robotics、IEEE T-RO、IJRR、IEEE TAC、Automatica、JFM、AIAA Journal、IJMTM 与 Additive Manufacturing 旗舰。",
    edition: "Robotics & Mech 18",
    totalByYear: { "2021": 8900, "2022": 9350, "2023": 9900, "2024": 10600, "2025": 11400, "2026": 10900 },
    venues: [
      ["1552-3098", "IEEE Transactions on Robotics"],
      ["0278-3649", "The International Journal of Robotics Research"],
      ["2470-9476", "Science Robotics"],
      ["0018-9286", "IEEE Transactions on Automatic Control"],
      ["0005-1098", "Automatica"],
      ["2377-3766", "IEEE Robotics and Automation Letters"],
      ["0001-1452", "AIAA Journal"],
      ["0376-0421", "Progress in Aerospace Sciences"],
      ["0022-1120", "Journal of Fluid Mechanics"],
      ["0890-6955", "International Journal of Machine Tools and Manufacture"],
      ["2214-8604", "Additive Manufacturing"],
      ["0007-8506", "CIRP Annals"],
      ["0731-5090", "Journal of Guidance, Control, and Dynamics"],
      ["1050-0472", "Journal of Mechanical Design"],
      ["0094-114X", "Mechanism and Machine Theory"],
      ["1083-4435", "IEEE/ASME Transactions on Mechatronics"],
      ["2169-5172", "Soft Robotics"],
      ["0018-9251", "IEEE Transactions on Aerospace and Electronic Systems"],
    ],
  },
  "eng-materials-flagship": {
    parentId: "eng-mat-energy-flagship",
    realmId: "eng-mat-energy",
    defaultPreprint: "chemrxiv",
    fieldIds: ["25"],
    name: "先进材料、纳米科技与结构冶金顶刊池 (Nat Mater / Adv Mater / ACS Nano / Acta Mater / Matter)",
    shortName: "先进材料、纳米科技与结构冶金顶刊",
    disciplineTag: "材料/纳米/冶金",
    description:
      "覆盖 Nature Materials、Nature Nanotechnology、Adv Mater、Adv Funct Mater、ACS Nano、Nano Letters、Acta Mater 与 Biomaterials。",
    edition: "Materials Sci 17",
    totalByYear: { "2021": 18200, "2022": 18900, "2023": 19700, "2024": 20800, "2025": 22100, "2026": 21200 },
    venues: [
      ["1476-1122", "Nature Materials"],
      ["1748-3387", "Nature Nanotechnology"],
      ["0935-9648", "Advanced Materials"],
      ["1616-301X", "Advanced Functional Materials"],
      ["1936-0851", "ACS Nano"],
      ["1530-6984", "Nano Letters"],
      ["1369-7021", "Materials Today"],
      ["1359-6454", "Acta Materialia"],
      ["0079-6425", "Progress in Materials Science"],
      ["0142-9612", "Biomaterials"],
      ["2590-2385", "Matter"],
      ["1613-6810", "Small"],
      ["0263-8223", "Composite Structures"],
      ["1531-7331", "Annual Review of Materials Research"],
      ["1359-6462", "Scripta Materialia"],
      ["2057-3960", "npj Computational Materials"],
      ["0008-6223", "Carbon"],
    ],
  },
  "eng-energy-civil": {
    parentId: "eng-mat-energy-flagship",
    realmId: "eng-mat-energy",
    defaultPreprint: "chemrxiv",
    fieldIds: ["21", "15", "22"],
    name: "清洁能源、电力储能与化工土木顶刊池 (Nat Energy / Joule / EES / AEM / AIChE / Water Res)",
    shortName: "清洁能源、电力储能与化工土木顶刊",
    disciplineTag: "能源/电网/化工土木",
    description:
      "覆盖 Nature Energy、Joule、EES、Adv Energy Mater、IEEE TPEL/TPWS、AIChE Journal、Cement & Concrete Res 与 Water Research。",
    edition: "Energy & ChemEng 16",
    totalByYear: { "2021": 16800, "2022": 17500, "2023": 18400, "2024": 19600, "2025": 20900, "2026": 20100 },
    venues: [
      ["2058-7546", "Nature Energy"],
      ["2542-4351", "Joule"],
      ["1754-5692", "Energy & Environmental Science"],
      ["1614-6832", "Advanced Energy Materials"],
      ["2380-8195", "ACS Energy Letters"],
      ["0360-1285", "Progress in Energy and Combustion Science"],
      ["0306-2619", "Applied Energy"],
      ["1364-0321", "Renewable and Sustainable Energy Reviews"],
      ["0885-8993", "IEEE Transactions on Power Electronics"],
      ["0885-8950", "IEEE Transactions on Power Systems"],
      ["0378-7753", "Journal of Power Sources"],
      ["0001-1541", "AIChE Journal"],
      ["1385-8947", "Chemical Engineering Journal"],
      ["0008-8846", "Cement and Concrete Research"],
      ["0191-2615", "Transportation Research Part B: Methodological"],
      ["0043-1354", "Water Research"],
    ],
  },

  // V. Life Sciences, Agriculture & Ecology (58 = 22 + 18 + 18)
  "life-mol-cell-gen": {
    parentId: "life-agri-flagship",
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    fieldIds: ["13"],
    name: "分子细胞、遗传学与合成生物顶刊池 (Nat Biotech / Nat Genet / Nat Methods / Mol Cell / NAR)",
    shortName: "分子细胞、遗传学与合成生物顶刊",
    disciplineTag: "分子细胞/遗传/组学",
    description:
      "覆盖 Nature Biotechnol/Genetics/Methods/Cell Biol、Molecular Cell、Dev Cell、Genome Res/Biol、NAR 与 EMBO J 旗舰期刊。",
    edition: "Mol & Cell Bio 22",
    totalByYear: { "2021": 14600, "2022": 14900, "2023": 15400, "2024": 16100, "2025": 16800, "2026": 15900 },
    venues: [
      ["1087-0156", "Nature Biotechnology"],
      ["1061-4036", "Nature Genetics"],
      ["1548-7091", "Nature Methods"],
      ["1465-7392", "Nature Cell Biology"],
      ["1545-9993", "Nature Structural & Molecular Biology"],
      ["1097-2765", "Molecular Cell"],
      ["1534-5807", "Developmental Cell"],
      ["0890-9369", "Genes & Development"],
      ["1088-9051", "Genome Research"],
      ["1474-760X", "Genome Biology"],
      ["0305-1048", "Nucleic Acids Research"],
      ["0261-4189", "The EMBO Journal"],
      ["0021-9525", "Journal of Cell Biology"],
      ["2405-4712", "Cell Systems"],
      ["2211-1247", "Cell Reports"],
      ["0960-9822", "Current Biology"],
      ["1553-7390", "PLOS Genetics"],
      ["0066-4154", "Annual Review of Biochemistry"],
      ["0066-4197", "Annual Review of Genetics"],
      ["2161-5063", "ACS Synthetic Biology"],
      ["1552-4450", "Nature Chemical Biology"],
      ["0961-8368", "Protein Science"],
    ],
  },
  "life-micro-evo-eco": {
    parentId: "life-agri-flagship",
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    fieldIds: ["13", "24", "23"],
    name: "微生物、进化与宏观生态顶刊池 (Nat Microbiol / Nat Ecol Evol / ISME / GCB / TREE)",
    shortName: "微生物、进化与宏观生态顶刊",
    disciplineTag: "微生物/进化/生态",
    description:
      "覆盖 Nature Microbiology、Nature Ecology & Evolution、Cell Host & Microbe、ISME J、Global Change Biology 与 Ecology Letters。",
    edition: "Micro & Ecology 18",
    totalByYear: { "2021": 6200, "2022": 6450, "2023": 6800, "2024": 7150, "2025": 7550, "2026": 7200 },
    venues: [
      ["2058-5276", "Nature Microbiology"],
      ["2397-334X", "Nature Ecology & Evolution"],
      ["1931-3128", "Cell Host & Microbe"],
      ["2049-2618", "Microbiome"],
      ["1751-7362", "The ISME Journal"],
      ["1461-023X", "Ecology Letters"],
      ["1354-1013", "Global Change Biology"],
      ["0169-5347", "Trends in Ecology & Evolution"],
      ["0737-4038", "Molecular Biology and Evolution"],
      ["0014-3820", "Evolution"],
      ["0012-9658", "Ecology"],
      ["0888-8892", "Conservation Biology"],
      ["0022-0477", "Journal of Ecology"],
      ["0066-4227", "Annual Review of Microbiology"],
      ["1543-592X", "Annual Review of Ecology, Evolution, and Systematics"],
      ["1553-7366", "PLOS Pathogens"],
      ["1063-5157", "Systematic Biology"],
      ["2150-7511", "mBio"],
    ],
  },
  "agri-eco-flagship": {
    parentId: "life-agri-flagship",
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    fieldIds: ["11", "23"],
    name: "农林作物、植物、食品与土壤顶刊池 (Nat Plants / Nat Food / Plant Cell / New Phytol / ES&T)",
    shortName: "农林作物、植物、食品与土壤顶刊",
    disciplineTag: "农林/植物/食品土壤",
    description:
      "覆盖 Nature Plants、Nature Food、Plant Cell、Molecular Plant、New Phytologist、Soil Biol Biochem 与 ES&T 等农林环境核心期刊。",
    edition: "Agri & Food 18",
    totalByYear: { "2021": 11400, "2022": 11900, "2023": 12600, "2024": 13400, "2025": 14300, "2026": 13700 },
    venues: [
      ["2055-0278", "Nature Plants"],
      ["2662-1355", "Nature Food"],
      ["1040-4651", "The Plant Cell"],
      ["0028-646X", "New Phytologist"],
      ["1674-2052", "Molecular Plant"],
      ["0032-0889", "Plant Physiology"],
      ["0960-7412", "The Plant Journal"],
      ["1467-7644", "Plant Biotechnology Journal"],
      ["1543-5008", "Annual Review of Plant Biology"],
      ["0038-0717", "Soil Biology and Biochemistry"],
      ["0168-1923", "Agricultural and Forest Meteorology"],
      ["0378-4290", "Field Crops Research"],
      ["0308-8146", "Food Chemistry"],
      ["0924-2244", "Trends in Food Science & Technology"],
      ["0013-936X", "Environmental Science & Technology"],
      ["0308-521X", "Agricultural Systems"],
      ["2662-6810", "Horticulture Research"],
      ["0021-8561", "Journal of Agricultural and Food Chemistry"],
    ],
  },

  // VI. Medicine, Clinical Health & Neuroscience (68 = 20 + 16 + 16 + 16)
  "med-clinical-general": {
    parentId: "biomed-neuro",
    realmId: "med-neuro",
    defaultPreprint: "medrxiv",
    fieldIds: ["27"],
    name: "综合临床、肿瘤与心血管内科顶刊池 (NEJM / Lancet / JAMA / BMJ / Nat Med / JCO / Circulation)",
    shortName: "综合临床、肿瘤与心血管内科顶刊",
    disciplineTag: "综合临床/肿瘤/心内",
    description:
      "涵盖四大临床医学天王（NEJM / Lancet / JAMA / BMJ）、Nature Medicine、Cancer Cell、JCO、Circulation 与 STM 核心顶刊。",
    edition: "Clinical Med 20",
    totalByYear: { "2021": 16200, "2022": 16500, "2023": 16900, "2024": 17400, "2025": 18100, "2026": 17200 },
    venues: [
      ["0028-4793", "New England Journal of Medicine"],
      ["0140-6736", "The Lancet"],
      ["0098-7484", "JAMA"],
      ["0959-8138", "BMJ"],
      ["1078-8956", "Nature Medicine"],
      ["0003-4819", "Annals of Internal Medicine"],
      ["1549-1277", "PLOS Medicine"],
      ["1535-6108", "Cancer Cell"],
      ["0732-183X", "Journal of Clinical Oncology"],
      ["1470-2045", "The Lancet Oncology"],
      ["2159-8274", "Cancer Discovery"],
      ["0009-7322", "Circulation"],
      ["0195-668X", "European Heart Journal"],
      ["0735-1097", "Journal of the American College of Cardiology"],
      ["0016-5085", "Gastroenterology"],
      ["0017-5749", "Gut"],
      ["1946-6234", "Science Translational Medicine"],
      ["0021-9738", "Journal of Clinical Investigation"],
      ["0342-4642", "Intensive Care Medicine"],
      ["0149-5992", "Diabetes Care"],
    ],
  },
  "med-immuno-pharma-pub": {
    parentId: "biomed-neuro",
    realmId: "med-neuro",
    defaultPreprint: "medrxiv",
    fieldIds: ["24", "30", "27"],
    name: "免疫学、新药研发与公共卫生顶刊池 (Nat Immunol / Immunity / NRDD / Lancet Public Health)",
    shortName: "免疫学、新药研发与公共卫生顶刊",
    disciplineTag: "免疫/药学/公卫",
    description:
      "涵盖 Nature Immunology、Immunity、Science Immunology、NRDD、J Controlled Release 及 Lancet 公卫感染旗舰期刊。",
    edition: "Immuno & Pharma 16",
    totalByYear: { "2021": 6400, "2022": 6650, "2023": 6900, "2024": 7200, "2025": 7550, "2026": 7150 },
    venues: [
      ["1529-2908", "Nature Immunology"],
      ["1074-7613", "Immunity"],
      ["2470-9468", "Science Immunology"],
      ["0022-1007", "Journal of Experimental Medicine"],
      ["0003-4967", "Annals of the Rheumatic Diseases"],
      ["1474-1776", "Nature Reviews Drug Discovery"],
      ["1474-1733", "Nature Reviews Immunology"],
      ["0163-7258", "Pharmacology & Therapeutics"],
      ["0362-1642", "Annual Review of Pharmacology and Toxicology"],
      ["0168-3659", "Journal of Controlled Release"],
      ["1473-3099", "The Lancet Infectious Diseases"],
      ["2468-2667", "The Lancet Public Health"],
      ["2214-109X", "The Lancet Global Health"],
      ["0002-9262", "American Journal of Epidemiology"],
      ["0300-5771", "International Journal of Epidemiology"],
      ["0091-6765", "Environmental Health Perspectives"],
    ],
  },
  "med-neuro-flagship": {
    parentId: "biomed-neuro",
    realmId: "med-neuro",
    defaultPreprint: "biorxiv",
    fieldIds: ["28"],
    name: "神经科学、脑成像与精神医学顶刊池 (Nat Neurosci / Neuron / Brain / NeuroImage / IEEE TMI)",
    shortName: "神经科学、脑成像与精神医学顶刊",
    disciplineTag: "神经科学/脑成像",
    description:
      "涵盖 Nature Neuroscience、Neuron、Brain、Lancet Neurology、Biological Psychiatry、NeuroImage 与 IEEE TMI / MedIA。",
    edition: "Neuroscience 16",
    totalByYear: { "2021": 7100, "2022": 7250, "2023": 7450, "2024": 7750, "2025": 8050, "2026": 7650 },
    venues: [
      ["1097-6256", "Nature Neuroscience"],
      ["0896-6273", "Neuron"],
      ["1471-003X", "Nature Reviews Neuroscience"],
      ["0006-8950", "Brain"],
      ["0364-5134", "Annals of Neurology"],
      ["1474-4422", "The Lancet Neurology"],
      ["0270-6474", "Journal of Neuroscience"],
      ["0006-3223", "Biological Psychiatry"],
      ["1359-4184", "Molecular Psychiatry"],
      ["2168-622X", "JAMA Psychiatry"],
      ["1053-8119", "NeuroImage"],
      ["0278-0062", "IEEE Transactions on Medical Imaging"],
      ["1361-8415", "Medical Image Analysis"],
      ["1047-3211", "Cerebral Cortex"],
      ["0959-4388", "Current Opinion in Neurobiology"],
      ["0001-6322", "Acta Neuropathologica"],
    ],
  },
  "med-psych-cognitive": {
    parentId: "biomed-neuro",
    realmId: "med-neuro",
    defaultPreprint: "psyarxiv",
    fieldIds: ["32"],
    name: "心理学、认知与行为科学顶刊池 (Nat Hum Behav / Psychol Rev / TiCS / Psychol Sci / BBS)",
    shortName: "心理学、认知与行为科学顶刊",
    disciplineTag: "心理/认知/行为",
    description:
      "涵盖 Nature Human Behaviour、Psychological Review/Bulletin/Science、Trends in Cognitive Sciences 与 Behavioral & Brain Sciences。",
    edition: "Psych & CogSci 16",
    totalByYear: { "2021": 2150, "2022": 2210, "2023": 2280, "2024": 2360, "2025": 2440, "2026": 2320 },
    venues: [
      ["2397-3374", "Nature Human Behaviour"],
      ["0033-295X", "Psychological Review"],
      ["0033-2909", "Psychological Bulletin"],
      ["0956-7976", "Psychological Science"],
      ["0066-4308", "Annual Review of Psychology"],
      ["1364-6613", "Trends in Cognitive Sciences"],
      ["0096-3445", "Journal of Experimental Psychology: General"],
      ["1082-989X", "Psychological Methods"],
      ["0003-066X", "American Psychologist"],
      ["1745-6916", "Perspectives on Psychological Science"],
      ["0010-0277", "Cognition"],
      ["0022-3514", "Journal of Personality and Social Psychology"],
      ["0009-3920", "Child Development"],
      ["0272-7358", "Clinical Psychology Review"],
      ["0140-525X", "Behavioral and Brain Sciences"],
      ["1069-9384", "Psychonomic Bulletin & Review"],
    ],
  },

  // VII. Economics, Management, Law & Social Sciences (66 = 18 + 18 + 16 + 14)
  "econ-mgmt-soc": {
    parentId: "econ-law-soc-flagship",
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    fieldIds: ["20"],
    name: "经济学与金融学顶刊池 (Top 5 Econ + Top 3 Finance + AEJ + J Econometrics)",
    shortName: "经济学与金融学顶刊",
    disciplineTag: "经济/金融/计量",
    description:
      "涵盖经济学五大天王（AER / Econometrica / QJE / JPE / REStud）、金融三大顶刊（JF / JFE / RFS）与 AEJ / J Econometrics 系列。",
    edition: "Econ & Finance 18",
    totalByYear: { "2021": 1680, "2022": 1720, "2023": 1790, "2024": 1860, "2025": 1940, "2026": 1820 },
    venues: [
      ["0002-8282", "American Economic Review"],
      ["0012-9682", "Econometrica"],
      ["0033-5533", "The Quarterly Journal of Economics"],
      ["0022-3808", "Journal of Political Economy"],
      ["0034-6527", "The Review of Economic Studies"],
      ["0022-1082", "The Journal of Finance"],
      ["0304-405X", "Journal of Financial Economics"],
      ["0893-9454", "The Review of Financial Studies"],
      ["1945-7782", "American Economic Journal: Applied Economics"],
      ["1945-7731", "American Economic Journal: Economic Policy"],
      ["0304-4076", "Journal of Econometrics"],
      ["0034-6535", "The Review of Economics and Statistics"],
      ["0022-0515", "Journal of Economic Literature"],
      ["0895-3309", "Journal of Economic Perspectives"],
      ["0304-3932", "Journal of Monetary Economics"],
      ["0022-1996", "Journal of International Economics"],
      ["0047-2727", "Journal of Public Economics"],
      ["0013-0133", "The Economic Journal"],
    ],
  },
  "mgmt-mkt-is-flagship": {
    parentId: "econ-law-soc-flagship",
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    fieldIds: ["14", "18"],
    name: "工商管理、运筹、信息系统与会计顶刊池 (UTD24 / Mgmt Sci / AMJ / MISQ / TAR)",
    shortName: "工商管理、运筹与信息系统顶刊",
    disciplineTag: "管理/营销/IS/会计",
    description:
      "涵盖 UTD24 核心管科与商学顶刊：Management Science、OR、AMJ、AMR、ASQ、SMJ、MISQ、ISR、Marketing Sci 及会计三大刊。",
    edition: "Management UTD24-core 18",
    totalByYear: { "2021": 1520, "2022": 1560, "2023": 1610, "2024": 1670, "2025": 1730, "2026": 1640 },
    venues: [
      ["0025-1909", "Management Science"],
      ["0030-364X", "Operations Research"],
      ["0001-4273", "Academy of Management Journal"],
      ["0363-7425", "Academy of Management Review"],
      ["0001-8392", "Administrative Science Quarterly"],
      ["0143-2095", "Strategic Management Journal"],
      ["1047-7039", "Organization Science"],
      ["0022-2429", "Journal of Marketing"],
      ["0022-2437", "Journal of Marketing Research"],
      ["0732-2399", "Marketing Science"],
      ["0093-5301", "Journal of Consumer Research"],
      ["0276-7783", "MIS Quarterly"],
      ["1047-7047", "Information Systems Research"],
      ["1091-9856", "INFORMS Journal on Computing"],
      ["1523-4614", "Manufacturing & Service Operations Management"],
      ["1059-1478", "Production and Operations Management"],
      ["0001-4826", "The Accounting Review"],
      ["0021-8456", "Journal of Accounting Research"],
    ],
  },
  "law-policy-flagship": {
    parentId: "econ-law-soc-flagship",
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    fieldIds: ["33", "14"],
    name: "法学评论、政治学与公共治理顶刊池 (HLR / YLJ / SLR / APSR / AJPS / PAR / Res Policy)",
    shortName: "法学评论、政治学与公共治理顶刊",
    disciplineTag: "法学/政治/公管",
    description:
      "涵盖美国顶尖法学院评论（HLR / YLJ / SLR / CLR / Chicago / NYU）、政治学（APSR / AJPS / IO）与公共治理创新政策顶刊。",
    edition: "Law & Politics 16",
    totalByYear: { "2021": 1350, "2022": 1390, "2023": 1440, "2024": 1510, "2025": 1590, "2026": 1510 },
    venues: [
      ["0017-811X", "Harvard Law Review"],
      ["0044-0094", "The Yale Law Journal"],
      ["0038-9765", "Stanford Law Review"],
      ["0010-1958", "Columbia Law Review"],
      ["0041-9494", "The University of Chicago Law Review"],
      ["0028-7881", "New York University Law Review"],
      ["0008-1221", "California Law Review"],
      ["0003-0554", "American Political Science Review"],
      ["0092-5853", "American Journal of Political Science"],
      ["0022-3816", "The Journal of Politics"],
      ["0020-8183", "International Organization"],
      ["0043-8871", "World Politics"],
      ["0033-3352", "Public Administration Review"],
      ["0276-8739", "Journal of Policy Analysis and Management"],
      ["0048-7333", "Research Policy"],
      ["0047-2530", "The Journal of Legal Studies"],
    ],
  },
  "soc-comm-edu-flagship": {
    parentId: "econ-law-soc-flagship",
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    fieldIds: ["33"],
    name: "社会学、人口、传播与教育学顶刊池 (ASR / AJS / Demography / JOC / RER / AERJ)",
    shortName: "社会学、人口、传播与教育学顶刊",
    disciplineTag: "社会/传播/教育",
    description:
      "涵盖 ASR、AJS、Demography、Journal of Communication、New Media & Society、RER 与 AERJ 等定量社会科学顶刊。",
    edition: "Soc, Comm & Edu 14",
    totalByYear: { "2021": 1120, "2022": 1150, "2023": 1190, "2024": 1240, "2025": 1290, "2026": 1220 },
    venues: [
      ["0003-1224", "American Sociological Review"],
      ["0002-9602", "American Journal of Sociology"],
      ["0360-0572", "Annual Review of Sociology"],
      ["0037-7732", "Social Forces"],
      ["0070-3370", "Demography"],
      ["0098-7921", "Population and Development Review"],
      ["0021-9916", "Journal of Communication"],
      ["0093-6502", "Communication Research"],
      ["1461-4448", "New Media & Society"],
      ["0013-189X", "Educational Researcher"],
      ["0034-6543", "Review of Educational Research"],
      ["0002-8312", "American Educational Research Journal"],
      ["0081-1750", "Sociological Methodology"],
      ["0011-1384", "Criminology"],
    ],
  },

  // VIII. Humanities, History, Philosophy & Arts (54 = 14 + 14 + 14 + 12)
  "hum-phil-ethics": {
    parentId: "humanities-arts-flagship",
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    fieldIds: ["12"],
    name: "哲学、逻辑、伦理与科学哲学顶刊池 (Philos Rev / Mind / Noûs / J Phil / Ethics / BJPS)",
    shortName: "哲学、逻辑、伦理与科学哲学顶刊",
    disciplineTag: "哲学/伦理/科学哲学",
    description:
      "涵盖分析与欧陆哲学核心顶刊（Philosophical Review / Mind / Noûs / J Phil / PPR）、Ethics 与科学哲学旗帜 BJPS。",
    edition: "Philosophy 14",
    totalByYear: { "2021": 620, "2022": 635, "2023": 655, "2024": 680, "2025": 710, "2026": 670 },
    venues: [
      ["0031-8108", "The Philosophical Review"],
      ["0026-4423", "Mind"],
      ["0029-4624", "Noûs"],
      ["0022-362X", "The Journal of Philosophy"],
      ["0031-8205", "Philosophy and Phenomenological Research"],
      ["0014-1704", "Ethics"],
      ["0048-3915", "Philosophy & Public Affairs"],
      ["0004-8402", "Australasian Journal of Philosophy"],
      ["0031-8094", "The Philosophical Quarterly"],
      ["0031-8116", "Philosophical Studies"],
      ["0007-0882", "The British Journal for the Philosophy of Science"],
      ["0031-8248", "Philosophy of Science"],
      ["2330-4014", "Ergo: An Open Access Journal of Philosophy"],
      ["0003-2638", "Analysis"],
    ],
  },
  "hum-hist-arch": {
    parentId: "humanities-arts-flagship",
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    fieldIds: ["12"],
    name: "历史学、考古学与科学史顶刊池 (AHR / Past & Present / Antiquity / JAS / Isis)",
    shortName: "历史学、考古学与科学史顶刊",
    disciplineTag: "历史/考古/科学史",
    description:
      "涵盖 AHR、Past & Present、J Modern History、J World History、Environmental History、Antiquity、JAS 与科学史旗舰 Isis。",
    edition: "History & Arch 14",
    totalByYear: { "2021": 890, "2022": 910, "2023": 945, "2024": 985, "2025": 1030, "2026": 980 },
    venues: [
      ["0002-8762", "The American Historical Review"],
      ["0031-2746", "Past & Present"],
      ["0022-2801", "The Journal of Modern History"],
      ["0021-8723", "Journal of American History"],
      ["0013-8266", "The English Historical Review"],
      ["0043-5597", "The William and Mary Quarterly"],
      ["1045-6007", "Journal of World History"],
      ["1084-5453", "Environmental History"],
      ["0003-598X", "Antiquity"],
      ["0002-7316", "American Antiquity"],
      ["0305-4403", "Journal of Archaeological Science"],
      ["0959-7743", "Cambridge Archaeological Journal"],
      ["0010-4175", "Comparative Studies in Society and History"],
      ["0021-1753", "Isis"],
    ],
  },
  "hum-lit-ling": {
    parentId: "humanities-arts-flagship",
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    fieldIds: ["12"],
    name: "语言学、文学批评与比较文学顶刊池 (PMLA / Critical Inquiry / NLH / Language / LI)",
    shortName: "语言学、文学批评与比较文学顶刊",
    disciplineTag: "语言/文学/理论",
    description:
      "涵盖 PMLA、Critical Inquiry、New Literary History、Representations、ELH 与形式语言学核心 Language / Linguistic Inquiry。",
    edition: "Lit & Linguistics 14",
    totalByYear: { "2021": 680, "2022": 695, "2023": 715, "2024": 740, "2025": 775, "2026": 735 },
    venues: [
      ["0030-8129", "PMLA"],
      ["0093-1896", "Critical Inquiry"],
      ["0028-6087", "New Literary History"],
      ["0734-6018", "Representations"],
      ["0013-8304", "ELH"],
      ["0026-7929", "MLQ: Modern Language Quarterly"],
      ["0010-4124", "Comparative Literature"],
      ["0333-5372", "Poetics Today"],
      ["0097-8507", "Language"],
      ["0024-3892", "Linguistic Inquiry"],
      ["0167-806X", "Natural Language & Linguistic Theory"],
      ["0022-2267", "Journal of Linguistics"],
      ["0749-596X", "Journal of Memory and Language"],
      ["0142-6001", "Applied Linguistics"],
    ],
  },
  "hum-art-design-dh": {
    parentId: "humanities-arts-flagship",
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    fieldIds: ["12"],
    name: "数字人文、艺术史、建筑与设计顶刊池 (DSH / Art Bulletin / October / Design Studies / Leonardo)",
    shortName: "数字人文、艺术史、建筑与设计顶刊",
    disciplineTag: "数字人文/艺术/设计",
    description:
      "涵盖 Digital Scholarship in the Humanities、Art Bulletin、October、Art History、JSAH、Design Studies 与 Leonardo。",
    edition: "Arts & DH 12",
    totalByYear: { "2021": 520, "2022": 535, "2023": 555, "2024": 575, "2025": 605, "2026": 570 },
    venues: [
      ["2055-7671", "Digital Scholarship in the Humanities"],
      ["0004-3079", "The Art Bulletin"],
      ["0162-2870", "October"],
      ["0141-6790", "Art History"],
      ["0037-9808", "Journal of the Society of Architectural Historians"],
      ["1326-4826", "Architectural Theory Review"],
      ["0142-694X", "Design Studies"],
      ["0024-094X", "Leonardo"],
      ["0021-8529", "Journal of Aesthetics and Art Criticism"],
      ["0007-0904", "The British Journal of Aesthetics"],
      ["0277-9269", "The Journal of Musicology"],
      ["0148-2076", "19th-Century Music"],
    ],
  },
};

const sumYears = (pools) => {
  const out = { "2021": 0, "2022": 0, "2023": 0, "2024": 0, "2025": 0, "2026": 0 };
  for (const p of pools) {
    for (const y of Object.keys(out)) {
      out[y] += p.totalByYear?.[y] || 0;
    }
  }
  return out;
};

const REALM_FLAGSHIP_DEFS = [
  {
    id: "math-stats-flagship",
    parentId: "field-math-formal",
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    fieldIds: ["26", "18"],
    name: "数学、统计与运筹顶刊全集 (50 刊 · 纯数天王 + 概率统计 + SIAM/运筹)",
    shortName: "数学、统计与运筹顶刊全集",
    disciplineTag: "数学/统计/运筹",
    description:
      "全量汇总基础数学与代数几何 (18刊)、概率与数理统计 (16刊)、计算数学/运筹/形式逻辑 (16刊) 共 50 本权威顶刊。",
    edition: "Math & Stats 50",
    childIds: ["math-pure-alg", "math-prob-stats", "math-opt-applied"],
  },
  {
    id: "phys-earth-flagship",
    parentId: "field-phys-earth",
    realmId: "phys-earth",
    defaultPreprint: "arxiv",
    fieldIds: ["31", "16", "19"],
    name: "物理、化学与地球科学顶刊全集 (72 刊 · PRL/ApJ + JACS/Angew + Nat Geosci)",
    shortName: "物理、化学与地球科学顶刊全集",
    disciplineTag: "物理/化学/地球",
    description:
      "汇总物理量子与天文 (25刊)、化学催化与分子 (24刊)、地球与气候变化 (23刊) 共 72 本国际权威旗舰期刊。",
    edition: "Phys / Chem / Earth 72",
    childIds: ["phys-astro-flagship", "phys-mat-chem", "earth-climate-flagship"],
  },
  {
    id: "eng-mat-energy-flagship",
    parentId: "field-eng-traditional",
    realmId: "eng-mat-energy",
    defaultPreprint: "arxiv",
    fieldIds: ["22", "25", "21", "15"],
    name: "工程、芯片、材料与能源顶刊全集 (68 刊 · Nat Electron/Robot + Adv Mater + Joule)",
    shortName: "工程、芯片、材料与能源顶刊全集",
    disciplineTag: "工科/芯片/材料/能源",
    description:
      "汇总芯片光电子 (17刊)、机器人机械控制 (18刊)、先进材料纳米 (17刊)、清洁能源化工土木 (16刊) 共 68 本权威顶刊。",
    edition: "Eng / Mat / Energy 68",
    childIds: [
      "eng-mfg-ic-flagship",
      "eng-robotics-control",
      "eng-materials-flagship",
      "eng-energy-civil",
    ],
  },
  {
    id: "life-agri-flagship",
    parentId: "field-agri-ecology",
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    fieldIds: ["13", "11", "23", "24", "34"],
    name: "生命科学、农林与生态顶刊全集 (58 刊 · Mol Cell/Nat Biotech + ISME + Plant Cell)",
    shortName: "生命科学、农林与生态顶刊全集",
    disciplineTag: "生命/农林/生态",
    description:
      "汇总分子细胞遗传 (22刊)、微生物进化生态 (18刊)、农林作物与食品土壤 (18刊) 共 58 本权威顶刊。",
    edition: "Life & Agri 58",
    childIds: ["life-mol-cell-gen", "life-micro-evo-eco", "agri-eco-flagship"],
  },
  {
    id: "biomed-neuro",
    parentId: "field-med-life",
    realmId: "med-neuro",
    defaultPreprint: "medrxiv",
    fieldIds: ["27", "30", "28", "32", "29", "35", "36"],
    name: "临床医学、药学与脑心理顶刊全集 (68 刊 · NEJM/Lancet + Immunity + Neuron + TiCS)",
    shortName: "临床医学、药学与脑心理顶刊全集",
    disciplineTag: "医学/药学/神经/心理",
    description:
      "汇总临床肿瘤心内 (20刊)、免疫新药公卫 (16刊)、神经与脑成像 (16刊)、心理与认知行为 (16刊) 共 68 本权威顶刊。",
    edition: "Med / Neuro / Psych 68",
    childIds: [
      "med-clinical-general",
      "med-immuno-pharma-pub",
      "med-neuro-flagship",
      "med-psych-cognitive",
    ],
  },
  {
    id: "econ-law-soc-flagship",
    parentId: "field-econ-soc-hum",
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    fieldIds: ["20", "14", "33"],
    name: "经济、管理、法政与社科顶刊全集 (66 刊 · Top5 Econ + UTD24 + HLR/APSR + ASR)",
    shortName: "经济、管理、法政与社科顶刊全集",
    disciplineTag: "经济/管理/法政/社科",
    description:
      "汇总经济金融 (18刊)、UTD24 工商管科 (18刊)、法学评论与政管 (16刊)、社会人口传播教育 (14刊) 共 66 本权威顶刊。",
    edition: "Econ / Mgmt / Law / Soc 66",
    childIds: [
      "econ-mgmt-soc",
      "mgmt-mkt-is-flagship",
      "law-policy-flagship",
      "soc-comm-edu-flagship",
    ],
  },
  {
    id: "humanities-arts-flagship",
    parentId: "field-humanities-arts",
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    fieldIds: ["12"],
    name: "文史哲、语言、考古与艺术顶刊全集 (54 刊 · Philos Rev/AHR/PMLA/Language/DSH)",
    shortName: "文史哲、语言、考古与艺术顶刊全集",
    disciplineTag: "哲学/历史/文学/艺术",
    description:
      "汇总哲学伦理 (14刊)、历史考古科学史 (14刊)、语言学与文学批评 (14刊)、数字人文建筑艺术设计 (12刊) 共 54 本 AHCI 核心顶刊。",
    edition: "Humanities & Arts 54",
    childIds: [
      "hum-phil-ethics",
      "hum-hist-arch",
      "hum-lit-ling",
      "hum-art-design-dh",
    ],
  },
];

// Validate all ISSNs and uniqueness across CNS + all 26 non-CS Depth-3 subfield pools
const badIssns = [];
const issnOwner = new Map();
const duplicateIssns = [];

const checkVenues = (poolId, venues) => {
  for (const [issn, name] of venues) {
    if (!isValidIssn(issn)) {
      badIssns.push(`${poolId}: ${issn} (${name})`);
    }
    if (issnOwner.has(issn)) {
      duplicateIssns.push(`${issn} (${name}) duplicated in ${issnOwner.get(issn)} & ${poolId}`);
    } else {
      issnOwner.set(issn, poolId);
    }
  }
};

checkVenues("cns-flagship", CNS_VENUES);
for (const [id, spec] of Object.entries(REALM_SUBFIELDS)) {
  checkVenues(id, spec.venues);
}

if (badIssns.length > 0) {
  console.error("Invalid ISSN check digits found:\n" + badIssns.join("\n"));
  process.exit(1);
}
if (duplicateIssns.length > 0) {
  console.error("Duplicate ISSNs across pools found:\n" + duplicateIssns.join("\n"));
  process.exit(1);
}

for (const filePath of FILES) {
  if (!fs.existsSync(filePath)) {
    console.warn(`Skipping missing file: ${filePath}`);
    continue;
  }
  const catalog = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const oldById = new Map((catalog.pools || []).map((p) => [p.id, p]));
  const sourceYearCounts = catalog.sourceYearCounts || {};
  const sourceOwner = catalog.sourceOwner || {};

  // Build cs-se-hci-theory from remaining uniqueSourceIds in ccf-a
  const oldCcfA = oldById.get("ccf-a");
  const oldAiCore = oldById.get("ai-core");
  const oldCvCgMm = oldById.get("cv-cg-mm");
  const oldNlpIrWeb = oldById.get("nlp-ir-web");
  const oldSysSecDb = oldById.get("sys-sec-db");

  const coveredCsIds = new Set([
    ...(oldAiCore?.uniqueSourceIds || []),
    ...(oldCvCgMm?.uniqueSourceIds || []),
    ...(oldNlpIrWeb?.uniqueSourceIds || []),
    ...(oldSysSecDb?.uniqueSourceIds || []),
  ]);
  const remCsIds = (oldCcfA?.uniqueSourceIds || []).filter((sid) => !coveredCsIds.has(sid));
  const remCsTotalByYear = { "2021": 0, "2022": 0, "2023": 0, "2024": 0, "2025": 0, "2026": 0 };
  for (const sid of remCsIds) {
    const sc = sourceYearCounts[sid] || {};
    for (const y of Object.keys(remCsTotalByYear)) {
      remCsTotalByYear[y] += Number(sc[y] || 0);
    }
  }
  const remUniqueAbbrs = new Set(remCsIds.map((sid) => sourceOwner[sid]?.abbr || sid));

  const buildSubPoolObj = (id, spec) => ({
    id,
    group: "cross_flagship",
    kind: "venue_curated",
    name: spec.name,
    shortName: spec.shortName,
    disciplineTag: spec.disciplineTag,
    description: spec.description,
    edition: spec.edition,
    venueCount: spec.venues.length,
    uniqueSourceIds: [],
    issns: spec.venues.map((v) => v[0]),
    issnGlossary: makeGlossary(spec.venues),
    fieldIds: spec.fieldIds,
    hasDomainsBreakdown: false,
    totalByYear: spec.totalByYear,
    realmId: spec.realmId,
    defaultPreprint: spec.defaultPreprint,
    parentId: spec.parentId,
    treeDepth: 3,
    needsLiveDenom: true,
  });

  const subPoolObjs = Object.fromEntries(
    Object.entries(REALM_SUBFIELDS).map(([id, spec]) => [id, buildSubPoolObj(id, spec)])
  );

  const flagshipObjs = Object.fromEntries(
    REALM_FLAGSHIP_DEFS.map((def) => {
      const childPools = def.childIds.map((cid) => subPoolObjs[cid]);
      const unionIssns = Array.from(new Set(childPools.flatMap((c) => c.issns || [])));
      const unionGlossary = childPools.flatMap((c) => c.issnGlossary || []);
      return [
        def.id,
        {
          id: def.id,
          group: "cross_flagship",
          kind: "venue_curated",
          name: def.name,
          shortName: def.shortName,
          disciplineTag: def.disciplineTag,
          description: def.description,
          edition: def.edition,
          venueCount: unionIssns.length,
          uniqueSourceIds: [],
          issns: unionIssns,
          issnGlossary: unionGlossary,
          fieldIds: def.fieldIds,
          hasDomainsBreakdown: false,
          totalByYear: sumYears(childPools),
          realmId: def.realmId,
          defaultPreprint: def.defaultPreprint,
          parentId: def.parentId,
          treeDepth: 2,
          needsLiveDenom: true,
        },
      ];
    })
  );

  // Ordered 48-pool tree + 4 hidden legacy field aliases
  const treeList = [
    // Depth 0 Root
    {
      id: "field-all-global",
      group: "global_fields",
      kind: "openalex_field",
      name: "OpenAlex 全球全学科总库 (26 个一级学科全量 DOI 文献)",
      shortName: "全库 · 全球全学科总库",
      disciplineTag: "全球全学科 26 域",
      description:
        "覆盖 OpenAlex 全部 26 个一级学科 (Field 11–36) 的 2.5 亿+ 全球学术出版物，作为跨学科全局最高层级分母。",
      edition: "OpenAlex All 26 Fields",
      venueCount: 26,
      uniqueSourceIds: [],
      fieldIds: [],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 7420000,
        "2022": 7680000,
        "2023": 8120000,
        "2024": 8590000,
        "2025": 9140000,
        "2026": 8860000,
      },
      defaultPreprint: "arxiv",
      parentId: null,
      treeDepth: 0,
      needsLiveDenom: true,
    },

    // Depth 1 Cross-Disciplinary Flagships (direct child of Global Root)
    {
      id: "cns-flagship",
      group: "cross_flagship",
      kind: "venue_curated",
      name: "CNS 与综合科学顶刊池 (Nature / Science / Cell / PNAS / Nat Commun / Sci Adv / NSR)",
      shortName: "CNS 与综合科学顶刊",
      disciplineTag: "跨学科综合顶刊",
      description:
        "涵盖 Nature、Science、Cell、PNAS、Nature Communications、Science Advances、National Science Review、Science Bulletin、Research、The Innovation、eLife 等 15 本全学科最高能见度综合顶刊。",
      edition: "CNS & Multi 15",
      venueCount: CNS_VENUES.length,
      uniqueSourceIds: oldById.get("cns-flagship")?.uniqueSourceIds || [],
      issns: CNS_VENUES.map((v) => v[0]),
      issnGlossary: makeGlossary(CNS_VENUES),
      fieldIds: [],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 35400,
        "2022": 36200,
        "2023": 37900,
        "2024": 39800,
        "2025": 42100,
        "2026": 40200,
      },
      realmId: "life-agri",
      secondaryRealmIds: ["med-neuro", "phys-earth"],
      defaultPreprint: "biorxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },

    // I. Math & Formal Systems
    {
      id: "field-math-formal",
      group: "global_fields",
      kind: "openalex_field",
      name: "I · OpenAlex 全库：数学、概率统计与决策运筹 (Fields 26, 18)",
      shortName: "I · 全库：数学与形式系统",
      disciplineTag: "数学/统计/决策 (F26,18)",
      description:
        "互斥切分 OpenAlex 数学 (26) 与决策科学 (18) 全量文献，用于观察纯数证明、概率统计与运筹优化全局演化。",
      edition: "OpenAlex Fields 26|18",
      venueCount: 2,
      uniqueSourceIds: [],
      fieldIds: ["26", "18"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 215000,
        "2022": 221000,
        "2023": 234000,
        "2024": 251000,
        "2025": 276000,
        "2026": 268000,
      },
      realmId: "math-systems",
      defaultPreprint: "arxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["math-stats-flagship"],
    subPoolObjs["math-pure-alg"],
    subPoolObjs["math-prob-stats"],
    subPoolObjs["math-opt-applied"],

    // II. Computing & Intelligence
    {
      id: "field-cs-eng",
      group: "global_fields",
      kind: "openalex_field",
      name: "II · OpenAlex 全库：计算机与智能科学 (Field 17)",
      shortName: "II · 全库：计算机与智能科学",
      disciplineTag: "计算机全库 (F17)",
      description:
        "互斥归属 OpenAlex 计算机科学 (17) 全量文献，将工程技术 (22) 剥离至第 IV 总域后纯粹反映全球计算研究趋势。",
      edition: "OpenAlex Field 17",
      venueCount: 1,
      uniqueSourceIds: [],
      fieldIds: ["17"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 654000,
        "2022": 688000,
        "2023": 745000,
        "2024": 818000,
        "2025": 902000,
        "2026": 878000,
      },
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    {
      ...oldCcfA,
      group: "cs_venues",
      kind: "venue_curated",
      name: "计算机顶会与期刊全集 (CCF-A 第七版 95 刊会 / 100 规范 ID)",
      shortName: "计算机顶会与期刊全集 (CCF-A)",
      disciplineTag: "计算机全领域",
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "field-cs-eng",
      treeDepth: 2,
      needsLiveDenom: false,
    },
    {
      ...oldAiCore,
      shortName: "AI 核心顶会与顶刊",
      group: "cs_venues",
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "ccf-a",
      treeDepth: 3,
    },
    {
      ...oldCvCgMm,
      shortName: "视觉、图形与多媒体顶会",
      group: "cs_venues",
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "ccf-a",
      treeDepth: 3,
    },
    {
      ...oldNlpIrWeb,
      shortName: "语言、检索与 Web 顶会",
      group: "cs_venues",
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "ccf-a",
      treeDepth: 3,
    },
    {
      ...oldSysSecDb,
      shortName: "系统、网络、安全与数据库顶会",
      group: "cs_venues",
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "ccf-a",
      treeDepth: 3,
    },
    {
      id: "cs-se-hci-theory",
      group: "cs_venues",
      kind: "venue_curated",
      name: "软件工程、编程语言、人机交互与计算机理论顶会池 (PLDI / POPL / ICSE / SOSP / CHI / STOC)",
      shortName: "软件工程、人机交互与理论顶会",
      disciplineTag: "软工/HCI/理论",
      description:
        "汇聚 CCF-A 其余核心分枝：软件工程与编程语言、体系结构旗舰 (SOSP/OSDI)、人机交互 (CHI/UbiComp) 与理论计算机 (STOC/FOCS/LICS)。",
      edition: "CCF-A SE/HCI/Theory",
      venueCount: remUniqueAbbrs.size || remCsIds.length,
      uniqueSourceIds: remCsIds,
      fieldIds: [],
      hasDomainsBreakdown: false,
      totalByYear: remCsTotalByYear,
      realmId: "cs-ai",
      defaultPreprint: "arxiv",
      parentId: "ccf-a",
      treeDepth: 3,
    },

    // III. Physical, Chemical & Earth Sciences
    {
      id: "field-phys-earth",
      group: "global_fields",
      kind: "openalex_field",
      name: "III · OpenAlex 全库：物理、化学与地球行星科学 (Fields 31, 16, 19)",
      shortName: "III · 全库：物理、化学与地球科学",
      disciplineTag: "物化地全库 (F31,16,19)",
      description:
        "互斥归属 OpenAlex 物理与天文 (31)、化学 (16) 及地球与行星科学 (19) 全量基础科学研究文献。",
      edition: "OpenAlex Fields 31|16|19",
      venueCount: 3,
      uniqueSourceIds: [],
      fieldIds: ["31", "16", "19"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 890000,
        "2022": 924000,
        "2023": 972000,
        "2024": 1030000,
        "2025": 1105000,
        "2026": 1068000,
      },
      realmId: "phys-earth",
      defaultPreprint: "chemrxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["phys-earth-flagship"],
    subPoolObjs["phys-astro-flagship"],
    subPoolObjs["phys-mat-chem"],
    subPoolObjs["earth-climate-flagship"],

    // IV. Engineering, Materials & Energy Systems
    {
      id: "field-eng-traditional",
      group: "global_fields",
      kind: "openalex_field",
      name: "IV · OpenAlex 全库：工程、材料、能源与化学工程 (Fields 22, 25, 21, 15)",
      shortName: "IV · 全库：工程、材料与能源系统",
      disciplineTag: "工科材料能源 (F22,25,21,15)",
      description:
        "互斥汇总 OpenAlex 工程 (22)、材料科学 (25)、能源 (21) 与化学工程 (15) 全球应用工程与工业体系全库。",
      edition: "OpenAlex Fields 22|25|21|15",
      venueCount: 4,
      uniqueSourceIds: [],
      fieldIds: ["22", "25", "21", "15"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 1080000,
        "2022": 1135000,
        "2023": 1210000,
        "2024": 1305000,
        "2025": 1410000,
        "2026": 1375000,
      },
      realmId: "eng-mat-energy",
      defaultPreprint: "arxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["eng-mat-energy-flagship"],
    subPoolObjs["eng-mfg-ic-flagship"],
    subPoolObjs["eng-robotics-control"],
    subPoolObjs["eng-materials-flagship"],
    subPoolObjs["eng-energy-civil"],

    // V. Life Sciences, Agriculture & Ecology
    {
      id: "field-agri-ecology",
      group: "global_fields",
      kind: "openalex_field",
      name: "V · OpenAlex 全库：生命科学、农林与环境生态 (Fields 13, 11, 23, 24, 34)",
      shortName: "V · 全库：生命、农林与生态科学",
      disciplineTag: "生命农林生态 (F13,11,23,24,34)",
      description:
        "互斥归属 OpenAlex 生化遗传与分子生物学 (13)、农林生物 (11)、环境科学 (23)、免疫微生物 (24) 及兽医学 (34) 全量生命科学底座。",
      edition: "OpenAlex Fields 13|11|23|24|34",
      venueCount: 5,
      uniqueSourceIds: [],
      fieldIds: ["13", "11", "23", "24", "34"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 1180000,
        "2022": 1225000,
        "2023": 1285000,
        "2024": 1360000,
        "2025": 1445000,
        "2026": 1395000,
      },
      realmId: "life-agri",
      defaultPreprint: "biorxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["life-agri-flagship"],
    subPoolObjs["life-mol-cell-gen"],
    subPoolObjs["life-micro-evo-eco"],
    subPoolObjs["agri-eco-flagship"],

    // VI. Medicine, Clinical Health & Neuroscience
    {
      id: "field-med-life",
      group: "global_fields",
      kind: "openalex_field",
      name: "VI · OpenAlex 全库：医药、临床健康与脑神经科学 (Fields 27, 30, 28, 32, 29, 35, 36)",
      shortName: "VI · 全库：医药、临床与脑科学",
      disciplineTag: "医药与脑科学 (F27,30,28,32,29,35,36)",
      description:
        "互斥汇总医学 (27)、药理学 (30)、神经科学 (28)、心理学 (32)、护理 (29)、牙科 (35) 与卫生保健 (36) 全球临床医药大盘。",
      edition: "OpenAlex Fields 27|30|28|32|29|35|36",
      venueCount: 7,
      uniqueSourceIds: [],
      fieldIds: ["27", "30", "28", "32", "29", "35", "36"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 1820000,
        "2022": 1875000,
        "2023": 1955000,
        "2024": 2050000,
        "2025": 2165000,
        "2026": 2095000,
      },
      realmId: "med-neuro",
      defaultPreprint: "medrxiv",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["biomed-neuro"],
    subPoolObjs["med-clinical-general"],
    subPoolObjs["med-immuno-pharma-pub"],
    subPoolObjs["med-neuro-flagship"],
    subPoolObjs["med-psych-cognitive"],

    // VII. Economics, Management, Law & Social Sciences
    {
      id: "field-econ-soc-hum",
      group: "global_fields",
      kind: "openalex_field",
      name: "VII · OpenAlex 全库：经济金融、工商管理与法政社科 (Fields 20, 14, 33)",
      shortName: "VII · 全库：经济、法政与社会科学",
      disciplineTag: "经管法社全库 (F20,14,33)",
      description:
        "互斥归属经济学与计量金融 (20)、工商管理与会计 (14) 及法政社会学科学 (33) 全量社科语料库（已剥离人文学科 12）。",
      edition: "OpenAlex Fields 20|14|33",
      venueCount: 3,
      uniqueSourceIds: [],
      fieldIds: ["20", "14", "33"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 1240000,
        "2022": 1290000,
        "2023": 1365000,
        "2024": 1445000,
        "2025": 1535000,
        "2026": 1490000,
      },
      realmId: "econ-soc-law",
      defaultPreprint: "ssrn",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: true,
    },
    flagshipObjs["econ-law-soc-flagship"],
    subPoolObjs["econ-mgmt-soc"],
    subPoolObjs["mgmt-mkt-is-flagship"],
    subPoolObjs["law-policy-flagship"],
    subPoolObjs["soc-comm-edu-flagship"],

    // VIII. Humanities, History, Philosophy & Arts
    {
      id: "field-humanities-arts",
      group: "global_fields",
      kind: "openalex_field",
      name: "VIII · OpenAlex 全库：人文、历史、哲学与艺术 (Field 12)",
      shortName: "VIII · 全库：人文、历史与艺术哲学",
      disciplineTag: "人文艺术全库 (F12)",
      description:
        "互斥独立 OpenAlex 艺术与人文学科 (12) 全库出版物，配合 13.5 年长引用半衰期公平校准观测人文社科前沿演化。",
      edition: "OpenAlex Field 12",
      venueCount: 1,
      uniqueSourceIds: [],
      fieldIds: ["12"],
      hasDomainsBreakdown: false,
      totalByYear: {
        "2021": 312000,
        "2022": 324000,
        "2023": 342000,
        "2024": 368000,
        "2025": 395000,
        "2026": 385000,
      },
      realmId: "humanities-arts",
      defaultPreprint: "ssrn",
      parentId: "field-all-global",
      treeDepth: 1,
      needsLiveDenom: false,
    },
    flagshipObjs["humanities-arts-flagship"],
    subPoolObjs["hum-phil-ethics"],
    subPoolObjs["hum-hist-arch"],
    subPoolObjs["hum-lit-ling"],
    subPoolObjs["hum-art-design-dh"],
  ].map((p, idx) => ({ ...p, treeOrder: idx }));

  // Verify tree invariants
  const visibleMap = new Map(treeList.map((p) => [p.id, p]));
  const allCoveredFields = [];
  for (const p of treeList) {
    if (p.treeDepth === 0) {
      if (p.parentId !== null) throw new Error(`Root ${p.id} must have parentId=null`);
    } else {
      const parent = visibleMap.get(p.parentId);
      if (!parent) throw new Error(`Missing parent ${p.parentId} for ${p.id}`);
      if (parent.treeDepth !== p.treeDepth - 1) {
        throw new Error(`Invalid treeDepth: ${p.id} (${p.treeDepth}) -> parent ${parent.id} (${parent.treeDepth})`);
      }
    }
    if (p.treeDepth === 1 && p.kind === "openalex_field") {
      allCoveredFields.push(...p.fieldIds);
    }
  }
  const expectedFields = Array.from({ length: 26 }, (_, i) => String(11 + i));
  const coveredSet = new Set(allCoveredFields);
  if (allCoveredFields.length !== 26 || coveredSet.size !== 26 || expectedFields.some((f) => !coveredSet.has(f))) {
    throw new Error(`MECE Field partition failed! Got: ${allCoveredFields.join(",")}`);
  }

  // Keep the 4 legacy overlapping OpenAlex field IDs hidden from UI tree so old bookmarks & packs remain valid
  const LEGACY_HIDDEN_IDS = [
    "field-phys-math",
    "field-earth-climate",
    "field-chem-mat-energy",
    "field-neuro-psych",
  ];
  const hiddenLegacyPools = LEGACY_HIDDEN_IDS.map((id, idx) => {
    const prev = oldById.get(id);
    if (!prev) throw new Error(`Expected legacy pool ${id} missing`);
    return {
      ...prev,
      hiddenFromTree: true,
      parentId: undefined,
      treeDepth: undefined,
      treeOrder: 900 + idx,
    };
  });

  catalog.pools = [...treeList, ...hiddenLegacyPools];

  // Ensure existing packs still resolve every poolId
  const indexJson = JSON.parse(fs.readFileSync(path.join(ROOT, "public/packs/index.json"), "utf8"));
  const allPoolIds = new Set(catalog.pools.map((p) => p.id));
  for (const card of indexJson) {
    if (!allPoolIds.has(card.poolId)) {
      throw new Error(`Pack ${card.packId} references missing poolId ${card.poolId}`);
    }
  }

  fs.writeFileSync(filePath, JSON.stringify(catalog, null, 2) + "\n", "utf8");
  const totalFlagshipVenues =
    CNS_VENUES.length +
    (oldCcfA?.venueCount || 95) +
    REALM_FLAGSHIP_DEFS.reduce((acc, d) => acc + flagshipObjs[d.id].venueCount, 0);
  console.log(
    `Built ${path.relative(ROOT, filePath)}: ${treeList.length} tree nodes + ${hiddenLegacyPools.length} hidden legacy aliases = ${catalog.pools.length} pools; total flagship venues = ${totalFlagshipVenues}`
  );
}
