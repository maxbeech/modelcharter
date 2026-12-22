// Internal-link graph for the guides and the registry pages.
//
// The registry pages (a profile per tool, five question pages per tool, compare
// pairs, compliance hubs, glossary terms) earn nearly all the impressions, but
// they linked to two hard-coded guides and the guides linked to "the first three
// guides in the same category", which for the 38 older guides without a category
// meant the same three posts every time. Guides are grouped into topic clusters
// here, each naming the registry pages that belong beside it. Guides that already
// earn impressions but sit past page one are listed first.
export interface RelatedLink {
  href: string;
  label: string;
}

interface Cluster {
  guides: string[];
  surfaces: RelatedLink[];
}

export const CLUSTERS: Record<string, Cluster> = {
  governance: {
    guides: [
      "what-is-ai-governance",
      "ai-governance-framework-guide",
      "ai-governance-software-guide",
      "ai-governance-tools-guide",
      "enterprise-ai-governance",
      "model-ai-governance-frameworks",
      "ai-governance-checklist",
      "ai-ethics-and-governance-2026",
      "what-is-ai-compliance",
      "ai-compliance-software-guide",
      "what-is-ai-attestation",
    ],
    surfaces: [
      { href: "/ai-usage-policy-generator", label: "Free AI usage policy generator" },
      { href: "/frameworks", label: "AI governance frameworks explained" },
      { href: "/tools", label: "AI Tool Risk Directory" },
    ],
  },
  policy: {
    guides: [
      "how-to-write-an-ai-usage-policy",
      "ai-acceptable-use-policy",
      "ai-policy-template",
      "ai-policy-for-employees",
      "ai-policy-for-startups",
      "generative-ai-policy-guide",
      "what-is-an-ai-policy",
      "ai-usage-policy-that-works",
      "chatgpt-for-business-policy",
      "code-of-conduct-for-ai",
      "employee-ai-training-requirements",
      "shadow-ai-tools-at-work",
      "what-is-shadow-ai",
    ],
    surfaces: [
      { href: "/ai-usage-policy-generator", label: "Free AI usage policy generator" },
      { href: "/glossary/shadow-ai", label: "What is shadow AI?" },
      { href: "/tools", label: "AI Tool Risk Directory" },
    ],
  },
  risk: {
    guides: [
      "ai-risk-assessment-guide",
      "ai-risk-management-guide",
      "what-is-ai-risk",
      "how-to-mitigate-ai-risk",
      "ai-risk-management-framework-guide",
      "nist-ai-risk-management-framework",
      "nist-risk-management-frameworks-compared",
      "nist-ai-rmf-playbook-implementation",
      "iso-23894-ai-risk-guidance",
      "ai-trism-explained",
      "ai-risk-management-software-compared",
      "ai-vendor-risk-assessment",
      "how-to-vet-an-ai-tool-before-rollout",
      "ai-tool-security-checklist",
    ],
    surfaces: [
      { href: "/ai-vendor-risk-assessment", label: "AI vendor risk assessment" },
      { href: "/frameworks/nist-ai-rmf", label: "NIST AI RMF for small teams" },
      { href: "/tools", label: "AI Tool Risk Directory" },
    ],
  },
  regulation: {
    guides: [
      "eu-ai-act-for-small-business",
      "eu-ai-act-risk-categories-explained",
      "eu-ai-act-august-2026-deadline",
      "iso-42001-guide",
      "iso-27001-ai-tools",
      "soc-2-ai-guide",
      "nist-ai-risk-management-framework",
      "responsible-ai-guide",
      "responsible-ai-practices-checklist",
      "responsible-use-of-ai",
    ],
    surfaces: [
      { href: "/frameworks/eu-ai-act", label: "EU AI Act for small teams" },
      { href: "/frameworks/iso-42001", label: "ISO 42001 for small teams" },
      { href: "/frameworks/soc-2", label: "SOC 2 for small teams" },
      { href: "/compliance/soc-2", label: "SOC 2 AI tools" },
    ],
  },
  privacy: {
    guides: [
      "ai-privacy-concerns",
      "ai-data-privacy-guide",
      "chatgpt-data-privacy",
      "copilot-data-privacy-guide",
      "gdpr-ai-tools-guide",
      "ai-personal-data-gdpr-2026",
      "ai-and-data-protection-case-study",
      "hipaa-ai-compliance-guide",
      "does-openai-sign-a-baa",
      "consumer-vs-business-ai-tiers",
    ],
    surfaces: [
      { href: "/compliance/no-training", label: "AI tools that do not train on your data" },
      { href: "/compliance/gdpr", label: "GDPR-ready AI tools" },
      { href: "/compliance/hipaa", label: "HIPAA-compliant AI tools" },
      { href: "/glossary/gdpr-dpa", label: "What is a GDPR DPA?" },
    ],
  },
  workTools: {
    guides: [
      "is-chatgpt-safe-for-work",
      "chatgpt-for-work",
      "chatgpt-data-privacy",
      "claude-for-business-review",
      "copilot-data-privacy-guide",
      "github-copilot-trust-center-guide",
      "is-midjourney-safe-for-work",
      "best-ai-tools-for-business",
      "best-ai-tools-for-small-business",
      "best-ai-marketing-tools-for-small-business",
      "consumer-vs-business-ai-tiers",
    ],
    surfaces: [
      { href: "/tools", label: "AI Tool Risk Directory" },
      { href: "/compare", label: "Compare AI tools side by side" },
      { href: "/tools/chatgpt", label: "Is ChatGPT safe for work?" },
      { href: "/tools/claude", label: "Is Claude safe for work?" },
    ],
  },
};

/** Guides with impressions but an average position past 8 (90 days to 2026-12-10). Listed first. */
export const LIFT_GUIDES: string[] = [
  "ai-privacy-concerns",
  "ai-risk-management-software-compared",
  "copilot-data-privacy-guide",
  "ai-trism-explained",
  "best-ai-marketing-tools-for-small-business",
  "ai-vendor-risk-assessment",
  "ai-policy-for-employees",
  "how-to-mitigate-ai-risk",
  "code-of-conduct-for-ai",
  "what-is-ai-attestation",
  "chatgpt-for-work",
  "best-ai-tools-for-business",
  "eu-ai-act-august-2026-deadline",
  "ai-usage-policy-that-works",
  "iso-23894-ai-risk-guidance",
  "how-to-write-an-ai-usage-policy",
];

/** Guides about one named tool, shown on that tool's pages. */
export const TOOL_GUIDES: Record<string, string[]> = {
  chatgpt: ["is-chatgpt-safe-for-work", "chatgpt-data-privacy", "chatgpt-for-work", "does-openai-sign-a-baa", "chatgpt-for-business-policy"],
  claude: ["claude-for-business-review", "consumer-vs-business-ai-tiers", "does-openai-sign-a-baa"],
  "microsoft-365-copilot": ["copilot-data-privacy-guide", "consumer-vs-business-ai-tiers"],
  "github-copilot": ["github-copilot-trust-center-guide", "copilot-data-privacy-guide"],
  midjourney: ["is-midjourney-safe-for-work", "ai-tool-security-checklist"],
  "google-gemini": ["consumer-vs-business-ai-tiers", "ai-privacy-concerns"],
};

/** Guides for each registry question ("Is X SOC 2 compliant?"). */
export const QUESTION_GUIDES: Record<string, string[]> = {
  hipaa: ["hipaa-ai-compliance-guide", "does-openai-sign-a-baa", "ai-data-privacy-guide", "ai-vendor-risk-assessment"],
  gdpr: ["gdpr-ai-tools-guide", "ai-personal-data-gdpr-2026", "ai-and-data-protection-case-study", "ai-privacy-concerns"],
  soc2: ["soc-2-ai-guide", "ai-vendor-risk-assessment", "ai-tool-security-checklist", "what-is-ai-attestation"],
  iso27001: ["ai-tool-security-checklist", "iso-42001-guide", "ai-vendor-risk-assessment", "how-to-vet-an-ai-tool-before-rollout"],
  training: ["consumer-vs-business-ai-tiers", "ai-privacy-concerns", "chatgpt-data-privacy", "is-chatgpt-safe-for-work"],
};

/** Guides for each compliance hub and use-case page. */
export const HUB_GUIDES: Record<string, string[]> = {
  hipaa: ["hipaa-ai-compliance-guide", "does-openai-sign-a-baa", "ai-vendor-risk-assessment", "ai-data-privacy-guide"],
  gdpr: ["gdpr-ai-tools-guide", "ai-personal-data-gdpr-2026", "ai-and-data-protection-case-study", "ai-privacy-concerns"],
  "soc-2": ["soc-2-ai-guide", "ai-vendor-risk-assessment", "ai-tool-security-checklist", "what-is-ai-attestation"],
  "iso-27001": ["ai-tool-security-checklist", "iso-42001-guide", "ai-vendor-risk-assessment", "how-to-vet-an-ai-tool-before-rollout"],
  "no-training": ["consumer-vs-business-ai-tiers", "ai-privacy-concerns", "chatgpt-data-privacy", "ai-data-privacy-guide"],
  healthcare: ["hipaa-ai-compliance-guide", "does-openai-sign-a-baa", "ai-data-privacy-guide", "ai-policy-for-employees"],
  legal: ["ai-data-privacy-guide", "ai-policy-for-employees", "code-of-conduct-for-ai", "ai-vendor-risk-assessment"],
  finance: ["soc-2-ai-guide", "ai-vendor-risk-assessment", "ai-risk-management-guide", "ai-data-privacy-guide"],
  enterprise: ["enterprise-ai-governance", "ai-governance-framework-guide", "ai-risk-management-software-compared", "ai-vendor-risk-assessment"],
};

/** Guides for each glossary term. */
export const TERM_GUIDES: Record<string, string[]> = {
  "ai-vendor-risk": ["ai-vendor-risk-assessment", "how-to-vet-an-ai-tool-before-rollout", "ai-tool-security-checklist", "ai-risk-management-software-compared"],
  "data-residency": ["gdpr-ai-tools-guide", "ai-data-privacy-guide", "ai-personal-data-gdpr-2026"],
  "gdpr-dpa": ["gdpr-ai-tools-guide", "ai-personal-data-gdpr-2026", "ai-and-data-protection-case-study"],
  "hipaa-baa": ["hipaa-ai-compliance-guide", "does-openai-sign-a-baa", "ai-data-privacy-guide"],
  "iso-27001": ["ai-tool-security-checklist", "iso-42001-guide", "ai-vendor-risk-assessment"],
  "model-training-on-data": ["consumer-vs-business-ai-tiers", "ai-privacy-concerns", "chatgpt-data-privacy"],
  "shadow-ai": ["what-is-shadow-ai", "shadow-ai-tools-at-work", "how-to-write-an-ai-usage-policy"],
  "soc-2": ["soc-2-ai-guide", "ai-vendor-risk-assessment", "what-is-ai-attestation"],
  subprocessor: ["ai-vendor-risk-assessment", "gdpr-ai-tools-guide", "ai-tool-security-checklist"],
  "training-opt-out": ["consumer-vs-business-ai-tiers", "ai-privacy-concerns", "chatgpt-data-privacy"],
};

/** Guides for each framework page. */
export const FRAMEWORK_GUIDES: Record<string, string[]> = {
  "eu-ai-act": ["eu-ai-act-for-small-business", "eu-ai-act-risk-categories-explained", "eu-ai-act-august-2026-deadline", "employee-ai-training-requirements"],
  "nist-ai-rmf": ["nist-ai-risk-management-framework", "nist-ai-rmf-playbook-implementation", "nist-risk-management-frameworks-compared", "ai-risk-management-framework-guide"],
  "iso-42001": ["iso-42001-guide", "iso-23894-ai-risk-guidance", "ai-governance-framework-guide", "responsible-ai-guide"],
  "soc-2": ["soc-2-ai-guide", "ai-vendor-risk-assessment", "what-is-ai-attestation", "ai-and-data-protection-case-study"],
};

export function clusteredGuides(): string[] {
  return [...new Set(Object.values(CLUSTERS).flatMap((c) => c.guides))];
}

export function clustersOfGuide(slug: string): string[] {
  return Object.entries(CLUSTERS)
    .filter(([, c]) => c.guides.includes(slug))
    .map(([name]) => name);
}

/** Lift guides first, then the order given. Duplicates and `exclude` removed. */
export function rank(slugs: string[], exclude: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of slugs) {
    if (exclude.includes(s) || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out
    .map((s, i) => ({ s, i }))
    .sort((a, b) => Number(LIFT_GUIDES.includes(b.s)) - Number(LIFT_GUIDES.includes(a.s)) || a.i - b.i)
    .map((x) => x.s);
}

/**
 * Guides and pages that sit beside one guide. Candidates are the guides in its
 * clusters, ranked by how many clusters they share. The first two slots go to
 * lift guides (impressions but past page one); the rest walk the cluster in order
 * starting after this guide, so every guide ends up linked from its neighbours
 * and none is an orphan.
 */
export function relatedForGuide(slug: string, limit = 6, surfaceLimit = 4): { guides: string[]; surfaces: RelatedLink[] } {
  const names = clustersOfGuide(slug);
  const score = new Map<string, number>();
  const order: string[] = [];
  for (const n of names) {
    const list = CLUSTERS[n].guides;
    const at = list.indexOf(slug);
    // Walk the cluster cyclically from the guide after this one.
    for (let k = 1; k < list.length; k++) {
      const g = list[(at + k) % list.length];
      if (!score.has(g)) order.push(g);
      score.set(g, (score.get(g) ?? 0) + 1);
    }
  }
  const byScore = order
    .map((g, i) => ({ g, i }))
    .sort((x, y) => score.get(y.g)! - score.get(x.g)! || x.i - y.i)
    .map((x) => x.g);
  const lift = LIFT_GUIDES.filter((g) => byScore.includes(g)).slice(0, 2);
  const guides = [...new Set([...lift, ...byScore])].slice(0, limit);
  const surfaces: RelatedLink[] = [];
  for (const n of names) for (const s of CLUSTERS[n].surfaces) if (!surfaces.some((x) => x.href === s.href)) surfaces.push(s);
  return { guides, surfaces: surfaces.slice(0, surfaceLimit) };
}

/** Guides for one tool: its own guides first, then the generic vetting guides. */
export function guidesForTool(toolSlug: string, limit = 4): string[] {
  const generic = ["how-to-vet-an-ai-tool-before-rollout", "ai-risk-assessment-guide", "consumer-vs-business-ai-tiers", "ai-vendor-risk-assessment"];
  return [...new Set([...(TOOL_GUIDES[toolSlug] ?? []), ...generic])].slice(0, limit);
}
