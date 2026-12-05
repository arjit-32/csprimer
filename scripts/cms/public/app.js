// CSPrimer Studio v2 - Client Application
let state = {
  activeHub: 'courses',
  allSeries: [],
  allArticles: [],
  siteStats: {},
  activeSeriesId: null,
  activeSeriesData: null,
  activeArticle: null,
  roadmapData: {},
  siteConfig: {},
  allInterviewTopics: [],
  allAlgorithms: [],
  allTryCodeProblems: [],
  allShorts: [],
  activeShortsSeries: null,
  allImages: [],
  currentProblemEditing: null,
  currentVisualAlgo: null,
  activeVisualStepIdx: 0,
  selectedArrayCell: null,
  visualEditorMode: 'visual',
  filterType: 'all',
  filterTrack: 'all',
  searchQuery: '',
  newSeriesType: 'course'
};

// Initial boot
document.addEventListener('DOMContentLoaded', () => {
  initKeyboardShortcuts();
  initClipboardImagePaste();
  loadInitialData();
});

function initKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      const search = document.getElementById('global-search');
      if (search) search.focus();
    }
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });
}

// Global Clipboard Paste for Image Optimization
function initClipboardImagePaste() {
  window.addEventListener('paste', async (e) => {
    if (state.activeHub !== 'auxiliary') return;
    const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
    if (!items) return;

    const files = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const ext = blob.type.split('/')[1] || 'png';
          const file = new File([blob], `screenshot-${timestamp}.${ext}`, { type: blob.type });
          files.push(file);
        }
      }
    }
    if (files.length > 0) {
      switchAuxSubTab('images', document.getElementById('subtab-btn-images'));
      await processUploadedFiles(files);
    }
  });
}

async function loadInitialData() {
  await Promise.all([
    fetchStats(),
    fetchSeriesList(),
    fetchArticlesList(),
    fetchRoadmapData(),
    fetchSiteConfigData()
  ]);
  renderSeriesGrid();
}

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✅' : '❌'}</span> <span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

// ==================== NAVIGATION / HUBS ====================
function switchHub(hubId) {
  state.activeHub = hubId;
  document.querySelectorAll('.hub-tab').forEach(tab => {
    tab.classList.toggle('active', tab.id === `hub-tab-${hubId}`);
  });
  document.querySelectorAll('.hub-view').forEach(view => {
    view.classList.toggle('active', view.id === `hub-view-${hubId}`);
  });

  if (hubId === 'roadmaps') {
    renderRoadmapHub();
  } else if (hubId === 'settings') {
    populateSiteSettings();
  } else if (hubId === 'auxiliary') {
    loadAuxiliaryData();
  }
}

// ==================== API FETCHERS ====================
async function fetchStats() {
  try {
    const res = await fetch('/api/status');
    state.siteStats = await res.json();
    document.getElementById('stat-courses-count').textContent = state.siteStats.totalSeries || state.siteStats.seriesCount || 0;
    document.getElementById('stat-lessons-count').textContent = state.siteStats.totalArticles || state.siteStats.articleCount || 0;
    document.getElementById('stat-drafts-count').textContent = state.siteStats.totalDrafts || state.siteStats.draftCount || 0;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

async function fetchSeriesList() {
  try {
    const res = await fetch('/api/series');
    state.allSeries = await res.json();
  } catch (err) {
    showToast('Failed to load courses', 'error');
  }
}

async function fetchArticlesList() {
  try {
    const res = await fetch('/api/articles');
    state.allArticles = await res.json();
  } catch (err) {
    console.error('Failed to load articles:', err);
  }
}

async function fetchRoadmapData() {
  try {
    const res = await fetch('/api/roadmap');
    state.roadmapData = await res.json();
  } catch (err) {
    console.error('Failed to load roadmap:', err);
  }
}

async function fetchSiteConfigData() {
  try {
    const res = await fetch('/api/site/config');
    state.siteConfig = await res.json();
  } catch (err) {
    console.error('Failed to load site config:', err);
  }
}

// ==================== HUB 1: COURSES & PROJECTS ====================
function filterSeriesType(type, btn) {
  state.filterType = type;
  document.querySelectorAll('.filter-group .pill-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderSeriesGrid();
}

function handleGlobalSearch(query) {
  state.searchQuery = query.toLowerCase().trim();
  renderSeriesGrid();
}

function renderSeriesGrid() {
  const container = document.getElementById('series-cards-grid');
  const track = document.getElementById('series-track-filter').value;
  state.filterTrack = track;

  let filtered = state.allSeries.filter(s => {
    if (state.filterType === 'course' && s.isProject) return false;
    if (state.filterType === 'project' && !s.isProject) return false;
    if (track !== 'all' && s.category !== track) return false;
    if (state.searchQuery) {
      const match = (s.title && s.title.toLowerCase().includes(state.searchQuery)) ||
                    (s.id && s.id.toLowerCase().includes(state.searchQuery)) ||
                    (s.description && s.description.toLowerCase().includes(state.searchQuery));
      if (!match) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem; background: var(--card-bg); border-radius: var(--radius-md); border: 1px dashed var(--border);">
        <p style="color: var(--text-muted); font-size: 1rem; margin-bottom: 1rem;">No courses or projects matched your criteria.</p>
        <button class="btn-primary" onclick="openCreateSeriesModal()">Create Your First One</button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(s => {
    const isProj = s.isProject;
    const statusClass = s.status === 'in-progress' ? 'badge-status-progress' :
                        s.status === 'planned' ? 'badge-status-planned' : 'badge-status-live';

    return `
      <div class="course-card" onclick="openCourseWorkspace('${s.id}')">
        <div>
          <div class="course-card-top">
            <div class="course-badges">
              <span class="badge badge-track">${s.category || 'Track'}</span>
              <span class="badge ${isProj ? 'badge-project' : 'badge-track'}">${isProj ? '🛠️ Project' : '📚 Course'}</span>
              ${s.status ? `<span class="badge ${statusClass}">${s.status}</span>` : ''}
            </div>
            ${s.ongoing ? '<span style="font-size: 0.72rem; color: var(--accent); font-weight:700;">● Active</span>' : ''}
          </div>
          <h3>${escapeHtml(s.title)}</h3>
          <p class="course-card-desc">${escapeHtml(s.description || 'No description provided.')}</p>
        </div>
        <div class="course-card-footer">
          <div class="course-lessons-stat">
            📖 <strong>${s.lessonCount || 0}</strong> Lessons
            ${s.resourceCount ? ` · 🔗 ${s.resourceCount} Links` : ''}
          </div>
          <span style="color: var(--accent); font-weight: 600;">Open Syllabus →</span>
        </div>
      </div>
    `;
  }).join('');
}

// Course Syllabus Workspace
async function openCourseWorkspace(seriesId) {
  state.activeSeriesId = seriesId;
  document.getElementById('course-gallery-view').style.display = 'none';
  document.getElementById('course-workspace-view').style.display = 'block';

  try {
    const res = await fetch(`/api/series/get?id=${seriesId}`);
    state.activeSeriesData = await res.json();
    renderCourseWorkspace();
  } catch (err) {
    showToast('Failed to load syllabus for ' + seriesId, 'error');
  }
}

function closeCourseWorkspace() {
  state.activeSeriesId = null;
  state.activeSeriesData = null;
  document.getElementById('course-workspace-view').style.display = 'none';
  document.getElementById('course-gallery-view').style.display = 'block';
  fetchSeriesList().then(() => renderSeriesGrid());
}

function getStatusBadgeClass(status) {
  if (status === 'in-progress' || status === 're-visiting') return 'badge-status-progress';
  if (status === 'planned') return 'badge-status-planned';
  return 'badge-status-live';
}

function getStatusLabel(status) {
  if (status === 'in-progress') return 'In Progress';
  if (status === 're-visiting') return 'Re-visiting';
  if (status === 'planned') return 'Planned';
  return 'Live';
}

function getUniformStatus(links) {
  if (!Array.isArray(links) || links.length === 0) return '__empty__';
  const first = links[0].status || '';
  return links.every(l => (l.status || '') === first) ? first : '__mixed__';
}

function renderCourseWorkspace() {
  const data = state.activeSeriesData;
  if (!data) return;

  const headerBox = document.getElementById('workspace-course-header');
  const isProj = data.type === 'project' || data.category === 'Project';
  const courseStatus = data.status || '';

  headerBox.innerHTML = `
    <div class="banner-info">
      <div class="course-badges" style="margin-bottom: 0.6rem;">
        <span class="badge badge-track">${data.category || 'General'}</span>
        <span class="badge ${isProj ? 'badge-project' : 'badge-track'}">${isProj ? '🛠️ Hands-on Project' : '📚 Curriculum Course'}</span>
        <span class="badge ${getStatusBadgeClass(courseStatus)}">${getStatusLabel(courseStatus)}</span>
      </div>
      <h2>${escapeHtml(data.title)}</h2>
      <p>${escapeHtml(data.description || '')}</p>
    </div>
    <div class="banner-meta">
      <div class="course-banner-status-ctrl">
        <label for="workspace-course-status-select">Course Status</label>
        <select id="workspace-course-status-select" class="lesson-status-select" onchange="changeCourseStatus(this.value)" title="Change course-level status">
          <option value="" ${courseStatus === '' ? 'selected' : ''}>✅ Live</option>
          <option value="in-progress" ${courseStatus === 'in-progress' ? 'selected' : ''}>🔄 In Progress</option>
          <option value="re-visiting" ${courseStatus === 're-visiting' ? 'selected' : ''}>🔁 Re-visiting</option>
          <option value="planned" ${courseStatus === 'planned' ? 'selected' : ''}>🕐 Planned (Locked)</option>
        </select>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 0.8rem; color: var(--text-dim);">Estimated Duration</div>
        <div style="font-weight: 700; color: #fff;">${escapeHtml(data.time || 'Flexible')}</div>
      </div>
    </div>
  `;

  // Render Bulk Course Status Bar
  const navbar = Array.isArray(data.navbar) ? data.navbar : [];
  const allLinks = navbar.flatMap(sec => (Array.isArray(sec.link) ? sec.link : []));
  const bulkBar = document.getElementById('course-bulk-status-bar');
  const bulkSelect = document.getElementById('course-bulk-status-select');
  const bulkSummary = document.getElementById('course-bulk-status-summary');

  if (bulkBar && bulkSelect && bulkSummary) {
    if (allLinks.length === 0) {
      bulkBar.style.display = 'none';
    } else {
      bulkBar.style.display = 'flex';
      const uniformCourseLessonStatus = getUniformStatus(allLinks);
      bulkSelect.value = uniformCourseLessonStatus;

      const counts = { live: 0, 'in-progress': 0, 're-visiting': 0, planned: 0 };
      allLinks.forEach(l => {
        const key = l.status || 'live';
        counts[key] = (counts[key] || 0) + 1;
      });
      const breakdown = [
        counts.live ? `${counts.live} Live` : '',
        counts['in-progress'] ? `${counts['in-progress']} In Progress` : '',
        counts['re-visiting'] ? `${counts['re-visiting']} Re-visiting` : '',
        counts.planned ? `${counts.planned} Planned` : ''
      ].filter(Boolean).join(' · ');

      const lockHint = courseStatus === 'planned'
        ? ' · ⚠️ Course is Planned (locks lessons on site)'
        : '';
      bulkSummary.textContent = `${allLinks.length} lesson${allLinks.length === 1 ? '' : 's'} across ${navbar.length} section${navbar.length === 1 ? '' : 's'} (${breakdown})${lockHint}`;
    }
  }

  // Render Modules & Lessons
  const modulesContainer = document.getElementById('syllabus-modules-container');
  const articleBySlug = new Map(state.allArticles.map(a => [a.slug, a]));

  if (navbar.length === 0) {
    modulesContainer.innerHTML = `
      <div style="text-align: center; padding: 2.5rem; background: var(--card-bg); border-radius: var(--radius-md); border: 1px dashed var(--border);">
        <p style="color: var(--text-muted); margin-bottom: 1rem;">This course doesn't have any chapter modules yet.</p>
        <button class="btn-primary" onclick="addNewSectionToSyllabus()">Add First Module</button>
      </div>
    `;
  } else {
    modulesContainer.innerHTML = navbar.map((sec, secIdx) => {
      const lessons = Array.isArray(sec.link) ? sec.link : [];
      const secStatus = getUniformStatus(lessons);

      return `
        <div class="module-card" data-sec-idx="${secIdx}">
          <div class="module-header">
            <div class="module-title-box">
              <span style="color: var(--accent); font-weight: 800;">#${secIdx + 1}</span>
              <input type="text" value="${escapeHtml(sec.subheading || 'Module ' + (secIdx + 1))}" 
                onchange="updateSectionTitle(${secIdx}, this.value)" title="Click to rename module">
            </div>
            <div class="module-header-actions">
              ${lessons.length > 0 ? `
                <select class="lesson-status-select section-status-select" onchange="changeSectionStatus(${secIdx}, this.value)" title="Set status for all ${lessons.length} lesson(s) in this section">
                  <option value="__mixed__" disabled ${secStatus === '__mixed__' ? 'selected' : ''}>⚡ Section: Mixed (${lessons.length})</option>
                  <option value="" ${secStatus === '' ? 'selected' : ''}>✅ Section: All Live</option>
                  <option value="in-progress" ${secStatus === 'in-progress' ? 'selected' : ''}>🔄 Section: All In Progress</option>
                  <option value="re-visiting" ${secStatus === 're-visiting' ? 'selected' : ''}>🔁 Section: All Re-visiting</option>
                  <option value="planned" ${secStatus === 'planned' ? 'selected' : ''}>🕐 Section: All Planned</option>
                </select>
              ` : ''}
              <button class="btn-icon-xs" onclick="moveSection(${secIdx}, -1)" title="Move Module Up">▲</button>
              <button class="btn-icon-xs" onclick="moveSection(${secIdx}, 1)" title="Move Module Down">▼</button>
              <button class="btn-icon-xs" onclick="deleteSection(${secIdx})" title="Delete Module" style="color: var(--error);">✕</button>
            </div>
          </div>

          <div class="lessons-list" id="lessons-list-${secIdx}">
            ${lessons.map((lesson, lIdx) => {
              const slug = lesson.url ? lesson.url.replace(/^\/?(articles\/)?/, '') : '';
              const artMeta = articleBySlug.get(slug);
              const difficulty = lesson.difficulty || artMeta?.difficulty || '';
              const diffCls = difficulty === 'Easy' ? 'badge-diff-easy' : (difficulty === 'Medium' ? 'badge-diff-medium' : (difficulty === 'Hard' ? 'badge-diff-hard' : ''));
              const curStatus = lesson.status || '';
              return `
                <div class="lesson-row" data-lesson-idx="${lIdx}">
                  <div class="lesson-row-left">
                    <span class="drag-handle">⋮⋮</span>
                    <span style="font-size: 0.8rem; color: var(--text-dim);">${lIdx + 1}.</span>
                    <span class="lesson-title-link" onclick="openLessonEditor('${slug}')">${artMeta?.problem_code ? `<span style="color: var(--text-dim); font-weight: 700;">${escapeHtml(artMeta.problem_code)}.</span> ` : ''}${escapeHtml(lesson.title)}</span>
                    ${difficulty ? `<span class="badge ${diffCls}">${escapeHtml(difficulty)}</span>` : ''}
                    ${artMeta?.draft ? `<span class="badge badge-status-progress">Draft</span>` : ''}
                  </div>
                  <div class="lesson-row-actions">
                    <select class="lesson-status-select" onchange="changeLessonStatus(${secIdx}, ${lIdx}, this.value)" title="Change lesson status">
                      <option value="" ${curStatus === '' ? 'selected' : ''}>✅ Live</option>
                      <option value="in-progress" ${curStatus === 'in-progress' ? 'selected' : ''}>🔄 In Progress</option>
                      <option value="re-visiting" ${curStatus === 're-visiting' ? 'selected' : ''}>🔁 Re-visiting</option>
                      <option value="planned" ${curStatus === 'planned' ? 'selected' : ''}>🕐 Planned</option>
                    </select>
                    <button class="btn-icon-xs" onclick="openLessonInVSCode('${slug}')" title="Open in VS Code">💻</button>
                    <button class="btn-icon-xs" onclick="openLessonEditor('${slug}')" title="Edit in Studio">✍️</button>
                    <button class="btn-icon-xs" onclick="moveLessonWithinModule(${secIdx}, ${lIdx}, -1)" title="Move Up">▲</button>
                    <button class="btn-icon-xs" onclick="moveLessonWithinModule(${secIdx}, ${lIdx}, 1)" title="Move Down">▼</button>
                    <button class="btn-icon-xs" onclick="removeLessonFromModule(${secIdx}, ${lIdx})" title="Remove from section" style="color: var(--error);">✕</button>
                  </div>
                </div>
              `;
            }).join('')}

            <button class="btn-add-lesson-inline" onclick="openAddLessonModal(${secIdx})">
              <span>➕</span> Add Lesson to Module ${secIdx + 1}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  checkUnassignedArticles();
}

function checkUnassignedArticles() {
  const currentAssigned = new Set();
  (state.activeSeriesData.navbar || []).forEach(sec => {
    (sec.link || []).forEach(l => {
      const slug = l.url ? l.url.replace(/^\/?(articles\/)?/, '') : '';
      if (slug) currentAssigned.add(slug);
    });
  });

  const unassigned = state.allArticles.filter(a => a.series === state.activeSeriesId && !currentAssigned.has(a.slug));
  const drawer = document.getElementById('unassigned-articles-box');
  const countEl = document.getElementById('unassigned-count');
  const listEl = document.getElementById('unassigned-list');

  if (unassigned.length > 0) {
    drawer.style.display = 'block';
    countEl.textContent = `${unassigned.length} items`;
    listEl.innerHTML = unassigned.map(a => `
      <div class="lesson-row" style="margin-top: 0.4rem;">
        <div class="lesson-row-left">
          <span>📄</span>
          <strong>${escapeHtml(a.title)}</strong>
          <span style="font-size: 0.75rem; color: var(--text-dim);">(${escapeHtml(a.slug)})</span>
        </div>
        <div class="lesson-row-actions">
          <select onchange="attachExistingArticleToSection('${a.slug}', this.value)" class="select-input" style="padding: 0.2rem 0.5rem; font-size: 0.78rem;">
            <option value="">Attach to Module...</option>
            ${(state.activeSeriesData.navbar || []).map((sec, idx) => `
              <option value="${idx}">Module ${idx + 1}: ${escapeHtml(sec.subheading)}</option>
            `).join('')}
          </select>
        </div>
      </div>
    `).join('');
  } else {
    drawer.style.display = 'none';
  }
}

function updateSectionTitle(secIdx, newTitle) {
  if (state.activeSeriesData && state.activeSeriesData.navbar[secIdx]) {
    state.activeSeriesData.navbar[secIdx].subheading = newTitle.trim();
  }
}

function addNewSectionToSyllabus() {
  if (!state.activeSeriesData.navbar) state.activeSeriesData.navbar = [];
  const nextNum = state.activeSeriesData.navbar.length + 1;
  state.activeSeriesData.navbar.push({
    subheading: `Module ${nextNum}: New Topic`,
    link: []
  });
  renderCourseWorkspace();
}

function moveSection(secIdx, direction) {
  const targetIdx = secIdx + direction;
  const nav = state.activeSeriesData.navbar;
  if (targetIdx < 0 || targetIdx >= nav.length) return;
  const temp = nav[secIdx];
  nav[secIdx] = nav[targetIdx];
  nav[targetIdx] = temp;
  renderCourseWorkspace();
}

function deleteSection(secIdx) {
  const sec = state.activeSeriesData.navbar[secIdx];
  if (sec.link && sec.link.length > 0) {
    if (!confirm(`Module contains ${sec.link.length} lessons. Delete module?`)) return;
  }
  state.activeSeriesData.navbar.splice(secIdx, 1);
  renderCourseWorkspace();
}

function moveLessonWithinModule(secIdx, lessonIdx, direction) {
  const targetIdx = lessonIdx + direction;
  const list = state.activeSeriesData.navbar[secIdx].link;
  if (targetIdx < 0 || targetIdx >= list.length) return;
  const temp = list[lessonIdx];
  list[lessonIdx] = list[targetIdx];
  list[targetIdx] = temp;
  renderCourseWorkspace();
}

function removeLessonFromModule(secIdx, lessonIdx) {
  state.activeSeriesData.navbar[secIdx].link.splice(lessonIdx, 1);
  renderCourseWorkspace();
}

async function changeLessonStatus(secIdx, lIdx, newStatus) {
  const lesson = state.activeSeriesData?.navbar?.[secIdx]?.link?.[lIdx];
  if (!lesson) return;
  if (newStatus) {
    lesson.status = newStatus;
  } else {
    delete lesson.status;
  }
  try {
    const res = await fetch('/api/series/save-syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesId: state.activeSeriesId,
        navbar: state.activeSeriesData.navbar,
        resources: state.activeSeriesData.resources || []
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      renderCourseWorkspace();
      showToast(`Updated "${lesson.title}" status to ${getStatusLabel(newStatus)}`);
    } else {
      showToast(data.error || 'Failed to update status', 'error');
    }
  } catch (err) {
    showToast('Failed to update status: ' + err.message, 'error');
  }
}

async function applyBulkSeriesStatus({ scope, sectionIndex = null, status, includeCourse = false }) {
  if (!state.activeSeriesId || !state.activeSeriesData) return;
  try {
    const res = await fetch('/api/series/bulk-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesId: state.activeSeriesId,
        scope,
        sectionIndex,
        status,
        includeCourse,
        navbar: state.activeSeriesData.navbar
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      if (Array.isArray(data.navbar)) {
        state.activeSeriesData.navbar = data.navbar;
      }
      if (scope === 'course-only' || includeCourse) {
        if (data.courseStatus) state.activeSeriesData.status = data.courseStatus;
        else delete state.activeSeriesData.status;
      }
      renderCourseWorkspace();
      showToast(data.message || `Updated status to ${getStatusLabel(status)}`);
    } else {
      renderCourseWorkspace();
      showToast(data.error || 'Failed to update bulk status', 'error');
    }
  } catch (err) {
    renderCourseWorkspace();
    showToast('Failed to update bulk status: ' + err.message, 'error');
  }
}

function changeSectionStatus(secIdx, newStatus) {
  if (newStatus === '__mixed__') return;
  applyBulkSeriesStatus({ scope: 'section', sectionIndex: secIdx, status: newStatus });
}

function changeAllCourseLessonsStatus(newStatus) {
  if (newStatus === '__mixed__') return;
  const includeCourse = Boolean(document.getElementById('bulk-include-course-status')?.checked);
  applyBulkSeriesStatus({ scope: 'all-articles', status: newStatus, includeCourse });
}

function changeCourseStatus(newStatus) {
  applyBulkSeriesStatus({ scope: 'course-only', status: newStatus });
}

async function attachExistingArticleToSection(slug, secIdxStr) {
  if (secIdxStr === '') return;
  const secIdx = parseInt(secIdxStr, 10);
  try {
    await fetch('/api/series/attach-article', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesId: state.activeSeriesId,
        articleSlug: slug,
        sectionIndex: secIdx
      })
    });
    showToast('Attached lesson to module');
    openCourseWorkspace(state.activeSeriesId);
  } catch (err) {
    showToast('Failed to attach article', 'error');
  }
}

async function saveCurrentSyllabus() {
  try {
    const res = await fetch('/api/series/save-syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesId: state.activeSeriesId,
        navbar: state.activeSeriesData.navbar,
        resources: state.activeSeriesData.resources || []
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Syllabus changes saved successfully!');
    }
  } catch (err) {
    showToast('Failed to save syllabus', 'error');
  }
}

function openEditSeriesMetaModal() {
  const data = state.activeSeriesData;
  if (!data) return;
  document.getElementById('edit-series-id').value = state.activeSeriesId;
  document.getElementById('edit-series-title').value = data.title || '';
  document.getElementById('edit-series-category').value = data.category || 'Development';
  document.getElementById('edit-series-time').value = data.time || '';
  document.getElementById('edit-series-subtitle').value = data.subtitle || '';
  document.getElementById('edit-series-desc').value = data.description || '';
  document.getElementById('edit-series-status').value = data.status || 'live';
  document.getElementById('edit-series-ongoing').value = data.ongoing ? 'true' : 'false';
  openModal('modal-edit-series-meta');
}

async function submitEditSeriesMeta() {
  const id = document.getElementById('edit-series-id').value;
  const metadata = {
    title: document.getElementById('edit-series-title').value.trim(),
    category: document.getElementById('edit-series-category').value,
    time: document.getElementById('edit-series-time').value.trim(),
    subtitle: document.getElementById('edit-series-subtitle').value.trim(),
    description: document.getElementById('edit-series-desc').value.trim(),
    status: document.getElementById('edit-series-status').value,
    ongoing: document.getElementById('edit-series-ongoing').value === 'true'
  };

  try {
    const res = await fetch('/api/series/update-meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seriesId: id, metadata })
    });
    const result = await res.json();
    if (result.success) {
      closeModal('modal-edit-series-meta');
      showToast('Updated course metadata!');
      openCourseWorkspace(id);
    }
  } catch (err) {
    showToast('Failed to save metadata', 'error');
  }
}

function openCourseJsonInEditor() {
  if (!state.activeSeriesId) return;
  fetch('/api/open-editor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seriesId: state.activeSeriesId })
  });
  showToast('Opening series JSON in editor...');
}

// Creation Modals
function openCreateSeriesModal() {
  selectSeriesType('course');
  document.getElementById('new-series-title').value = '';
  document.getElementById('new-series-slug').value = '';
  document.getElementById('new-series-description').value = '';
  document.getElementById('new-series-time').value = '4 Hours';
  openModal('modal-create-series');
}

function selectSeriesType(type) {
  state.newSeriesType = type;
  document.getElementById('type-opt-course').classList.toggle('active', type === 'course');
  document.getElementById('type-opt-project').classList.toggle('active', type === 'project');
}

function autoSuggestSeriesSlug(title) {
  const slugInput = document.getElementById('new-series-slug');
  slugInput.value = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function submitCreateSeries() {
  const title = document.getElementById('new-series-title').value.trim();
  const slug = document.getElementById('new-series-slug').value.trim();
  const category = document.getElementById('new-series-category').value;
  const description = document.getElementById('new-series-description').value.trim();
  const status = document.getElementById('new-series-status').value;
  const time = document.getElementById('new-series-time').value.trim();
  const ongoing = document.getElementById('new-series-ongoing').value === 'true';

  if (!title || !slug) {
    showToast('Please provide both Title and Slug', 'error');
    return;
  }

  const payload = {
    id: slug,
    title,
    category,
    description: description || title,
    type: state.newSeriesType,
    isProject: state.newSeriesType === 'project',
    status,
    time: time || '4 Hours',
    ongoing,
    weight: 100
  };

  try {
    const res = await fetch('/api/series/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (result.success) {
      closeModal('modal-create-series');
      showToast(`Created ${payload.type === 'project' ? 'Project' : 'Course'} "${title}"!`);
      await fetchSeriesList();
      openCourseWorkspace(slug);
    } else {
      showToast(result.error || 'Failed to create series', 'error');
    }
  } catch (err) {
    showToast('Error creating series: ' + err.message, 'error');
  }
}

function openAddLessonModal(secIdx) {
  document.getElementById('add-lesson-section-idx').value = secIdx;
  document.getElementById('add-lesson-title').value = '';
  document.getElementById('modal-add-lesson-heading').textContent = `Add Lesson to Module ${secIdx + 1}`;
  openModal('modal-add-lesson');
  setTimeout(() => document.getElementById('add-lesson-title').focus(), 100);
}

async function submitCreateLesson() {
  const secIdx = parseInt(document.getElementById('add-lesson-section-idx').value, 10);
  const title = document.getElementById('add-lesson-title').value.trim();
  const format = document.getElementById('add-lesson-format').value;
  const status = document.getElementById('add-lesson-status').value;

  if (!title) {
    showToast('Lesson title is required', 'error');
    return;
  }

  try {
    const res = await fetch('/api/series/create-lesson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesId: state.activeSeriesId,
        title,
        sectionIndex: secIdx,
        format,
        status
      })
    });
    const data = await res.json();

    if (data.success) {
      closeModal('modal-add-lesson');
      showToast(`Created lesson "${title}"`);
      await fetchArticlesList();
      await openCourseWorkspace(state.activeSeriesId);
    } else {
      showToast(data.error || 'Failed to create lesson', 'error');
    }
  } catch (err) {
    showToast('Failed to create lesson: ' + err.message, 'error');
  }
}

function findLessonInActiveSeries(slug) {
  const navbar = state.activeSeriesData?.navbar || [];
  for (let secIdx = 0; secIdx < navbar.length; secIdx++) {
    const links = navbar[secIdx].link || [];
    for (let lIdx = 0; lIdx < links.length; lIdx++) {
      const lSlug = links[lIdx].url ? links[lIdx].url.replace(/^\/?(articles\/)?/, '') : '';
      if (lSlug === slug) {
        return { secIdx, lIdx, link: links[lIdx] };
      }
    }
  }
  return null;
}

async function openLessonEditor(slug, title) {
  try {
    const res = await fetch(`/api/article?slug=${encodeURIComponent(slug)}`);
    const art = await res.json();
    if (!res.ok || art.error) {
      showToast(art.error || 'Failed to load article content', 'error');
      return;
    }
    state.activeArticle = art;

    const fm = art.frontmatter || {};
    const navMatch = findLessonInActiveSeries(art.slug);
    const syllabusStatus = navMatch?.link?.status || '';

    document.getElementById('editor-article-title').textContent = title || (fm.problem_code ? `${fm.problem_code}. ${fm.title}` : fm.title) || art.title || slug;
    document.getElementById('editor-article-path').textContent = `src/content/articles/${art.filename}`;

    document.getElementById('editor-meta-title').value = fm.title || '';
    document.getElementById('editor-meta-problem-code').value = fm.problem_code ?? '';
    document.getElementById('editor-meta-difficulty').value = fm.difficulty || '';
    document.getElementById('editor-meta-status').value = syllabusStatus;
    document.getElementById('editor-meta-description').value = fm.description || '';
    document.getElementById('editor-meta-leetcode-url').value = fm.leetcode_url || '';
    document.getElementById('editor-meta-draft').checked = Boolean(fm.draft);
    document.getElementById('editor-meta-featured').checked = Boolean(fm.featured);

    const summaryParts = [
      fm.problem_code ? `#${fm.problem_code}` : '',
      fm.series ? `series: ${fm.series}` : '',
      Array.isArray(fm.categories) && fm.categories.length ? fm.categories.join(', ') : '',
      fm.difficulty || '',
      syllabusStatus ? `status: ${syllabusStatus}` : 'status: live'
    ].filter(Boolean);
    document.getElementById('editor-meta-badge-summary').textContent = summaryParts.join(' · ');

    const body = art.rawContent ?? art.content ?? '';
    const textarea = document.getElementById('editor-markdown-textarea');
    textarea.value = body;
    renderMarkdownPreview(body);

    openModal('modal-lesson-editor');
  } catch (err) {
    showToast('Failed to load article content', 'error');
  }
}

function renderMarkdownPreview(markdown) {
  const preview = document.getElementById('editor-markdown-preview');
  if (window.marked) {
    const stripped = markdown.replace(/^---[\s\S]*?---\n*/, '');
    preview.innerHTML = window.marked.parse(stripped);
  }
}

async function saveActiveArticleContent() {
  if (!state.activeArticle) return;
  const rawContent = document.getElementById('editor-markdown-textarea').value;
  const syllabusStatus = document.getElementById('editor-meta-status').value;

  const updatedFrontmatter = {
    ...(state.activeArticle.frontmatter || {}),
    title: document.getElementById('editor-meta-title').value.trim() || state.activeArticle.frontmatter?.title || state.activeArticle.slug,
    problem_code: document.getElementById('editor-meta-problem-code').value.trim(),
    difficulty: document.getElementById('editor-meta-difficulty').value || '',
    description: document.getElementById('editor-meta-description').value.trim(),
    leetcode_url: document.getElementById('editor-meta-leetcode-url').value.trim(),
    draft: document.getElementById('editor-meta-draft').checked,
    featured: document.getElementById('editor-meta-featured').checked
  };

  try {
    const res = await fetch('/api/article/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: state.activeArticle.slug,
        content: rawContent,
        frontmatter: updatedFrontmatter,
        isMdx: state.activeArticle.isMdx,
        syllabusStatus
      })
    });
    const result = await res.json();
    if (res.ok && result.success) {
      state.activeArticle.frontmatter = updatedFrontmatter;
      state.activeArticle.rawContent = rawContent;
      document.getElementById('editor-article-title').textContent = updatedFrontmatter.title;

      // Sync local active series navbar & article cache so workspace reflects edits right away
      const navMatch = findLessonInActiveSeries(state.activeArticle.slug);
      if (navMatch) {
        navMatch.link.title = updatedFrontmatter.title;
        if (syllabusStatus) navMatch.link.status = syllabusStatus;
        else delete navMatch.link.status;
      }
      const cachedArt = state.allArticles.find(a => a.slug === state.activeArticle.slug);
      if (cachedArt) {
        cachedArt.title = updatedFrontmatter.title;
        cachedArt.problem_code = updatedFrontmatter.problem_code || null;
        cachedArt.difficulty = updatedFrontmatter.difficulty;
        cachedArt.draft = updatedFrontmatter.draft;
      }
      if (state.activeSeriesData) {
        renderCourseWorkspace();
      }

      showToast('Article & metadata saved!');
    } else {
      showToast(result.error || 'Failed to save article content', 'error');
    }
  } catch (err) {
    showToast('Failed to save article content', 'error');
  }
}

function openActiveArticleInEditor() {
  if (!state.activeArticle) return;
  fetch('/api/open-editor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: state.activeArticle.slug })
  });
  showToast('Opening in VS Code...');
}

function openLessonInVSCode(slug) {
  fetch('/api/open-editor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug })
  });
  showToast('Launching in VS Code...');
}

// ==================== HUB 2: ROADMAPS & LEARNING PATHS ====================
// Fixed: Handles both object and string representations returned by scaffold
function renderRoadmapHub() {
  const track = document.getElementById('roadmap-track-select').value;
  const trackData = state.roadmapData[track];
  const container = document.getElementById('roadmap-paths-container');

  if (!trackData || !trackData.paths || trackData.paths.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem; background: var(--card-bg); border-radius: var(--radius-md); border: 1px dashed var(--border);">
        <p style="color: var(--text-muted); margin-bottom: 1rem;">No learning paths configured for ${track} yet.</p>
        <button class="btn-primary" onclick="addNewRoadmapSection()">Add First Path</button>
      </div>
    `;
    return;
  }

  container.innerHTML = trackData.paths.map((p, pIdx) => {
    const rawCourses = Array.isArray(p.courses) ? p.courses : [];

    return `
      <div class="roadmap-path-card">
        <div class="roadmap-path-header">
          <div>
            <h3>${escapeHtml(p.title)}</h3>
            <span style="font-size: 0.75rem; color: var(--text-dim);">Section ID: ${escapeHtml(p.id)} · ${rawCourses.length} Courses</span>
          </div>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <select id="roadmap-add-course-${pIdx}" class="select-input" style="width: 220px; font-size: 0.8rem;">
              <option value="">+ Add Course to Path...</option>
              ${state.allSeries.map(s => `<option value="${s.id}">${escapeHtml(s.title)} (${s.id})</option>`).join('')}
            </select>
            <button class="btn-secondary" onclick="addCourseToRoadmapPath('${track}', ${pIdx})">Add</button>
            <button class="btn-icon-xs" onclick="deleteRoadmapPath('${track}', ${pIdx})" title="Delete Path" style="color: var(--error);">✕</button>
          </div>
        </div>

        <div class="roadmap-courses-sequence">
          ${rawCourses.map((c, cIdx) => {
            // Unpack cleanly whether c is an object or a string ID, preventing any [object Object]
            let cId = '';
            if (typeof c === 'string') {
              cId = c;
            } else if (c && typeof c === 'object') {
              cId = typeof c.id === 'string' ? c.id : (c.id && typeof c.id === 'object' ? (c.id.id || '') : '');
              if (!cId && typeof c.title === 'string') cId = c.title;
            }
            const foundSeries = state.allSeries.find(s => s.id === cId);
            let cTitle = '';
            if (c && typeof c === 'object' && typeof c.title === 'string' && c.title) {
              cTitle = c.title;
            } else if (foundSeries && foundSeries.title) {
              cTitle = foundSeries.title;
            } else {
              cTitle = cId;
            }

            return `
              <div class="roadmap-step-item">
                <div>
                  <span style="font-size: 0.72rem; color: var(--accent); font-weight: 700;">Step ${cIdx + 1}</span>
                  <strong>${escapeHtml(cTitle)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; border-top: 1px solid var(--border); padding-top: 0.4rem;">
                  <span style="font-size: 0.7rem; color: var(--text-dim);">${escapeHtml(cId)}</span>
                  <div style="display: flex; gap: 0.2rem;">
                    <button class="btn-icon-xs" onclick="moveRoadmapCourse('${track}', ${pIdx}, ${cIdx}, -1)" title="Move earlier">◀</button>
                    <button class="btn-icon-xs" onclick="moveRoadmapCourse('${track}', ${pIdx}, ${cIdx}, 1)" title="Move later">▶</button>
                    <button class="btn-icon-xs" onclick="removeRoadmapCourse('${track}', ${pIdx}, ${cIdx})" title="Remove" style="color: var(--error);">✕</button>
                  </div>
                </div>
              </div>
              ${cIdx < rawCourses.length - 1 ? '<span class="roadmap-arrow">→</span>' : ''}
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

async function addCourseToRoadmapPath(track, pIdx) {
  const select = document.getElementById(`roadmap-add-course-${pIdx}`);
  const courseId = select.value;
  if (!courseId) return;

  const currentList = state.roadmapData[track].paths[pIdx].courses;
  const alreadyInPath = currentList.some(c => (typeof c === 'string' ? c : c?.id) === courseId);
  if (alreadyInPath) {
    showToast('Course already in this path', 'error');
    return;
  }

  const s = state.allSeries.find(item => item.id === courseId);
  currentList.push({
    id: courseId,
    title: s ? s.title : courseId,
    category: s ? s.category : track
  });

  renderRoadmapHub();
  showToast(`Added to path. Click "Save & Sync Weights" to persist.`);
}

function moveRoadmapCourse(track, pIdx, cIdx, direction) {
  const list = state.roadmapData[track].paths[pIdx].courses;
  const targetIdx = cIdx + direction;
  if (targetIdx < 0 || targetIdx >= list.length) return;
  const temp = list[cIdx];
  list[cIdx] = list[targetIdx];
  list[targetIdx] = temp;
  renderRoadmapHub();
}

function removeRoadmapCourse(track, pIdx, cIdx) {
  state.roadmapData[track].paths[pIdx].courses.splice(cIdx, 1);
  renderRoadmapHub();
}

function addNewRoadmapSection() {
  const track = document.getElementById('roadmap-track-select').value;
  const title = prompt('Enter title for new roadmap section (e.g. Distributed Foundations):');
  if (!title) return;
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (!state.roadmapData[track]) state.roadmapData[track] = { layout: 'branching', paths: [], edges: [] };
  state.roadmapData[track].paths.push({ id, title, courses: [] });
  renderRoadmapHub();
  showToast(`Created section "${title}".`);
}

function deleteRoadmapPath(track, pIdx) {
  if (!confirm('Delete this path?')) return;
  state.roadmapData[track].paths.splice(pIdx, 1);
  renderRoadmapHub();
}

async function saveAndSyncRoadmapWeights() {
  const track = document.getElementById('roadmap-track-select').value;
  try {
    // Clean courses array to strings for backend persistence
    const cleanPaths = state.roadmapData[track].paths.map(p => ({
      id: p.id,
      title: p.title,
      courses: (p.courses || []).map(c => {
        if (typeof c === 'string') return c;
        if (c && typeof c === 'object') return typeof c.id === 'string' ? c.id : (c.title || '');
        return '';
      }).filter(Boolean)
    }));

    await fetch('/api/roadmap/save-all-paths', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: track, paths: cleanPaths })
    });
    await fetch('/api/sync-weights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: track })
    });
    showToast(`Roadmap & course weights synchronized for ${track}!`);
    await fetchRoadmapData();
    renderRoadmapHub();
  } catch (err) {
    showToast('Failed to save roadmap: ' + err.message, 'error');
  }
}

// ==================== HUB 3: SITE SETTINGS & CONFIG ====================
function populateSiteSettings() {
  const cfg = state.siteConfig.config || {};
  const soc = state.siteConfig.social || {};

  if (cfg.call_to_action) {
    document.getElementById('cfg-cta-title').value = cfg.call_to_action.title || '';
    document.getElementById('cfg-cta-desc').value = cfg.call_to_action.description || '';
    if (cfg.call_to_action.button) {
      document.getElementById('cfg-cta-btn1-label').value = cfg.call_to_action.button.label1 || '';
      document.getElementById('cfg-cta-btn1-link').value = cfg.call_to_action.button.link1 || '';
      document.getElementById('cfg-cta-btn2-label').value = cfg.call_to_action.button.label2 || '';
      document.getElementById('cfg-cta-btn2-link').value = cfg.call_to_action.button.link2 || '';
    }
  }

  document.getElementById('social-youtube').value = soc.youtube || '';
  document.getElementById('social-github').value = soc.github || '';
  document.getElementById('social-linkedin').value = soc.linkedin || '';
  document.getElementById('social-discord').value = soc.discord || '';
  document.getElementById('social-twitter').value = soc.twitter || '';
  document.getElementById('social-email').value = soc.email || '';

  if (cfg.site) {
    document.getElementById('cfg-site-title').value = cfg.site.title || '';
    document.getElementById('cfg-site-url').value = cfg.site.base_url || '';
  }
  if (cfg.params) {
    document.getElementById('cfg-footer-desc').value = cfg.params.footer_description || '';
    document.getElementById('cfg-copyright').value = cfg.params.copyright || '';
  }
}

async function saveAllSiteSettings() {
  const cfg = state.siteConfig.config || {};
  const soc = state.siteConfig.social || {};

  cfg.call_to_action = {
    title: document.getElementById('cfg-cta-title').value.trim(),
    description: document.getElementById('cfg-cta-desc').value.trim(),
    button: {
      label1: document.getElementById('cfg-cta-btn1-label').value.trim(),
      link1: document.getElementById('cfg-cta-btn1-link').value.trim(),
      label2: document.getElementById('cfg-cta-btn2-label').value.trim(),
      link2: document.getElementById('cfg-cta-btn2-link').value.trim(),
    }
  };

  if (!cfg.site) cfg.site = {};
  cfg.site.title = document.getElementById('cfg-site-title').value.trim();
  cfg.site.base_url = document.getElementById('cfg-site-url').value.trim();

  if (!cfg.params) cfg.params = {};
  cfg.params.footer_description = document.getElementById('cfg-footer-desc').value.trim();
  cfg.params.copyright = document.getElementById('cfg-copyright').value.trim();

  soc.youtube = document.getElementById('social-youtube').value.trim();
  soc.github = document.getElementById('social-github').value.trim();
  soc.linkedin = document.getElementById('social-linkedin').value.trim();
  soc.discord = document.getElementById('social-discord').value.trim();
  soc.twitter = document.getElementById('social-twitter').value.trim();
  soc.email = document.getElementById('social-email').value.trim();

  try {
    await Promise.all([
      fetch('/api/site/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: cfg })
      }),
      fetch('/api/site/save-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ social: soc })
      })
    ]);
    showToast('All site settings and banner updates saved!');
  } catch (err) {
    showToast('Failed to save settings: ' + err.message, 'error');
  }
}

// ==================== HUB 4: AUXILIARY CONTENT ====================
function switchAuxSubTab(subId, btn) {
  document.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.aux-pane').forEach(p => p.classList.remove('active'));
  document.getElementById(`aux-pane-${subId}`).classList.add('active');

  if (subId === 'interviews') {
    loadInterviewTopics();
  } else if (subId === 'problems') {
    loadProblemsStudio();
  } else if (subId === 'shorts') {
    loadShorts();
  } else if (subId === 'images') {
    loadConvertedImages();
  }
}

function loadAuxiliaryData() {
  loadInterviewTopics();
  loadProblemsStudio();
  loadShorts();
}

// --- 4.1 INTERVIEW QUESTIONS ---
async function loadInterviewTopics() {
  try {
    const res = await fetch('/api/auxiliary/interviews');
    state.allInterviewTopics = await res.json();

    const select = document.getElementById('interview-topic-select');
    const modalSelect = document.getElementById('iq-field-topic-select');

    select.innerHTML = '<option value="all">All Topics</option>' + state.allInterviewTopics.map(t =>
      `<option value="${escapeHtml(t.topic)}">${escapeHtml(t.topic)} (${t.questionCount || 0})</option>`
    ).join('');

    if (modalSelect) {
      modalSelect.innerHTML = state.allInterviewTopics.map(t =>
        `<option value="${escapeHtml(t.topic)}">${escapeHtml(t.topic)}</option>`
      ).join('');
    }

    renderInterviewQuestions();
  } catch (err) {
    console.error('Failed to load interview topics', err);
  }
}

function renderInterviewQuestions() {
  const topicFilter = document.getElementById('interview-topic-select').value;
  const query = (document.getElementById('interview-search-input')?.value || '').toLowerCase().trim();
  const container = document.getElementById('interview-questions-list');
  container.innerHTML = '';

  let list = [];
  (state.allInterviewTopics || []).forEach(t => {
    if (topicFilter !== 'all' && t.topic !== topicFilter) return;
    (t.questions || []).forEach(q => {
      list.push({ ...q, topic: t.topic });
    });
  });

  if (query) {
    list = list.filter(q => {
      const matchQ = (q.question || '').toLowerCase().includes(query);
      const matchTags = Array.isArray(q.tags) ? q.tags.join(' ').toLowerCase().includes(query) : false;
      const matchAns = Array.isArray(q.answer)
        ? q.answer.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ').toLowerCase().includes(query)
        : (q.answer ? String(q.answer).toLowerCase().includes(query) : false);
      return matchQ || matchTags || matchAns;
    });
  }

  if (list.length === 0) {
    container.innerHTML = '<p class="hint">No interview questions found.</p>';
    return;
  }

  container.innerHTML = list.map(q => {
    let answersArr = [];
    if (Array.isArray(q.answer)) {
      answersArr = q.answer.map(a => {
        if (typeof a === 'string') return a;
        if (a && typeof a === 'object') {
          return Object.entries(a).map(([k, v]) => `${k}: ${v}`).join(' - ');
        }
        return String(a);
      });
    } else if (q.answer) {
      answersArr = [String(q.answer)];
    }

    const tagsArr = Array.isArray(q.tags) ? q.tags : (q.tags ? [q.tags] : []);

    return `
      <div class="iq-card">
        <div class="iq-header">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
              <span class="badge badge-track">${escapeHtml(q.topic)}</span>
              <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--accent);">#${escapeHtml(String(q.id))}</span>
            </div>
            <div class="iq-question-text">${escapeHtml(q.question)}</div>
          </div>
          <div style="display: flex; gap: 0.4rem;">
            <button class="btn-secondary" style="font-size: 0.78rem;" onclick="openEditInterviewModal('${escapeHtml(q.topic)}', '${escapeHtml(String(q.id))}')">✏️ Edit</button>
            <button class="btn-icon-xs" style="color: var(--error);" onclick="handleDeleteInterviewQuestion('${escapeHtml(q.topic)}', '${escapeHtml(String(q.id))}')">✕</button>
          </div>
        </div>

        <div style="display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.6rem;">
          ${tagsArr.map(t => `<span style="background: rgba(148,163,184,0.1); border: 1px solid var(--border); font-size: 0.72rem; padding: 0.15rem 0.5rem; border-radius: 4px; color: var(--text-muted);">#${escapeHtml(String(t))}</span>`).join('')}
        </div>

        <div class="iq-answers">
          ${answersArr.map(a => `
            <div class="iq-answer-bullet">
              <span>•</span>
              <div>${escapeHtml(a)}</div>
            </div>
          `).join('')}
        </div>

        ${q.code ? `<div class="iq-code-box">${escapeHtml(q.code)}</div>` : ''}
      </div>
    `;
  }).join('');
}

function openNewInterviewModal() {
  const topicSelect = document.getElementById('interview-topic-select');
  const activeTopic = topicSelect.value !== 'all' ? topicSelect.value : (state.allInterviewTopics[0]?.topic || 'general');
  document.getElementById('iq-modal-title').textContent = '➕ Add New Interview Question';
  document.getElementById('iq-field-topic').value = activeTopic;
  document.getElementById('iq-field-topic-select').value = activeTopic;
  document.getElementById('iq-field-id').value = '';
  document.getElementById('iq-field-is-new').value = 'true';
  document.getElementById('iq-field-question').value = '';
  document.getElementById('iq-field-tags').value = activeTopic;
  document.getElementById('iq-field-answer').value = '';
  document.getElementById('iq-field-code').value = '';
  openModal('modal-interview-question');
}

function openEditInterviewModal(topic, qId) {
  const tObj = state.allInterviewTopics.find(t => t.topic === topic);
  if (!tObj) return;
  const q = (tObj.questions || []).find(item => String(item.id) === String(qId));
  if (!q) return;

  document.getElementById('iq-modal-title').textContent = `✏️ Edit Question #${qId}`;
  document.getElementById('iq-field-topic').value = topic;
  document.getElementById('iq-field-topic-select').value = topic;
  document.getElementById('iq-field-id').value = qId;
  document.getElementById('iq-field-is-new').value = 'false';
  document.getElementById('iq-field-question').value = q.question;
  document.getElementById('iq-field-tags').value = (q.tags || []).join(', ');
  
  const answers = Array.isArray(q.answer) ? q.answer.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join('\n') : (q.answer || '');
  document.getElementById('iq-field-answer').value = answers;
  document.getElementById('iq-field-code').value = q.code || '';
  openModal('modal-interview-question');
}

async function handleSaveInterviewQuestion(e) {
  e.preventDefault();
  const topic = document.getElementById('iq-field-topic-select').value;
  const id = document.getElementById('iq-field-id').value;
  const isNew = document.getElementById('iq-field-is-new').value === 'true';

  const questionData = {
    id,
    question: document.getElementById('iq-field-question').value.trim(),
    tags: document.getElementById('iq-field-tags').value.split(',').map(s => s.trim()).filter(Boolean),
    answer: document.getElementById('iq-field-answer').value.split('\n').map(s => s.trim()).filter(Boolean),
    code: document.getElementById('iq-field-code').value.trim(),
  };

  try {
    const res = await fetch('/api/interview-questions/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, questionData, isNew })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    closeModal('modal-interview-question');
    showToast(`Saved question to ${topic}.yaml`);
    await loadInterviewTopics();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleDeleteInterviewQuestion(topic, questionId) {
  if (!confirm(`Delete question #${questionId} from ${topic}.yaml?`)) return;
  try {
    const res = await fetch('/api/interview-questions/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, questionId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast(`Deleted question #${questionId}`);
    await loadInterviewTopics();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openNewTopicModal() {
  document.getElementById('topic-new-name').value = '';
  openModal('modal-interview-topic');
}

async function submitCreateTopicFile() {
  const topic = document.getElementById('topic-new-name').value.trim();
  if (!topic) return;
  try {
    const res = await fetch('/api/interview-questions/create-topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    closeModal('modal-interview-topic');
    showToast(`Created topic ${topic}.yaml`);
    await loadInterviewTopics();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- 4.2 PROBLEMS & ALGORITHM VISUALIZERS ---
function switchProblemSubTab(tab) {
  const isAlgo = tab === 'algo';
  document.getElementById('prob-subtab-algo').classList.toggle('active', isAlgo);
  document.getElementById('prob-subtab-trycode').classList.toggle('active', !isAlgo);
  document.getElementById('prob-pane-algo').style.display = isAlgo ? 'block' : 'none';
  document.getElementById('prob-pane-trycode').style.display = isAlgo ? 'none' : 'block';
}

async function loadProblemsStudio() {
  try {
    const [algoRes, trycodeRes] = await Promise.all([
      fetch('/api/problems/algorithms'),
      fetch('/api/problems/trycode')
    ]);
    if (algoRes.ok) state.allAlgorithms = await algoRes.json();
    if (trycodeRes.ok) state.allTryCodeProblems = await trycodeRes.json();

    document.getElementById('algo-count-label').textContent = `${state.allAlgorithms.length} algorithm(s)`;
    document.getElementById('trycode-count-label').textContent = `${state.allTryCodeProblems.length} exercise(s)`;

    renderAlgoCards(state.allAlgorithms);
    renderTryCodeCards(state.allTryCodeProblems);
  } catch (err) {
    console.error('Failed to load problems studio:', err);
  }
}

function filterAlgoList() {
  const q = (document.getElementById('algo-search')?.value || '').toLowerCase().trim();
  if (!q) return renderAlgoCards(state.allAlgorithms);
  const filtered = state.allAlgorithms.filter(a =>
    a.id.toLowerCase().includes(q) ||
    (a.title && a.title.toLowerCase().includes(q)) ||
    (a.category && a.category.toLowerCase().includes(q))
  );
  renderAlgoCards(filtered);
}

function filterTryCodeList() {
  const q = (document.getElementById('trycode-search')?.value || '').toLowerCase().trim();
  if (!q) return renderTryCodeCards(state.allTryCodeProblems);
  const filtered = state.allTryCodeProblems.filter(p =>
    p.id.toLowerCase().includes(q) ||
    (p.title && p.title.toLowerCase().includes(q))
  );
  renderTryCodeCards(filtered);
}

function renderAlgoCards(list) {
  const container = document.getElementById('algo-cards-container');
  if (!container) return;
  if (!list || list.length === 0) {
    container.innerHTML = '<p class="hint">No algorithms found.</p>';
    return;
  }

  container.innerHTML = list.map(algo => {
    const usages = algo.usages || [];
    const usageCount = usages.length;
    const usageBadge = usageCount > 0
      ? `<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">🟢 In ${usageCount} lesson(s)</span>`
      : `<span class="badge" style="background: rgba(148, 163, 184, 0.1); color: #94a3b8;">⚪ Unused</span>`;

    let usageHtml = '';
    if (usageCount > 0) {
      usageHtml = usages.map(u => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 2px 0;">
          <span style="font-size: 0.78rem; color: var(--accent); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">📄 ${escapeHtml(u.title)}</span>
          <span style="font-size: 0.68rem; color: var(--text-dim);">[${escapeHtml(u.series || '')}]</span>
        </div>
      `).join('');
    } else {
      usageHtml = '<div style="color: var(--text-dim); font-size: 0.75rem;">Not embedded in any lesson yet.</div>';
    }

    return `
      <div class="course-card" style="cursor: default;">
        <div>
          <div class="course-card-top">
            <h4 style="font-size: 1.05rem; font-weight: 800; color: #fff;">${escapeHtml(algo.title)}</h4>
            ${usageBadge}
          </div>
          <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--accent); margin-bottom: 0.5rem;">id: "${escapeHtml(algo.id)}"</div>
          <div style="background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 0.5rem 0.7rem; margin-top: 0.5rem;">
            <div style="font-weight: 700; color: var(--text-muted); font-size: 0.72rem; margin-bottom: 0.25rem;">Embedded in:</div>
            ${usageHtml}
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem; margin-top: 1rem; align-items: center;">
          <button class="btn-primary" style="flex: 1; font-size: 0.8rem; padding: 0.45rem;" onclick="openEditProblemModal('${algo.id}', 'algo')">✨ Visual Step Builder</button>
          <button class="btn-secondary" style="font-size: 0.8rem; padding: 0.45rem 0.7rem;" title="Copy Tag" onclick="copyTextToClipboard('<AlgoVisualizer problemId=\\\\'${algo.id}\\\\' />')">📋 Tag</button>
          <button class="btn-icon-xs" style="color: var(--error);" title="Delete" onclick="handleDeleteAlgorithm('${algo.id}')">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderTryCodeCards(list) {
  const container = document.getElementById('trycode-cards-container');
  if (!container) return;
  if (!list || list.length === 0) {
    container.innerHTML = '<p class="hint">No TryCode exercises found.</p>';
    return;
  }

  container.innerHTML = list.map(prob => {
    const isDom = prob.mode === 'dom';
    return `
      <div class="course-card" style="cursor: default;">
        <div>
          <div class="course-card-top">
            <h4 style="font-size: 1.05rem; font-weight: 800; color: #fff;">${escapeHtml(prob.title)}</h4>
            <span class="badge ${isDom ? 'badge-project' : 'badge-track'}">${isDom ? 'DOM' : 'Function'}</span>
          </div>
          <div style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--accent); margin-bottom: 0.5rem;">id: "${escapeHtml(prob.id)}"</div>
          <div style="font-size: 0.78rem; color: var(--text-muted); font-family: var(--font-mono);">
            📄 src/problems/frontend/${escapeHtml(prob.filename)}
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
          <button class="btn-secondary" style="flex: 1; font-size: 0.8rem; padding: 0.45rem;" onclick="openEditProblemModal('${prob.id}', 'trycode')">✏️ Edit Code</button>
          <button class="btn-secondary" style="font-size: 0.8rem; padding: 0.45rem 0.7rem;" title="Copy Tag" onclick="copyTextToClipboard('<TryCode problemId=\\\\'${prob.id}\\\\' />')">📋 Tag</button>
        </div>
      </div>
    `;
  }).join('');
}

function copyTextToClipboard(text) {
  navigator.clipboard.writeText(text);
  showToast('Copied to clipboard: ' + text);
}

// Problem Studio Modal
function switchVisualEditorMode(mode) {
  state.visualEditorMode = mode;
  const isVisual = mode === 'visual';
  document.getElementById('epm-visual-view').style.display = isVisual ? 'flex' : 'none';
  document.getElementById('epm-code-view').style.display = isVisual ? 'none' : 'flex';
  document.getElementById('epm-visual-actions').style.display = isVisual ? 'flex' : 'none';
  document.getElementById('epm-code-actions').style.display = isVisual ? 'none' : 'flex';

  document.getElementById('epm-btn-mode-visual').classList.toggle('active', isVisual);
  document.getElementById('epm-btn-mode-code').classList.toggle('active', !isVisual);
}

async function openEditProblemModal(id, type) {
  try {
    state.currentProblemEditing = { id, type };
    document.getElementById('epm-prob-id').value = id;
    document.getElementById('epm-prob-type').value = type;
    document.getElementById('epm-modal-title').textContent = (type === 'algo' ? '📊 ' : '⚡ ') + id;
    document.getElementById('epm-modal-badge').textContent = type === 'algo' ? 'Algorithm Visualizer' : 'TryCode Exercise';

    const isAlgo = type === 'algo';
    document.getElementById('epm-mode-switcher').style.display = isAlgo ? 'inline-flex' : 'none';

    const delBtn = document.getElementById('epm-delete-btn');
    if (delBtn) delBtn.style.display = isAlgo ? 'inline-block' : 'none';

    if (isAlgo) {
      const structRes = await fetch('/api/problems/algorithms/get-structured?id=' + encodeURIComponent(id));
      const structData = await structRes.json();
      state.currentVisualAlgo = structData;

      document.getElementById('vsb-algo-title').value = state.currentVisualAlgo.title || '';
      document.getElementById('vsb-algo-category').value = state.currentVisualAlgo.category || '';
      document.getElementById('vsb-algo-desc').value = state.currentVisualAlgo.description || '';

      if (!state.currentVisualAlgo.steps || state.currentVisualAlgo.steps.length === 0) {
        state.currentVisualAlgo.steps = [{
          stepNumber: 0,
          array: { values: [1, 2, 3, 4, 5], pointers: [], highlights: [] }
        }];
      }
      state.activeVisualStepIdx = 0;

      try {
        const rawRes = await fetch('/api/problems/algorithms/get?id=' + encodeURIComponent(id));
        const rawData = await rawRes.json();
        document.getElementById('epm-filepath-display').textContent = rawData.filePath || (`src/problems/algorithms/${id}.ts`);
        document.getElementById('epm-code').value = rawData.code || '';
      } catch (e) {}

      switchVisualEditorMode('visual');
      renderVisualStepList();
      loadActiveStepIntoForm();
    } else {
      const res = await fetch('/api/problems/trycode/get?id=' + encodeURIComponent(id));
      const data = await res.json();
      document.getElementById('epm-filepath-display').textContent = data.filePath;
      document.getElementById('epm-code').value = data.code || '';
      switchVisualEditorMode('code');
    }

    openModal('edit-problem-modal');
  } catch (err) {
    showToast('Failed to load problem: ' + err.message, 'error');
  }
}

function closeEditProblemModal() {
  closeModal('edit-problem-modal');
  state.currentProblemEditing = null;
  state.currentVisualAlgo = null;
}

function renderVisualStepList() {
  const container = document.getElementById('vsb-steps-list');
  if (!container || !state.currentVisualAlgo) return;
  container.innerHTML = '';
  const steps = state.currentVisualAlgo.steps || [];
  document.getElementById('vsb-steps-count').textContent = steps.length;

  steps.forEach((step, idx) => {
    const isActive = idx === state.activeVisualStepIdx;
    const item = document.createElement('div');
    item.style.cssText = `padding: 0.5rem 0.6rem; border-radius: 6px; border: 1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}; background: ${isActive ? 'rgba(56, 189, 248, 0.12)' : 'var(--card-inner)'}; cursor: pointer; display: flex; flex-direction: column; gap: 0.25rem; transition: all 0.15s ease;`;
    item.onclick = (e) => {
      if (e.target.tagName === 'BUTTON') return;
      selectVisualStep(idx);
    };

    const titleText = step.title ? escapeHtml(step.title) : '<span style="color: #64748b; font-style: italic;">(No title)</span>';
    item.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.72rem; font-weight: 800; color: ${isActive ? 'var(--accent)' : '#94a3b8'};">Step ${idx}</span>
        <div style="display: flex; gap: 0.2rem;">
          <button type="button" class="btn-icon-xs" style="width: 20px; height: 20px; font-size: 0.65rem;" onclick="moveVisualStep(${idx}, -1)">▲</button>
          <button type="button" class="btn-icon-xs" style="width: 20px; height: 20px; font-size: 0.65rem;" onclick="moveVisualStep(${idx}, 1)">▼</button>
        </div>
      </div>
      <div style="font-size: 0.78rem; font-weight: 600; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${titleText}</div>
    `;
    container.appendChild(item);
  });
}

function selectVisualStep(idx) {
  if (!state.currentVisualAlgo || !state.currentVisualAlgo.steps[idx]) return;
  state.activeVisualStepIdx = idx;
  state.selectedArrayCell = null;
  renderVisualStepList();
  loadActiveStepIntoForm();
}

function addNewVisualStep() {
  if (!state.currentVisualAlgo) return;
  const prevStep = state.currentVisualAlgo.steps[state.activeVisualStepIdx] || state.currentVisualAlgo.steps[state.currentVisualAlgo.steps.length - 1];
  const newStep = JSON.parse(JSON.stringify(prevStep || {}));
  newStep.stepNumber = state.currentVisualAlgo.steps.length;
  delete newStep.title;
  delete newStep.description;
  delete newStep.codeLine;

  state.currentVisualAlgo.steps.push(newStep);
  state.activeVisualStepIdx = state.currentVisualAlgo.steps.length - 1;
  renderVisualStepList();
  loadActiveStepIntoForm();
  showToast('Added Step ' + state.activeVisualStepIdx);
}

function duplicateCurrentVisualStep() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  const cloned = JSON.parse(JSON.stringify(step));
  cloned.title = (cloned.title || 'Step') + ' (Copy)';
  state.currentVisualAlgo.steps.splice(state.activeVisualStepIdx + 1, 0, cloned);
  state.activeVisualStepIdx++;
  renderVisualStepList();
  loadActiveStepIntoForm();
  showToast('Duplicated Step');
}

function deleteCurrentVisualStep() {
  if (!state.currentVisualAlgo || state.currentVisualAlgo.steps.length <= 1) {
    return showToast('Algorithm must have at least one step.', 'error');
  }
  state.currentVisualAlgo.steps.splice(state.activeVisualStepIdx, 1);
  if (state.activeVisualStepIdx >= state.currentVisualAlgo.steps.length) {
    state.activeVisualStepIdx = state.currentVisualAlgo.steps.length - 1;
  }
  renderVisualStepList();
  loadActiveStepIntoForm();
  showToast('Step deleted.');
}

function moveVisualStep(idx, dir) {
  if (!state.currentVisualAlgo) return;
  const target = idx + dir;
  if (target < 0 || target >= state.currentVisualAlgo.steps.length) return;
  const temp = state.currentVisualAlgo.steps[idx];
  state.currentVisualAlgo.steps[idx] = state.currentVisualAlgo.steps[target];
  state.currentVisualAlgo.steps[target] = temp;
  if (state.activeVisualStepIdx === idx) state.activeVisualStepIdx = target;
  else if (state.activeVisualStepIdx === target) state.activeVisualStepIdx = idx;
  renderVisualStepList();
  loadActiveStepIntoForm();
}

function handleAlgoMetaChange() {
  if (!state.currentVisualAlgo) return;
  state.currentVisualAlgo.title = document.getElementById('vsb-algo-title').value.trim();
  state.currentVisualAlgo.category = document.getElementById('vsb-algo-category').value.trim();
  state.currentVisualAlgo.description = document.getElementById('vsb-algo-desc').value.trim();
}

function getPointerColorStyle(color = 'blue') {
  switch ((color || '').toLowerCase()) {
    case 'purple': return { col: '#c084fc', bg: 'rgba(192, 132, 252, 0.15)', border: '#c084fc' };
    case 'amber': return { col: '#fbbf24', bg: 'rgba(251, 191, 36, 0.15)', border: '#fbbf24' };
    case 'emerald':
    case 'green': return { col: '#34d399', bg: 'rgba(52, 211, 153, 0.15)', border: '#34d399' };
    case 'rose':
    case 'red': return { col: '#fb7185', bg: 'rgba(251, 113, 133, 0.15)', border: '#fb7185' };
    case 'cyan': return { col: '#22d3ee', bg: 'rgba(34, 211, 238, 0.15)', border: '#22d3ee' };
    case 'blue':
    default: return { col: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', border: '#38bdf8' };
  }
}

function getHighlightColorStyle(hlState) {
  switch (hlState) {
    case 'match':
    case 'found':
      return { bg: '#065f46', border: '2px solid #10b981', text: '#a7f3d0' };
    case 'compare':
      return { bg: '#451a03', border: '2px solid #f59e0b', text: '#fde68a' };
    case 'window':
      return { bg: '#312e81', border: '2px solid #818cf8', text: '#e0e7ff' };
    case 'visited':
      return { bg: '#1e293b', border: '1px solid #64748b', text: '#94a3b8' };
    case 'current':
    default:
      return { bg: '#0369a1', border: '2px solid #38bdf8', text: '#e0f2fe' };
  }
}

function renderVisualVariableBadges(vars = {}) {
  const container = document.getElementById('vsb-vars-badges');
  if (!container) return;
  const entries = Object.entries(vars || {});
  if (entries.length === 0) {
    container.innerHTML = '<span style="font-size: 0.72rem; color: #64748b; font-style: italic;">No variables defined for this step.</span>';
    return;
  }
  container.innerHTML = entries.map(([k, v]) => `
    <span class="badge" style="background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.4); color: #e0f2fe; font-family: monospace; font-size: 0.75rem; padding: 0.2rem 0.5rem; display: inline-flex; align-items: center; gap: 0.35rem;">
      <span style="color: #94a3b8;">${escapeHtml(k)}:</span>
      <strong style="color: #38bdf8;">${escapeHtml(String(v))}</strong>
      <button type="button" onclick="removeVisualVariable('${escapeHtml(k)}')" style="background: none; border: none; color: #f87171; cursor: pointer; padding: 0; font-size: 0.75rem; line-height: 1;" title="Remove variable">✕</button>
    </span>
  `).join('');
}

function addVisualVariableFromInputs() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  const keyInput = document.getElementById('vsb-var-key');
  const valInput = document.getElementById('vsb-var-val');
  const k = keyInput ? keyInput.value.trim() : '';
  const v = valInput ? valInput.value.trim() : '';
  if (!k) return showToast('Please enter variable name (e.g. low)', 'error');

  step.variables = step.variables || {};
  step.variables[k] = isNaN(Number(v)) || v === '' ? v : Number(v);
  if (keyInput) keyInput.value = '';
  if (valInput) valInput.value = '';

  const rawVars = Object.entries(step.variables).map(([key, val]) => `${key}=${val}`).join(', ');
  const varsInput = document.getElementById('vsb-vars');
  if (varsInput) varsInput.value = rawVars;
  renderVisualVariableBadges(step.variables);
  renderLiveVisualCanvas();
}

function removeVisualVariable(k) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step || !step.variables) return;
  delete step.variables[k];
  if (Object.keys(step.variables).length === 0) delete step.variables;
  const rawVars = step.variables ? Object.entries(step.variables).map(([key, val]) => `${key}=${val}`).join(', ') : '';
  const varsInput = document.getElementById('vsb-vars');
  if (varsInput) varsInput.value = rawVars;
  renderVisualVariableBadges(step.variables);
  renderLiveVisualCanvas();
}

function handleVisualVarRawChange() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  const val = (document.getElementById('vsb-vars')?.value || '').trim();
  if (!val) {
    delete step.variables;
  } else {
    const vObj = {};
    val.split(',').forEach(p => {
      const parts = p.split('=');
      if (parts.length === 2) {
        const k = parts[0].trim();
        const v = parts[1].trim();
        if (k) vObj[k] = isNaN(Number(v)) || v === '' ? v : Number(v);
      }
    });
    step.variables = vObj;
  }
  renderVisualVariableBadges(step.variables);
  renderLiveVisualCanvas();
}

function addVisualStructure(type) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;

  if (type === 'array') {
    step.arrays = step.arrays || (step.array ? [step.array] : []);
    delete step.array;
    step.arrays.push({
      label: step.arrays.length > 0 ? `Array ${step.arrays.length + 1}` : undefined,
      values: [1, 2, 3, 4, 5],
      pointers: [],
      highlights: []
    });
  } else if (type === 'hashmap') {
    step.hashmap = step.hashmap || { entries: [{ key: 'key1', value: 'val1' }] };
  } else if (type === 'stack') {
    step.stack = step.stack || { items: [1, 2, 3] };
  } else if (type === 'queue') {
    step.queue = step.queue || { items: [1, 2, 3] };
  } else if (type === 'linkedlist') {
    step.linkedList = step.linkedList || {
      nodes: [{ id: 0, value: 10 }, { id: 1, value: 20 }, { id: 2, value: 30 }],
      pointers: [{ name: 'head', nodeId: 0 }]
    };
  } else if (type === 'tree') {
    step.tree = step.tree || {
      nodes: [
        { id: '1', value: 1 },
        { id: '2', value: 2 },
        { id: '3', value: 3 }
      ]
    };
  }

  loadActiveStepIntoForm();
  showToast(`Added ${type} structure`);
}

function removeVisualStructure(type, index = 0) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;

  if (type === 'array') {
    if (step.arrays && step.arrays.length > index) {
      step.arrays.splice(index, 1);
      if (step.arrays.length === 0) {
        delete step.arrays;
        delete step.array;
      }
    } else {
      delete step.array;
      delete step.arrays;
    }
    if (state.selectedArrayCell && state.selectedArrayCell.arrayIdx === index) {
      state.selectedArrayCell = null;
    }
  } else if (type === 'hashmap') {
    delete step.hashmap;
  } else if (type === 'stack') {
    delete step.stack;
  } else if (type === 'queue') {
    delete step.queue;
  } else if (type === 'linkedlist') {
    delete step.linkedList;
  } else if (type === 'tree') {
    delete step.tree;
  }

  loadActiveStepIntoForm();
  showToast(`Removed ${type}`);
}

function moveArrayStructure(index, dir) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step || !step.arrays) return;
  const target = index + dir;
  if (target < 0 || target >= step.arrays.length) return;
  const temp = step.arrays[index];
  step.arrays[index] = step.arrays[target];
  step.arrays[target] = temp;
  if (state.selectedArrayCell) {
    if (state.selectedArrayCell.arrayIdx === index) state.selectedArrayCell.arrayIdx = target;
    else if (state.selectedArrayCell.arrayIdx === target) state.selectedArrayCell.arrayIdx = index;
  }
  loadActiveStepIntoForm();
}

function selectArrayCell(arrIdx, cellIdx) {
  state.selectedArrayCell = { arrayIdx: arrIdx, cellIdx: cellIdx };
  loadActiveStepIntoForm();
}

function deselectArrayCell() {
  state.selectedArrayCell = null;
  loadActiveStepIntoForm();
}

function handleArrayLabelChange(arrIdx, label) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (arrays[arrIdx]) {
    arrays[arrIdx].label = label.trim() || undefined;
    renderLiveVisualCanvas();
  }
}

function handleArrayValuesChange(arrIdx, valStr) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (!arrays[arrIdx]) return;
  const vals = valStr.split(',').map(s => {
    const t = s.trim();
    return isNaN(Number(t)) || t === '' ? t : Number(t);
  }).filter(v => v !== '');
  arrays[arrIdx].values = vals;
  if (arrays[arrIdx].pointers) {
    arrays[arrIdx].pointers = arrays[arrIdx].pointers.filter(p => p.index < vals.length);
  }
  if (arrays[arrIdx].highlights) {
    arrays[arrIdx].highlights = arrays[arrIdx].highlights.filter(h => {
      const idx = typeof h === 'object' ? h.index : h;
      return idx < vals.length;
    });
  }
  if (arrays[arrIdx].window && (arrays[arrIdx].window.end >= vals.length || arrays[arrIdx].window.start >= vals.length)) {
    delete arrays[arrIdx].window;
  }
  loadActiveStepIntoForm();
}

function setCellHighlight(arrIdx, cellIdx, hlState) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  const arr = arrays[arrIdx];
  if (!arr) return;
  arr.highlights = arr.highlights || [];
  arr.highlights = arr.highlights.filter(h => (typeof h === 'object' ? h.index !== cellIdx : h !== cellIdx));
  if (hlState) {
    arr.highlights.push({ index: cellIdx, state: hlState });
  }
  loadActiveStepIntoForm();
}

function removeHighlight(arrIdx, hlIdx) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (arrays[arrIdx] && arrays[arrIdx].highlights) {
    arrays[arrIdx].highlights.splice(hlIdx, 1);
    loadActiveStepIntoForm();
  }
}

function addCellPointer(arrIdx, cellIdx, name, color = 'blue') {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  const arr = arrays[arrIdx];
  if (!arr) return;
  arr.pointers = arr.pointers || [];
  arr.pointers = arr.pointers.filter(p => p.name !== name);
  arr.pointers.push({ name, index: cellIdx, color });
  loadActiveStepIntoForm();
}

function addCustomPointer(arrIdx, cellIdx) {
  const nameInput = document.getElementById(`vsb-custom-ptr-${arrIdx}`);
  const colorSelect = document.getElementById(`vsb-ptr-color-${arrIdx}`);
  const name = nameInput ? nameInput.value.trim() : '';
  const color = colorSelect ? colorSelect.value : 'blue';
  if (!name) return showToast('Please enter pointer name (e.g. mid)', 'error');
  addCellPointer(arrIdx, cellIdx, name, color);
}

function removePointer(arrIdx, ptrIdx) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (arrays[arrIdx] && arrays[arrIdx].pointers) {
    arrays[arrIdx].pointers.splice(ptrIdx, 1);
    loadActiveStepIntoForm();
  }
}

function setCellWindow(arrIdx, cellIdx, boundary) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  const arr = arrays[arrIdx];
  if (!arr) return;
  arr.window = arr.window || { start: cellIdx, end: cellIdx };
  if (boundary === 'start') {
    arr.window.start = cellIdx;
    if (arr.window.end < cellIdx) arr.window.end = cellIdx;
  } else if (boundary === 'end') {
    arr.window.end = cellIdx;
    if (arr.window.start > cellIdx) arr.window.start = cellIdx;
  }
  loadActiveStepIntoForm();
}

function clearArrayWindow(arrIdx) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (arrays[arrIdx]) {
    delete arrays[arrIdx].window;
    loadActiveStepIntoForm();
  }
}

function addHashMapEntry() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  step.hashmap = step.hashmap || { entries: [] };
  step.hashmap.entries = step.hashmap.entries || [];
  const keyInput = document.getElementById('vsb-hm-new-key');
  const valInput = document.getElementById('vsb-hm-new-val');
  const k = keyInput ? keyInput.value.trim() : '';
  const v = valInput ? valInput.value.trim() : '';
  if (!k) return showToast('Please enter map key', 'error');
  step.hashmap.entries.push({ key: k, value: v });
  if (keyInput) keyInput.value = '';
  if (valInput) valInput.value = '';
  loadActiveStepIntoForm();
}

function removeHashMapEntry(idx) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (step && step.hashmap && step.hashmap.entries) {
    step.hashmap.entries.splice(idx, 1);
    loadActiveStepIntoForm();
  }
}

function handleHashMapSearchChange() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step || !step.hashmap) return;
  const key = (document.getElementById('vsb-hm-search-key')?.value || '').trim();
  const res = document.getElementById('vsb-hm-search-res')?.value || 'none';
  step.hashmap.searchKey = key || undefined;
  step.hashmap.searchResult = (res && res !== 'none') ? res : undefined;
  renderLiveVisualCanvas();
}

function handleStackPush() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  step.stack = step.stack || { items: [] };
  step.stack.items = step.stack.items || [];
  const input = document.getElementById('vsb-stack-push-val');
  const val = input ? input.value.trim() : '';
  if (val) {
    step.stack.items.push(isNaN(Number(val)) ? val : Number(val));
    input.value = '';
    loadActiveStepIntoForm();
  }
}

function handleStackPop() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (step && step.stack && step.stack.items && step.stack.items.length > 0) {
    step.stack.items.pop();
    loadActiveStepIntoForm();
  }
}

function handleQueueEnqueue() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  step.queue = step.queue || { items: [] };
  step.queue.items = step.queue.items || [];
  const input = document.getElementById('vsb-queue-enq-val');
  const val = input ? input.value.trim() : '';
  if (val) {
    step.queue.items.push(isNaN(Number(val)) ? val : Number(val));
    input.value = '';
    loadActiveStepIntoForm();
  }
}

function handleQueueDequeue() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (step && step.queue && step.queue.items && step.queue.items.length > 0) {
    step.queue.items.shift();
    loadActiveStepIntoForm();
  }
}

function handleLinkedListNodesChange(valStr) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  const vals = valStr.split(',').map(s => s.trim()).filter(Boolean);
  step.linkedList = step.linkedList || {};
  step.linkedList.nodes = vals.map((v, i) => ({ id: i, value: isNaN(Number(v)) ? v : Number(v) }));
  renderLiveVisualCanvas();
}

function handleLinkedListPointersChange(valStr) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step || !step.linkedList) return;
  const ptrs = [];
  valStr.split(',').forEach(p => {
    const parts = p.split('=');
    if (parts.length === 2) {
      ptrs.push({ name: parts[0].trim(), nodeId: Number(parts[1].trim()) || 0 });
    }
  });
  step.linkedList.pointers = ptrs;
  renderLiveVisualCanvas();
}

function handleTreeNodesChange(valStr) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;
  const vals = valStr.split(',').map(s => s.trim()).filter(Boolean);
  step.tree = step.tree || {};
  step.tree.nodes = vals.map((v, i) => ({ id: String(i + 1), value: isNaN(Number(v)) ? v : Number(v) }));
  renderLiveVisualCanvas();
}

function handleTreeCurrentChange(valStr) {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step || !step.tree || !step.tree.nodes) return;
  const currId = valStr.trim();
  step.tree.nodes.forEach(n => {
    if (n.id === currId) n.state = 'current';
    else delete n.state;
  });
  renderLiveVisualCanvas();
}

function renderVisualStructuresContainer(step) {
  const container = document.getElementById('vsb-structures-container');
  if (!container) return;

  const arrays = step.arrays || (step.array ? [step.array] : []);
  let hasAnyStructure = false;
  let html = '';

  // 1. Arrays
  if (arrays.length > 0) {
    hasAnyStructure = true;
    html += arrays.map((arr, arrIdx) => {
      const vals = arr.values || [];
      const ptrs = arr.pointers || [];
      const hls = arr.highlights || [];
      const win = arr.window;
      const isSelectedArray = state.selectedArrayCell && state.selectedArrayCell.arrayIdx === arrIdx;

      // Render cells grid
      const cellsHtml = vals.map((val, cellIdx) => {
        const isCellSelected = isSelectedArray && state.selectedArrayCell.cellIdx === cellIdx;
        const cellPtrs = ptrs.filter(p => p.index === cellIdx);
        const ptrBadges = cellPtrs.map(p => {
          const colStyle = getPointerColorStyle(p.color);
          return `<div style="font-size: 0.65rem; font-weight: 800; color: ${colStyle.col}; background: ${colStyle.bg}; border: 1px solid ${colStyle.border}; padding: 0.05rem 0.3rem; border-radius: 3px; margin-bottom: 2px;">${escapeHtml(p.name)} ↓</div>`;
        }).join('');

        const hlObj = hls.find(h => (typeof h === 'object' ? h.index === cellIdx : h === cellIdx));
        const hlState = typeof hlObj === 'object' ? hlObj.state : (hlObj !== undefined ? 'current' : undefined);
        const inWindow = win && win.start !== undefined && win.end !== undefined && cellIdx >= win.start && cellIdx <= win.end;
        const isWinStart = win && cellIdx === win.start;
        const isWinEnd = win && cellIdx === win.end;

        const hlStyle = hlState ? getHighlightColorStyle(hlState) : {
          bg: inWindow ? 'rgba(99, 102, 241, 0.15)' : '#0f172a',
          border: inWindow ? '1px solid #6366f1' : '1px solid #334155',
          text: inWindow ? '#e0e7ff' : '#fff'
        };

        const selectedRing = isCellSelected ? 'box-shadow: 0 0 0 2px #fff, 0 0 10px rgba(56, 189, 248, 0.9); transform: scale(1.05);' : '';

        return `
          <div style="display: flex; flex-direction: column; align-items: center; min-width: 44px; cursor: pointer; transition: transform 0.1s ease; ${selectedRing}" onclick="selectArrayCell(${arrIdx}, ${cellIdx})" title="Click to customize cell [${cellIdx}]">
            <div style="min-height: 18px; display: flex; flex-direction: column; align-items: center;">
              ${ptrBadges}
            </div>
            <div style="position: relative; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; background: ${hlStyle.bg}; border: ${hlStyle.border}; border-radius: 6px; font-weight: 800; font-family: monospace; font-size: 0.92rem; color: ${hlStyle.text};">
              ${isWinStart ? `<span style="position: absolute; left: 2px; top: 1px; font-size: 0.7rem; color: #818cf8; font-weight: 900;">[</span>` : ''}
              ${escapeHtml(String(val))}
              ${isWinEnd ? `<span style="position: absolute; right: 2px; bottom: 1px; font-size: 0.7rem; color: #818cf8; font-weight: 900;">]</span>` : ''}
            </div>
            <span style="font-size: 0.68rem; color: ${isCellSelected ? '#38bdf8' : '#64748b'}; font-family: monospace; margin-top: 2px; font-weight: ${isCellSelected ? '700' : 'normal'};">[${cellIdx}]</span>
          </div>
        `;
      }).join('');

      // Selected Cell Action Toolbar
      let cellToolbarHtml = '';
      if (isSelectedArray && state.selectedArrayCell.cellIdx < vals.length) {
        const cIdx = state.selectedArrayCell.cellIdx;
        const cellVal = vals[cIdx];
        const cellPtrs = ptrs.filter(p => p.index === cIdx);

        cellToolbarHtml = `
          <div style="background: rgba(30, 41, 59, 0.85); border: 1px solid var(--accent); border-radius: 6px; padding: 0.65rem 0.75rem; margin-top: 0.6rem; margin-bottom: 0.6rem; animation: fadeIn 0.15s ease;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; padding-bottom: 0.35rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="font-size: 0.76rem; font-weight: 800; color: var(--accent);">Cell [${cIdx}] (${cellVal !== undefined ? escapeHtml(String(cellVal)) : ''}) Quick Controls:</span>
                ${cellPtrs.length > 0 ? `<span style="font-size: 0.7rem; color: #94a3b8;">Active pointers: ${cellPtrs.map(p => `<b>${p.name}</b>`).join(', ')}</span>` : ''}
              </div>
              <button type="button" class="btn-secondary" style="font-size: 0.68rem; padding: 0.15rem 0.4rem;" onclick="deselectArrayCell()">✕ Done</button>
            </div>

            <!-- Highlight row -->
            <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700; width: 85px;">Highlights:</span>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(56,189,248,0.15); border-color: #38bdf8; color: #38bdf8;" onclick="setCellHighlight(${arrIdx}, ${cIdx}, 'current')" title="Current inspection">🔵 Current</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(245,158,11,0.15); border-color: #f59e0b; color: #f59e0b;" onclick="setCellHighlight(${arrIdx}, ${cIdx}, 'compare')" title="Comparing elements">🟡 Compare</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(16,185,129,0.15); border-color: #10b981; color: #10b981;" onclick="setCellHighlight(${arrIdx}, ${cIdx}, 'match')" title="Match or target found">🟢 Match/Found</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(99,102,241,0.15); border-color: #6366f1; color: #818cf8;" onclick="setCellHighlight(${arrIdx}, ${cIdx}, 'window')" title="In subarray window">🟣 Window</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; background: rgba(100,116,139,0.15); border-color: #64748b; color: #cbd5e1;" onclick="setCellHighlight(${arrIdx}, ${cIdx}, 'visited')" title="Visited or sorted">⚪ Visited</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; color: var(--error);" onclick="setCellHighlight(${arrIdx}, ${cIdx}, null)" title="Clear highlight">✕ Clear</button>
            </div>

            <!-- Pointer row -->
            <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700; width: 85px;">Attach Pointer:</span>
              ${['i', 'j', 'left', 'right', 'mid', 'low', 'high'].map(pName => `
                <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.15rem 0.45rem; font-family: monospace;" onclick="addCellPointer(${arrIdx}, ${cIdx}, '${pName}', 'blue')">+ ${pName}</button>
              `).join('')}
              <div style="display: inline-flex; gap: 0.25rem; align-items: center; margin-left: 0.2rem;">
                <input type="text" id="vsb-custom-ptr-${arrIdx}" placeholder="name" style="width: 58px; font-size: 0.72rem; padding: 0.18rem 0.35rem; border-radius: 4px; border: 1px solid var(--border); background: var(--bg); color: #fff; font-family: monospace;">
                <select id="vsb-ptr-color-${arrIdx}" style="font-size: 0.72rem; padding: 0.18rem 0.3rem; border-radius: 4px; border: 1px solid var(--border); background: var(--bg); color: #fff;">
                  <option value="blue">Blue</option>
                  <option value="purple">Purple</option>
                  <option value="amber">Amber</option>
                  <option value="emerald">Green</option>
                  <option value="rose">Red</option>
                  <option value="cyan">Cyan</option>
                </select>
                <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.18rem 0.45rem; color: var(--accent);" onclick="addCustomPointer(${arrIdx}, ${cIdx})">Attach</button>
              </div>
            </div>

            <!-- Subarray Window row -->
            <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700; width: 85px;">Subarray Window:</span>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; color: #818cf8; border-color: rgba(99,102,241,0.4);" onclick="setCellWindow(${arrIdx}, ${cIdx}, 'start')">[ Set Start Here</button>
              <button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; color: #818cf8; border-color: rgba(99,102,241,0.4);" onclick="setCellWindow(${arrIdx}, ${cIdx}, 'end')">] Set End Here</button>
              ${win ? `<button type="button" class="btn-secondary" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; color: var(--error);" onclick="clearArrayWindow(${arrIdx})">✕ Clear Window</button>` : ''}
            </div>
          </div>
        `;
      }

      // Badges for active pointers & highlights
      const pointerBadgesHtml = ptrs.length > 0 ? ptrs.map((p, pIdx) => {
        const colStyle = getPointerColorStyle(p.color);
        return `
          <span class="badge" style="background: ${colStyle.bg}; color: ${colStyle.col}; border: 1px solid ${colStyle.border}; font-size: 0.72rem; padding: 0.15rem 0.45rem; display: inline-flex; align-items: center; gap: 0.3rem;">
            <b>${escapeHtml(p.name)}</b> @ [${p.index}] (${p.color || 'blue'})
            <button type="button" onclick="removePointer(${arrIdx}, ${pIdx})" style="background: none; border: none; color: #f87171; cursor: pointer; padding: 0; font-size: 0.75rem;" title="Remove pointer">✕</button>
          </span>
        `;
      }).join('') : '<span style="font-size: 0.7rem; color: #64748b; font-style: italic;">No pointers attached</span>';

      const highlightBadgesHtml = hls.length > 0 ? hls.map((h, hIdx) => {
        const idx = typeof h === 'object' ? h.index : h;
        const st = typeof h === 'object' ? h.state : 'current';
        const hlStyle = getHighlightColorStyle(st);
        return `
          <span class="badge" style="background: ${hlStyle.bg}; color: ${hlStyle.text}; border: ${hlStyle.border}; font-size: 0.72rem; padding: 0.15rem 0.45rem; display: inline-flex; align-items: center; gap: 0.3rem;">
            [${idx}]: ${st}
            <button type="button" onclick="removeHighlight(${arrIdx}, ${hIdx})" style="background: none; border: none; color: #f87171; cursor: pointer; padding: 0; font-size: 0.75rem;" title="Remove highlight">✕</button>
          </span>
        `;
      }).join('') : '<span style="font-size: 0.7rem; color: #64748b; font-style: italic;">No highlights set</span>';

      return `
        <div class="card-inner" style="border: 1px solid var(--border); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; flex-wrap: wrap; gap: 0.4rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem; flex: 1;">
              <span style="font-weight: 800; font-size: 0.8rem; color: #38bdf8;">📊 Array ${arrIdx + 1}</span>
              <input type="text" value="${escapeHtml(arr.label || '')}" placeholder="Label (e.g. Daily Loads, optional)" class="text-input" style="font-size: 0.75rem; padding: 0.2rem 0.5rem; max-width: 220px;" oninput="handleArrayLabelChange(${arrIdx}, this.value)">
            </div>
            <div style="display: flex; gap: 0.25rem;">
              ${arrays.length > 1 ? `
                <button type="button" class="btn-icon-xs" onclick="moveArrayStructure(${arrIdx}, -1)" title="Move Array Up">▲</button>
                <button type="button" class="btn-icon-xs" onclick="moveArrayStructure(${arrIdx}, 1)" title="Move Array Down">▼</button>
              ` : ''}
              <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('array', ${arrIdx})" title="Delete Array">🗑️</button>
            </div>
          </div>

          <div style="margin-bottom: 0.6rem;">
            <label style="font-size: 0.72rem; color: #94a3b8; display: block; margin-bottom: 0.25rem;">Values (comma-separated):</label>
            <input type="text" value="${vals.join(', ')}" class="text-input" style="font-family: monospace; font-size: 0.78rem;" placeholder="e.g. 1, 2, 3, 4, 5" onchange="handleArrayValuesChange(${arrIdx}, this.value)">
          </div>

          <div style="margin-bottom: 0.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
              <span style="font-size: 0.74rem; font-weight: 700; color: #e2e8f0;">⚡ Interactive Cells: <span style="font-weight: normal; color: #94a3b8;">(Click any cell below to open quick controls)</span></span>
              ${win ? `<span class="badge" style="background: rgba(99, 102, 241, 0.2); color: #818cf8; font-size: 0.7rem; border: 1px solid #6366f1;">Window: [${win.start} .. ${win.end}] <button type="button" onclick="clearArrayWindow(${arrIdx})" style="background:none; border:none; color:#f87171; cursor:pointer; margin-left:4px;">✕</button></span>` : ''}
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: flex-end; padding: 0.6rem; background: rgba(0,0,0,0.35); border-radius: 6px; border: 1px dashed var(--border);">
              ${cellsHtml || '<span style="font-size: 0.74rem; color: #64748b;">Enter values above to see interactive cells</span>'}
            </div>
          </div>

          ${cellToolbarHtml}

          <div style="display: flex; flex-direction: column; gap: 0.4rem; padding-top: 0.4rem; border-top: 1px solid rgba(255,255,255,0.06);">
            <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
              <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Pointers:</span>
              ${pointerBadgesHtml}
            </div>
            <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
              <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 600;">Highlights:</span>
              ${highlightBadgesHtml}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // 2. HashMap
  if (step.hashmap) {
    hasAnyStructure = true;
    const entries = step.hashmap.entries || [];
    const entriesBadges = entries.length > 0 ? entries.map((e, idx) => `
      <span class="badge" style="background: var(--card-inner); border: 1px solid var(--border); padding: 0.2rem 0.5rem; font-family: monospace; font-size: 0.74rem; display: inline-flex; align-items: center; gap: 0.35rem;">
        <span style="color: #c084fc; font-weight: 700;">${escapeHtml(String(e.key))}</span>
        <span style="color: var(--text-dim);">→</span>
        <span style="color: #38bdf8; font-weight: 700;">${escapeHtml(String(e.value))}</span>
        <button type="button" onclick="removeHashMapEntry(${idx})" style="background: none; border: none; color: #f87171; cursor: pointer; padding: 0; font-size: 0.75rem;" title="Remove entry">✕</button>
      </span>
    `).join('') : '<span style="font-size: 0.7rem; color: #64748b; font-style: italic;">No entries in map</span>';

    html += `
      <div class="card-inner" style="border: 1px solid rgba(167,139,250,0.3); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
          <span style="font-weight: 800; font-size: 0.8rem; color: #a78bfa;">🗂️ Hash Map</span>
          <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('hashmap')" title="Delete Hash Map">🗑️</button>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.6rem; min-height: 24px;">
          ${entriesBadges}
        </div>
        <div style="display: flex; gap: 0.4rem; align-items: center; margin-bottom: 0.6rem;">
          <input type="text" id="vsb-hm-new-key" class="text-input" placeholder="Key (e.g. nums[i])" style="font-family: monospace; font-size: 0.75rem; flex: 1;">
          <span style="color: var(--text-dim); font-weight: bold;">→</span>
          <input type="text" id="vsb-hm-new-val" class="text-input" placeholder="Value (e.g. index i)" style="font-family: monospace; font-size: 0.75rem; flex: 1;">
          <button type="button" class="btn-secondary" style="font-size: 0.72rem; padding: 0.3rem 0.55rem; color: #a78bfa;" onclick="addHashMapEntry()">+ Add Entry</button>
        </div>
        <div style="display: flex; gap: 0.5rem; align-items: center; padding-top: 0.4rem; border-top: 1px solid rgba(255,255,255,0.06);">
          <span style="font-size: 0.7rem; color: #94a3b8;">Search Query:</span>
          <input type="text" id="vsb-hm-search-key" value="${escapeHtml(step.hashmap.searchKey || '')}" placeholder="Search key (optional)" class="text-input" style="font-size: 0.72rem; max-width: 150px; font-family: monospace;" oninput="handleHashMapSearchChange()">
          <select id="vsb-hm-search-res" class="text-input" style="font-size: 0.72rem; max-width: 130px;" onchange="handleHashMapSearchChange()">
            <option value="none" ${!step.hashmap.searchResult ? 'selected' : ''}>Status: None</option>
            <option value="searching" ${step.hashmap.searchResult === 'searching' ? 'selected' : ''}>Searching 🔍</option>
            <option value="found" ${step.hashmap.searchResult === 'found' ? 'selected' : ''}>Found ✅</option>
            <option value="not-found" ${step.hashmap.searchResult === 'not-found' ? 'selected' : ''}>Not Found ❌</option>
          </select>
        </div>
      </div>
    `;
  }

  // 3. Stack
  if (step.stack) {
    hasAnyStructure = true;
    const items = step.stack.items || [];
    html += `
      <div class="card-inner" style="border: 1px solid rgba(59,130,246,0.3); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
          <span style="font-weight: 800; font-size: 0.8rem; color: #3b82f6;">📚 Stack (LIFO)</span>
          <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('stack')" title="Delete Stack">🗑️</button>
        </div>
        <div style="display: flex; gap: 0.4rem; align-items: center; margin-bottom: 0.5rem;">
          <input type="text" id="vsb-stack-push-val" class="text-input" placeholder="Element to push" style="font-family: monospace; font-size: 0.75rem; flex: 1;">
          <button type="button" class="btn-secondary" style="font-size: 0.72rem; padding: 0.3rem 0.55rem; color: #3b82f6;" onclick="handleStackPush()">Push</button>
          <button type="button" class="btn-secondary" style="font-size: 0.72rem; padding: 0.3rem 0.55rem; color: var(--error);" onclick="handleStackPop()">Pop</button>
        </div>
        <div style="display: flex; gap: 0.3rem; align-items: center; flex-wrap: wrap;">
          <span style="font-size: 0.7rem; color: #94a3b8;">Items (Bottom → Top):</span>
          ${items.map((it, i) => `
            <span class="badge" style="background: rgba(59,130,246,0.15); border: 1px solid #3b82f6; color: #93c5fd; font-family: monospace; font-size: 0.74rem;">
              ${escapeHtml(String(it))}${i === items.length - 1 ? ' <b style="color: #60a5fa;">[TOP]</b>' : ''}
            </span>
          `).join('') || '<span style="font-size: 0.7rem; color: #64748b;">(Empty Stack)</span>'}
        </div>
      </div>
    `;
  }

  // 4. Queue
  if (step.queue) {
    hasAnyStructure = true;
    const items = step.queue.items || [];
    html += `
      <div class="card-inner" style="border: 1px solid rgba(16,185,129,0.3); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
          <span style="font-weight: 800; font-size: 0.8rem; color: #10b981;">🚶 Queue (FIFO)</span>
          <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('queue')" title="Delete Queue">🗑️</button>
        </div>
        <div style="display: flex; gap: 0.4rem; align-items: center; margin-bottom: 0.5rem;">
          <input type="text" id="vsb-queue-enq-val" class="text-input" placeholder="Element to enqueue" style="font-family: monospace; font-size: 0.75rem; flex: 1;">
          <button type="button" class="btn-secondary" style="font-size: 0.72rem; padding: 0.3rem 0.55rem; color: #10b981;" onclick="handleQueueEnqueue()">Enqueue</button>
          <button type="button" class="btn-secondary" style="font-size: 0.72rem; padding: 0.3rem 0.55rem; color: var(--error);" onclick="handleQueueDequeue()">Dequeue</button>
        </div>
        <div style="display: flex; gap: 0.3rem; align-items: center; flex-wrap: wrap;">
          <span style="font-size: 0.7rem; color: #94a3b8;">Items (Front → Rear):</span>
          ${items.map((it, i) => `
            <span class="badge" style="background: rgba(16,185,129,0.15); border: 1px solid #10b981; color: #a7f3d0; font-family: monospace; font-size: 0.74rem;">
              ${i === 0 ? '<b style="color: #34d399;">[FRONT]</b> ' : ''}${escapeHtml(String(it))}${i === items.length - 1 ? ' <b style="color: #34d399;">[REAR]</b>' : ''}
            </span>
          `).join('') || '<span style="font-size: 0.7rem; color: #64748b;">(Empty Queue)</span>'}
        </div>
      </div>
    `;
  }

  // 5. LinkedList
  if (step.linkedList) {
    hasAnyStructure = true;
    const nodes = step.linkedList.nodes || [];
    const ptrs = step.linkedList.pointers || [];
    html += `
      <div class="card-inner" style="border: 1px solid rgba(245,158,11,0.3); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
          <span style="font-weight: 800; font-size: 0.8rem; color: #f59e0b;">🔗 Linked List</span>
          <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('linkedlist')" title="Delete Linked List">🗑️</button>
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.4rem;">
          <div>
            <label style="font-size: 0.72rem; color: #94a3b8; display: block; margin-bottom: 0.2rem;">Node Values (comma-separated):</label>
            <input type="text" value="${nodes.map(n => n.value).join(', ')}" class="text-input" style="font-family: monospace; font-size: 0.75rem;" placeholder="e.g. 10, 20, 30" onchange="handleLinkedListNodesChange(this.value)">
          </div>
          <div>
            <label style="font-size: 0.72rem; color: #94a3b8; display: block; margin-bottom: 0.2rem;">Pointers (e.g. head=0, curr=1, tail=2):</label>
            <input type="text" value="${ptrs.map(p => `${p.name}=${p.nodeId}`).join(', ')}" class="text-input" style="font-family: monospace; font-size: 0.75rem;" placeholder="e.g. head=0, curr=1" onchange="handleLinkedListPointersChange(this.value)">
          </div>
        </div>
      </div>
    `;
  }

  // 6. Tree
  if (step.tree) {
    hasAnyStructure = true;
    const nodes = step.tree.nodes || [];
    const curr = nodes.find(n => n.state === 'current');
    html += `
      <div class="card-inner" style="border: 1px solid rgba(6,182,212,0.3); border-radius: 8px; padding: 0.85rem; background: rgba(15, 23, 42, 0.6);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem;">
          <span style="font-weight: 800; font-size: 0.8rem; color: #06b6d4;">🌳 Binary Tree</span>
          <button type="button" class="btn-icon-xs" style="color: var(--error);" onclick="removeVisualStructure('tree')" title="Delete Tree">🗑️</button>
        </div>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          <div style="flex: 1;">
            <label style="font-size: 0.72rem; color: #94a3b8; display: block; margin-bottom: 0.2rem;">Nodes (level order):</label>
            <input type="text" value="${nodes.map(n => n.value).join(', ')}" class="text-input" style="font-family: monospace; font-size: 0.75rem;" placeholder="e.g. 1, 2, 3" onchange="handleTreeNodesChange(this.value)">
          </div>
          <div style="width: 140px;">
            <label style="font-size: 0.72rem; color: #94a3b8; display: block; margin-bottom: 0.2rem;">Current Node ID:</label>
            <input type="text" value="${curr ? curr.id : ''}" class="text-input" style="font-family: monospace; font-size: 0.75rem;" placeholder="e.g. 2" oninput="handleTreeCurrentChange(this.value)">
          </div>
        </div>
      </div>
    `;
  }

  if (!hasAnyStructure) {
    html = `
      <div style="text-align: center; padding: 1.5rem; color: #64748b; font-size: 0.8rem; border: 1px dashed var(--border); border-radius: 8px; background: rgba(15, 23, 42, 0.3);">
        No visual data structures in this step yet.<br>
        Click <strong style="color: #38bdf8;">+ Add Array</strong> or any button above to attach structures to this step.
      </div>
    `;
  }

  container.innerHTML = html;
}

function loadActiveStepIntoForm() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;

  document.getElementById('vsb-active-step-badge').textContent = `Step ${state.activeVisualStepIdx} / ${state.currentVisualAlgo.steps.length - 1}`;
  document.getElementById('vsb-title').value = step.title || '';
  document.getElementById('vsb-codeline').value = step.codeLine || '';
  document.getElementById('vsb-desc').value = step.description || '';

  const vars = step.variables || {};
  renderVisualVariableBadges(vars);
  document.getElementById('vsb-vars').value = Object.entries(vars).map(([k, v]) => `${k}=${v}`).join(', ');

  // Normalize multi-array compatibility
  if (step.array && !step.arrays) {
    step.arrays = [step.array];
    delete step.array;
  }

  renderVisualStructuresContainer(step);
  renderLiveVisualCanvas();
}

function handleVisualFieldChange() {
  if (!state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) return;

  step.title = document.getElementById('vsb-title').value.trim() || undefined;
  step.codeLine = document.getElementById('vsb-codeline').value.trim() || undefined;
  step.description = document.getElementById('vsb-desc').value.trim() || undefined;

  renderVisualStepList();
  renderLiveVisualCanvas();
}

function renderLiveVisualCanvas() {
  const canvas = document.getElementById('vsb-live-canvas');
  if (!canvas || !state.currentVisualAlgo) return;
  const step = state.currentVisualAlgo.steps[state.activeVisualStepIdx];
  if (!step) {
    canvas.innerHTML = '<span class="hint">No step data</span>';
    return;
  }

  let html = '';

  // 1. Variables Bar
  if (step.variables && Object.keys(step.variables).length > 0) {
    const pills = Object.entries(step.variables).map(([k, v]) => `
      <div style="background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 6px; padding: 0.25rem 0.6rem; font-family: monospace; font-size: 0.78rem;">
        <span style="color: #94a3b8;">${escapeHtml(k)}:</span> <span style="color: #38bdf8; font-weight: 700;">${escapeHtml(String(v))}</span>
      </div>
    `).join('');
    html += `<div style="display: flex; flex-wrap: wrap; gap: 0.4rem; padding-bottom: 0.6rem; border-bottom: 1px solid var(--border);">${pills}</div>`;
  }

  // 2. Code Line
  if (step.codeLine) {
    html += `<div style="background: var(--bg); border-left: 3px solid var(--accent); padding: 0.35rem 0.75rem; border-radius: 4px; font-family: monospace; font-size: 0.8rem; color: #38bdf8;"><code>${escapeHtml(step.codeLine)}</code></div>`;
  }

  // 3. Arrays
  const arrays = step.arrays || (step.array ? [step.array] : []);
  if (arrays.length > 0) {
    const arraysHtml = arrays.map((arr, arrIdx) => {
      const vals = arr.values || [];
      if (vals.length === 0) return '';
      const hasWindow = arr.window && arr.window.start !== undefined && arr.window.end !== undefined;

      const cells = vals.map((val, idx) => {
        const hlObj = (arr.highlights || []).find(h => (typeof h === 'object' ? h.index === idx : h === idx));
        const hlState = typeof hlObj === 'object' ? hlObj.state : (hlObj !== undefined ? 'current' : undefined);
        const inWin = hasWindow && idx >= arr.window.start && idx <= arr.window.end;

        const cellPtrs = (arr.pointers || []).filter(p => p.index === idx);
        const ptrHtml = cellPtrs.map(p => {
          const colStyle = getPointerColorStyle(p.color);
          return `<div style="font-size: 0.68rem; font-weight: 800; color: ${colStyle.col}; background: ${colStyle.bg}; border: 1px solid ${colStyle.border}; padding: 0.1rem 0.35rem; border-radius: 4px; margin-bottom: 2px;">${escapeHtml(p.name)} ↓</div>`;
        }).join('');

        const hlStyle = hlState ? getHighlightColorStyle(hlState) : {
          bg: inWin ? 'rgba(99, 102, 241, 0.18)' : '#0f172a',
          border: inWin ? '2px solid #6366f1' : '1px solid #334155',
          text: inWin ? '#e0e7ff' : '#fff'
        };

        return `
          <div style="display: flex; flex-direction: column; align-items: center; min-width: 42px;">
            ${ptrHtml}
            <div style="width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; background: ${hlStyle.bg}; border: ${hlStyle.border}; border-radius: 6px; font-weight: 800; font-family: monospace; font-size: 0.95rem; color: ${hlStyle.text};">
              ${escapeHtml(String(val))}
            </div>
            <span style="font-size: 0.68rem; color: #64748b; font-family: monospace; margin-top: 2px;">${idx}</span>
          </div>
        `;
      }).join('');

      return `
        <div style="display: flex; flex-direction: column; gap: 0.25rem;">
          ${arr.label ? `<div style="font-size: 0.74rem; font-weight: 700; color: #94a3b8; font-family: monospace;">📊 ${escapeHtml(arr.label)}</div>` : ''}
          <div style="display: flex; flex-wrap: wrap; gap: 4px; align-items: flex-end;">${cells}</div>
        </div>
      `;
    }).join('');

    html += `<div style="display: flex; flex-direction: column; gap: 0.8rem;">${arraysHtml}</div>`;
  }

  // 4. HashMap
  if (step.hashmap && step.hashmap.entries) {
    const entries = step.hashmap.entries.map(e => `
      <div style="display: flex; align-items: center; gap: 0.4rem; background: var(--card-inner); border: 1px solid var(--border); border-radius: 6px; padding: 0.35rem 0.6rem; font-family: monospace;">
        <span style="color: var(--purple); font-weight: 700;">${escapeHtml(String(e.key))}</span>
        <span style="color: var(--text-dim);">→</span>
        <span style="color: var(--accent); font-weight: 700;">${escapeHtml(String(e.value))}</span>
      </div>
    `).join('');

    let searchHtml = '';
    if (step.hashmap.searchKey) {
      searchHtml = `
        <div style="font-size: 0.75rem; color: #94a3b8; display: inline-flex; align-items: center; gap: 0.3rem; background: rgba(0,0,0,0.3); padding: 0.2rem 0.5rem; border-radius: 4px;">
          <span>Searching: <b style="color: #fff;">${escapeHtml(step.hashmap.searchKey)}</b></span>
          ${step.hashmap.searchResult ? `<span class="badge" style="font-size: 0.68rem;">${escapeHtml(step.hashmap.searchResult)}</span>` : ''}
        </div>
      `;
    }

    html += `<div style="display: flex; flex-direction: column; gap: 0.4rem;"><div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">${entries}</div>${searchHtml}</div>`;
  }

  // 5. Stack
  if (step.stack && step.stack.items && step.stack.items.length > 0) {
    const items = step.stack.items.map((it, idx) => `
      <div style="padding: 0.25rem 0.75rem; background: rgba(59,130,246,0.15); border: 1px solid #3b82f6; border-radius: 4px; font-family: monospace; font-size: 0.82rem; color: #93c5fd; text-align: center;">
        ${escapeHtml(String(it))}${idx === step.stack.items.length - 1 ? ' <span style="font-size: 0.65rem; color: #60a5fa; font-weight: bold;">[TOP]</span>' : ''}
      </div>
    `).reverse().join('');
    html += `
      <div style="display: flex; flex-direction: column; gap: 0.3rem; max-width: 180px;">
        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Stack:</span>
        ${items}
      </div>
    `;
  }

  // 6. Queue
  if (step.queue && step.queue.items && step.queue.items.length > 0) {
    const items = step.queue.items.map((it, idx) => `
      <div style="padding: 0.35rem 0.65rem; background: rgba(16,185,129,0.15); border: 1px solid #10b981; border-radius: 4px; font-family: monospace; font-size: 0.82rem; color: #a7f3d0;">
        ${idx === 0 ? '<span style="font-size: 0.65rem; color: #34d399; font-weight: bold;">[FRONT] </span>' : ''}${escapeHtml(String(it))}${idx === step.queue.items.length - 1 ? ' <span style="font-size: 0.65rem; color: #34d399; font-weight: bold;"> [REAR]</span>' : ''}
      </div>
    `).join('');
    html += `
      <div style="display: flex; flex-direction: column; gap: 0.3rem;">
        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Queue:</span>
        <div style="display: flex; gap: 0.3rem; align-items: center; flex-wrap: wrap;">${items}</div>
      </div>
    `;
  }

  // 7. LinkedList
  if (step.linkedList && step.linkedList.nodes && step.linkedList.nodes.length > 0) {
    const nodes = step.linkedList.nodes.map((n, idx) => `
      <div style="display: flex; align-items: center; gap: 0.3rem;">
        <div style="width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; background: rgba(245,158,11,0.15); border: 1px solid #f59e0b; border-radius: 50%; font-weight: 700; font-family: monospace; font-size: 0.85rem; color: #fde68a;">
          ${escapeHtml(String(n.value))}
        </div>
        ${idx < step.linkedList.nodes.length - 1 ? '<span style="color: #f59e0b; font-weight: bold;">→</span>' : ''}
      </div>
    `).join('');
    html += `
      <div style="display: flex; flex-direction: column; gap: 0.3rem;">
        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 700;">Linked List:</span>
        <div style="display: flex; gap: 0.3rem; align-items: center; flex-wrap: wrap;">${nodes}</div>
      </div>
    `;
  }

  canvas.innerHTML = html || '<span class="hint">No visual components in this step.</span>';
}

async function handleSaveVisualProblem() {
  if (!state.currentVisualAlgo) return;
  try {
    const cleanSteps = (state.currentVisualAlgo.steps || []).map(s => {
      const step = { ...s };
      if (step.arrays && Array.isArray(step.arrays)) {
        if (step.arrays.length === 1) {
          step.array = step.arrays[0];
          delete step.arrays;
        } else if (step.arrays.length === 0) {
          delete step.arrays;
          delete step.array;
        }
      }
      if (step.title !== undefined && !step.title.trim()) delete step.title;
      if (step.description !== undefined && !step.description.trim()) delete step.description;
      if (step.codeLine !== undefined && (!step.codeLine.trim() || step.codeLine.trim().toLowerCase().startsWith('// java statement'))) {
        delete step.codeLine;
      }
      if (step.variables && Object.keys(step.variables).length === 0) {
        delete step.variables;
      }
      return step;
    });

    const payload = {
      id: state.currentVisualAlgo.id,
      title: document.getElementById('vsb-algo-title')?.value.trim() || state.currentVisualAlgo.id,
      category: document.getElementById('vsb-algo-category')?.value.trim() || 'DSA',
      description: document.getElementById('vsb-algo-desc')?.value.trim() || '',
      steps: cleanSteps
    };

    const res = await fetch('/api/problems/algorithms/save-structured', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast('Visualizer steps saved: ' + state.currentVisualAlgo.id);
    await loadProblemsStudio();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSaveProblemCode() {
  if (!state.currentProblemEditing) return;
  const id = state.currentProblemEditing.id;
  const type = state.currentProblemEditing.type;
  const code = document.getElementById('epm-code').value;

  try {
    const endpoint = type === 'algo' ? '/api/problems/algorithms/save' : '/api/problems/trycode/save';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, code })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast('Saved problem code: ' + id);
    await loadProblemsStudio();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function copyCurrentProblemTag() {
  if (!state.currentProblemEditing) return;
  const id = state.currentProblemEditing.id;
  const type = state.currentProblemEditing.type;
  const tag = type === 'algo' ? `<AlgoVisualizer problemId="${id}" />` : `<TryCode problemId="${id}" />`;
  copyTextToClipboard(tag);
}

async function handleDeleteAlgorithm(id) {
  if (!confirm(`Delete algorithm visualizer "${id}"?`)) return;
  try {
    const res = await fetch('/api/problems/algorithms/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast('Deleted algorithm: ' + id);
    await loadProblemsStudio();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleDeleteAlgorithmFromModal() {
  if (state.currentProblemEditing) {
    handleDeleteAlgorithm(state.currentProblemEditing.id);
    closeEditProblemModal();
  }
}

function openNewProblemModal() {
  document.getElementById('npm-title').value = '';
  document.getElementById('npm-id').value = '';
  document.getElementById('npm-category').value = '';
  openModal('new-problem-modal');
}

function autoSlugNewProb() {
  const title = document.getElementById('npm-title').value;
  document.getElementById('npm-id').value = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function handleCreateProblemSubmit(e) {
  e.preventDefault();
  const type = document.getElementById('npm-type').value;
  const title = document.getElementById('npm-title').value.trim();
  const rawId = document.getElementById('npm-id').value.trim();
  const id = rawId.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  const category = document.getElementById('npm-category').value.trim();

  if (!id) {
    return showToast('Problem ID must be a valid kebab-case slug (e.g. 01-running-sum)', 'error');
  }
  if (!title) return showToast('Problem Title is required', 'error');

  try {
    if (type === 'algo') {
      await fetch('/api/problems/algorithms/save-structured', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title,
          category: category || 'Arrays',
          steps: [{ stepNumber: 0, array: { values: [1, 2, 3, 4, 5] } }]
        })
      });
    } else {
      await fetch('/api/problems/trycode/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title,
          mode: 'function',
          code: `export default {\n  id: "${id}",\n  title: "${title}",\n  mode: "function",\n  starterCode: "// Write code here",\n  tests: []\n};\n`
        })
      });
    }

    closeModal('new-problem-modal');
    showToast(`Created problem "${id}"`);
    await loadProblemsStudio();
    openEditProblemModal(id, type);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- 4.3 SERIES-BASED SHORTS STUDIO ---
async function loadShorts() {
  try {
    const res = await fetch('/api/auxiliary/shorts');
    state.allShorts = await res.json();

    // Group shorts by series folder
    const seriesMap = new Map();
    state.allShorts.forEach(s => {
      const sId = s.series || 'general';
      if (!seriesMap.has(sId)) {
        seriesMap.set(sId, {
          id: sId,
          name: s.seriesName || sId,
          shorts: []
        });
      }
      seriesMap.get(sId).shorts.push(s);
    });

    // Populate dropdown
    const select = document.getElementById('shorts-series-select');
    const seriesArr = Array.from(seriesMap.values());

    if (seriesArr.length > 0) {
      select.innerHTML = seriesArr.map(s => `
        <option value="${s.id}">${escapeHtml(s.name)} (${s.shorts.length} episode${s.shorts.length !== 1 ? 's' : ''})</option>
      `).join('');

      if (!state.activeShortsSeries || !seriesMap.has(state.activeShortsSeries)) {
        state.activeShortsSeries = seriesArr[0].id;
      }
      select.value = state.activeShortsSeries;
    } else {
      select.innerHTML = '<option value="">No Shorts Series found</option>';
      state.activeShortsSeries = null;
    }

    renderShortsStudio();
  } catch (err) {
    console.error('Failed to load shorts', err);
  }
}

function renderShortsStudio() {
  const select = document.getElementById('shorts-series-select');
  const activeSeriesId = select.value;
  state.activeShortsSeries = activeSeriesId;

  const banner = document.getElementById('shorts-active-series-banner');
  const grid = document.getElementById('shorts-episodes-grid');

  if (!activeSeriesId) {
    banner.innerHTML = `
      <div style="text-align: center; width: 100%;">
        <p class="hint">No shorts series created yet.</p>
        <button class="btn-primary" style="margin-top: 0.5rem;" onclick="openNewShortsSeriesModal()">➕ Create First Shorts Series</button>
      </div>
    `;
    grid.innerHTML = '';
    return;
  }

  const seriesShorts = state.allShorts.filter(s => s.series === activeSeriesId).sort((a, b) => a.order - b.order);
  const seriesName = seriesShorts[0]?.seriesName || activeSeriesId;

  banner.innerHTML = `
    <div class="banner-info">
      <div class="course-badges" style="margin-bottom: 0.4rem;">
        <span class="badge badge-track">🎬 Shorts Series (Playlist)</span>
        <span class="badge badge-status-live">${seriesShorts.length} Episodes</span>
      </div>
      <h2>${escapeHtml(seriesName)}</h2>
      <p style="font-family: var(--font-mono); font-size: 0.78rem;">Folder: src/content/shorts/${escapeHtml(activeSeriesId)}/</p>
    </div>
    <div>
      <button class="btn-primary" onclick="openNewShortModal()">➕ Add Episode to this Series</button>
    </div>
  `;

  if (seriesShorts.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 2.5rem; background: var(--card-bg); border-radius: var(--radius-md); border: 1px dashed var(--border);">
        <p style="color: var(--text-muted); margin-bottom: 1rem;">No episodes added to "${escapeHtml(seriesName)}" yet.</p>
        <button class="btn-primary" onclick="openNewShortModal()">➕ Add Episode 1</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = seriesShorts.map((s, idx) => {
    const thumbUrl = s.youtubeId ? `https://img.youtube.com/vi/${encodeURIComponent(s.youtubeId)}/mqdefault.jpg` : '';

    return `
      <div class="course-card" style="padding: 1rem; cursor: default;">
        <div style="position: relative; border-radius: 8px; overflow: hidden; background: #000; aspect-ratio: 16/9; margin-bottom: 0.75rem; border: 1px solid var(--border);">
          ${thumbUrl ? `<img src="${thumbUrl}" alt="Short Thumbnail" style="width: 100%; height: 100%; object-fit: cover;">` : ''}
          <span style="position: absolute; bottom: 6px; right: 6px; background: rgba(0,0,0,0.85); font-size: 0.7rem; font-weight: 700; color: #fff; padding: 2px 6px; border-radius: 4px;">Ep ${s.order || (idx + 1)}</span>
        </div>
        <div>
          <span class="badge badge-track">Episode ${s.order || (idx + 1)}</span>
          <h4 style="font-size: 0.98rem; font-weight: 800; color: #fff; margin: 0.4rem 0;">${escapeHtml(s.title)}</h4>
          <div style="font-size: 0.75rem; color: var(--text-dim); font-family: var(--font-mono); margin-bottom: 0.5rem;">
            ID: <a href="https://www.youtube.com/shorts/${escapeHtml(s.youtubeId)}" target="_blank" style="color: var(--accent); text-decoration: none;">${escapeHtml(s.youtubeId)} ↗</a>
          </div>
        </div>
        <div style="display: flex; gap: 0.4rem; margin-top: auto; border-top: 1px solid var(--border); padding-top: 0.6rem;">
          <button class="btn-secondary" style="flex: 1; font-size: 0.78rem;" onclick="openEditShortModal('${escapeHtml(s.slug)}')">✏️ Edit</button>
          <button class="btn-icon-xs" style="color: var(--error);" onclick="handleDeleteShort('${escapeHtml(s.series)}', '${escapeHtml(s.slug)}')">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

function autoCleanYouTubeId(input) {
  let val = input.value.trim();
  // If user pasted full youtube URL:
  // e.g. https://www.youtube.com/shorts/C2UPagJIf1U or https://youtu.be/C2UPagJIf1U or watch?v=C2UPagJIf1U
  const match = val.match(/(?:shorts\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (match) {
    input.value = match[1];
  }
}

function openNewShortModal() {
  const activeSeries = state.activeShortsSeries || 'general';
  const seriesShorts = state.allShorts.filter(s => s.series === activeSeries);
  const nextOrder = seriesShorts.length + 1;

  const seriesSelect = document.getElementById('short-field-series');
  // Populate with available series
  const seriesSet = new Set(state.allShorts.map(s => s.series));
  if (!seriesSet.has(activeSeries)) seriesSet.add(activeSeries);

  seriesSelect.innerHTML = Array.from(seriesSet).map(sId => {
    const sName = state.allShorts.find(s => s.series === sId)?.seriesName || sId;
    return `<option value="${sId}" ${sId === activeSeries ? 'selected' : ''}>${escapeHtml(sName)} (${sId})</option>`;
  }).join('');

  document.getElementById('modal-short-title').textContent = '🎬 Add Short Episode';
  document.getElementById('short-field-slug').value = '';
  document.getElementById('short-field-title').value = '';
  document.getElementById('short-field-ytid').value = '';
  document.getElementById('short-field-order').value = nextOrder;
  openModal('modal-short');
}

function openEditShortModal(slug) {
  const s = state.allShorts.find(item => item.slug === slug);
  if (!s) return;

  const seriesSelect = document.getElementById('short-field-series');
  const seriesSet = new Set(state.allShorts.map(it => it.series));
  seriesSelect.innerHTML = Array.from(seriesSet).map(sId => {
    const sName = state.allShorts.find(it => it.series === sId)?.seriesName || sId;
    return `<option value="${sId}" ${sId === s.series ? 'selected' : ''}>${escapeHtml(sName)} (${sId})</option>`;
  }).join('');

  document.getElementById('modal-short-title').textContent = '✏️ Edit Short Episode';
  document.getElementById('short-field-slug').value = s.slug;
  document.getElementById('short-field-title').value = s.title;
  document.getElementById('short-field-ytid').value = s.youtubeId;
  document.getElementById('short-field-order').value = s.order || 1;
  openModal('modal-short');
}

async function handleSaveShort(e) {
  e.preventDefault();
  const slug = document.getElementById('short-field-slug').value;
  const title = document.getElementById('short-field-title').value.trim();
  const youtubeId = document.getElementById('short-field-ytid').value.trim();
  const series = document.getElementById('short-field-series').value;
  const order = parseInt(document.getElementById('short-field-order').value, 10) || 1;
  const seriesName = state.allShorts.find(s => s.series === series)?.seriesName || series;

  try {
    const res = await fetch('/api/shorts/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalSlug: slug,
        title,
        youtubeId,
        series,
        seriesName,
        order
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    closeModal('modal-short');
    showToast(`Saved episode "${title}" in ${seriesName}!`);
    state.activeShortsSeries = series;
    await loadShorts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleDeleteShort(series, slug) {
  if (!confirm(`Delete episode "${slug}" from series?`)) return;
  try {
    const res = await fetch('/api/shorts/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ series, slug })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast('Deleted episode');
    await loadShorts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openNewShortsSeriesModal() {
  document.getElementById('new-shorts-series-name').value = '';
  document.getElementById('new-shorts-series-slug').value = '';
  openModal('modal-shorts-series');
}

function autoSuggestShortsSeriesSlug(name) {
  document.getElementById('new-shorts-series-slug').value = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function submitCreateShortsSeries() {
  const name = document.getElementById('new-shorts-series-name').value.trim();
  const slug = document.getElementById('new-shorts-series-slug').value.trim();
  if (!name || !slug) return;

  closeModal('modal-shorts-series');
  state.activeShortsSeries = slug;

  // Open the add episode modal pre-filled with this new series!
  const seriesSelect = document.getElementById('short-field-series');
  seriesSelect.innerHTML = `<option value="${slug}" selected>${escapeHtml(name)} (${slug})</option>`;
  document.getElementById('modal-short-title').textContent = `🎬 Add Episode 1 to ${name}`;
  document.getElementById('short-field-slug').value = '';
  document.getElementById('short-field-title').value = '';
  document.getElementById('short-field-ytid').value = '';
  document.getElementById('short-field-order').value = 1;
  openModal('modal-short');
}

// --- 4.4 IMAGES & WEBP STUDIO ---
async function loadConvertedImages() {
  try {
    const res = await fetch('/api/images');
    state.allImages = await res.json();
    const grid = document.getElementById('images-gallery-grid');
    const label = document.getElementById('images-count-label');
    if (label) label.textContent = state.allImages.length;
    if (!grid) return;

    if (state.allImages.length === 0) {
      grid.innerHTML = '<p class="hint" style="grid-column: 1/-1;">No converted WebP images in converted_images folder yet. Drag & drop images above or convert a folder.</p>';
      return;
    }

    grid.innerHTML = state.allImages.map(img => `
      <div class="image-card">
        <div class="image-card-preview">
          <img src="/converted-images/${encodeURIComponent(img.filename)}" alt="${escapeHtml(img.filename)}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%2250%%22 x=%2250%%22 text-anchor=%22middle%22 fill=%22gray%22>🖼️ WebP</text></svg>'">
        </div>
        <div class="image-card-body">
          <div class="image-card-name">${escapeHtml(img.filename)}</div>
          <div class="image-card-meta">
            <span>${img.sizeFormatted || img.size || ''}</span>
            <span>${img.dimensions || ''}</span>
          </div>
          <div style="display: flex; gap: 0.35rem; margin-top: 0.5rem;">
            <button class="btn-secondary" style="flex: 1; font-size: 0.72rem; padding: 0.35rem;" onclick="copyTextToClipboard('/images/${escapeHtml(img.filename)}')">📋 Path</button>
            <button class="btn-secondary" style="flex: 1; font-size: 0.72rem; padding: 0.35rem;" onclick="copyTextToClipboard('![${escapeHtml(img.filename.replace('.webp', ''))}](/images/${escapeHtml(img.filename)})')">📋 MD Tag</button>
            <button class="btn-icon-xs" style="color: var(--error);" onclick="handleDeleteImage('${escapeHtml(img.filename)}')">✕</button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load images:', err);
  }
}

function applyQualityPreset(q, rgb, smart) {
  document.getElementById('img-quality').value = q;
  document.getElementById('quality-val').textContent = q;
  document.getElementById('img-rgb').checked = rgb;
  document.getElementById('img-smart-subsample').checked = smart;
  showToast(`Applied preset: ${q}% quality`);
}

function openImageFolder() {
  fetch('/api/images/open-folder', { method: 'POST' });
}

async function scanInputFolder() {
  const folder = document.getElementById('img-source-folder').value.trim();
  const box = document.getElementById('scan-results-box');
  if (!folder) return showToast('Please enter source folder path', 'error');

  box.innerHTML = '🔍 Scanning source folder...';
  try {
    const res = await fetch('/api/images/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputFolder: folder })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    box.innerHTML = `Found <strong>${data.count || 0}</strong> eligible image(s) in source folder.`;
    showToast(`Found ${data.count || 0} images!`);
  } catch (err) {
    box.innerHTML = `<span style="color: var(--error);">Error: ${err.message}</span>`;
  }
}

async function convertInputFolder() {
  const folder = document.getElementById('img-source-folder').value.trim();
  const destFolder = document.getElementById('img-dest-folder').value.trim();
  const quality = parseInt(document.getElementById('img-quality').value, 10) || 85;
  const convertToRGB = document.getElementById('img-rgb').checked;
  const smartSubsample = document.getElementById('img-smart-subsample').checked;
  const box = document.getElementById('scan-results-box');

  if (!folder) return showToast('Please enter source folder path', 'error');

  box.innerHTML = '⏳ Converting images to WebP with Sharp...';
  try {
    const res = await fetch('/api/images/convert-folder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inputFolder: folder,
        outputFolder: destFolder || undefined,
        quality,
        convertToRGB,
        smartSubsample
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    box.innerHTML = `✅ Successfully converted <strong>${data.convertedCount || 0}</strong> images. Savings: <strong>${data.totalSavingsPercent || 0}%</strong>.`;
    showToast(`Converted ${data.convertedCount || 0} images to WebP!`);
    await loadConvertedImages();
  } catch (err) {
    box.innerHTML = `<span style="color: var(--error);">Conversion Error: ${err.message}</span>`;
  }
}

// Drag & Drop / File Uploads
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('imageDropzone').classList.add('dragover');
}

function handleDragLeave(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('imageDropzone').classList.remove('dragover');
}

async function handleDropFiles(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('imageDropzone').classList.remove('dragover');
  const files = Array.from(e.dataTransfer.files).filter(f => /\.(png|jpe?g|bmp|tiff|webp)$/i.test(f.name));
  if (files.length === 0) return showToast('No images found in drop', 'error');
  await processUploadedFiles(files);
}

async function handleFilePickerSelect(e) {
  const files = Array.from(e.target.files);
  if (files.length === 0) return;
  await processUploadedFiles(files);
  e.target.value = '';
}

async function processUploadedFiles(files) {
  const statusBox = document.getElementById('drop-status-box');
  const quality = parseInt(document.getElementById('img-quality').value, 10) || 85;
  const convertToRGB = document.getElementById('img-rgb').checked;
  const smartSubsample = document.getElementById('img-smart-subsample').checked;
  const destFolder = document.getElementById('img-dest-folder').value.trim();

  statusBox.innerHTML = `⏳ Converting ${files.length} image(s) to WebP...`;
  let convertedCount = 0;

  for (const file of files) {
    try {
      const base64 = await readFileAsBase64(file);
      const res = await fetch('/api/images/convert-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          dataBase64: base64,
          outputFolder: destFolder || undefined,
          quality,
          convertToRGB,
          smartSubsample
        })
      });
      if (res.ok) convertedCount++;
    } catch (err) {
      console.error('Failed to convert image:', file.name, err);
    }
  }

  statusBox.innerHTML = `✅ Successfully converted and saved <strong>${convertedCount}</strong> WebP file(s).`;
  showToast(`Converted ${convertedCount} WebP files!`);
  await loadConvertedImages();
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleDeleteImage(filename) {
  if (!confirm(`Delete "${filename}"?`)) return;
  try {
    const res = await fetch('/api/images/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename })
    });
    if (res.ok) {
      showToast('Deleted ' + filename);
      await loadConvertedImages();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==================== MODAL HELPERS ====================
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('active'));
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
