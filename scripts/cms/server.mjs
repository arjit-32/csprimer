import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import {
  createSeries,
  createArticle,
  addToRoadmap,
  listExistingSeries,
  listAllArticles,
  getRoadmapConfig,
  saveRoadmapOrder,
  saveAllRoadmapPaths,
  syncSeriesWeights,
  getSeriesDetails,
  saveSeriesNavbar,
  saveSeriesResources,
  bulkUpdateSeriesStatus,
  updateSeriesMetadata,
  attachArticleToSeries,
  detachArticleFromSeries,
  toggleArticleDraft,
  getSiteStats,
  getArticleDetails,
  saveArticleContent,
  deleteArticle,
  deleteSeries,
  addCourseToPath,
  listInterviewTopics,
  saveInterviewQuestion,
  deleteInterviewQuestion,
  createInterviewTopic,
  listAllShorts,
  saveShort,
  deleteShort,
  renameSeries,
  listConvertedImages,
  scanSourceFolder,
  convertFolderImages,
  convertUploadedImage,
  reoptimizeImage,
  deleteConvertedImage,
  uploadToCloudinary,
  bulkUploadToCloudinary,
  openFolderInExplorer,
  CONVERTED_IMAGES_DIR,
  CANONICAL_CATEGORIES,
  listTryCodeProblems,
  getTryCodeProblem,
  saveTryCodeProblem,
  listAlgorithmProblems,
  getAlgorithmProblem,
  saveAlgorithmProblem,
  deleteAlgorithmProblem,
  getAlgorithmUsages,
  saveStructuredAlgorithmProblem,
  previewAlgorithmSteps
} from '../scaffold.mjs';

import {
  getSiteConfig,
  saveSiteConfig,
  saveSocialConfig,
  saveMenuConfig
} from './site-config.mjs';

import {
  listTeachingArticles,
  getArticleBlocks,
  getArticleSlides,
  parseMarkdownToSlides
} from './teaching-service.mjs';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'scripts', 'cms', 'public');
const DEFAULT_PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4323;

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 50 * 1024 * 1024) { // 50MB max for image uploads
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON: ' + err.message));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, filePath, contentType) {
  if (fs.existsSync(filePath)) {
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    return res.end(fs.readFileSync(filePath));
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
}

export async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  // Static Assets
  if (req.method === 'GET') {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'index.html'), 'text/html; charset=utf-8');
    }
    if (url.pathname === '/styles.css') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'styles.css'), 'text/css');
    }
    if (url.pathname === '/app.js') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'app.js'), 'application/javascript');
    }
    if (url.pathname === '/teaching' || url.pathname === '/teaching.html') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'teaching.html'), 'text/html; charset=utf-8');
    }
    if (url.pathname === '/teaching.css') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'teaching.css'), 'text/css');
    }
    if (url.pathname === '/teaching.js') {
      return serveStatic(res, path.join(PUBLIC_DIR, 'teaching.js'), 'application/javascript');
    }
    if (url.pathname === '/api/teaching/articles') {
      return sendJSON(res, 200, listTeachingArticles());
    }
    if (url.pathname === '/api/teaching/article-blocks') {
      const slug = url.searchParams.get('slug');
      if (!slug) return sendJSON(res, 400, { error: 'slug query parameter required' });
      try {
        const blocksData = getArticleBlocks(slug);
        return sendJSON(res, 200, blocksData);
      } catch (err) {
        return sendJSON(res, 404, { error: err.message });
      }
    }
    if (url.pathname === '/api/teaching/article-to-slides') {
      const slug = url.searchParams.get('slug');
      if (!slug) return sendJSON(res, 400, { error: 'slug query parameter required' });
      try {
        const slidesData = getArticleSlides(slug);
        return sendJSON(res, 200, slidesData);
      } catch (err) {
        return sendJSON(res, 404, { error: err.message });
      }
    }
    if (url.pathname === '/vendor/marked.min.js') {
      const markedPath = path.join(ROOT_DIR, 'node_modules', 'marked', 'marked.min.js');
      return serveStatic(res, markedPath, 'application/javascript');
    }

    // Read API endpoints
    if (url.pathname === '/api/status') {
      return sendJSON(res, 200, getSiteStats());
    }

    if (url.pathname === '/api/categories') {
      return sendJSON(res, 200, CANONICAL_CATEGORIES);
    }

    if (url.pathname === '/api/series') {
      return sendJSON(res, 200, listExistingSeries());
    }

    if (url.pathname === '/api/series/get') {
      const id = url.searchParams.get('id');
      if (!id) return sendJSON(res, 400, { error: 'id query param required' });
      try {
        const details = getSeriesDetails(id);
        return sendJSON(res, 200, details);
      } catch (err) {
        return sendJSON(res, 404, { error: err.message });
      }
    }

    if (url.pathname === '/api/articles') {
      return sendJSON(res, 200, listAllArticles());
    }

    if (url.pathname === '/api/article') {
      const slug = url.searchParams.get('slug');
      if (!slug) return sendJSON(res, 400, { error: 'slug query param required' });
      try {
        const details = getArticleDetails(slug);
        if (!details) return sendJSON(res, 404, { error: 'Article not found' });
        return sendJSON(res, 200, details);
      } catch (err) {
        return sendJSON(res, 404, { error: err.message });
      }
    }

    if (url.pathname === '/api/roadmap') {
      return sendJSON(res, 200, getRoadmapConfig());
    }

    if (url.pathname === '/api/site/config') {
      return sendJSON(res, 200, getSiteConfig());
    }

    if (url.pathname === '/api/auxiliary/interviews' || url.pathname === '/api/interview-questions') {
      return sendJSON(res, 200, listInterviewTopics());
    }

    if (url.pathname === '/api/auxiliary/shorts' || url.pathname === '/api/shorts') {
      return sendJSON(res, 200, listAllShorts());
    }

    if (url.pathname === '/api/images') {
      const folder = url.searchParams.get('folder') || CONVERTED_IMAGES_DIR;
      return sendJSON(res, 200, listConvertedImages(folder));
    }

    if (url.pathname === '/api/problems/trycode') {
      return sendJSON(res, 200, listTryCodeProblems());
    }

    if (url.pathname === '/api/problems/trycode/get') {
      const id = url.searchParams.get('id');
      return sendJSON(res, 200, getTryCodeProblem(id));
    }

    if (url.pathname === '/api/problems/algorithms') {
      return sendJSON(res, 200, listAlgorithmProblems());
    }

    if (url.pathname === '/api/problems/algorithms/get') {
      const id = url.searchParams.get('id');
      return sendJSON(res, 200, getAlgorithmProblem(id));
    }

    if (url.pathname === '/api/problems/algorithms/get-structured') {
      const id = url.searchParams.get('id');
      try {
        const item = previewAlgorithmSteps({ id });
        return sendJSON(res, 200, item);
      } catch (err) {
        return sendJSON(res, 400, { error: err.message });
      }
    }

    if (url.pathname === '/api/problems/algorithms/usages') {
      const id = url.searchParams.get('id');
      return sendJSON(res, 200, getAlgorithmUsages(id));
    }

    if (url.pathname.startsWith('/converted-images/') || url.pathname.startsWith('/converted_images/')) {
      const filename = decodeURIComponent(url.pathname.replace(/^\/converted[-_]images\//, ''));
      const safeName = path.basename(filename);
      const filePath = path.join(CONVERTED_IMAGES_DIR, safeName);
      if (fs.existsSync(filePath)) {
        const ext = path.extname(safeName).toLowerCase();
        const mimeTypes = {
          '.webp': 'image/webp',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.gif': 'image/gif',
          '.svg': 'image/svg+xml'
        };
        res.writeHead(200, {
          'Content-Type': mimeTypes[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache'
        });
        return fs.createReadStream(filePath).pipe(res);
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Image not found');
    }
  }

  // Mutate POST endpoints
  if (req.method === 'POST') {
    try {
      const payload = await parseBody(req);

      // Course / Project creation
      if (url.pathname === '/api/create-series' || url.pathname === '/api/series/create') {
        const result = createSeries(payload);
        return sendJSON(res, 200, result);
      }

      // In-context lesson creation (creates article AND attaches to series section)
      if (url.pathname === '/api/series/create-lesson') {
        const { seriesId, title, sectionIndex = 0, format = 'md', status = 'in-progress' } = payload;
        if (!seriesId || !title) {
          return sendJSON(res, 400, { error: 'seriesId and title are required' });
        }

        // Get series to determine track/category and project flag
        const series = getSeriesDetails(seriesId);
        const isProject = Boolean(series.type === 'project' || series.category === 'Project');

        // Scaffolding article
        const artResult = createArticle({
          title,
          purpose: isProject ? 'project' : 'lesson',
          series: seriesId,
          categories: [series.category || 'Development'],
          status,
          isMdx: format === 'mdx',
          draft: false,
          targetChapterIdx: sectionIndex
        });

        // Ensure attached to navbar
        const attachResult = attachArticleToSeries({
          seriesId,
          articleSlug: artResult.slug,
          sectionIndex,
          status,
          title
        });

        return sendJSON(res, 200, {
          success: true,
          article: artResult,
          attach: attachResult,
          seriesId,
          slug: artResult.slug,
          filePath: artResult.fullPath
        });
      }

      if (url.pathname === '/api/create-article') {
        const result = createArticle(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/save-syllabus' || url.pathname === '/api/series/save-syllabus') {
        const result = saveSeriesNavbar(payload.seriesId, payload.navbar, payload.resources);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/save-resources' || url.pathname === '/api/series/save-resources') {
        const result = saveSeriesResources(payload.seriesId, payload.resources);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/series/bulk-status') {
        const result = bulkUpdateSeriesStatus(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/update-series-meta' || url.pathname === '/api/series/update-meta') {
        const result = updateSeriesMetadata(payload.seriesId, payload.metadata);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/series/rename') {
        const result = renameSeries(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/series/attach-article') {
        const result = attachArticleToSeries(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/series/detach-article') {
        const result = detachArticleFromSeries(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/series/delete') {
        const result = deleteSeries(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/article/save') {
        const result = saveArticleContent(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/article/delete') {
        const result = deleteArticle(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/toggle-draft') {
        const result = toggleArticleDraft(payload.slug);
        return sendJSON(res, 200, result);
      }

      // Roadmaps
      if (url.pathname === '/api/roadmap/save-all-paths') {
        const result = saveAllRoadmapPaths(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/roadmap/add-course') {
        const result = addCourseToPath(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/add-to-roadmap') {
        const result = addToRoadmap(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/reorder-roadmap') {
        const result = saveRoadmapOrder(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/sync-weights') {
        const result = syncSeriesWeights(payload.category);
        return sendJSON(res, 200, result);
      }

      // Site Configs
      if (url.pathname === '/api/site/save-config') {
        const result = saveSiteConfig(payload.config);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/site/save-social') {
        const result = saveSocialConfig(payload.social);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/site/save-menu') {
        const result = saveMenuConfig(payload.menu);
        return sendJSON(res, 200, result);
      }

      // Open in Editor
      if (url.pathname === '/api/open-editor') {
        const { filePath, slug, type } = payload;
        let target = filePath;
        if (!target && slug) {
          const ext = fs.existsSync(path.join(ROOT_DIR, 'src', 'content', 'articles', `${slug}.mdx`)) ? '.mdx' : '.md';
          target = path.join(ROOT_DIR, 'src', 'content', 'articles', `${slug}${ext}`);
        } else if (!target && payload.seriesId) {
          target = path.join(ROOT_DIR, 'src', 'content', 'series', `${payload.seriesId}.json`);
        }

        if (target && fs.existsSync(target)) {
          exec(`code "${target}"`, (err) => {
            if (err) {
              console.warn(`Could not launch 'code' CLI: ${err.message}`);
            }
          });
          return sendJSON(res, 200, { success: true, target });
        }
        return sendJSON(res, 400, { error: 'File target not found' });
      }

      // Auxiliary Content
      if (url.pathname === '/api/interview-questions/save') {
        const result = saveInterviewQuestion(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/interview-questions/delete') {
        const result = deleteInterviewQuestion(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/interview-questions/create-topic') {
        const result = createInterviewTopic(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/shorts/save') {
        const result = saveShort(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/shorts/delete') {
        const result = deleteShort(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/problems/trycode/save') {
        const result = saveTryCodeProblem(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/problems/algorithms/save') {
        const result = saveAlgorithmProblem(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/problems/algorithms/save-structured') {
        const result = saveStructuredAlgorithmProblem(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/problems/algorithms/preview') {
        const result = previewAlgorithmSteps(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/problems/algorithms/delete') {
        const result = deleteAlgorithmProblem(payload.id);
        return sendJSON(res, 200, result);
      }

      // Images
      if (url.pathname === '/api/images/scan') {
        const result = scanSourceFolder(payload.inputFolder);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/convert-folder') {
        const result = await convertFolderImages(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/convert-upload') {
        const result = await convertUploadedImage(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/reoptimize') {
        const result = await reoptimizeImage(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/delete') {
        const result = deleteConvertedImage(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/upload-cloudinary') {
        const result = await uploadToCloudinary(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/bulk-upload-cloudinary') {
        const result = await bulkUploadToCloudinary(payload);
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/teaching/markdown-to-slides') {
        const result = parseMarkdownToSlides(payload.markdown || '', {
          splitMode: payload.splitMode || 'auto',
          defaultTitle: payload.title || 'Untitled Presentation'
        });
        return sendJSON(res, 200, result);
      }

      if (url.pathname === '/api/images/open-folder') {
        const result = openFolderInExplorer(payload?.folderPath || CONVERTED_IMAGES_DIR);
        return sendJSON(res, 200, result);
      }
    } catch (err) {
      return sendJSON(res, 400, { error: err.message });
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
}

export const server = http.createServer(handleRequest);

export function startServer(port = DEFAULT_PORT, maxAttempts = 10) {
  const srv = http.createServer(handleRequest);
  srv.once('error', (err) => {
    if ((err.code === 'EADDRINUSE' || err.code === 'EACCES') && maxAttempts > 0) {
      console.warn(`Port ${port} is busy. Trying port ${port + 1}...`);
      startServer(port + 1, maxAttempts - 1);
    } else {
      console.error(`Could not start CSPrimer Studio:`, err.message);
    }
  });

  srv.listen(port, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 CSPrimer Content Studio v2 is LIVE`);
    console.log(`👉 Open: http://localhost:${port}`);
    console.log(`======================================================\n`);
  });
  return srv;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));

if (isMain) {
  startServer(DEFAULT_PORT);
}
