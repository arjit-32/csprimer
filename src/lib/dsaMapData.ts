import { getCollection } from 'astro:content';
import { isLocked } from '@/lib/statusConfig';

export interface DsaLinkedPeer {
  code?: number | string;
  slug: string;
  title: string;
  seriesId: string;
  seriesTitle: string;
  locked: boolean;
}

export interface DsaMapProblem {
  code: number;
  slug: string;
  title: string;
  seriesId: string;
  seriesTitle: string;
  seriesWeight: number;
  section: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | '';
  status: 'available' | 'in-progress' | 're-visiting' | 'planned';
  locked: boolean;
  leetcodeUrl?: string;
  linkedPeers: DsaLinkedPeer[];
}

export interface DsaMapCourse {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  weight: number;
  status: string;
  locked: boolean;
  sections: Array<{
    title: string;
    problemCodes: number[];
  }>;
  totalCount: number;
  unlockedCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
}

export interface DsaMapPayload {
  courses: DsaMapCourse[];
  problems: DsaMapProblem[];
  stats: {
    totalProblems: number;
    totalCourses: number;
    availableCount: number;
    plannedCount: number;
    easyCount: number;
    mediumCount: number;
    hardCount: number;
    linkedProblemCount: number;
  };
}

function normalizeUrl(url?: string): string {
  return url ? url.trim().replace(/\/+$/, '') : '';
}

function isResourceSection(subheading?: string): boolean {
  const sub = (subheading || '').toLowerCase();
  return sub.includes('further') || sub.includes('resource') || sub.includes('reference') || sub.includes('additional');
}

/**
 * Collects all DSA problem series, their problems in linear problem_code order,
 * and cross-topic linked problem relationships (matching BlogSingle.astro logic).
 */
export async function getDsaMapData(): Promise<DsaMapPayload> {
  const [allSeries, allArticles] = await Promise.all([
    getCollection('series'),
    getCollection('articles'),
  ]);

  const dsaSeries = allSeries
    .filter(
      (entry) =>
        entry.data.category === 'DSA' &&
        entry.data.type !== 'project' &&
        entry.id !== 'dsa-overview' &&
        entry.id !== 'java'
    )
    .sort((a, b) => {
      const wA = a.data.weight ?? 100;
      const wB = b.data.weight ?? 100;
      if (wA !== wB) return wA - wB;
      return a.data.title.localeCompare(b.data.title);
    });

  const articleBySlug = new Map(allArticles.map((art) => [art.slug, art]));
  const seriesById = new Map(dsaSeries.map((s) => [s.id, s]));

  // Build normalized leetcode_url -> topic-series peers (excluding dsa-for-interviews)
  const peersByUrl = new Map<string, DsaLinkedPeer[]>();
  for (const s of dsaSeries) {
    if (s.id === 'dsa-for-interviews') continue;
    const courseLocked = isLocked(s.data.status);

    for (const sec of s.data.navbar || []) {
      if (isResourceSection(sec.subheading)) continue;
      for (const link of sec.link || []) {
        if (link.type !== 'articles') continue;
        const art = articleBySlug.get(link.url);
        if (!art) continue;
        const norm = normalizeUrl(art.data.leetcode_url);
        if (!norm) continue;

        const peerLocked = Boolean(
          courseLocked || isLocked(link.status) || isLocked(art.data.status) || art.data.draft
        );

        const list = peersByUrl.get(norm) || [];
        list.push({
          code: art.data.problem_code,
          slug: art.slug,
          title: art.data.title || link.title,
          seriesId: s.id,
          seriesTitle: s.data.title,
          locked: peerLocked,
        });
        peersByUrl.set(norm, list);
      }
    }
  }

  const courses: DsaMapCourse[] = [];
  const problems: DsaMapProblem[] = [];

  let availableCount = 0;
  let plannedCount = 0;
  let easyCount = 0;
  let mediumCount = 0;
  let hardCount = 0;
  let linkedProblemCount = 0;

  for (const s of dsaSeries) {
    const courseLocked = isLocked(s.data.status);
    const sections: DsaMapCourse['sections'] = [];
    let cTotal = 0;
    let cUnlocked = 0;
    let cEasy = 0;
    let cMedium = 0;
    let cHard = 0;

    for (const sec of s.data.navbar || []) {
      if (isResourceSection(sec.subheading)) continue;
      const problemCodes: number[] = [];

      for (const link of sec.link || []) {
        if (link.type !== 'articles') continue;
        const art = articleBySlug.get(link.url);
        if (!art) continue;

        const code =
          typeof art.data.problem_code === 'number'
            ? art.data.problem_code
            : Number(art.data.problem_code) || problems.length + 1;

        const rawDiff = link.difficulty || art.data.difficulty;
        const difficulty: DsaMapProblem['difficulty'] =
          rawDiff === 'Easy' || rawDiff === 'Medium' || rawDiff === 'Hard' ? rawDiff : '';

        const effectiveStatusRaw = link.status || art.data.status || (courseLocked ? 'planned' : undefined);
        const locked = Boolean(courseLocked || isLocked(effectiveStatusRaw) || art.data.draft);
        const status: DsaMapProblem['status'] = locked
          ? 'planned'
          : effectiveStatusRaw === 'in-progress' || effectiveStatusRaw === 're-visiting'
            ? effectiveStatusRaw
            : 'available';

        const norm = normalizeUrl(art.data.leetcode_url);
        const linkedPeers: DsaLinkedPeer[] =
          s.id !== 'dsa-for-interviews' && norm
            ? (peersByUrl.get(norm) || [])
                .filter((peer) => peer.slug !== art.slug)
                .sort((a, b) => {
                  const wA = seriesById.get(a.seriesId)?.data.weight ?? 100;
                  const wB = seriesById.get(b.seriesId)?.data.weight ?? 100;
                  return wA - wB || a.seriesTitle.localeCompare(b.seriesTitle);
                })
            : [];

        if (linkedPeers.length > 0) linkedProblemCount++;
        if (locked) plannedCount++;
        else {
          availableCount++;
          cUnlocked++;
        }

        if (difficulty === 'Easy') {
          easyCount++;
          cEasy++;
        } else if (difficulty === 'Medium') {
          mediumCount++;
          cMedium++;
        } else if (difficulty === 'Hard') {
          hardCount++;
          cHard++;
        }

        cTotal++;
        problemCodes.push(code);

        problems.push({
          code,
          slug: art.slug,
          title: link.title || art.data.title,
          seriesId: s.id,
          seriesTitle: s.data.title,
          seriesWeight: s.data.weight ?? 100,
          section: sec.subheading,
          difficulty,
          status,
          locked,
          leetcodeUrl: art.data.leetcode_url,
          linkedPeers,
        });
      }

      if (problemCodes.length > 0) {
        sections.push({
          title: sec.subheading,
          problemCodes,
        });
      }
    }

    courses.push({
      id: s.id,
      title: s.data.title,
      subtitle: s.data.subtitle,
      description: s.data.description,
      weight: s.data.weight ?? 100,
      status: s.data.status || 'active',
      locked: courseLocked,
      sections,
      totalCount: cTotal,
      unlockedCount: cUnlocked,
      easyCount: cEasy,
      mediumCount: cMedium,
      hardCount: cHard,
    });
  }

  problems.sort((a, b) => a.code - b.code);

  return {
    courses,
    problems,
    stats: {
      totalProblems: problems.length,
      totalCourses: courses.length,
      availableCount,
      plannedCount,
      easyCount,
      mediumCount,
      hardCount,
      linkedProblemCount,
    },
  };
}
