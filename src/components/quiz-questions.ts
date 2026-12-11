export interface QuizQuestion {
  qNumber: number;
  sourceItemNumber: number;
  situationTitle: string;
  situationLines: string[];
  questionBeforeBlank: string;
  questionAfterBlank: string;
  options: string[];
  correctAnswer: string;
  tetrominoClass: string;
  speechKeywords: string[];
  rationale: string;
}

const SAN_JOSE = [
  "Barangay San Jose shifted from a small farming village into a commercial and industrial hub.",
  "Native residents value farming ties; incoming factory workers prioritize access, safety, and public services.",
  "A local non-governmental organization plans a project to connect both groups.",
];
const MALIGAYA = [
  "Barangay Maligaya is a rural fishing village guided by elder councils and neighborly cooperation.",
  "Barangay Metro Heights is an urban gated subdivision run by a Homeowners Association and private contractors.",
];
const MABINI = [
  "A river in Barangay Mabini is polluted by household waste and factory runoff.",
  "Youth groups, local vendors, and researchers teamed up to restore the waterway.",
];
const YOUTH = [
  "Typhoons cause flash floods in low-income coastal areas, damaging homes and livelihoods.",
  "High school students in the humanities and social sciences strand started tree planting, flood alerts, and council advocacy.",
];

const T = {
  SJ: "Barangay San Jose: Suburban Transition",
  ML: "Barangay Maligaya vs. Barangay Metro Heights",
  MB: "Barangay Mabini: River Clean-Up Project",
  YC: "Youth for Climate Resiliency",
};

type Item = [title: string, lines: string[], before: string, after: string, correct: string, distractors: string[], rationale: string, cls: string, keywords: string[]];

const ITEMS: Item[] = [
  [T.SJ, SAN_JOSE, "Which perspective fits this description? The ", " views the community primarily as a network of social interactions, shared norms, and values built through daily relationships among residents.",
    "Social Science Perspective", ["Institutional Perspective", "Civil Society Perspective", "Market Economy Perspective"],
    "Views the community primarily as a network of social interactions, shared norms, and values built through daily relationships among residents.",
    "bg-cyan-500 border-cyan-300 text-slate-950 shadow-cyan-500/40", ["social science", "interactions", "norms"]],
  [T.SJ, SAN_JOSE, "Which project best connects native residents and new workers? ", "",
    "Conducting a heritage and livelihood fair organized jointly by native residents and new workers", ["Holding separate meetings for each group to avoid any conflict", "Letting factory owners decide every community activity", "Offering prizes only to residents who stop farming"],
    "Fosters shared identity and mutual contribution across distinct groups.",
    "bg-emerald-500 border-emerald-300 text-slate-950 shadow-emerald-500/40", ["heritage", "fair", "jointly"]],
  [T.ML, MALIGAYA, "During an abrupt typhoon, how do the two barangays' structures differ? ", "",
    "Informal networks enable rapid, highly empathetic mutual assistance (bayanihan), whereas formal HOAs provide structured resource mobilization and clear lines of administrative accountability",
    ["Formal HOAs always respond faster and more warmly than neighbors", "Informal networks stop being useful once officials arrive", "Both structures work in exactly the same way in every disaster"],
    "Contrasts the functional strengths of informal versus formal community structures during abrupt disasters.",
    "bg-purple-500 border-purple-300 text-white shadow-purple-500/40", ["bayanihan", "informal", "accountability"]],
  [T.ML, MALIGAYA, "Why should planners recognize community diversity before launching programs? ", "",
    "It ensures interventions address unique cultural, socio-economic, and structural needs without marginalizing subgroups",
    ["It lets planners copy one identical program into every barangay", "It helps planners serve only the largest group", "It removes the need to consult residents"],
    "Explains why recognizing community diversity matters before launching programs.",
    "bg-amber-400 border-amber-200 text-slate-950 shadow-amber-400/40", ["diversity", "cultural", "subgroups"]],
  [T.ML, MALIGAYA, "The capacity of individuals or groups to influence decision-making processes and direct community actions is called ", ".",
    "Community Power", ["Community Engagement", "Community Diversity", "Community Boundary"],
    "Refers to the capacity of individuals or groups to influence decision-making processes and direct community actions.",
    "bg-rose-500 border-rose-300 text-white shadow-rose-500/40", ["power", "influence", "decision"]],
  [T.MB, MABINI, "Working collaboratively with and through groups affiliated by proximity, special interest, or shared situations to address well-being is called ", ".",
    "Community Engagement", ["Community Power", "Passive Citizenship", "Individualism"],
    "Describes working collaboratively with and through groups affiliated by proximity, special interest, or shared situations to address well-being.",
    "bg-blue-500 border-blue-300 text-white shadow-blue-500/40", ["engagement", "collaboratively", "groups"]],
  [T.MB, MABINI, "A resident joins the river clean-up. Which statement best shows the interdependence of self and community? ", "",
    "The individual recognizes that personal health and quality of life are directly tied to the collective health and environmental integrity of the community",
    ["The individual joins only to be paid for each hour of work", "The individual cares only that their own house looks clean", "The individual joins only because a fine was threatened"],
    "Shows the interdependence of self and community.",
    "bg-lime-400 border-lime-200 text-slate-950 shadow-lime-400/40", ["health", "collective", "environmental"]],
  [T.YC, YOUTH, "Which plan best addresses coastal plastic waste through youth action, solidarity, and advocacy? ", "",
    "An integrated program combining community-wide waste sorting, youth-led policy lobbying at the barangay council, and establishing a circular eco-brick livelihood model",
    ["A one-day beach clean-up posted on social media", "A petition asking only national agencies to act", "A school poster contest about plastic"],
    "Synthesizes youth action, solidarity, and advocacy into a comprehensive coastal plastic-waste framework.",
    "bg-orange-500 border-orange-300 text-slate-950 shadow-orange-500/40", ["integrated", "eco-brick", "lobbying"]],
  [T.YC, YOUTH, "How can the students connect their local resilience work to national and global development? ", "",
    "By sharing data, best practices, and advocacy models through youth networks to inspire similar grassroots actions nationwide and globally",
    ["By keeping their methods private to stay ahead of other schools", "By waiting for foreign groups to fund every project", "By focusing only on their own street"],
    "Connects local youth resilience work to broader national and global development.",
    "bg-teal-400 border-teal-200 text-slate-950 shadow-teal-400/40", ["sharing", "networks", "globally"]],
  [T.YC, YOUTH, "Mutual support across geographical, sectoral, and national boundaries to address global challenges such as climate change is called ", ".",
    "Global Solidarity", ["Local Autonomy", "National Sovereignty", "Individualism"],
    "Expresses mutual support across geographical, sectoral, and national boundaries to address global challenges such as climate change.",
    "bg-fuchsia-500 border-fuchsia-300 text-white shadow-fuchsia-500/40", ["global", "solidarity", "boundaries"]],
];

// Correct-answer position varies per item so it is never always "Block 1".
const POSITIONS = [0, 2, 1, 3, 2, 0, 3, 1, 2, 0];

export const QUESTIONS_1_TO_10: QuizQuestion[] = ITEMS.map(([situationTitle, situationLines, questionBeforeBlank, questionAfterBlank, correctAnswer, distractors, rationale, tetrominoClass, speechKeywords], i) => {
  const options = [...distractors];
  options.splice(POSITIONS[i] ?? 0, 0, correctAnswer);
  return { qNumber: i + 1, sourceItemNumber: i + 1, situationTitle, situationLines, questionBeforeBlank, questionAfterBlank, options, correctAnswer, tetrominoClass, speechKeywords, rationale };
});
