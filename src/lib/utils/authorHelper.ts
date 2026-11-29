import { getCollection } from "astro:content";

export interface ResolvedAuthor {
  slug: string;
  name: string;
  role: string;
  bio: string;
  avatar?: string;
  github_username?: string;
  social?: {
    github?: string;
    discord?: string;
    twitter?: string;
    linkedin?: string;
    website?: string;
    email?: string;
  };
  articleCount?: number;
}

export function slugifyAuthor(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Extracts a GitHub username from a GitHub URL or string
 */
export function extractGitHubUsername(githubUrlOrHandle?: string): string | undefined {
  if (!githubUrlOrHandle) return undefined;
  const cleaned = githubUrlOrHandle.trim().replace(/^@/, "");
  if (!cleaned.includes("/")) return cleaned;
  const match = cleaned.match(/github\.com\/([^\/\?#]+)/i);
  return match ? match[1] : undefined;
}

/**
 * Extracts author names/slugs from article frontmatter,
 * handling `authors: string[]`, `author: string[]`, `author: string`,
 * as well as comma-separated strings (e.g. "Arjit Sharma, Ayush Chamoli")
 * and conjunctions like "and" or "&".
 */
export function getArticleAuthors(data: any): string[] {
  let rawList: any[] = [];
  if (Array.isArray(data?.authors) && data.authors.length > 0) {
    rawList = data.authors;
  } else if (Array.isArray(data?.author) && data.author.length > 0) {
    rawList = data.author;
  } else if (typeof data?.authors === "string" && data.authors.trim().length > 0) {
    rawList = [data.authors.trim()];
  } else if (typeof data?.author === "string" && data.author.trim().length > 0) {
    rawList = [data.author.trim()];
  } else {
    return ["Arjit Sharma"];
  }

  const authors: string[] = [];
  for (const item of rawList) {
    if (typeof item === "string") {
      const parts = item
        .split(/,|\sand\s|\s&\s/i)
        .map((s) => s.trim())
        .filter(Boolean);
      authors.push(...parts);
    }
  }

  return authors.length > 0 ? authors : ["Arjit Sharma"];
}

/**
 * Resolves a list of author names or slugs to their rich author profiles.
 * If an author does not have an explicit profile file in src/content/authors,
 * a fallback profile is constructed gracefully with automatic avatar derivation.
 */
export async function resolveAuthors(authorNamesOrSlugs: string[]): Promise<ResolvedAuthor[]> {
  const allAuthors = await getCollection("authors");
  
  return authorNamesOrSlugs.map((raw) => {
    const targetSlug = slugifyAuthor(raw);
    const matched = allAuthors.find(
      (entry) =>
        entry.slug === raw ||
        entry.slug === targetSlug ||
        slugifyAuthor(entry.data.name) === targetSlug
    );

    if (matched) {
      const ghUser = matched.data.github_username || extractGitHubUsername(matched.data.social?.github);
      const avatar = matched.data.avatar || (ghUser ? `https://github.com/${ghUser}.png` : undefined);

      return {
        slug: matched.slug,
        name: matched.data.name,
        role: matched.data.role,
        bio: matched.data.bio,
        avatar,
        github_username: ghUser,
        social: matched.data.social,
      };
    }

    const fallbackGhUser = targetSlug.includes("-") ? undefined : targetSlug;
    return {
      slug: targetSlug,
      name: raw,
      role: "Community Contributor",
      bio: "Contributor to the CSPrimer learning community.",
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(raw)}&background=FE6019&color=fff&size=128&bold=true`,
      github_username: fallbackGhUser,
    };
  });
}

/**
 * Retrieves all authors from the authors collection, enriched with their article count.
 * Also includes any unprofiled authors discovered across published articles.
 */
export async function getAllAuthorsWithContributions(): Promise<ResolvedAuthor[]> {
  const [allAuthors, allArticles] = await Promise.all([
    getCollection("authors"),
    getCollection("articles"),
  ]);

  const publishedArticles = allArticles.filter((a) => !a.data.draft);

  const authorCounts = new Map<string, number>();
  const discoveredNames = new Map<string, string>();

  for (const article of publishedArticles) {
    const authors = getArticleAuthors(article.data);
    for (const raw of authors) {
      const slug = slugifyAuthor(raw);
      authorCounts.set(slug, (authorCounts.get(slug) || 0) + 1);
      if (!discoveredNames.has(slug)) {
        discoveredNames.set(slug, raw);
      }
    }
  }

  const registeredSlugs = new Set(allAuthors.map((a) => a.slug));
  const results: ResolvedAuthor[] = allAuthors.map((entry) => {
    const count = authorCounts.get(entry.slug) || 0;
    const ghUser = entry.data.github_username || extractGitHubUsername(entry.data.social?.github);
    const avatar = entry.data.avatar || (ghUser ? `https://github.com/${ghUser}.png` : undefined);

    return {
      slug: entry.slug,
      name: entry.data.name,
      role: entry.data.role,
      bio: entry.data.bio,
      avatar,
      github_username: ghUser,
      social: entry.data.social,
      articleCount: count,
    };
  });

  // Include authors found in articles who don't yet have an explicit markdown file
  for (const [slug, rawName] of discoveredNames.entries()) {
    if (!registeredSlugs.has(slug)) {
      results.push({
        slug,
        name: rawName,
        role: "Community Contributor",
        bio: "Contributor to Computer Science Primer curriculum.",
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(rawName)}&background=FE6019&color=fff&size=128&bold=true`,
        github_username: undefined,
        articleCount: authorCounts.get(slug) || 0,
      });
    }
  }

  return results;
}
