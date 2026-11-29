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

export function getArticleSlides(slug) {
  const mdPath = path.join(ARTICLES_DIR, `${slug}.md`);
  const mdxPath = path.join(ARTICLES_DIR, `${slug}.mdx`);
  const fullPath = fs.existsSync(mdPath) ? mdPath : (fs.existsSync(mdxPath) ? mdxPath : null);

  if (!fullPath) {
    throw new Error(`Article "${slug}" not found.`);
  }

  const raw = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(raw);
  const normalized = content.replace(/\r\n/g, '\n');

  const slides = [];

  // Title Slide
  slides.push({
    id: 'slide-0',
    title: data.title || slug,
    type: 'title',
    description: data.description || '',
    category: Array.isArray(data.categories) ? data.categories[0] : (data.series || 'CS Primer'),
    series: data.series || '',
    bullets: [
      `Series: ${data.series || 'General'}`,
      `Topic: ${Array.isArray(data.categories) ? data.categories.join(', ') : 'Computer Science'}`,
      data.difficulty ? `Level: ${data.difficulty}` : null
    ].filter(Boolean),
    codeBlocks: []
  });

  // Split content: first try splitting on horizontal rules `---`, then on `## `
  let sections = normalized.split(/\n\s*---\s*\n/);
  if (sections.length <= 1) {
    sections = normalized.split(/(?=\n##\s+)/);
  }

  sections.forEach((secText, idx) => {
    const trimmed = secText.trim();
    if (!trimmed) return;

    const headingMatch = trimmed.match(/^##\s+(.+)$/m) || trimmed.match(/^###\s+(.+)$/m);
    let title = headingMatch ? headingMatch[1].trim() : `Section ${idx + 1}`;

    let body = trimmed;
    if (headingMatch) {
      body = trimmed.replace(headingMatch[0], '').trim();
    }

    // Extract code blocks
    const codeBlocks = [];
    const codeRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let codeMatch;
    while ((codeMatch = codeRegex.exec(body)) !== null) {
      codeBlocks.push({
        lang: codeMatch[1] || 'plaintext',
        code: codeMatch[2].trim()
      });
    }

    // Extract bullets
    const bullets = [];
    const bulletRegex = /^[*-]\s+(.+)$/gm;
    let bMatch;
    while ((bMatch = bulletRegex.exec(body)) !== null) {
      bullets.push(bMatch[1].trim());
    }

    let cleanText = body.replace(/```[\s\S]*?```/g, '').trim();

    slides.push({
      id: `slide-${idx + 1}`,
      title,
      type: 'content',
      text: cleanText,
      bullets: bullets.slice(0, 6),
      codeBlocks
    });
  });

  return {
    meta: {
      slug,
      title: data.title || slug,
      series: data.series || '',
      categories: data.categories || []
    },
    slides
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
