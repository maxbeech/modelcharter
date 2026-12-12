import Link from "next/link";
import { getPost } from "@/lib/posts";
import type { RelatedLink } from "@/lib/related";

// "Keep reading": guides and neighbouring pages. Guides resolve from the post
// registry so the anchor is always the guide's real title. Renders nothing when
// there is nothing to link.
export function RelatedLinks({
  guides = [],
  links = [],
  guidesTitle = "Guides on this topic",
  linksTitle = "Related pages",
  className = "mt-12",
}: {
  guides?: string[];
  links?: RelatedLink[];
  guidesTitle?: string;
  linksTitle?: string;
  className?: string;
}) {
  const posts = guides.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p);
  if (posts.length === 0 && links.length === 0) return null;
  return (
    <div className={`${className} grid gap-8 sm:grid-cols-2`}>
      {posts.length > 0 && (
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">{guidesTitle}</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="text-brand-700 underline underline-offset-2 hover:text-brand-800">{p.title}</Link>
              </li>
            ))}
          </ul>
          <Link href="/blog" className="mt-3 inline-block text-sm text-ink-faint hover:text-brand-700">All guides →</Link>
        </div>
      )}
      {links.length > 0 && (
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">{linksTitle}</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-brand-700 underline underline-offset-2 hover:text-brand-800">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
