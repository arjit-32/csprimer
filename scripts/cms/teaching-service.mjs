import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const ROOT_DIR = process.cwd();
const ARTICLES_DIR = path.join(ROOT_DIR, 'src', 'content', 'articles');

export function listTeachingArticles() {
  if (!fs.existsSync(ARTICLES_DIR)) return [];
  const files = fs.readdirSync(ARTICLES_DIR).filter(f => f.endsWith('.md') || f.endsWith('.mdx'));
  
  const articles = [];
  for (const f of files) {
    try {
      const fullPath = path.join(ARTICLES_DIR, f);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const { data } = matter(raw);
      const slug = f.replace(/\.mdx?$/, '');
      articles.push({
        slug,
        title: data.title || slug,
        series: data.series || 'general',
        categories: data.categories || [],
        description: data.description || '',
        difficulty: data.difficulty || 'Beginner',
        year: data.year || 2025
      });
    } catch (e) {
      console.warn(`[teaching-service] Could not read ${f}:`, e.message);
    }
  }

  return articles.sort((a, b) => {
    if (a.series !== b.series) return a.series.localeCompare(b.series);
    return a.title.localeCompare(b.title);
  });
}

function splitSectionsFenceAware(markdown, splitMode = 'auto') {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  let current = [];
  let inFence = false;
  let fenceChar = '';

  const checkFence = (line) => {
    const trimmed = line.trim();
    if (!inFence && (trimmed.startsWith('```') || trimmed.startsWith('~~~'))) {
      inFence = true;
      fenceChar = trimmed.slice(0, 3);
      return true;
    }
    if (inFence && trimmed.startsWith(fenceChar)) {
      inFence = false;
      fenceChar = '';
      return true;
    }
    return false;
  };

  let hasExplicitHr = false;
  if (splitMode === 'auto') {
    let f = false;
    let fc = '';
    for (const l of lines) {
      const t = l.trim();
      if (!f && (t.startsWith('```') || t.startsWith('~~~'))) { f = true; fc = t.slice(0, 3); continue; }
      if (f && t.startsWith(fc)) { f = false; fc = ''; continue; }
      if (!f && /^---+$/.test(t)) { hasExplicitHr = true; break; }
    }
  }

  const useHr = splitMode === 'hr' || (splitMode === 'auto' && hasExplicitHr);

  for (const line of lines) {
    const trimmed = line.trim();
    const toggled = checkFence(line);
    if (!inFence && !toggled) {
      if (useHr && /^---+$/.test(trimmed)) {
        sections.push(current.join('\n').trim());
        current = [];
        continue;
      }
      if (!useHr && /^#{1,2}\s+/.test(trimmed) && current.some(l => l.trim().length > 0)) {
        sections.push(current.join('\n').trim());
        current = [line];
        continue;
      }
    }
    current.push(line);
  }
  if (current.length > 0) {
    const last = current.join('\n').trim();
    if (last) sections.push(last);
  }
  return sections.filter(Boolean);
}

export function parseMarkdownToSlides(rawMarkdown, { splitMode = 'auto', defaultTitle = 'Untitled Presentation' } = {}) {
  const normalized = String(rawMarkdown || '').replace(/\r\n/g, '\n');
  let data = {};
  let content = normalized;

  if (/^---\s*\n/.test(normalized)) {
    try {
      const parsed = matter(normalized);
      data = parsed.data || {};
      content = (parsed.content || '').replace(/\r\n/g, '\n');
    } catch {
      content = normalized;
    }
  }

  const slides = [];
  const rawSections = splitSectionsFenceAware(content, splitMode);

  // If frontmatter title exists or first section starts with `# `
  const hasFrontmatterTitle = Boolean(data.title);
  const firstStartsWithH1 = rawSections.length > 0 && /^#\s+(.+)$/m.test(rawSections[0].split('\n')[0] || '');

  if (hasFrontmatterTitle) {
    slides.push({
      id: 'slide-0',
      title: data.title,
      type: 'title',
      description: data.description || data.subtitle || '',
      category: Array.isArray(data.categories) ? data.categories[0] : (data.category || data.series || 'CS Primer'),
      series: data.series || '',
      bullets: [
        data.series ? `Series: ${data.series}` : null,
        Array.isArray(data.categories) && data.categories.length ? `Topic: ${data.categories.join(', ')}` : null,
        data.difficulty ? `Level: ${data.difficulty}` : null
      ].filter(Boolean),
      codeBlocks: []
    });
  } else if (firstStartsWithH1 && rawSections.length > 1) {
    const firstLines = rawSections.shift().split('\n');
    const h1Match = firstLines[0].match(/^#\s+(.+)$/);
    const rest = firstLines.slice(1).join('\n').trim();
    const introBullets = [];
    const bulletRegex = /^(?:[*-]|\d+\.)\s+(.+)$/gm;
    let bm;
    while ((bm = bulletRegex.exec(rest)) !== null) introBullets.push(bm[1].trim());
    const cleanIntro = rest.replace(/^(?:[*-]|\d+\.)\s+.+$/gm, '').trim();

    slides.push({
      id: 'slide-0',
      title: h1Match ? h1Match[1].trim() : defaultTitle,
      type: 'title',
      description: cleanIntro,
      category: 'Presentation',
      series: '',
      bullets: introBullets,
      codeBlocks: []
    });
  }

  rawSections.forEach((secText, idx) => {
    const trimmed = secText.trim();
    if (!trimmed) return;

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/m);
    const title = headingMatch ? headingMatch[1].trim() : `Slide ${slides.length + 1}`;
    const body = headingMatch ? trimmed.replace(headingMatch[0], '').trim() : trimmed;

    const codeBlocks = [];
    const codeRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let codeMatch;
    while ((codeMatch = codeRegex.exec(body)) !== null) {
      codeBlocks.push({
        lang: codeMatch[1] || 'plaintext',
        code: codeMatch[2].trim()
      });
    }

    const bullets = [];
    const bulletRegex = /^(?:[*-]|\d+\.)\s+(.+)$/gm;
    let bMatch;
    while ((bMatch = bulletRegex.exec(body)) !== null) {
      bullets.push(bMatch[1].trim());
    }

    const cleanText = body.replace(/```[\s\S]*?```/g, '').trim();

    slides.push({
      id: `slide-${slides.length}`,
      title,
      type: slides.length === 0 && !hasFrontmatterTitle ? 'title' : 'content',
      description: slides.length === 0 && !hasFrontmatterTitle ? cleanText : '',
      text: cleanText,
      bullets: bullets.slice(0, 8),
      codeBlocks
    });
  });

  return {
    meta: {
      title: data.title || (slides[0]?.title) || defaultTitle,
      series: data.series || '',
      categories: data.categories || []
    },
    slides
  };
}

export function getArticleSlides(slug) {
  const mdPath = path.join(ARTICLES_DIR, `${slug}.md`);
  const mdxPath = path.join(ARTICLES_DIR, `${slug}.mdx`);
  const fullPath = fs.existsSync(mdPath) ? mdPath : (fs.existsSync(mdxPath) ? mdxPath : null);

  if (!fullPath) {
    throw new Error(`Article "${slug}" not found.`);
  }

  const raw = fs.readFileSync(fullPath, 'utf8');
  const result = parseMarkdownToSlides(raw, { defaultTitle: slug });
  return {
    meta: {
      slug,
      ...result.meta
    },
    slides: result.slides
  };
}

export function getArticleBlocks(slug) {
  const mdPath = path.join(ARTICLES_DIR, `${slug}.md`);
  const mdxPath = path.join(ARTICLES_DIR, `${slug}.mdx`);
  const fullPath = fs.existsSync(mdPath) ? mdPath : (fs.existsSync(mdxPath) ? mdxPath : null);

  if (!fullPath) {
    throw new Error(`Article "${slug}" not found.`);
  }

  const raw = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(raw);

  const blocks = [];
  const normalized = content.replace(/\r\n/g, '\n');
  const parts = normalized.split(/\n\n+/);

  parts.forEach((p, idx) => {
    const trimmed = p.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('#')) {
      const match = trimmed.match(/^(#{1,6})\s+(.+)$/m);
      if (match) {
        blocks.push({
          id: `block-${idx}`,
          type: 'heading',
          level: match[1].length,
          text: match[2].trim()
        });
        return;
      }
    }

    if (trimmed.startsWith('```')) {
      const match = trimmed.match(/^```([a-zA-Z0-9_-]*)\n([\s\S]*?)```$/);
      if (match) {
        blocks.push({
          id: `block-${idx}`,
          type: 'code',
          lang: match[1] || 'plaintext',
          code: match[2].trim()
        });
        return;
      }
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items = trimmed.split('\n').map(l => l.replace(/^[*-]\s+/, '').trim()).filter(Boolean);
      blocks.push({
        id: `block-${idx}`,
        type: 'bullets',
        items
      });
      return;
    }

    if (trimmed.startsWith('>')) {
      blocks.push({
        id: `block-${idx}`,
        type: 'callout',
        text: trimmed.replace(/^>\s*/gm, '').trim()
      });
      return;
    }

    blocks.push({
      id: `block-${idx}`,
      type: 'text',
      text: trimmed
    });
  });

  return {
    meta: {
      slug,
      title: data.title || slug,
      series: data.series || '',
      categories: data.categories || []
    },
    blocks
  };
}
