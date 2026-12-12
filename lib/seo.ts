import type { Metadata } from "next";
import { SITE } from "./site";

// Single source for page metadata + structured-data (JSON-LD) builders.
// JSON-LD is rendered via <JsonLd> (components/JsonLd.tsx) on each page so AI
// assistants and search engines get clean, citable facts (the GEO strategy).

/** Characters a results page reliably shows before cutting a title or snippet. */
export const TITLE_BUDGET = 60;
export const DESCRIPTION_BUDGET = 160;

/**
 * Pick a title from candidates, most specific first: the first that fits a
 * results page wins, with the brand appended only when it still fits. If none
 * fits, the last (shortest) candidate is returned as written.
 */
export function resolveTitle(candidates: string | string[]): { title: string; withBrand: boolean } {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const suffix = ` · ${SITE.name}`;
  for (const t of list) {
    if (t.length + suffix.length <= TITLE_BUDGET) return { title: `${t}${suffix}`, withBrand: true };
    if (t.length <= TITLE_BUDGET) return { title: t, withBrand: false };
  }
  return { title: list[list.length - 1], withBrand: false };
}

/** First snippet that fits; if none does, the last one cut at a word boundary. */
export function resolveDescription(candidates: string | string[]): string {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const fit = list.find((d) => d.length <= DESCRIPTION_BUDGET);
  if (fit) return fit;
  const last = list[list.length - 1];
  const cut = last.slice(0, DESCRIPTION_BUDGET - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[,;:\s]+$/, "")}…`;
}

export function pageMeta(opts: {
  /** One title, or candidates most specific first (see resolveTitle). */
  title: string | string[];
  /** One snippet, or candidates most specific first (see resolveDescription). */
  description: string | string[];
  path: string;
  keywords?: string[];
  /** false => noindex,follow (kept reachable, kept out of search). */
  indexable?: boolean;
}): Metadata {
  const url = `${SITE.url}${opts.path}`;
  const description = resolveDescription(opts.description);
  const title = opts.path === "/" ? (Array.isArray(opts.title) ? opts.title[0] : opts.title) : resolveTitle(opts.title).title;
  return {
    // Absolute so the root layout's `%s · ModelCharter` template does not append
    // the brand a second time (pageMeta already includes it for non-home pages).
    title: { absolute: title },
    description,
    keywords: opts.keywords,
    ...(opts.indexable === false ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE.name,
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: SITE.url,
    description: SITE.shortDescription,
    email: SITE.email,
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.url,
    description: SITE.shortDescription,
  };
}

export function softwareAppLd(name: string, description: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name,
    description,
    url: `${SITE.url}${path}`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

export function breadcrumbLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: `${SITE.url}${t.path}`,
    })),
  };
}

export function articleLd(opts: { title: string; description: string; path: string; date: string; author?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: opts.title,
    description: opts.description,
    datePublished: opts.date,
    dateModified: opts.date,
    url: `${SITE.url}${opts.path}`,
    author: { "@type": "Organization", name: opts.author || SITE.name },
    publisher: { "@type": "Organization", name: SITE.name },
  };
}

// A Dataset node makes the AI Tool Risk Directory machine-readable & citable.
export function datasetLd(opts: { name: string; description: string; path: string; count: number }) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: opts.name,
    description: opts.description,
    url: `${SITE.url}${opts.path}`,
    creator: { "@type": "Organization", name: SITE.name },
    keywords: ["AI governance", "AI tool risk", "data privacy", "AI compliance"],
    variableMeasured: ["trains on your data", "data retention", "SOC 2", "GDPR DPA", "HIPAA BAA"],
    isAccessibleForFree: true,
    measurementTechnique: `Compiled by ${SITE.name} from each vendor's official privacy policy, DPA and trust centre. Count: ${opts.count}.`,
  };
}
