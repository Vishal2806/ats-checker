const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by", "can",
  "could", "did", "do", "does", "for", "from", "had", "has", "have", "how", "i",
  "if", "in", "into", "is", "it", "its", "may", "might", "must", "not", "of", "on",
  "or", "our", "should", "so", "such", "than", "that", "the", "their", "then",
  "these", "this", "those", "to", "was", "we", "were", "what", "when", "where",
  "which", "who", "why", "will", "with", "would", "you", "your"
]);

const SKILL_GROUPS = [
  {
    category: "Frontend",
    terms: [
      "react", "redux", "javascript", "typescript", "html", "css", "tailwind",
      "next.js", "vite", "webpack", "accessibility", "responsive"
    ]
  },
  {
    category: "Backend",
    terms: [
      "node", "node.js", "express", "api", "rest", "graphql", "mongodb", "mongoose",
      "postgresql", "sql", "redis", "authentication", "authorization"
    ]
  },
  {
    category: "Cloud and DevOps",
    terms: [
      "aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "github actions",
      "deployment", "linux", "nginx", "serverless"
    ]
  },
  {
    category: "Data and AI",
    terms: [
      "python", "machine learning", "ai", "llm", "nlp", "data", "analytics",
      "pandas", "tensorflow", "pytorch", "prompt"
    ]
  },
  {
    category: "Product and Collaboration",
    terms: [
      "agile", "scrum", "jira", "leadership", "stakeholder", "communication",
      "documentation", "ownership", "mentoring"
    ]
  }
];

const SECTION_PATTERNS = [
  { name: "Summary", pattern: /\b(summary|profile|objective)\b/i },
  { name: "Experience", pattern: /\b(experience|employment|work history|professional experience)\b/i },
  { name: "Projects", pattern: /\b(projects|portfolio)\b/i },
  { name: "Skills", pattern: /\b(skills|technical skills|technologies)\b/i },
  { name: "Education", pattern: /\b(education|degree|university|college)\b/i },
  { name: "Certifications", pattern: /\b(certifications|certificates|licenses)\b/i }
];

const ACTION_VERBS = [
  "built", "created", "designed", "developed", "delivered", "improved", "increased",
  "reduced", "optimized", "launched", "led", "owned", "implemented", "automated",
  "migrated", "integrated", "deployed", "managed"
];

const normalizeText = (text = "") =>
  text
    .toLowerCase()
    .replace(/[^\w+#./ -]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (text = "") =>
  normalizeText(text)
    .split(/\s+/)
    .map((word) => word.replace(/^[^a-z0-9+#.]+|[^a-z0-9+#.]+$/gi, ""))
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

const unique = (items) => [...new Set(items.filter(Boolean))];

const getFrequencyMap = (words) =>
  words.reduce((map, word) => {
    map.set(word, (map.get(word) || 0) + 1);
    return map;
  }, new Map());

export const extractKeywords = (text, limit = 28) => {
  const frequencies = getFrequencyMap(tokenize(text));

  return [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word);
};

export const extractSkills = (text) => {
  const normalized = normalizeText(text);

  return SKILL_GROUPS.map((group) => ({
    category: group.category,
    skills: group.terms.filter((term) => normalized.includes(term.toLowerCase()))
  })).filter((group) => group.skills.length > 0);
};

export const calculateMatchPercentage = (jobDescription, resumeText) => {
  const jobKeywords = extractKeywords(jobDescription, 40);
  const resumeWords = new Set(tokenize(resumeText));

  if (!jobKeywords.length || !resumeWords.size) return 0;

  const matched = jobKeywords.filter((keyword) => resumeWords.has(keyword));
  return Math.round((matched.length / jobKeywords.length) * 100);
};

const scoreResumeSections = (resumeText) =>
  SECTION_PATTERNS.map((section) => ({
    name: section.name,
    present: section.pattern.test(resumeText)
  }));

const detectImpactSignals = (resumeText) => {
  const normalized = normalizeText(resumeText);
  const hasMetrics = /\b\d+(\.\d+)?\s*(%|percent|x|k|m|hours|days|users|clients|revenue|cost)\b/i.test(resumeText);
  const verbsFound = ACTION_VERBS.filter((verb) => normalized.includes(verb));

  return {
    hasMetrics,
    actionVerbs: unique(verbsFound).slice(0, 8),
    bulletCount: (resumeText.match(/(^|\n)\s*[-•*]/g) || []).length
  };
};

const getKeywordGaps = (jobKeywords, resumeKeywords) => {
  const resumeKeywordSet = new Set(resumeKeywords);

  return jobKeywords
    .filter((keyword) => !resumeKeywordSet.has(keyword))
    .slice(0, 18);
};

const getStrengths = ({ matchPercentage, matchedKeywords, resumeSkills, sectionScores, impactSignals }) => {
  const strengths = [];

  if (matchPercentage >= 70) {
    strengths.push("Resume has a strong keyword overlap with this role.");
  }

  if (matchedKeywords.length >= 8) {
    strengths.push(`Relevant terms already present: ${matchedKeywords.slice(0, 6).join(", ")}.`);
  }

  if (resumeSkills.length >= 2) {
    strengths.push("Skill coverage spans multiple areas, which helps recruiter scanning.");
  }

  if (sectionScores.find((section) => section.name === "Projects" && section.present)) {
    strengths.push("Project evidence is present, useful for proving hands-on ability.");
  }

  if (impactSignals.hasMetrics) {
    strengths.push("Resume includes measurable impact, which improves credibility.");
  }

  return strengths.length ? strengths : ["Resume was parsed successfully and is ready for improvement."];
};

const getWeaknesses = ({ missingKeywords, sectionScores, impactSignals }) => {
  const weaknesses = [];
  const missingSections = sectionScores
    .filter((section) => !section.present && section.name !== "Certifications")
    .map((section) => section.name);

  if (missingKeywords.length) {
    weaknesses.push(`Missing role signals: ${missingKeywords.slice(0, 8).join(", ")}.`);
  }

  if (missingSections.length) {
    weaknesses.push(`Missing or unclear sections: ${missingSections.join(", ")}.`);
  }

  if (!impactSignals.hasMetrics) {
    weaknesses.push("Impact is not quantified enough. Add numbers, scale, time saved, revenue, users, or performance changes.");
  }

  if (impactSignals.actionVerbs.length < 4) {
    weaknesses.push("Use stronger action verbs to make achievements sound active and recruiter-ready.");
  }

  return weaknesses;
};

const getRewriteSuggestions = (missingKeywords) => {
  const selected = missingKeywords.slice(0, 5);

  if (!selected.length) {
    return [
      {
        title: "Sharpen existing bullets",
        before: "Worked on application features and fixed issues.",
        after: "Built and improved production features while resolving user-facing issues with measurable quality gains."
      }
    ];
  }

  return selected.map((keyword) => ({
    title: `Add evidence for ${keyword}`,
    before: `Worked with ${keyword}.`,
    after: `Applied ${keyword} to deliver a measurable project outcome, improving reliability, speed, user experience, or business impact.`
  }));
};

const getActionPlan = ({ matchPercentage, missingKeywords, sectionScores, impactSignals }) => {
  const plan = [];

  if (missingKeywords.length) {
    plan.push({
      priority: "High",
      title: "Close keyword gaps",
      detail: `Add truthful evidence for: ${missingKeywords.slice(0, 10).join(", ")}.`
    });
  }

  if (!impactSignals.hasMetrics) {
    plan.push({
      priority: "High",
      title: "Add measurable outcomes",
      detail: "Rewrite 3-5 bullets with numbers: percentage improved, time saved, users served, cost reduced, or scale handled."
    });
  }

  sectionScores
    .filter((section) => !section.present && section.name !== "Certifications")
    .slice(0, 3)
    .forEach((section) => {
      plan.push({
        priority: "Medium",
        title: `Add ${section.name} section`,
        detail: `Make ${section.name.toLowerCase()} easy to find so ATS parsers and recruiters can scan it quickly.`
      });
    });

  if (matchPercentage < 60) {
    plan.push({
      priority: "High",
      title: "Tailor the resume headline",
      detail: "Mirror the role title and top 2-3 skills from the job description in the summary."
    });
  }

  return plan.slice(0, 7);
};

export const analyzeResumeMatch = (jobDescription, resumeText) => {
  const jobKeywords = extractKeywords(jobDescription, 36);
  const resumeKeywords = extractKeywords(resumeText, 36);
  const resumeKeywordSet = new Set(resumeKeywords);
  const matchedKeywords = jobKeywords.filter((keyword) => resumeKeywordSet.has(keyword));
  const missingKeywords = getKeywordGaps(jobKeywords, resumeKeywords);
  const matchPercentage = calculateMatchPercentage(jobDescription, resumeText);
  const sectionScores = scoreResumeSections(resumeText);
  const impactSignals = detectImpactSignals(resumeText);
  const jobSkills = extractSkills(jobDescription);
  const resumeSkills = extractSkills(resumeText);
  const readinessScore = Math.min(
    100,
    Math.round(
      matchPercentage * 0.55 +
        (sectionScores.filter((section) => section.present).length / sectionScores.length) * 25 +
        (impactSignals.hasMetrics ? 12 : 0) +
        Math.min(impactSignals.actionVerbs.length, 8)
    )
  );

  const analysisInput = {
    matchPercentage,
    matchedKeywords,
    missingKeywords,
    resumeSkills,
    sectionScores,
    impactSignals
  };

  return {
    matchPercentage,
    readinessScore,
    jobKeywords,
    resumeKeywords,
    matchedKeywords,
    missingKeywords,
    jobSkills,
    resumeSkills,
    sectionScores,
    impactSignals,
    strengths: getStrengths(analysisInput),
    weaknesses: getWeaknesses(analysisInput),
    rewriteSuggestions: getRewriteSuggestions(missingKeywords),
    actionPlan: getActionPlan(analysisInput),
    aiSummary:
      readinessScore >= 75
        ? "This resume is close to role-ready. Focus on polishing evidence and making achievements more measurable."
        : "This resume needs stronger alignment before applying. Add truthful role keywords, measurable outcomes, and clearer section structure."
  };
};
