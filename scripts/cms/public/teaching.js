/**
 * CS Primer 🎨 Excalidraw Teaching Studio
 * Native Excalidraw canvas with 9:16 / 16:9 framing guides,
 * dynamic DSA generator, curated stencils, and top-to-bottom Markdown slides.
 */

const SCENE_STORAGE_KEY = 'csprimer_excalidraw_scene_v1';

const PALETTE = {
  ink: '#1e293b',
  muted: '#475569',
  subtle: '#64748b',
  cardBg: '#ffffff',
  cardAltBg: '#f8fafc',
  shadowBg: '#e2e8f0',
  codeBg: '#f8fafc',
  codeHeaderBg: '#e2e8f0',
  codeBorder: '#cbd5e1',
  calloutBg: '#fffbeb',
  calloutBorder: '#fcd34d',
  border: '#cbd5e1',
  divider: '#e2e8f0',
  blue: '#2563eb',
  blueDark: '#1e3a8a',
  blueSoft: '#eff6ff',
  green: '#059669',
  greenSoft: '#ecfdf5',
  amber: '#d97706',
  amberSoft: '#fffbeb',
  purple: '#7c3aed',
  purpleSoft: '#f5f3ff',
  red: '#dc2626'
};

const state = {
  excalidrawAPI: null,
  activeFraming: 'shorts', // 'shorts' | 'wide' | null
  activeStencilCategory: 'all',
  stencilQuery: '',
  activeDynTab: 'array',
  lastTheme: 'light',
  saveTimer: null,
  magnifierActive: false,
  magnifierZoom: 2.2,
  magnifierSize: 220,
  magnifierPos: null,
  magnifierHoveringUI: false,
  magnifierRaf: null,
  currentSlideIdx: 0
};

// ==================== 1. INITIALIZATION & LIFECYCLE ====================
document.addEventListener('DOMContentLoaded', () => {
  initExcalidrawMount();
  initKeyboardShortcuts();
  initMagnifier();
  renderStencils();
});

function loadSavedSceneState() {
  try {
    const raw = localStorage.getItem(SCENE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      elements: Array.isArray(parsed.elements) ? parsed.elements : [],
      appState: {
        theme: parsed.appState?.theme === 'dark' ? 'dark' : 'light',
        viewBackgroundColor: parsed.appState?.viewBackgroundColor || '#ffffff',
        gridSize: parsed.appState?.gridSize ?? null
      }
    };
  } catch {
    return null;
  }
}

function scheduleSceneSave(elements, appState) {
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    try {
      const payload = {
        elements: (elements || []).filter(e => !e.isDeleted),
        appState: {
          theme: appState?.theme === 'dark' ? 'dark' : 'light',
          viewBackgroundColor: appState?.viewBackgroundColor || '#ffffff',
          gridSize: appState?.gridSize ?? null
        }
      };
      localStorage.setItem(SCENE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, 400);
}

function syncShellTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  if (state.lastTheme === next && document.body.classList.contains(`theme-${next}`)) return;
  state.lastTheme = next;
  document.body.classList.toggle('theme-light', next === 'light');
  document.body.classList.toggle('theme-dark', next === 'dark');
}

function initExcalidrawMount() {
  const container = document.getElementById('excalidraw-root');
  if (!window.ExcalidrawLib || !window.React || !window.ReactDOM) {
    console.error('Excalidraw dependencies failed to load.');
    container.innerHTML = `
      <div style="padding: 3rem; text-align: center; color: var(--text);">
        <h2>Connecting Excalidraw Engine...</h2>
        <p style="color: var(--text-muted); margin-top: 0.5rem;">If this takes long, ensure internet access to unpkg.com is active.</p>
      </div>
    `;
    return;
  }

  const { Excalidraw } = window.ExcalidrawLib;
  const saved = loadSavedSceneState();
  const initialData = saved || {
    elements: [],
    appState: {
      theme: 'light',
      viewBackgroundColor: '#ffffff'
    }
  };
  syncShellTheme(initialData.appState?.theme || 'light');

  const App = () => {
    return React.createElement(
      'div',
      { style: { width: '100%', height: '100%' } },
      React.createElement(Excalidraw, {
        excalidrawAPI: (api) => {
          state.excalidrawAPI = api;
          updateSlideNavUI();
        },
        initialData,
        onChange: (elements, appState) => {
          if (appState?.theme) {
            syncShellTheme(appState.theme);
          }
          updateSlideNavUI(elements);
          scheduleSceneSave(elements, appState);
        },
        UIOptions: {
          canvasActions: {
            changeViewBackgroundColor: true,
            toggleTheme: true,
            export: { saveFileToDisk: true },
            loadScene: true,
            saveToActiveFile: true,
            clearCanvas: true
          }
        }
      })
    );
  };

  const root = ReactDOM.createRoot(container);
  root.render(React.createElement(App));
}

// ==================== 3. ADAPTIVE ELEMENT CREATOR ====================
function createElem(type, props = {}) {
  const id = `el_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const defaultStroke = PALETTE.ink;

  const base = {
    id,
    type,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    angle: 0,
    strokeColor: defaultStroke,
    backgroundColor: 'transparent',
    fillStyle: type === 'text' ? 'solid' : 'hachure',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    index: null,
    roundness: (type === 'rectangle' || type === 'diamond') ? { type: 3 } : null,
    seed: Math.floor(Math.random() * 100000),
    version: 1,
    versionNonce: Math.floor(Math.random() * 2147483647),
    isDeleted: false,
    boundElements: null,
    updated: Date.now(),
    link: null,
    locked: false,
    ...props
  };

  if (type === 'text') {
    const rawText = props.text != null ? String(props.text) : '';
    const fontSize = props.fontSize || 18;
    const fontFamily = props.fontFamily || 1;
    const lineHeight = props.lineHeight || 1.3;
    const lines = rawText.split('\n');
    const maxLineLen = lines.reduce((m, l) => Math.max(m, l.length), 0);
    const charWidthFactor = fontFamily === 3 ? 0.62 : (fontFamily === 2 ? 0.56 : 0.6);
    const computedW = Math.max(30, Math.ceil(maxLineLen * fontSize * charWidthFactor));
    const computedH = Math.max(fontSize * lineHeight, Math.ceil(lines.length * fontSize * lineHeight));

    base.originalText = props.originalText !== undefined ? String(props.originalText) : rawText;
    base.text = rawText;
    base.fontSize = fontSize;
    base.fontFamily = fontFamily; // 1: Virgil, 2: Helvetica (formal), 3: Monospace
    base.textAlign = props.textAlign || 'left';
    base.verticalAlign = props.verticalAlign || 'top';
    base.lineHeight = lineHeight;
    base.baseline = Math.round(fontSize * 0.8);
    base.containerId = props.containerId !== undefined ? props.containerId : null;
    base.autoResize = props.autoResize !== undefined ? Boolean(props.autoResize) : true;
    base.width = props.width || computedW;
    base.height = props.height || computedH;
    base.strokeColor = props.strokeColor || defaultStroke;
  }

  return base;
}

// ==================== 2. FRAMING GUIDES (9:16 & 16:9) ====================
function toggleFramingGuide(mode) {
  const shortsBox = document.getElementById('shorts-guide-box');
  const wideBox = document.getElementById('wide-guide-box');
  const btnShorts = document.getElementById('btn-frame-shorts');
  const btnWide = document.getElementById('btn-frame-wide');

  // Clicking the active frame toggles the overlay off for a clean canvas
  if (state.activeFraming === mode) {
    state.activeFraming = null;
    shortsBox.style.display = 'none';
    wideBox.style.display = 'none';
    btnShorts.classList.remove('active');
    btnWide.classList.remove('active');
    showToast('Framing guide hidden');
    return;
  }

  state.activeFraming = mode;
  if (mode === 'shorts') {
    shortsBox.style.display = 'block';
    wideBox.style.display = 'none';
    btnShorts.classList.add('active');
    btnWide.classList.remove('active');
    showToast('9:16 Shorts Framing Guide Active');
  } else {
    shortsBox.style.display = 'none';
    wideBox.style.display = 'block';
    btnShorts.classList.remove('active');
    btnWide.classList.add('active');
    showToast('16:9 Widescreen Framing Guide Active');
  }
}

// ==================== 5. DYNAMIC DATA STRUCTURE GENERATOR ====================
function openDynamicModal() {
  document.getElementById('dynamic-modal').style.display = 'flex';
}

function closeDynamicModal() {
  document.getElementById('dynamic-modal').style.display = 'none';
}

function switchDynTab(tab) {
  state.activeDynTab = tab;
  document.querySelectorAll('.dyn-tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.dyn-panel').forEach(p => p.style.display = 'none');

  const activeBtn = Array.from(document.querySelectorAll('.dyn-tab-btn')).find(b =>
    b.getAttribute('onclick')?.includes(`'${tab}'`)
  );
  if (activeBtn) activeBtn.classList.add('active');

  const panel = document.getElementById(`dyn-panel-${tab}`);
  if (panel) panel.style.display = 'flex';
}

function onArrSizeChange(val) {
  document.getElementById('arr-size-badge').textContent = `${val} cells`;
  const currentVals = document.getElementById('arr-values-input').value.split(',').map(s => s.trim()).filter(Boolean);
  if (currentVals.length !== parseInt(val)) {
    const newVals = Array.from({ length: parseInt(val) }, (_, i) => (i + 1) * 3);
    document.getElementById('arr-values-input').value = newVals.join(', ');
  }
}

function setArrPreset(preset) {
  const slider = document.getElementById('arr-size-slider');
  const input = document.getElementById('arr-values-input');

  if (preset === '1-10') {
    slider.value = 10;
    input.value = '1, 2, 3, 4, 5, 6, 7, 8, 9, 10';
  } else if (preset === 'sorted') {
    slider.value = 10;
    input.value = '2, 3, 5, 7, 11, 13, 17, 19, 23, 29';
  } else if (preset === 'binary') {
    slider.value = 8;
    input.value = '0, 1, 1, 0, 1, 0, 0, 1';
  } else if (preset === 'empty') {
    slider.value = 10;
    input.value = Array(10).fill(' ').join(', ');
  }
  onArrSizeChange(slider.value);
}

// Generate elements for an N-element array with attached pointers
function generateArrayElements(startX, startY, values, options = {}) {
  const groupId = `grp_arr_${Date.now()}`;
  const elems = [];
  const cellW = 58;
  const cellH = 58;
  const len = values.length;
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter

  const showL = options.showL !== false;
  const showMid = options.showMid !== false;
  const showR = options.showR !== false;
  const showIndices = options.showIndices !== false;

  values.forEach((val, i) => {
    const cx = startX + i * cellW;
    const isFirst = (i === 0);
    const isLast = (i === len - 1);

    elems.push(createElem('rectangle', {
      x: cx,
      y: startY,
      width: cellW,
      height: cellH,
      strokeColor: isFirst ? '#0284c7' : (isLast ? '#d97706' : (isLight ? '#475569' : '#94a3b8')),
      backgroundColor: isFirst ? (isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(56, 189, 248, 0.15)') : (isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.6)'),
      fillStyle: 'solid',
      groupIds: [groupId]
    }));

    const textVal = String(val).trim();
    if (textVal) {
      elems.push(createElem('text', {
        x: cx + (cellW / 2) - (textVal.length * 6),
        y: startY + 18,
        text: textVal,
        fontSize: 20,
        fontFamily: 1,
        strokeColor: isLight ? '#0f172a' : '#ffffff',
        groupIds: [groupId]
      }));
    }

    if (showIndices) {
      elems.push(createElem('text', {
        x: cx + 18,
        y: startY + cellH + 6,
        text: `[${i}]`,
        fontSize: 13,
        fontFamily: 3,
        strokeColor: isLight ? '#64748b' : '#94a3b8',
        groupIds: [groupId]
      }));
    }
  });

  const pointerY = startY + cellH + (showIndices ? 30 : 10);

  if (showL && len > 0) {
    const lX = startX + cellW / 2;
    elems.push(createElem('arrow', {
      x: lX, y: pointerY + 28, points: [[0, 0], [0, -22]],
      strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: lX - 6, y: pointerY + 34, text: 'L',
      fontSize: 18, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId]
    }));
  }

  if (showMid && len > 2) {
    const midIdx = Math.floor(len / 2);
    const midX = startX + midIdx * cellW + cellW / 2;
    elems.push(createElem('arrow', {
      x: midX, y: pointerY + 28, points: [[0, 0], [0, -22]],
      strokeColor: '#10b981', strokeWidth: 3, groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: midX - 14, y: pointerY + 34, text: 'mid',
      fontSize: 16, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId]
    }));
  }

  if (showR && len > 1) {
    const rIdx = len - 1;
    const rX = startX + rIdx * cellW + cellW / 2;
    elems.push(createElem('arrow', {
      x: rX, y: pointerY + 28, points: [[0, 0], [0, -22]],
      strokeColor: '#f59e0b', strokeWidth: 3, groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: rX - 6, y: pointerY + 34, text: 'R',
      fontSize: 18, fontFamily: 1, strokeColor: '#f59e0b', groupIds: [groupId]
    }));
  }

  return elems;
}

function generateDynamicArray() {
  if (!state.excalidrawAPI) return;
  const input = document.getElementById('arr-values-input').value;
  const values = input.split(',').map(s => s.trim());
  const showL = document.getElementById('arr-ptr-l').checked;
  const showMid = document.getElementById('arr-ptr-mid').checked;
  const showR = document.getElementById('arr-ptr-r').checked;
  const showIndices = document.getElementById('arr-show-indices').checked;

  const appState = state.excalidrawAPI.getAppState();
  const totalW = values.length * 58;
  const cx = -appState.scrollX + (appState.width / 2) - (totalW / 2);
  const cy = -appState.scrollY + (appState.height / 2) - 30;

  const elems = generateArrayElements(cx, cy, values, { showL, showMid, showR, showIndices });
  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🚀 Inserted ${values.length}-element Dynamic Array!`);
}

function generateDynamicMatrix() {
  if (!state.excalidrawAPI) return;
  const rows = parseInt(document.getElementById('mat-rows').value) || 4;
  const cols = parseInt(document.getElementById('mat-cols').value) || 5;
  const showIndices = document.getElementById('mat-indices').checked;
  const fillZeros = document.getElementById('mat-zeros').checked;
  const highlightStart = document.getElementById('mat-highlight').checked;
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter

  const appState = state.excalidrawAPI.getAppState();
  const cellW = 52, cellH = 46;
  const totalW = cols * cellW;
  const totalH = rows * cellH;
  const startX = -appState.scrollX + (appState.width / 2) - (totalW / 2);
  const startY = -appState.scrollY + (appState.height / 2) - (totalH / 2);

  const groupId = `grp_mat_${Date.now()}`;
  const elems = [];

  if (showIndices) {
    for (let c = 0; c < cols; c++) {
      elems.push(createElem('text', {
        x: startX + c * cellW + 20,
        y: startY - 22,
        text: `[${c}]`,
        fontSize: 12,
        fontFamily: 3,
        strokeColor: isLight ? '#0284c7' : '#38bdf8',
        groupIds: [groupId]
      }));
    }
  }

  for (let r = 0; r < rows; r++) {
    if (showIndices) {
      elems.push(createElem('text', {
        x: startX - 26,
        y: startY + r * cellH + 14,
        text: `[${r}]`,
        fontSize: 12,
        fontFamily: 3,
        strokeColor: isLight ? '#0284c7' : '#38bdf8',
        groupIds: [groupId]
      }));
    }

    for (let c = 0; c < cols; c++) {
      const isStart = (r === 0 && c === 0 && highlightStart);
      elems.push(createElem('rectangle', {
        x: startX + c * cellW,
        y: startY + r * cellH,
        width: cellW,
        height: cellH,
        strokeColor: isStart ? '#0284c7' : (isLight ? '#94a3b8' : '#64748b'),
        backgroundColor: isStart ? (isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)') : (isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.5)'),
        fillStyle: 'solid',
        groupIds: [groupId]
      }));

      const val = fillZeros ? '0' : '';
      if (val) {
        elems.push(createElem('text', {
          x: startX + c * cellW + 20,
          y: startY + r * cellH + 14,
          text: val,
          fontSize: 16,
          fontFamily: 1,
          strokeColor: isStart ? '#0284c7' : (isLight ? '#0f172a' : '#cbd5e1'),
          groupIds: [groupId]
        }));
      }
    }
  }

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🚀 Inserted ${rows}×${cols} 2D DP Grid!`);
}

function generateDynamicLinkedList() {
  if (!state.excalidrawAPI) return;
  const input = document.getElementById('ll-values-input').value;
  const values = input.split(',').map(s => s.trim()).filter(Boolean);
  const isDoubly = document.getElementById('ll-doubly').checked;
  const showHead = document.getElementById('ll-head-tail').checked;
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter

  const appState = state.excalidrawAPI.getAppState();
  const nodeW = 88, nodeH = 46;
  const spacing = 135;
  const totalW = values.length * spacing;
  const startX = -appState.scrollX + (appState.width / 2) - (totalW / 2);
  const cy = -appState.scrollY + (appState.height / 2);

  const groupId = `grp_ll_${Date.now()}`;
  const elems = [];

  if (showHead) {
    elems.push(createElem('text', {
      x: startX - 58, y: cy + 12,
      text: 'HEAD', fontSize: 14, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
    }));
    elems.push(createElem('arrow', {
      x: startX - 22, y: cy + 23, points: [[0, 0], [20, 0]],
      strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId]
    }));
  }

  values.forEach((v, i) => {
    const nx = startX + i * spacing;
    elems.push(createElem('rectangle', {
      x: nx, y: cy, width: nodeW, height: nodeH,
      strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.1)', fillStyle: 'solid',
      groupIds: [groupId]
    }));
    elems.push(createElem('line', {
      x: nx + 54, y: cy, points: [[0, 0], [0, nodeH]],
      strokeColor: '#10b981', groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: nx + 12, y: cy + 12, text: v,
      fontSize: 18, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#ffffff', groupIds: [groupId]
    }));
    elems.push(createElem('ellipse', {
      x: nx + 66, y: cy + 18, width: 10, height: 10,
      strokeColor: '#10b981', backgroundColor: '#10b981', fillStyle: 'solid', groupIds: [groupId]
    }));

    if (i < values.length - 1) {
      elems.push(createElem('arrow', {
        x: nx + nodeW, y: cy + (isDoubly ? 16 : 23), points: [[0, 0], [42, 0]],
        strokeColor: '#10b981', strokeWidth: 2, groupIds: [groupId]
      }));

      if (isDoubly) {
        elems.push(createElem('arrow', {
          x: nx + nodeW + 42, y: cy + 30, points: [[0, 0], [-42, 0]],
          strokeColor: '#f59e0b', strokeWidth: 2, groupIds: [groupId]
        }));
      }
    } else if (showHead) {
      elems.push(createElem('text', {
        x: nx + nodeW + 12, y: cy + 12,
        text: 'NULL', fontSize: 15, fontFamily: 3, strokeColor: '#ef4444', groupIds: [groupId]
      }));
    }
  });

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🚀 Inserted ${values.length}-node Linked List!`);
}

function generateDynamicStackQueue() {
  if (!state.excalidrawAPI) return;
  const isStack = document.getElementById('sq-mode-stack').checked;
  const values = document.getElementById('sq-values').value.split(',').map(s => s.trim()).filter(Boolean);
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2);
  const groupId = `grp_sq_${Date.now()}`;
  const elems = [];

  if (isStack) {
    const w = 110, itemH = 42;
    const startY = cy - (values.length * itemH) / 2;
    elems.push(createElem('line', {
      x: cx - w/2, y: startY - 10,
      points: [[0, 0], [0, values.length * itemH + 15], [w, values.length * itemH + 15], [w, 0]],
      strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId]
    }));

    values.forEach((v, i) => {
      const iy = startY + i * itemH;
      elems.push(createElem('rectangle', {
        x: cx - w/2 + 6, y: iy, width: w - 12, height: itemH - 4,
        strokeColor: i === 0 ? '#0284c7' : (isLight ? '#94a3b8' : '#64748b'),
        backgroundColor: i === 0 ? (isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)') : (isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.6)'),
        fillStyle: 'solid', groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: cx - 15, y: iy + 10, text: v,
        fontSize: 16, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
      }));
    });

    elems.push(createElem('arrow', {
      x: cx + w/2 + 45, y: startY + 16, points: [[0, 0], [-35, 0]],
      strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: cx + w/2 + 52, y: startY + 6, text: 'TOP',
      fontSize: 16, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
    }));
  } else {
    const cellW = 60, h = 50;
    const startX = cx - (values.length * cellW) / 2;
    elems.push(createElem('line', {
      x: startX - 10, y: cy - h/2,
      points: [[0, 0], [values.length * cellW + 20, 0]],
      strokeColor: '#10b981', strokeWidth: 3, groupIds: [groupId]
    }));
    elems.push(createElem('line', {
      x: startX - 10, y: cy + h/2,
      points: [[0, 0], [values.length * cellW + 20, 0]],
      strokeColor: '#10b981', strokeWidth: 3, groupIds: [groupId]
    }));

    values.forEach((v, i) => {
      const ix = startX + i * cellW;
      elems.push(createElem('rectangle', {
        x: ix, y: cy - h/2 + 4, width: cellW - 4, height: h - 8,
        strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid',
        groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: ix + 16, y: cy - 10, text: v,
        fontSize: 16, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
      }));
    });

    elems.push(createElem('text', {
      x: startX - 65, y: cy - 8, text: 'FRONT',
      fontSize: 14, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: startX + values.length * cellW + 15, y: cy - 8, text: 'REAR',
      fontSize: 14, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId]
    }));
  }

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🚀 Inserted Dynamic ${isStack ? 'Stack' : 'Queue'}!`);
}

function generateDynamicHashMap() {
  if (!state.excalidrawAPI) return;
  const buckets = parseInt(document.getElementById('hm-buckets').value) || 4;
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2) - 140;
  const cy = -appState.scrollY + (appState.height / 2) - 100;
  const groupId = `grp_hm_${Date.now()}`;
  const elems = [];

  const bucketH = 45;
  for (let b = 0; b < buckets; b++) {
    const by = cy + b * bucketH;
    elems.push(createElem('rectangle', {
      x: cx, y: by, width: 70, height: bucketH - 4,
      strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.1)' : 'rgba(168, 85, 247, 0.15)', fillStyle: 'solid',
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: cx + 12, y: by + 10, text: `[${b}]`,
      fontSize: 14, fontFamily: 3, strokeColor: '#9333ea', groupIds: [groupId]
    }));

    if (b === 0) {
      elems.push(createElem('arrow', {
        x: cx + 70, y: by + 20, points: [[0, 0], [40, 0]],
        strokeColor: '#a855f7', strokeWidth: 2, groupIds: [groupId]
      }));
      elems.push(createElem('rectangle', {
        x: cx + 115, y: by + 2, width: 130, height: bucketH - 8,
        strokeColor: '#0284c7', backgroundColor: isLight ? '#ffffff' : 'rgba(56, 189, 248, 0.1)', fillStyle: 'solid',
        groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: cx + 125, y: by + 10, text: '"apple" : 5',
        fontSize: 14, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
      }));
    } else if (b === 1) {
      elems.push(createElem('text', {
        x: cx + 80, y: by + 10, text: 'NULL',
        fontSize: 13, fontFamily: 3, strokeColor: '#ef4444', groupIds: [groupId]
      }));
    } else {
      elems.push(createElem('arrow', {
        x: cx + 70, y: by + 20, points: [[0, 0], [40, 0]],
        strokeColor: '#a855f7', strokeWidth: 2, groupIds: [groupId]
      }));
      elems.push(createElem('rectangle', {
        x: cx + 115, y: by + 2, width: 140, height: bucketH - 8,
        strokeColor: '#10b981', backgroundColor: isLight ? '#ffffff' : 'rgba(16, 185, 129, 0.1)', fillStyle: 'solid',
        groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: cx + 125, y: by + 10, text: `"key_${b}" : ${b * 10}`,
        fontSize: 14, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
      }));
    }
  }

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast('🚀 Inserted Hash Map Buckets & Collision Chain!');
}

function generateDynamicTree() {
  if (!state.excalidrawAPI) return;
  const input = document.getElementById('tree-values-input').value;
  const rawVals = input.split(',').map(s => s.trim()).filter(Boolean);
  const values = rawVals.length > 0 ? rawVals : ['10', '5', '15', '2', '7', '12', '20'];
  const showLines = document.getElementById('tree-show-null').checked;
  const colorRoot = document.getElementById('tree-color-root').checked;

  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2) - 80;
  const groupId = `grp_tree_${Date.now()}`;
  const elems = [];

  const r = 44; // diameter of node circle
  const positions = [
    { x: cx, y: cy },                         // 0: Root
    { x: cx - 110, y: cy + 85 },              // 1: L
    { x: cx + 110, y: cy + 85 },              // 2: R
    { x: cx - 165, y: cy + 170 },             // 3: LL
    { x: cx - 55, y: cy + 170 },              // 4: LR
    { x: cx + 55, y: cy + 170 },              // 5: RL
    { x: cx + 165, y: cy + 170 },             // 6: RR
    { x: cx - 200, y: cy + 250 },             // 7
    { x: cx - 135, y: cy + 250 },             // 8
    { x: cx - 80, y: cy + 250 },              // 9
    { x: cx - 30, y: cy + 250 },              // 10
    { x: cx + 30, y: cy + 250 },              // 11
    { x: cx + 80, y: cy + 250 },              // 12
    { x: cx + 135, y: cy + 250 },             // 13
    { x: cx + 200, y: cy + 250 }              // 14
  ];

  const parentIdx = (i) => Math.floor((i - 1) / 2);

  // Connecting branch lines
  if (showLines) {
    values.forEach((_, i) => {
      if (i === 0 || i >= positions.length) return;
      const p = parentIdx(i);
      const parentPos = positions[p];
      const childPos = positions[i];
      elems.push(createElem('line', {
        x: parentPos.x, y: parentPos.y,
        points: [[0, 0], [childPos.x - parentPos.x, childPos.y - parentPos.y]],
        strokeColor: isLight ? '#94a3b8' : '#64748b', strokeWidth: 2,
        groupIds: [groupId]
      }));
    });
  }

  // Node circles and values
  values.forEach((v, i) => {
    if (i >= positions.length) return;
    const pos = positions[i];
    const isRoot = (i === 0);
    const stroke = (isRoot && colorRoot) ? '#0284c7' : (i % 2 === 1 ? '#10b981' : '#a855f7');
    const bg = (isRoot && colorRoot)
      ? (isLight ? 'rgba(2, 132, 199, 0.18)' : 'rgba(56, 189, 248, 0.25)')
      : (i % 2 === 1
        ? (isLight ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.25)')
        : (isLight ? 'rgba(168, 85, 247, 0.15)' : 'rgba(168, 85, 247, 0.25)'));

    elems.push(createElem('ellipse', {
      x: pos.x - r/2, y: pos.y - r/2, width: r, height: r,
      strokeColor: stroke, backgroundColor: bg, fillStyle: 'solid', strokeWidth: 2,
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: pos.x - (String(v).length > 2 ? 14 : 9), y: pos.y - 10,
      text: String(v), fontSize: 16, fontFamily: 1,
      strokeColor: isLight ? '#0f172a' : '#ffffff',
      groupIds: [groupId]
    }));
  });

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🌲 Inserted Dynamic Binary Tree (${values.length} nodes)!`);
}

function generateDynamicGraph() {
  if (!state.excalidrawAPI) return;
  const count = Math.min(8, Math.max(3, parseInt(document.getElementById('graph-nodes-count').value) || 5));
  const isDirected = document.getElementById('graph-directed').checked;
  const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2);
  const groupId = `grp_graph_${Date.now()}`;
  const elems = [];

  const R = count <= 4 ? 90 : 120;
  const r = 42;
  const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const colors = ['#0284c7', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#84cc16', '#6366f1'];

  const nodePositions = [];
  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    nodePositions.push({
      x: cx + R * Math.cos(angle),
      y: cy + R * Math.sin(angle),
      label: labels[i] || `N${i}`,
      color: colors[i % colors.length]
    });
  }

  // Edges: Ring edges + cross chords
  const edges = [];
  for (let i = 0; i < count; i++) {
    edges.push([i, (i + 1) % count]);
  }
  if (count >= 5) {
    edges.push([0, 2]);
    edges.push([1, 3]);
  } else if (count === 4) {
    edges.push([0, 2]);
  }

  edges.forEach(([from, to]) => {
    const p1 = nodePositions[from];
    const p2 = nodePositions[to];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    if (isDirected) {
      elems.push(createElem('arrow', {
        x: p1.x, y: p1.y,
        points: [[0, 0], [dx, dy]],
        strokeColor: isLight ? '#94a3b8' : '#64748b', strokeWidth: 2,
        groupIds: [groupId]
      }));
    } else {
      elems.push(createElem('line', {
        x: p1.x, y: p1.y,
        points: [[0, 0], [dx, dy]],
        strokeColor: isLight ? '#94a3b8' : '#64748b', strokeWidth: 2,
        groupIds: [groupId]
      }));
    }
  });

  // Nodes
  nodePositions.forEach(n => {
    elems.push(createElem('ellipse', {
      x: n.x - r/2, y: n.y - r/2, width: r, height: r,
      strokeColor: n.color,
      backgroundColor: isLight ? `${n.color}22` : `${n.color}33`,
      fillStyle: 'solid', strokeWidth: 2,
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: n.x - 7, y: n.y - 11,
      text: n.label, fontSize: 17, fontFamily: 1,
      strokeColor: isLight ? '#0f172a' : '#ffffff',
      groupIds: [groupId]
    }));
  });

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🕸️ Inserted Dynamic ${isDirected ? 'Directed' : 'Undirected'} Graph (${count} nodes)!`);
}

function generateDynamicSlidingWindow() {
  if (!state.excalidrawAPI) return;
  const raw = document.getElementById('sw-values-input')?.value || '2, 1, 5, 1, 3, 2';
  const values = raw.split(',').map(s => s.trim()).filter(Boolean);
  if (values.length === 0) return;

  let lIdx = Math.max(0, Math.min(values.length - 1, parseInt(document.getElementById('sw-left')?.value, 10) || 0));
  let rIdx = Math.max(lIdx, Math.min(values.length - 1, parseInt(document.getElementById('sw-right')?.value, 10) || lIdx));
  const winLabel = (document.getElementById('sw-label')?.value || '').trim();

  const appState = state.excalidrawAPI.getAppState();
  const cellW = 58;
  const cellH = 56;
  const totalW = values.length * cellW;
  const startX = -appState.scrollX + (appState.width / 2) - (totalW / 2);
  const startY = -appState.scrollY + (appState.height / 2) - 20;
  const groupId = `grp_sw_${Date.now()}`;
  const elems = [];

  // Window Highlight Bracket around [L .. R]
  const winPad = 8;
  const winX = startX + lIdx * cellW - winPad;
  const winY = startY - winPad;
  const winW = (rIdx - lIdx + 1) * cellW + winPad * 2;
  const winH = cellH + winPad * 2;

  elems.push(createElem('rectangle', {
    x: winX, y: winY, width: winW, height: winH,
    strokeColor: PALETTE.blue, backgroundColor: 'rgba(37, 99, 235, 0.10)',
    fillStyle: 'solid', strokeWidth: 2.5, roughness: 0, roundness: { type: 3 },
    groupIds: [groupId]
  }));

  if (winLabel) {
    const lblW = Math.ceil(measureTextWidthPx(winLabel, 13, 3)) + 20;
    const lblX = winX + Math.round((winW - lblW) / 2);
    elems.push(createElem('rectangle', {
      x: lblX, y: winY - 32, width: lblW, height: 24,
      strokeColor: '#93c5fd', backgroundColor: PALETTE.blueSoft,
      fillStyle: 'solid', strokeWidth: 1, roughness: 0, roundness: { type: 3 },
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: lblX + 10, y: winY - 27, text: winLabel,
      fontSize: 13, fontFamily: 3, strokeColor: PALETTE.blue,
      groupIds: [groupId]
    }));
  }

  values.forEach((val, i) => {
    const cx = startX + i * cellW;
    const inWin = i >= lIdx && i <= rIdx;
    elems.push(createElem('rectangle', {
      x: cx, y: startY, width: cellW, height: cellH,
      strokeColor: inWin ? PALETTE.blue : '#64748b',
      backgroundColor: inWin ? '#ffffff' : '#f8fafc',
      fillStyle: 'solid', strokeWidth: inWin ? 2 : 1.5,
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: cx + (cellW / 2) - (val.length * 6), y: startY + 16,
      text: val, fontSize: 19, fontFamily: 1, strokeColor: PALETTE.ink,
      groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: cx + 18, y: startY + cellH + 10,
      text: `[${i}]`, fontSize: 12, fontFamily: 3, strokeColor: PALETTE.subtle,
      groupIds: [groupId]
    }));
  });

  const ptrY = startY + cellH + 34;
  const lX = startX + lIdx * cellW + cellW / 2;
  elems.push(createElem('arrow', {
    x: lX, y: ptrY + 26, points: [[0, 0], [0, -20]],
    strokeColor: PALETTE.blue, strokeWidth: 2.5, groupIds: [groupId]
  }));
  elems.push(createElem('text', {
    x: lX - 5, y: ptrY + 30, text: 'L',
    fontSize: 16, fontFamily: 3, strokeColor: PALETTE.blue, groupIds: [groupId]
  }));

  const rX = startX + rIdx * cellW + cellW / 2 + (lIdx === rIdx ? 16 : 0);
  elems.push(createElem('arrow', {
    x: rX, y: ptrY + 26, points: [[0, 0], [0, -20]],
    strokeColor: PALETTE.amber, strokeWidth: 2.5, groupIds: [groupId]
  }));
  elems.push(createElem('text', {
    x: rX - 5, y: ptrY + 30, text: 'R',
    fontSize: 16, fontFamily: 3, strokeColor: PALETTE.amber, groupIds: [groupId]
  }));

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🪟 Inserted Sliding Window [${lIdx}..${rIdx}]!`);
}

function setRecPreset(preset) {
  const fnInput = document.getElementById('rec-fn-name');
  const nInput = document.getElementById('rec-root-n');
  if (preset === 'fib') {
    if (fnInput) fnInput.value = 'fib';
    if (nInput) nInput.value = '4';
    const r = document.getElementById('rec-mode-fib');
    if (r) r.checked = true;
  } else if (preset === 'subsets') {
    if (fnInput) fnInput.value = 'dfs';
    if (nInput) nInput.value = '2';
    const r = document.getElementById('rec-mode-subsets');
    if (r) r.checked = true;
  } else if (preset === 'mergesort') {
    if (fnInput) fnInput.value = 'sort';
    if (nInput) nInput.value = '4';
    const r = document.getElementById('rec-mode-div');
    if (r) r.checked = true;
  }
}

function generateDynamicRecursionTree() {
  if (!state.excalidrawAPI) return;
  const fnName = (document.getElementById('rec-fn-name')?.value || 'fib').trim();
  const rootN = Math.max(2, Math.min(6, parseInt(document.getElementById('rec-root-n')?.value, 10) || 4));
  const isSubsets = Boolean(document.getElementById('rec-mode-subsets')?.checked);
  const isDiv = Boolean(document.getElementById('rec-mode-div')?.checked);

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2) - 100;
  const groupId = `grp_rec_${Date.now()}`;
  const elems = [];

  let rootNode;
  if (isSubsets) {
    const arr = Array.from({ length: Math.min(3, rootN) }, (_, i) => i + 1);
    const makeSub = (idx, path) => {
      const n = { label: `[${path.join(',')}]`, children: [], isBase: idx === arr.length };
      if (idx < arr.length) {
        n.children.push(makeSub(idx + 1, [...path, arr[idx]]));
        n.children.push(makeSub(idx + 1, path));
      }
      return n;
    };
    rootNode = makeSub(0, []);
  } else if (isDiv) {
    const makeDiv = (arr) => {
      const n = { label: `[${arr.join(',')}]`, children: [], isBase: arr.length <= 1 };
      if (arr.length > 1) {
        const mid = Math.ceil(arr.length / 2);
        n.children.push(makeDiv(arr.slice(0, mid)));
        n.children.push(makeDiv(arr.slice(mid)));
      }
      return n;
    };
    const baseArr = Array.from({ length: Math.min(4, Math.max(2, rootN)) }, (_, i) => i + 1);
    rootNode = makeDiv(baseArr);
  } else {
    const makeFib = (k, d) => {
      const isBase = k <= 1 || d >= 2;
      const n = { label: `${fnName}(${k})`, children: [], isBase: k <= 1 };
      if (!isBase) {
        n.children.push(makeFib(k - 1, d + 1));
        n.children.push(makeFib(k - 2, d + 1));
      }
      return n;
    };
    rootNode = makeFib(rootN, 0);
  }

  // Recursive subtree leaf-count layout so branches never collide
  function countLeaves(n) {
    if (!n.children.length) return 1;
    return n.children.reduce((s, c) => s + countLeaves(c), 0);
  }
  const slotW = 104;
  const levelH = 78;
  const boxW = 86;
  const boxH = 36;
  const totalLeaves = countLeaves(rootNode);
  const startLeft = cx - (totalLeaves * slotW) / 2;

  function place(node, leftX, depth) {
    const leaves = countLeaves(node);
    const nx = leftX + (leaves * slotW) / 2;
    const ny = cy + depth * levelH;
    node.x = nx;
    node.y = ny;

    let childLeft = leftX;
    for (const ch of node.children) {
      const chLeaves = countLeaves(ch);
      place(ch, childLeft, depth + 1);
      elems.push(createElem('arrow', {
        x: nx, y: ny + boxH / 2,
        points: [[0, 0], [ch.x - nx, (ch.y - boxH / 2) - (ny + boxH / 2)]],
        strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId]
      }));
      childLeft += chLeaves * slotW;
    }

    const stroke = depth === 0 ? PALETTE.blue : (node.isBase ? PALETTE.green : PALETTE.purple);
    const bg = depth === 0 ? PALETTE.blueSoft : (node.isBase ? PALETTE.greenSoft : PALETTE.purpleSoft);
    elems.push(createElem('rectangle', {
      x: nx - boxW / 2, y: ny - boxH / 2, width: boxW, height: boxH,
      strokeColor: stroke, backgroundColor: bg, fillStyle: 'solid',
      strokeWidth: 2, roughness: 0, roundness: { type: 3 }, groupIds: [groupId]
    }));
    const lblW = measureTextWidthPx(node.label, 13, 3);
    elems.push(createElem('text', {
      x: nx - Math.min(boxW / 2 - 6, lblW / 2), y: ny - 8,
      text: node.label, fontSize: 13, fontFamily: 3, strokeColor: stroke,
      groupIds: [groupId]
    }));
  }

  place(rootNode, startLeft, 0);
  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast('🔀 Inserted Recursion Tree!');
}

function generateDynamicHeap() {
  if (!state.excalidrawAPI) return;
  const raw = document.getElementById('heap-values-input')?.value || '1, 3, 5, 7, 9, 8, 12';
  const values = raw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 15);
  if (values.length === 0) return;

  const isMax = Boolean(document.getElementById('heap-max')?.checked);
  const showArray = document.getElementById('heap-show-array')?.checked !== false;

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2) - (showArray ? 120 : 80);
  const groupId = `grp_heap_${Date.now()}`;
  const elems = [];

  const r = 42;
  const positions = [
    { x: cx, y: cy },
    { x: cx - 115, y: cy + 75 },
    { x: cx + 115, y: cy + 75 },
    { x: cx - 170, y: cy + 150 },
    { x: cx - 60, y: cy + 150 },
    { x: cx + 60, y: cy + 150 },
    { x: cx + 170, y: cy + 150 },
    { x: cx - 205, y: cy + 225 },
    { x: cx - 135, y: cy + 225 },
    { x: cx - 95, y: cy + 225 },
    { x: cx - 25, y: cy + 225 },
    { x: cx + 25, y: cy + 225 },
    { x: cx + 95, y: cy + 225 },
    { x: cx + 135, y: cy + 225 },
    { x: cx + 205, y: cy + 225 }
  ];

  // Header Badge
  const heapTag = isMax ? 'MAX-HEAP' : 'MIN-HEAP';
  elems.push(createElem('text', {
    x: cx - 34, y: cy - 48, text: heapTag,
    fontSize: 12, fontFamily: 3, strokeColor: isMax ? PALETTE.amber : PALETTE.blue,
    groupIds: [groupId]
  }));

  let maxTreeY = cy;
  values.forEach((_, i) => {
    if (i === 0) return;
    const p = Math.floor((i - 1) / 2);
    const pp = positions[p];
    const cp = positions[i];
    if (cp.y > maxTreeY) maxTreeY = cp.y;
    elems.push(createElem('line', {
      x: pp.x, y: pp.y, points: [[0, 0], [cp.x - pp.x, cp.y - pp.y]],
      strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId]
    }));
  });

  values.forEach((v, i) => {
    const pos = positions[i];
    const isRoot = i === 0;
    const stroke = isRoot ? (isMax ? PALETTE.amber : PALETTE.blue) : PALETTE.green;
    const bg = isRoot ? (isMax ? PALETTE.amberSoft : PALETTE.blueSoft) : PALETTE.greenSoft;
    elems.push(createElem('ellipse', {
      x: pos.x - r / 2, y: pos.y - r / 2, width: r, height: r,
      strokeColor: stroke, backgroundColor: bg, fillStyle: 'solid',
      strokeWidth: isRoot ? 2.5 : 2, groupIds: [groupId]
    }));
    elems.push(createElem('text', {
      x: pos.x - (String(v).length > 1 ? 10 : 6), y: pos.y - 10,
      text: String(v), fontSize: 16, fontFamily: 1, strokeColor: PALETTE.ink,
      groupIds: [groupId]
    }));
  });

  if (showArray) {
    const cellW = 48;
    const cellH = 42;
    const arrW = values.length * cellW;
    const arrStartX = cx - arrW / 2;
    const arrY = maxTreeY + 58;

    values.forEach((v, i) => {
      const ax = arrStartX + i * cellW;
      const isRoot = i === 0;
      elems.push(createElem('rectangle', {
        x: ax, y: arrY, width: cellW, height: cellH,
        strokeColor: isRoot ? (isMax ? PALETTE.amber : PALETTE.blue) : '#64748b',
        backgroundColor: isRoot ? (isMax ? PALETTE.amberSoft : PALETTE.blueSoft) : '#ffffff',
        fillStyle: 'solid', strokeWidth: 1.5, groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: ax + 16, y: arrY + 10, text: String(v),
        fontSize: 15, fontFamily: 1, strokeColor: PALETTE.ink, groupIds: [groupId]
      }));
      elems.push(createElem('text', {
        x: ax + 13, y: arrY + cellH + 5, text: `[${i}]`,
        fontSize: 11, fontFamily: 3, strokeColor: PALETTE.subtle, groupIds: [groupId]
      }));
    });
  }

  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`⛰️ Inserted ${heapTag} (${values.length} nodes)!`);
}

function generateDynamicTrie() {
  if (!state.excalidrawAPI) return;
  const raw = document.getElementById('trie-words-input')?.value || 'cat, car, dog, dot';
  const words = raw.split(',').map(w => w.trim().toLowerCase()).filter(Boolean).slice(0, 6);
  if (words.length === 0) return;

  const root = { ch: 'root', end: false, children: new Map() };
  for (const w of words) {
    let cur = root;
    for (const ch of w) {
      if (!cur.children.has(ch)) {
        cur.children.set(ch, { ch, end: false, children: new Map() });
      }
      cur = cur.children.get(ch);
    }
    cur.end = true;
  }

  function countLeaves(node) {
    if (node.children.size === 0) return 1;
    let total = 0;
    for (const child of node.children.values()) total += countLeaves(child);
    return total;
  }

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + (appState.width / 2);
  const cy = -appState.scrollY + (appState.height / 2) - 120;
  const groupId = `grp_trie_${Date.now()}`;
  const elems = [];

  const slotW = 68;
  const levelH = 68;
  const r = 38;
  const totalLeaves = countLeaves(root);
  const startLeft = cx - (totalLeaves * slotW) / 2;

  function placeTrie(node, leftX, depth) {
    const leaves = countLeaves(node);
    const nx = leftX + (leaves * slotW) / 2;
    const ny = cy + depth * levelH;

    let childLeft = leftX;
    for (const chNode of node.children.values()) {
      const chLeaves = countLeaves(chNode);
      const childPos = placeTrie(chNode, childLeft, depth + 1);
      elems.push(createElem('line', {
        x: nx, y: ny, points: [[0, 0], [childPos.x - nx, childPos.y - ny]],
        strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId]
      }));
      childLeft += chLeaves * slotW;
    }

    const isRoot = depth === 0;
    const stroke = isRoot ? PALETTE.blue : (node.end ? PALETTE.green : PALETTE.purple);
    const bg = isRoot ? PALETTE.blueSoft : (node.end ? PALETTE.greenSoft : PALETTE.purpleSoft);
    elems.push(createElem('ellipse', {
      x: nx - r / 2, y: ny - r / 2, width: r, height: r,
      strokeColor: stroke, backgroundColor: bg, fillStyle: 'solid',
      strokeWidth: node.end ? 3 : 2, groupIds: [groupId]
    }));
    const label = isRoot ? '∅' : (node.end ? `${node.ch}*` : node.ch);
    elems.push(createElem('text', {
      x: nx - (label.length > 1 ? 10 : 6), y: ny - 10,
      text: label, fontSize: 16, fontFamily: 3, strokeColor: stroke,
      groupIds: [groupId]
    }));
    return { x: nx, y: ny };
  }

  placeTrie(root, startLeft, 0);
  insertElementsToCanvas(elems);
  closeDynamicModal();
  showToast(`🔤 Inserted Prefix Trie (${words.length} words)!`);
}

function insertElementsToCanvas(newElems) {
  const existing = state.excalidrawAPI.getSceneElements();
  state.excalidrawAPI.updateScene({
    elements: [...existing, ...newElems]
  });
}

// ==================== 6. CURATED VECTOR STENCILS CATALOG ====================
const STENCILS_CATALOG = {
  // -------------------- SYSTEM DESIGN --------------------
  'sys-client': {
    category: 'system', icon: '🖥️', name: 'Client / Browser',
    desc: 'Frontend browser or app client box',
    generate: (cx, cy) => {
      const groupId = `grp_client_${Date.now()}`;
      const w = 130, h = 76;
      return [
        createElem('rectangle', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('line', {
          x: cx - w / 2, y: cy - h / 2 + 20, points: [[0, 0], [w, 0]],
          strokeColor: PALETTE.blue, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 28, y: cy - 2, text: 'Client',
          fontSize: 16, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId]
        })
      ];
    }
  },
  'sys-server': {
    category: 'system', icon: '⚙️', name: 'Server / Service',
    desc: 'Backend API or microservice node',
    generate: (cx, cy) => {
      const groupId = `grp_srv_${Date.now()}`;
      const w = 140, h = 70;
      return [
        createElem('rectangle', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.green, backgroundColor: PALETTE.greenSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 38, y: cy - 16, text: 'API Service',
          fontSize: 15, fontFamily: 2, strokeColor: PALETTE.green, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 24, y: cy + 8, text: ':8080',
          fontSize: 12, fontFamily: 3, strokeColor: PALETTE.muted, groupIds: [groupId]
        })
      ];
    }
  },
  'sys-database': {
    category: 'system', icon: '🗄️', name: 'Database',
    desc: 'Relational or persistent data store cylinder',
    generate: (cx, cy) => {
      const groupId = `grp_db_${Date.now()}`;
      const w = 116, h = 86;
      return [
        createElem('rectangle', {
          x: cx - w / 2, y: cy - h / 2 + 14, width: w, height: h - 14,
          strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('ellipse', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: 28,
          strokeColor: PALETTE.blue, backgroundColor: '#dbeafe',
          fillStyle: 'solid', roughness: 0, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 38, y: cy + 4, text: 'Database',
          fontSize: 15, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId]
        })
      ];
    }
  },
  'sys-cache': {
    category: 'system', icon: '⚡', name: 'Cache (In-Memory)',
    desc: 'Fast key-value memory cache block',
    generate: (cx, cy) => {
      const groupId = `grp_cache_${Date.now()}`;
      const w = 136, h = 64;
      return [
        createElem('rectangle', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.red, backgroundColor: '#fef2f2',
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 32, y: cy - 16, text: '⚡ Cache',
          fontSize: 15, fontFamily: 2, strokeColor: PALETTE.red, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 34, y: cy + 8, text: 'In-Memory',
          fontSize: 12, fontFamily: 3, strokeColor: PALETTE.muted, groupIds: [groupId]
        })
      ];
    }
  },
  'sys-queue': {
    category: 'system', icon: '📬', name: 'Message Queue',
    desc: 'Partitioned async queue or event stream',
    generate: (cx, cy) => {
      const groupId = `grp_queue_${Date.now()}`;
      const w = 156, h = 58;
      return [
        createElem('rectangle', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.amber, backgroundColor: PALETTE.amberSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('line', {
          x: cx - w / 2 + 52, y: cy - h / 2, points: [[0, 0], [0, h]],
          strokeColor: PALETTE.amber, strokeStyle: 'dashed', strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('line', {
          x: cx - w / 2 + 104, y: cy - h / 2, points: [[0, 0], [0, h]],
          strokeColor: PALETTE.amber, strokeStyle: 'dashed', strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 48, y: cy - 10, text: 'Message Queue',
          fontSize: 13, fontFamily: 2, strokeColor: PALETTE.amber, groupIds: [groupId]
        })
      ];
    }
  },
  'sys-lb': {
    category: 'system', icon: '⚖️', name: 'Load Balancer',
    desc: 'Traffic distributor with fan-out arrows',
    generate: (cx, cy) => {
      const groupId = `grp_lb_${Date.now()}`;
      const w = 136, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w / 2 - 15, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.purple, backgroundColor: PALETTE.purpleSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - w / 2 - 3, y: cy - 10, text: 'Load Balancer',
          fontSize: 14, fontFamily: 2, strokeColor: PALETTE.purple, groupIds: [groupId]
        }),
        createElem('arrow', { x: cx + w / 2 - 15, y: cy - 12, points: [[0, 0], [42, -22]], strokeColor: PALETTE.purple, strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + w / 2 - 15, y: cy, points: [[0, 0], [42, 0]], strokeColor: PALETTE.purple, strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + w / 2 - 15, y: cy + 12, points: [[0, 0], [42, 22]], strokeColor: PALETTE.purple, strokeWidth: 2, groupIds: [groupId] })
      ];
    }
  },
  'sys-cloud': {
    category: 'system', icon: '☁️', name: 'Cloud / Network',
    desc: 'External network or cloud boundary',
    generate: (cx, cy) => {
      const groupId = `grp_cloud_${Date.now()}`;
      return [
        createElem('ellipse', { x: cx - 72, y: cy - 22, width: 62, height: 54, strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft, fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('ellipse', { x: cx - 34, y: cy - 46, width: 78, height: 68, strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft, fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('ellipse', { x: cx + 12, y: cy - 22, width: 62, height: 54, strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft, fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 50, y: cy - 8, width: 100, height: 40, strokeColor: PALETTE.blueSoft, backgroundColor: PALETTE.blueSoft, fillStyle: 'solid', strokeWidth: 0, roughness: 0, groupIds: [groupId] }),
        createElem('text', { x: cx - 22, y: cy - 4, text: 'Cloud', fontSize: 15, fontFamily: 2, strokeColor: PALETTE.blueDark, groupIds: [groupId] })
      ];
    }
  },

  // -------------------- CS & FLOW --------------------
  'cs-user': {
    category: 'cs', icon: '👤', name: 'User / Actor',
    desc: 'Simple stick figure actor',
    generate: (cx, cy) => {
      const groupId = `grp_user_${Date.now()}`;
      const headR = 26;
      return [
        createElem('ellipse', {
          x: cx - headR / 2, y: cy - 58, width: headR, height: headR,
          strokeColor: PALETTE.ink, backgroundColor: PALETTE.cardAltBg, fillStyle: 'solid', strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('line', { x: cx, y: cy - 32, points: [[0, 0], [0, 42]], strokeColor: PALETTE.ink, strokeWidth: 2, groupIds: [groupId] }),
        createElem('line', { x: cx - 24, y: cy - 16, points: [[0, 8], [24, 0], [48, 8]], strokeColor: PALETTE.ink, strokeWidth: 2, groupIds: [groupId] }),
        createElem('line', { x: cx, y: cy + 10, points: [[0, 0], [-18, 36]], strokeColor: PALETTE.ink, strokeWidth: 2, groupIds: [groupId] }),
        createElem('line', { x: cx, y: cy + 10, points: [[0, 0], [18, 36]], strokeColor: PALETTE.ink, strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 18, y: cy + 54, text: 'User', fontSize: 13, fontFamily: 2, strokeColor: PALETTE.muted, groupIds: [groupId] })
      ];
    }
  },
  'cs-memory': {
    category: 'cs', icon: '🧱', name: 'Memory Layout',
    desc: 'Stack, Heap, Data, and Code segments',
    generate: (cx, cy) => {
      const groupId = `grp_mem_${Date.now()}`;
      const w = 156;
      const startX = cx - w / 2, startY = cy - 72;
      const rows = [
        { label: 'STACK ⬇', stroke: PALETTE.red, bg: '#fef2f2' },
        { label: 'HEAP ⬆', stroke: PALETTE.amber, bg: PALETTE.amberSoft },
        { label: 'DATA / BSS', stroke: PALETTE.blue, bg: PALETTE.blueSoft },
        { label: 'CODE (TEXT)', stroke: PALETTE.green, bg: PALETTE.greenSoft }
      ];
      const elems = [];
      rows.forEach((r, idx) => {
        const y = startY + idx * 36;
        elems.push(createElem('rectangle', {
          x: startX, y, width: w, height: 36,
          strokeColor: r.stroke, backgroundColor: r.bg, fillStyle: 'solid', roughness: 0, groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: startX + 16, y: y + 9, text: r.label,
          fontSize: 13, fontFamily: 3, strokeColor: r.stroke, groupIds: [groupId]
        }));
      });
      return elems;
    }
  },
  'cs-terminal': {
    category: 'cs', icon: '💻', name: 'Terminal / Code Box',
    desc: 'Clean code or shell snippet window',
    generate: (cx, cy) => {
      const groupId = `grp_term_${Date.now()}`;
      const w = 250, h = 128;
      const x = cx - w / 2, y = cy - h / 2;
      return [
        createElem('rectangle', {
          x, y, width: w, height: h,
          strokeColor: PALETTE.border, backgroundColor: PALETTE.codeBg,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('rectangle', {
          x, y, width: w, height: 28,
          strokeColor: PALETTE.border, backgroundColor: PALETTE.codeHeaderBg,
          fillStyle: 'solid', roughness: 0, roundness: null, strokeWidth: 1, groupIds: [groupId]
        }),
        createElem('ellipse', { x: x + 12, y: y + 10, width: 8, height: 8, strokeColor: '#ef4444', backgroundColor: '#ef4444', fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('ellipse', { x: x + 24, y: y + 10, width: 8, height: 8, strokeColor: '#f59e0b', backgroundColor: '#f59e0b', fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('ellipse', { x: x + 36, y: y + 10, width: 8, height: 8, strokeColor: '#10b981', backgroundColor: '#10b981', fillStyle: 'solid', roughness: 0, groupIds: [groupId] }),
        createElem('text', {
          x: x + 16, y: y + 44, text: '$ run command\n// output here',
          fontSize: 13, fontFamily: 3, strokeColor: PALETTE.ink, groupIds: [groupId]
        })
      ];
    }
  },
  'cs-compare': {
    category: 'cs', icon: '⚖️', name: '2-Column Comparison',
    desc: 'Side-by-side Approach A vs Approach B',
    generate: (cx, cy) => {
      const groupId = `grp_cmp_${Date.now()}`;
      const w = 145, h = 92;
      return [
        createElem('rectangle', {
          x: cx - w - 10, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.red, backgroundColor: '#fef2f2',
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w + 4, y: cy - h / 2 + 12, text: 'Approach A', fontSize: 14, fontFamily: 2, strokeColor: PALETTE.red, groupIds: [groupId] }),
        createElem('text', { x: cx - w + 4, y: cy - h / 2 + 38, text: '• Point 1\n• Point 2', fontSize: 12, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId] }),
        createElem('rectangle', {
          x: cx + 10, y: cy - h / 2, width: w, height: h,
          strokeColor: PALETTE.green, backgroundColor: PALETTE.greenSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', { x: cx + 24, y: cy - h / 2 + 12, text: 'Approach B', fontSize: 14, fontFamily: 2, strokeColor: PALETTE.green, groupIds: [groupId] }),
        createElem('text', { x: cx + 24, y: cy - h / 2 + 38, text: '• Point 1\n• Point 2', fontSize: 12, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId] })
      ];
    }
  },
  'cs-steps': {
    category: 'cs', icon: '➡️', name: '3-Step Flow',
    desc: 'Connected 3-stage pipeline',
    generate: (cx, cy) => {
      const groupId = `grp_steps_${Date.now()}`;
      const steps = ['1. Input', '2. Process', '3. Output'];
      const boxW = 98, h = 42, gap = 24;
      const startX = cx - (3 * boxW + 2 * gap) / 2;
      const elems = [];
      steps.forEach((label, i) => {
        const bx = startX + i * (boxW + gap);
        elems.push(createElem('rectangle', {
          x: bx, y: cy - h / 2, width: boxW, height: h,
          strokeColor: PALETTE.blue, backgroundColor: PALETTE.blueSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: bx + 14, y: cy - 9, text: label,
          fontSize: 13, fontFamily: 2, strokeColor: PALETTE.blueDark, groupIds: [groupId]
        }));
        if (i < 2) {
          elems.push(createElem('arrow', {
            x: bx + boxW + 2, y: cy, points: [[0, 0], [gap - 4, 0]],
            strokeColor: PALETTE.subtle, strokeWidth: 2, groupIds: [groupId]
          }));
        }
      });
      return elems;
    }
  },

  // -------------------- CALLOUTS --------------------
  'cal-insight': {
    category: 'callouts', icon: '💡', name: 'Key Insight Card',
    desc: 'Left-accented callout box for key takeaways',
    generate: (cx, cy) => {
      const groupId = `grp_ins_${Date.now()}`;
      const w = 250, h = 84;
      const x = cx - w / 2, y = cy - h / 2;
      return [
        createElem('rectangle', {
          x, y, width: w, height: h,
          strokeColor: '#93c5fd', backgroundColor: PALETTE.blueSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('rectangle', {
          x, y: y + 8, width: 5, height: h - 16,
          strokeColor: PALETTE.blue, backgroundColor: PALETTE.blue,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 0, groupIds: [groupId]
        }),
        createElem('text', { x: x + 18, y: y + 14, text: '💡 Key Insight', fontSize: 15, fontFamily: 2, strokeColor: PALETTE.blue, groupIds: [groupId] }),
        createElem('text', { x: x + 18, y: y + 40, text: 'Write your core takeaway here.', fontSize: 13, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId] })
      ];
    }
  },
  'cal-warning': {
    category: 'callouts', icon: '⚠️', name: 'Edge Case / Warning',
    desc: 'Amber alert box for gotchas and edge cases',
    generate: (cx, cy) => {
      const groupId = `grp_warn_${Date.now()}`;
      const w = 250, h = 84;
      const x = cx - w / 2, y = cy - h / 2;
      return [
        createElem('rectangle', {
          x, y, width: w, height: h,
          strokeColor: PALETTE.calloutBorder, backgroundColor: PALETTE.calloutBg,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('rectangle', {
          x, y: y + 8, width: 5, height: h - 16,
          strokeColor: PALETTE.amber, backgroundColor: PALETTE.amber,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 0, groupIds: [groupId]
        }),
        createElem('text', { x: x + 18, y: y + 14, text: '⚠️ Watch Out', fontSize: 15, fontFamily: 2, strokeColor: PALETTE.amber, groupIds: [groupId] }),
        createElem('text', { x: x + 18, y: y + 40, text: 'Empty input, single item, bounds.', fontSize: 13, fontFamily: 2, strokeColor: PALETTE.ink, groupIds: [groupId] })
      ];
    }
  },
  'cal-complexity': {
    category: 'callouts', icon: '⏱️', name: 'Complexity Badge',
    desc: 'Clean Time and Space complexity box',
    generate: (cx, cy) => {
      const groupId = `grp_comp_${Date.now()}`;
      const w = 210, h = 72;
      const x = cx - w / 2, y = cy - h / 2;
      return [
        createElem('rectangle', {
          x, y, width: w, height: h,
          strokeColor: PALETTE.green, backgroundColor: PALETTE.greenSoft,
          fillStyle: 'solid', roughness: 0, roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', { x: x + 16, y: y + 13, text: 'Time:  O(N log N)', fontSize: 14, fontFamily: 3, strokeColor: PALETTE.green, groupIds: [groupId] }),
        createElem('text', { x: x + 16, y: y + 39, text: 'Space: O(1)', fontSize: 14, fontFamily: 3, strokeColor: PALETTE.blue, groupIds: [groupId] })
      ];
    }
  },
  'cal-sticky': {
    category: 'callouts', icon: '📝', name: 'Sticky Note',
    desc: 'Quick yellow sticky note for live annotations',
    generate: (cx, cy) => {
      const groupId = `grp_sticky_${Date.now()}`;
      const w = 160, h = 130;
      const x = cx - w / 2, y = cy - h / 2;
      return [
        createElem('rectangle', {
          x, y, width: w, height: h,
          strokeColor: '#eab308', backgroundColor: '#fef08a',
          fillStyle: 'solid', roughness: 1, strokeWidth: 1.5, groupIds: [groupId]
        }),
        createElem('text', {
          x: x + 16, y: y + 18, text: 'Note:\n• Key point 1\n• Key point 2',
          fontSize: 15, fontFamily: 1, strokeColor: '#713f12', groupIds: [groupId]
        })
      ];
    }
  }
};

function switchCategory(cat) {
  state.activeStencilCategory = cat;
  document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
  const activeBtn = Array.from(document.querySelectorAll('.cat-tab')).find(b =>
    b.getAttribute('onclick')?.includes(`'${cat}'`)
  );
  if (activeBtn) activeBtn.classList.add('active');
  renderStencils(cat);
}

function onStencilSearch(query) {
  state.stencilQuery = String(query || '').trim().toLowerCase();
  renderStencils(state.activeStencilCategory);
}

function renderStencils(category = state.activeStencilCategory) {
  const container = document.getElementById('stencils-list');
  if (!container) return;
  const q = state.stencilQuery;
  const items = Object.entries(STENCILS_CATALOG).filter(([_, item]) => {
    const matchesCat = category === 'all' || item.category === category;
    const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  if (items.length === 0) {
    container.innerHTML = `<div style="padding: 1.5rem 0.5rem; text-align: center; color: var(--text-dim); font-size: 0.78rem;">No stencils match "${escapeHtml(q)}"</div>`;
    return;
  }

  container.innerHTML = items.map(([key, item]) => `
    <div class="stencil-item-card" onclick="insertStencilByKey('${key}')">
      <div class="stencil-item-info">
        <span class="stencil-item-icon">${item.icon}</span>
        <div>
          <div class="stencil-item-name">${escapeHtml(item.name)}</div>
          <div class="stencil-item-desc">${escapeHtml(item.desc)}</div>
        </div>
      </div>
      <span style="color: var(--accent); font-weight: 800; font-size: 1.1rem;">+</span>
    </div>
  `).join('');
}

function insertStencilByKey(key) {
  if (!state.excalidrawAPI) return;
  const item = STENCILS_CATALOG[key];
  if (!item) return;

  const appState = state.excalidrawAPI.getAppState();
  const cx = -appState.scrollX + appState.width / 2;
  const cy = -appState.scrollY + appState.height / 2;

  const elements = item.generate(cx, cy);
  insertElementsToCanvas(elements);
  showToast(`✨ Inserted ${item.name}`);
}

function toggleDrawer(id) {
  const el = document.getElementById(`drawer-${id}`);
  if (el) el.classList.toggle('open');
}

// ==================== 7. MARKDOWN TO SLIDES GENERATOR ====================
function openMarkdownSlidesModal() {
  const modal = document.getElementById('markdown-slides-modal');
  if (!modal) return;
  modal.style.display = 'flex';

  const layoutSelect = document.getElementById('md-layout-mode');
  if (layoutSelect) {
    layoutSelect.value = state.activeFraming === 'shorts' ? 'shorts' : 'wide';
  }

  updateMarkdownSlidesPreview();
  setTimeout(() => {
    const ta = document.getElementById('md-slides-input');
    if (ta) ta.focus();
  }, 50);
}

function closeMarkdownSlidesModal() {
  const modal = document.getElementById('markdown-slides-modal');
  if (modal) modal.style.display = 'none';
}

function loadSampleMarkdownSlides() {
  const sample = `# Binary Search — First Principles
How halving the search space achieves O(log N) lookup

## Why Linear Search is Too Slow
- Scanning every element takes O(N) time
- For 1 billion items, linear scan takes ~1 billion steps
- If the array is sorted, we can discard half on each step

> Core Insight: Every comparison cuts the remaining search space in half!

## The Binary Search Algorithm
1. Initialize L = 0 and R = N - 1
2. Compute mid = L + Math.floor((R - L) / 2)
3. Return mid if nums[mid] === target, else move L or R

\`\`\`js
function binarySearch(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l <= r) {
    const mid = l + ((r - l) >> 1);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}
\`\`\`

## Complexity & Edge Cases
- Time Complexity: O(log N)
- Space Complexity: O(1) iterative
- Watch out for empty arrays and integer overflow`;

  const ta = document.getElementById('md-slides-input');
  if (ta) {
    ta.value = sample;
    updateMarkdownSlidesPreview();
  }
}

function clearMarkdownSlidesInput() {
  const ta = document.getElementById('md-slides-input');
  if (ta) {
    ta.value = '';
    updateMarkdownSlidesPreview();
  }
}

function stripInlineMarkdown(text) {
  return String(text || '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .trim();
}

let _measureCtx = null;
function getMeasureCtx() {
  if (_measureCtx) return _measureCtx;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    _measureCtx = canvas.getContext('2d');
  }
  return _measureCtx;
}

function measureTextWidthPx(str, fontSize, fontFamily = 2) {
  const ctx = getMeasureCtx();
  if (ctx) {
    const family = fontFamily === 3
      ? '"Cascadia Code", "Fira Code", Consolas, monospace'
      : (fontFamily === 2 ? 'Helvetica, Arial, sans-serif' : 'Virgil, sans-serif');
    ctx.font = `${fontSize}px ${family}`;
    return ctx.measureText(String(str || '')).width;
  }
  const factor = fontFamily === 3 ? 0.62 : (fontFamily === 2 ? 0.56 : 0.6);
  return String(str || '').length * fontSize * factor;
}

function wrapTextToPixelWidth(text, maxWidthPx, fontSize, fontFamily = 2, safetyFactor = 0.94) {
  const paragraphs = String(text || '').split('\n');
  const out = [];
  const safeMaxW = Math.max(60, maxWidthPx * safetyFactor);

  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/(\s+)/);
    let line = '';
    for (const token of words) {
      if (!line && /^\s+$/.test(token)) continue;
      const candidate = line + token;
      if (!line || measureTextWidthPx(candidate, fontSize, fontFamily) <= safeMaxW) {
        line = candidate;
      } else {
        out.push(line.trimEnd());
        line = token.trimStart();
      }
      // Split single oversized token if it exceeds line width on its own
      while (line && measureTextWidthPx(line, fontSize, fontFamily) > safeMaxW && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && measureTextWidthPx(line.slice(0, cut), fontSize, fontFamily) > safeMaxW) {
          cut--;
        }
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    if (line.trimEnd()) out.push(line.trimEnd());
  }
  return out.length > 0 ? out : [''];
}

function wrapTextLines(text, maxChars) {
  const paragraphs = String(text || '').split('\n');
  const out = [];
  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!line) {
        line = word;
      } else if (line.length + 1 + word.length <= maxChars) {
        line += ' ' + word;
      } else {
        out.push(line);
        line = word;
      }
      while (line.length > maxChars) {
        out.push(line.slice(0, maxChars));
        line = line.slice(maxChars);
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function parseFrontmatterClient(rawMarkdown) {
  const normalized = String(rawMarkdown || '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
  if (!match) return { data: {}, content: normalized };

  const fmText = match[1];
  const data = {};
  for (const line of fmText.split('\n')) {
    const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
    if (!kv) continue;
    const key = kv[1].trim();
    let val = kv[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else if (val.startsWith('[') && val.endsWith(']')) {
      val = val.slice(1, -1).split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
    data[key] = val;
  }
  return { data, content: normalized.slice(match[0].length) };
}

function splitMarkdownSectionsClient(markdown, splitMode = 'auto') {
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

  let hasHr = false;
  if (splitMode === 'auto') {
    let f = false;
    let fc = '';
    for (const l of lines) {
      const t = l.trim();
      if (!f && (t.startsWith('```') || t.startsWith('~~~'))) { f = true; fc = t.slice(0, 3); continue; }
      if (f && t.startsWith(fc)) { f = false; fc = ''; continue; }
      if (!f && /^---+$/.test(t)) { hasHr = true; break; }
    }
  }
  const useHr = splitMode === 'hr' || (splitMode === 'auto' && hasHr);

  for (const line of lines) {
    const trimmed = line.trim();
    const toggled = checkFence(line);
    if (!inFence && !toggled) {
      if (useHr && /^---+$/.test(trimmed)) {
        const joined = current.join('\n').trim();
        if (joined) sections.push(joined);
        current = [];
        continue;
      }
      if (!useHr && /^#{1,2}\s+/.test(trimmed) && current.some(l => l.trim().length > 0)) {
        const joined = current.join('\n').trim();
        if (joined) sections.push(joined);
        current = [line];
        continue;
      }
    }
    current.push(line);
  }
  const tail = current.join('\n').trim();
  if (tail) sections.push(tail);
  return sections;
}

function isMarkdownTableSeparator(line) {
  const t = String(line || '').trim();
  if (!t.includes('-')) return false;
  return /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/.test(t);
}

function parseMarkdownTableRow(line) {
  let t = String(line || '').trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|')) t = t.slice(0, -1);
  return t.split('|').map(cell => stripInlineMarkdown(cell.trim()));
}

function parseSectionBlocksClient(sectionBody) {
  const lines = sectionBody.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const prevI = i;
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i++; continue; }

    // Fenced code block
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      const fence = trimmed.slice(0, 3);
      const lang = trimmed.slice(3).trim() || 'code';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Markdown Table (header | row + separator |---| + body rows)
    if (trimmed.includes('|') && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1])) {
      const headers = parseMarkdownTableRow(lines[i]);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length) {
        const rt = lines[i].trim();
        if (!rt || !rt.includes('|') || rt.startsWith('```') || rt.startsWith('~~~') || rt.startsWith('>') || /^#{1,6}(?:\s|$)/.test(rt)) {
          break;
        }
        const rawCells = parseMarkdownTableRow(lines[i]);
        const normalized = headers.map((_, idx) => rawCells[idx] ?? '');
        rows.push(normalized);
        i++;
      }
      if (headers.length > 0) {
        blocks.push({ type: 'table', headers, rows });
      }
      continue;
    }

    // Headings # .. ###### inside a section (e.g. when splitting by ---)
    const subMatch = trimmed.match(/^#{1,6}(?:\s+(.*))?$/);
    if (subMatch) {
      const headingText = stripInlineMarkdown(subMatch[1] || '');
      if (headingText) {
        blocks.push({ type: 'subheading', text: headingText });
      }
      i++;
      continue;
    }

    // Callout / blockquote >
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(stripInlineMarkdown(lines[i].trim().replace(/^>\s?/, '')));
        i++;
      }
      const quoteText = quoteLines.filter(Boolean).join(' ');
      if (quoteText) blocks.push({ type: 'callout', text: quoteText });
      continue;
    }

    // Bullet or numbered list
    if (/^(?:[*-]|\d+\.)\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        const bulletMatch = t.match(/^([*-])\s+(.+)$/);
        const numMatch = t.match(/^(\d+\.)\s+(.+)$/);
        if (bulletMatch) {
          items.push({ marker: '•', text: stripInlineMarkdown(bulletMatch[2]) });
          i++;
        } else if (numMatch) {
          items.push({ marker: numMatch[1], text: stripInlineMarkdown(numMatch[2]) });
          i++;
        } else {
          break;
        }
      }
      if (items.length > 0) blocks.push({ type: 'list', items });
      continue;
    }

    // Ignore MDX import/export lines when pasting MDX articles
    if (/^(import|export)\s+/.test(trimmed)) {
      i++;
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (i < lines.length) {
      const t = lines[i].trim();
      if (
        !t ||
        t.startsWith('```') ||
        t.startsWith('~~~') ||
        t.startsWith('>') ||
        /^#{1,6}(?:\s|$)/.test(t) ||
        /^(?:[*-]|\d+\.)\s+/.test(t) ||
        (t.includes('|') && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(stripInlineMarkdown(t));
      i++;
    }
    const paraText = paraLines.filter(Boolean).join(' ');
    if (paraText) blocks.push({ type: 'paragraph', text: paraText });

    // Safety guard so parser can never stall on an unexpected line
    if (i === prevI) i++;
  }

  return blocks;
}

function getSlideLayoutConfig(layoutMode = 'wide') {
  const isShorts = layoutMode === 'shorts';
  if (isShorts) {
    return {
      isShorts: true,
      slideW: 480,
      slideH: 850,
      padX: 34,
      headerTop: 42,
      bodyTopOffset: 24,
      bodyBottom: 786,
      cols: 1,
      gapX: 0,
      gapY: 64,
      titleFontSize: 27,
      headerFontSize: 21,
      subheadFontSize: 16,
      bodyFontSize: 15,
      codeFontSize: 12,
      lineHeight: 1.42,
      lineH: 23,
      codeLineH: 18,
      paraGap: 16,
      bulletGap: 10,
      listGap: 14,
      calloutPadX: 16,
      calloutPadY: 14,
      calloutGap: 18,
      codeHeaderH: 28,
      codePadX: 16,
      codePadY: 14,
      codeGap: 18
    };
  }
  return {
    isShorts: false,
    slideW: 1120,
    slideH: 640,
    padX: 64,
    headerTop: 44,
    bodyTopOffset: 26,
    bodyBottom: 576,
    cols: 1,
    gapX: 0,
    gapY: 72,
    titleFontSize: 38,
    headerFontSize: 26,
    subheadFontSize: 19,
    bodyFontSize: 17,
    codeFontSize: 14,
    lineHeight: 1.42,
    lineH: 26,
    codeLineH: 21,
    paraGap: 18,
    bulletGap: 12,
    listGap: 16,
    calloutPadX: 20,
    calloutPadY: 15,
    calloutGap: 20,
    codeHeaderH: 30,
    codePadX: 20,
    codePadY: 16,
    codeGap: 20
  };
}

function computeTableLayout(headers, rows, contentW, cfg) {
  const colCount = Math.max(1, headers.length);
  const tableFontSize = cfg.isShorts ? 12 : 14;
  const tableLineH = Math.ceil(tableFontSize * 1.4);
  const cellPadX = cfg.isShorts ? 8 : 12;
  const cellPadY = cfg.isShorts ? 7 : 9;
  const minColW = Math.min(90, Math.floor(contentW / colCount));

  // Measure desired width per column
  const desired = headers.map((h, cIdx) => {
    let maxW = measureTextWidthPx(h, tableFontSize, 2);
    for (const r of rows) {
      const cellW = measureTextWidthPx(r[cIdx] || '', tableFontSize, 2);
      if (cellW > maxW) maxW = cellW;
    }
    return Math.min(contentW * 0.55, Math.max(minColW, Math.ceil(maxW + cellPadX * 2 + 10)));
  });

  const sumDesired = desired.reduce((a, b) => a + b, 0) || contentW;
  const colWidths = desired.map((w, idx) => {
    if (idx === desired.length - 1) return 0; // set remainder below
    return Math.max(minColW, Math.round((w / sumDesired) * contentW));
  });
  const usedW = colWidths.slice(0, -1).reduce((a, b) => a + b, 0);
  colWidths[colWidths.length - 1] = Math.max(minColW, contentW - usedW);

  const measureRowHeight = (cells) => {
    let maxLines = 1;
    cells.forEach((cell, cIdx) => {
      const innerW = Math.max(40, colWidths[cIdx] - cellPadX * 2);
      const lines = wrapTextToPixelWidth(cell || '', innerW, tableFontSize, 2, 0.90);
      if (lines.length > maxLines) maxLines = lines.length;
    });
    return maxLines * tableLineH + cellPadY * 2;
  };

  const headerH = measureRowHeight(headers);
  const rowHeights = rows.map(r => measureRowHeight(r));

  return { colWidths, headerH, rowHeights, tableFontSize, tableLineH, cellPadX, cellPadY };
}

function getSlideMaxBodyHeight(title, cfg, contentW) {
  const headingLines = wrapTextToPixelWidth(title || '', contentW, cfg.headerFontSize, 2, 0.90);
  const headingH = headingLines.length * Math.ceil(cfg.headerFontSize * 1.28);
  const dividerY = cfg.headerTop + headingH + 14;
  const bodyTop = dividerY + cfg.bodyTopOffset;
  return Math.max(180, cfg.bodyBottom - bodyTop);
}

function estimateBlocksHeightForWidth(blocks, width, cfg) {
  const bodyLinePx = Math.ceil(cfg.bodyFontSize * 1.28) + 2;
  const codeLinePx = Math.ceil(cfg.codeFontSize * 1.28) + 1;
  let totalH = 0;

  for (const block of blocks) {
    if (block.type === 'subheading') {
      const lines = wrapTextToPixelWidth(block.text, width - 14, cfg.subheadFontSize, 2, 0.88);
      totalH += lines.length * Math.ceil(cfg.subheadFontSize * 1.28) + 18;
    } else if (block.type === 'paragraph') {
      const lines = wrapTextToPixelWidth(block.text, width, cfg.bodyFontSize, 2, 0.88);
      totalH += lines.length * bodyLinePx + cfg.paraGap;
    } else if (block.type === 'callout') {
      const lines = wrapTextToPixelWidth(block.text, width - cfg.calloutPadX * 2, cfg.bodyFontSize, 2, 0.88);
      totalH += lines.length * bodyLinePx + cfg.calloutPadY * 2 + cfg.calloutGap;
    } else if (block.type === 'list') {
      for (const item of block.items) {
        const lines = wrapTextToPixelWidth(item.text, width - 30, cfg.bodyFontSize, 2, 0.88);
        totalH += Math.max(24, lines.length * bodyLinePx) + cfg.bulletGap;
      }
      totalH += cfg.listGap;
    } else if (block.type === 'code') {
      const codeLines = (block.lines || block.code.split('\n'));
      const gutterW = cfg.isShorts ? 28 : 36;
      const codeInnerW = Math.max(120, width - gutterW - cfg.codePadX * 2);
      const visualRows = codeLines.reduce((acc, l) =>
        acc + Math.max(1, wrapTextToPixelWidth(l || ' ', codeInnerW, cfg.codeFontSize, 3, 0.88).length), 0);
      totalH += cfg.codeHeaderH + Math.max(52, visualRows * codeLinePx + cfg.codePadY * 2) + cfg.codeGap;
    } else if (block.type === 'table') {
      const tbl = computeTableLayout(block.headers, block.rows, width, cfg);
      totalH += tbl.headerH + tbl.rowHeights.reduce((a, b) => a + b, 0) + cfg.paraGap;
    }
  }
  return totalH;
}

function paginateSlidesForLayout(rawSlides, layoutMode = 'wide') {
  const cfg = getSlideLayoutConfig(layoutMode);
  const contentW = cfg.slideW - cfg.padX * 2;
  const bodyLinePx = Math.ceil(cfg.bodyFontSize * 1.28) + 2;
  const codeLinePx = Math.ceil(cfg.codeFontSize * 1.28) + 1;

  const finalSlides = [];

  for (const slide of rawSlides) {
    if (slide.type === 'title') {
      finalSlides.push(slide);
      continue;
    }

    const blocks = slide.blocks || [];
    if (blocks.length === 0) {
      finalSlides.push(slide);
      continue;
    }

    const maxBodyHFull = getSlideMaxBodyHeight(slide.title, cfg, contentW);

    // On 16:9 widescreen slides with explanatory text + 1 code block (and no table),
    // automatically pair them in a clean 2-column split layout when both columns fit.
    if (!cfg.isShorts) {
      const codeBlocks = blocks.filter(b => b.type === 'code');
      const hasTable = blocks.some(b => b.type === 'table');
      const nonCodeBlocks = blocks.filter(b => b.type !== 'code');

      if (codeBlocks.length === 1 && nonCodeBlocks.length > 0 && !hasTable) {
        const leftW = Math.round(contentW * 0.43);
        const colGap = 28;
        const rightW = contentW - leftW - colGap;
        const leftH = estimateBlocksHeightForWidth(nonCodeBlocks, leftW, cfg);
        const rightH = estimateBlocksHeightForWidth(codeBlocks, rightW, cfg);

        if (leftH <= maxBodyHFull + 12 && rightH <= maxBodyHFull + 12) {
          finalSlides.push({
            type: 'content',
            layout: 'split-code',
            title: slide.title,
            leftBlocks: nonCodeBlocks,
            rightCodeBlock: {
              ...codeBlocks[0],
              lines: codeBlocks[0].code.split('\n')
            }
          });
          continue;
        }
      }
    }

    let curBlocks = [];
    let curY = 0;
    let pageNum = 1;
    const getCurTitle = () => (pageNum === 1 ? slide.title : `${slide.title} (${pageNum})`);
    let maxBodyH = getSlideMaxBodyHeight(getCurTitle(), cfg, contentW);

    const flushPage = () => {
      if (curBlocks.length === 0) return;
      finalSlides.push({
        type: 'content',
        layout: 'stack',
        title: getCurTitle(),
        blocks: curBlocks
      });
      curBlocks = [];
      curY = 0;
      pageNum++;
      maxBodyH = getSlideMaxBodyHeight(getCurTitle(), cfg, contentW);
    };

    for (const block of blocks) {
      if (block.type === 'subheading') {
        const lines = wrapTextToPixelWidth(block.text, contentW - 14, cfg.subheadFontSize, 2, 0.90);
        const h = lines.length * Math.ceil(cfg.subheadFontSize * 1.28) + 18;
        if (curY + h > maxBodyH && curBlocks.length > 0) flushPage();
        curBlocks.push(block);
        curY += h;
      } else if (block.type === 'paragraph') {
        const wrapped = wrapTextToPixelWidth(block.text, contentW, cfg.bodyFontSize, 2, 0.90);
        const h = wrapped.length * bodyLinePx + cfg.paraGap;
        if (curY + h > maxBodyH && curBlocks.length > 0) flushPage();
        curBlocks.push({ ...block, wrapped });
        curY += h;
      } else if (block.type === 'callout') {
        const wrapped = wrapTextToPixelWidth(block.text, contentW - cfg.calloutPadX * 2, cfg.bodyFontSize, 2, 0.90);
        const h = wrapped.length * bodyLinePx + cfg.calloutPadY * 2 + cfg.calloutGap;
        if (curY + h > maxBodyH && curBlocks.length > 0) flushPage();
        curBlocks.push({ ...block, wrapped });
        curY += h;
      } else if (block.type === 'list') {
        let chunkItems = [];
        for (const item of block.items) {
          const wrapped = wrapTextToPixelWidth(item.text, contentW - 32, cfg.bodyFontSize, 2, 0.90);
          const itemH = Math.max(24, wrapped.length * bodyLinePx) + cfg.bulletGap;
          if (curY + itemH > maxBodyH && (curBlocks.length > 0 || chunkItems.length > 0)) {
            if (chunkItems.length > 0) {
              curBlocks.push({ type: 'list', items: chunkItems });
              chunkItems = [];
            }
            flushPage();
          }
          chunkItems.push({ ...item, wrapped });
          curY += itemH;
        }
        if (chunkItems.length > 0) {
          curBlocks.push({ type: 'list', items: chunkItems });
          curY += cfg.listGap;
        }
      } else if (block.type === 'table') {
        const tbl = computeTableLayout(block.headers, block.rows, contentW, cfg);
        const tableGap = cfg.paraGap;
        let rowIdx = 0;
        if (block.rows.length === 0) {
          const h = tbl.headerH + tableGap;
          if (curY + h > maxBodyH && curBlocks.length > 0) flushPage();
          curBlocks.push({ type: 'table', headers: block.headers, rows: [], layout: tbl });
          curY += h;
        } else {
          while (rowIdx < block.rows.length) {
            if (curY + tbl.headerH + tbl.rowHeights[rowIdx] + tableGap > maxBodyH && curBlocks.length > 0) {
              flushPage();
            }
            let usedH = tbl.headerH;
            const pageRows = [];
            const pageRowHeights = [];
            while (rowIdx < block.rows.length) {
              const rh = tbl.rowHeights[rowIdx];
              if (pageRows.length > 0 && curY + usedH + rh + tableGap > maxBodyH) break;
              pageRows.push(block.rows[rowIdx]);
              pageRowHeights.push(rh);
              usedH += rh;
              rowIdx++;
            }
            curBlocks.push({
              type: 'table',
              headers: block.headers,
              rows: pageRows,
              layout: { ...tbl, rowHeights: pageRowHeights }
            });
            curY += usedH + tableGap;
            if (rowIdx < block.rows.length) flushPage();
          }
        }
      } else if (block.type === 'code') {
        const rawCodeLines = block.code.split('\n');
        const gutterW = cfg.isShorts ? 28 : 36;
        const codeInnerW = Math.max(120, contentW - gutterW - cfg.codePadX * 2);
        const lineVisualRows = rawCodeLines.map(l =>
          Math.max(1, wrapTextToPixelWidth(l || ' ', codeInnerW, cfg.codeFontSize, 3, 0.90).length)
        );
        const chromeH = cfg.codeHeaderH + cfg.codePadY * 2 + cfg.codeGap;
        const maxVisualRows = Math.max(4, Math.floor((maxBodyH - chromeH) / codeLinePx));

        let start = 0;
        while (start < rawCodeLines.length) {
          if (curBlocks.length > 0 && curY + lineVisualRows[start] * codeLinePx + chromeH > maxBodyH) {
            flushPage();
          }
          let rowsUsed = 0;
          let end = start;
          const availRows = Math.max(4, Math.floor((maxBodyH - curY - chromeH) / codeLinePx));
          const capRows = curBlocks.length === 0 ? maxVisualRows : Math.min(maxVisualRows, availRows);
          while (end < rawCodeLines.length && (end === start || rowsUsed + lineVisualRows[end] <= capRows)) {
            rowsUsed += lineVisualRows[end];
            end++;
          }
          const slice = rawCodeLines.slice(start, end);
          const h = rowsUsed * codeLinePx + chromeH;
          curBlocks.push({
            type: 'code',
            lang: start === 0 ? block.lang : `${block.lang} (cont.)`,
            lines: slice,
            startLineNum: start + 1,
            visualRows: rowsUsed
          });
          curY += h;
          start = end;
          if (start < rawCodeLines.length) flushPage();
        }
      }
    }
    flushPage();
  }

  return finalSlides;
}

function parseMarkdownToSlidesClient(rawMarkdown, splitMode = 'auto', layoutMode = 'wide') {
  const trimmed = String(rawMarkdown || '').trim();
  if (!trimmed) return [];

  const { data, content } = parseFrontmatterClient(trimmed);
  const sections = splitMarkdownSectionsClient(content, splitMode);
  const rawSlides = [];

  const hasFrontmatterTitle = Boolean(data.title);
  const firstLine = sections[0]?.split('\n')[0]?.trim() || '';
  const firstIsH1 = /^#\s+(.+)$/.test(firstLine);

  if (hasFrontmatterTitle) {
    rawSlides.push({
      type: 'title',
      title: stripInlineMarkdown(data.title),
      subtitle: stripInlineMarkdown(data.description || data.subtitle || ''),
      meta: [
        data.category || (Array.isArray(data.categories) ? data.categories[0] : '') || data.series || '',
        data.difficulty ? `Level: ${data.difficulty}` : ''
      ].filter(Boolean)
    });
  } else if (firstIsH1 && sections.length > 1) {
    const firstSectionLines = sections.shift().split('\n');
    const title = stripInlineMarkdown(firstSectionLines[0].replace(/^#\s+/, ''));
    const restText = stripInlineMarkdown(firstSectionLines.slice(1).join(' ').trim());
    rawSlides.push({
      type: 'title',
      title,
      subtitle: restText,
      meta: []
    });
  }

  for (const sec of sections) {
    const lines = sec.split('\n');
    const firstNonEmptyIdx = lines.findIndex(l => l.trim().length > 0);
    let title = `Slide ${rawSlides.length + 1}`;
    let body = sec;

    let isH1 = false;
    if (firstNonEmptyIdx !== -1) {
      const lineTrimmed = lines[firstNonEmptyIdx].trim();
      const hMatch = lineTrimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        isH1 = hMatch[1] === '#';
        title = stripInlineMarkdown(hMatch[2]);
        body = lines.slice(firstNonEmptyIdx + 1).join('\n');
      }
    }

    const blocks = parseSectionBlocksClient(body);
    if (rawSlides.length === 0 && !hasFrontmatterTitle && isH1 && blocks.every(b => b.type === 'paragraph')) {
      const sub = blocks.map(b => b.text).join(' ');
      if (sub.length <= 220) {
        rawSlides.push({ type: 'title', title, subtitle: sub, meta: [] });
        continue;
      }
    }

    rawSlides.push({ type: 'content', title, blocks });
  }

  return paginateSlidesForLayout(rawSlides, layoutMode);
}

function updateMarkdownSlidesPreview() {
  const input = document.getElementById('md-slides-input')?.value || '';
  const layoutMode = document.getElementById('md-layout-mode')?.value || 'wide';
  const countLabel = document.getElementById('md-slides-count-label');
  if (!countLabel) return;

  const slides = parseMarkdownToSlidesClient(input, 'auto', layoutMode);
  countLabel.textContent = `${slides.length} slide${slides.length === 1 ? '' : 's'}`;
}

function createWrappedTextBox({
  x,
  y,
  text,
  width,
  fontSize,
  fontFamily = 2,
  strokeColor = PALETTE.ink,
  backgroundColor = 'transparent',
  borderColor = 'transparent',
  strokeWidth = 1,
  minHeight = 10,
  textAlign = 'left',
  verticalAlign = 'top',
  roundness = null,
  groupIds = []
}) {
  const rawText = String(text || '');
  if (typeof window !== 'undefined' && window.ExcalidrawLib?.convertToExcalidrawElements) {
    const converted = window.ExcalidrawLib.convertToExcalidrawElements([{
      type: 'rectangle',
      x,
      y,
      width,
      height: minHeight,
      strokeColor: borderColor,
      backgroundColor,
      fillStyle: 'solid',
      strokeWidth,
      roughness: 0,
      roundness,
      label: {
        text: rawText,
        fontSize,
        fontFamily,
        textAlign,
        verticalAlign,
        strokeColor
      }
    }], { regenerateIds: true });

    if (Array.isArray(converted) && converted.length >= 2) {
      const rect = converted[0];
      const textEl = converted[1];
      if (rect.height < minHeight) rect.height = minHeight;
      if (groupIds.length > 0) {
        rect.groupIds = [...groupIds];
        textEl.groupIds = [...groupIds];
      }
      return { elements: converted, height: rect.height };
    }
  }

  // Fallback for non-Excalidraw environments (e.g. Node verification)
  const innerW = Math.max(40, width - 10);
  const wrappedLines = wrapTextToPixelWidth(rawText, innerW, fontSize, fontFamily);
  const linePx = Math.ceil(fontSize * 1.25);
  const actualHeight = Math.max(minHeight, wrappedLines.length * linePx + 10);

  const rect = createElem('rectangle', {
    x,
    y,
    width,
    height: actualHeight,
    strokeColor: borderColor,
    backgroundColor,
    fillStyle: 'solid',
    strokeWidth,
    roughness: 0,
    roundness,
    groupIds: [...groupIds]
  });
  const boundText = createElem('text', {
    x: x + 5,
    y: y + 5,
    text: wrappedLines.join('\n'),
    originalText: rawText,
    width: innerW,
    height: Math.max(linePx, wrappedLines.length * linePx),
    autoResize: true,
    fontSize,
    fontFamily,
    lineHeight: 1.25,
    textAlign,
    verticalAlign,
    containerId: rect.id,
    strokeColor,
    groupIds: [...groupIds]
  });
  rect.boundElements = [{ id: boundText.id, type: 'text' }];
  return { elements: [rect, boundText], height: actualHeight };
}

function getCodeWindowMeta(lang) {
  const raw = String(lang || 'code').toLowerCase().replace(/\s*\(cont\.\)$/, '').trim();
  const isCont = /\(cont\.\)$/i.test(String(lang || ''));
  const map = {
    js: { label: 'JS', file: 'solution.js', color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
    javascript: { label: 'JS', file: 'solution.js', color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
    ts: { label: 'TS', file: 'solution.ts', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
    typescript: { label: 'TS', file: 'solution.ts', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
    py: { label: 'PYTHON', file: 'solution.py', color: '#047857', bg: '#d1fae5', border: '#6ee7b7' },
    python: { label: 'PYTHON', file: 'solution.py', color: '#047857', bg: '#d1fae5', border: '#6ee7b7' },
    cpp: { label: 'C++', file: 'solution.cpp', color: '#6d28d9', bg: '#ede9fe', border: '#c4b5fd' },
    c: { label: 'C', file: 'main.c', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
    java: { label: 'JAVA', file: 'Solution.java', color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' },
    go: { label: 'GO', file: 'main.go', color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc' },
    rust: { label: 'RUST', file: 'main.rs', color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
    sql: { label: 'SQL', file: 'query.sql', color: '#0e7490', bg: '#cffafe', border: '#67e8f9' },
    bash: { label: 'BASH', file: 'terminal.sh', color: '#334155', bg: '#e2e8f0', border: '#cbd5e1' },
    sh: { label: 'SHELL', file: 'terminal.sh', color: '#334155', bg: '#e2e8f0', border: '#cbd5e1' },
    json: { label: 'JSON', file: 'config.json', color: '#047857', bg: '#d1fae5', border: '#6ee7b7' }
  };
  const info = map[raw] || {
    label: (raw || 'CODE').toUpperCase(),
    file: raw && raw !== 'plaintext' ? `snippet.${raw}` : 'snippet.txt',
    color: PALETTE.blue,
    bg: PALETTE.blueSoft,
    border: '#93c5fd'
  };
  return {
    label: isCont ? `${info.label} (CONT.)` : info.label,
    file: isCont ? `${info.file} (cont.)` : info.file,
    color: info.color,
    bg: info.bg,
    border: info.border
  };
}

function getCalloutTheme(text) {
  const lower = String(text || '').toLowerCase();
  if (/tip:|pro tip|best practice|optimal|✅/.test(lower)) {
    return { bg: PALETTE.greenSoft, border: '#6ee7b7', stripe: PALETTE.green };
  }
  if (/note:|insight:|key |remember:|💡/.test(lower)) {
    return { bg: PALETTE.blueSoft, border: '#93c5fd', stripe: PALETTE.blue };
  }
  return { bg: PALETTE.calloutBg, border: PALETTE.calloutBorder, stripe: PALETTE.amber };
}

function computeVisualLineNumbers(rawLines, visualLines, startLineNum = 1) {
  if (visualLines.length === rawLines.length) {
    return visualLines.map((_, idx) => String(startLineNum + idx));
  }
  const labels = [];
  let rawIdx = 0;
  let remaining = rawLines[0] ?? '';
  let isLineStart = true;

  for (const vis of visualLines) {
    if (rawIdx >= rawLines.length) {
      labels.push('');
      continue;
    }
    labels.push(isLineStart ? String(startLineNum + rawIdx) : '');
    const visClean = vis.trim();
    if (remaining.trim().length === 0 || !visClean) {
      rawIdx++;
      remaining = rawLines[rawIdx] ?? '';
      isLineStart = true;
    } else {
      const idxInRem = remaining.indexOf(visClean);
      if (idxInRem !== -1) {
        remaining = remaining.slice(idxInRem + visClean.length);
      } else {
        remaining = remaining.slice(vis.length);
      }
      if (remaining.trim().length === 0) {
        rawIdx++;
        remaining = rawLines[rawIdx] ?? '';
        isLineStart = true;
      } else {
        isLineStart = false;
      }
    }
  }
  return labels;
}

function renderPrettyCodeBlock({ x, y, width, block, cfg, blockGroupId }) {
  const elems = [];
  const codeLines = block.lines || block.code.split('\n');
  const rawCode = codeLines.join('\n');
  const startLineNum = block.startLineNum || 1;
  const meta = getCodeWindowMeta(block.lang);
  const gutterW = cfg.isShorts ? 28 : 36;
  const headerH = cfg.codeHeaderH + 4;

  const codeTextRes = createWrappedTextBox({
    x: x + gutterW + cfg.codePadX - 5,
    y: y + headerH + cfg.codePadY - 5,
    text: rawCode,
    width: Math.max(120, width - gutterW - cfg.codePadX * 2 + 10),
    fontSize: cfg.codeFontSize,
    fontFamily: 3,
    strokeColor: PALETTE.ink,
    groupIds: [blockGroupId]
  });

  const codeBodyH = Math.max(60, codeTextRes.height + Math.max(14, (cfg.codePadY - 5) * 2));
  const totalH = headerH + codeBodyH;

  // Soft code window drop shadow
  elems.push(createElem('rectangle', {
    x: x + 4,
    y: y + 4,
    width,
    height: totalH,
    strokeColor: PALETTE.shadowBg,
    backgroundColor: PALETTE.shadowBg,
    fillStyle: 'solid',
    strokeWidth: 0,
    roughness: 0,
    opacity: 50,
    roundness: { type: 3 },
    groupIds: [blockGroupId]
  }));

  // Outer code window body
  elems.push(createElem('rectangle', {
    x,
    y,
    width,
    height: totalH,
    strokeColor: PALETTE.codeBorder,
    backgroundColor: PALETTE.codeBg,
    fillStyle: 'solid',
    strokeWidth: 1.5,
    roughness: 0,
    roundness: { type: 3 },
    groupIds: [blockGroupId]
  }));

  // Line-number gutter column
  elems.push(createElem('rectangle', {
    x,
    y: y + headerH,
    width: gutterW,
    height: codeBodyH,
    strokeColor: PALETTE.divider,
    backgroundColor: '#f1f5f9',
    fillStyle: 'solid',
    strokeWidth: 1,
    roughness: 0,
    roundness: null,
    groupIds: [blockGroupId]
  }));

  // Code header bar
  elems.push(createElem('rectangle', {
    x,
    y,
    width,
    height: headerH,
    strokeColor: PALETTE.codeBorder,
    backgroundColor: '#eef2f7',
    fillStyle: 'solid',
    strokeWidth: 1,
    roughness: 0,
    roundness: null,
    groupIds: [blockGroupId]
  }));

  // 3 macOS window dots
  const dotY = y + Math.round((headerH - 9) / 2);
  ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((dotColor, dIdx) => {
    elems.push(createElem('ellipse', {
      x: x + 14 + dIdx * 15,
      y: dotY,
      width: 9,
      height: 9,
      strokeColor: dotColor,
      backgroundColor: dotColor,
      fillStyle: 'solid',
      roughness: 0,
      strokeWidth: 0,
      groupIds: [blockGroupId]
    }));
  });

  // Filename label next to window dots
  elems.push(createElem('text', {
    x: x + 66,
    y: y + Math.round((headerH - 14) / 2),
    text: meta.file,
    fontSize: 11,
    fontFamily: 3,
    strokeColor: PALETTE.muted,
    groupIds: [blockGroupId]
  }));

  // Language pill badge on right of header
  const pillW = Math.ceil(measureTextWidthPx(meta.label, 10, 3)) + 16;
  const pillX = x + width - pillW - 10;
  const pillY = y + Math.round((headerH - 20) / 2);
  elems.push(createElem('rectangle', {
    x: pillX,
    y: pillY,
    width: pillW,
    height: 20,
    strokeColor: meta.border,
    backgroundColor: meta.bg,
    fillStyle: 'solid',
    strokeWidth: 1,
    roughness: 0,
    roundness: { type: 3 },
    groupIds: [blockGroupId]
  }));
  elems.push(createElem('text', {
    x: pillX + 8,
    y: pillY + 4,
    text: meta.label,
    fontSize: 10,
    fontFamily: 3,
    strokeColor: meta.color,
    groupIds: [blockGroupId]
  }));

  // Line numbers aligned to Excalidraw's actual wrapped lines
  const textEl = codeTextRes.elements[1];
  const visualLines = (textEl?.text || rawCode).split('\n');
  const lineLabels = computeVisualLineNumbers(codeLines, visualLines, startLineNum);
  const gutterFontSize = Math.max(10, cfg.codeFontSize - 2);
  const actualLineH = Math.max(14, (codeTextRes.height - 10) / Math.max(1, visualLines.length));
  const gutterTop = y + headerH + cfg.codePadY;

  const gutterText = lineLabels.join('\n');
  if (gutterText.trim()) {
    elems.push(createElem('text', {
      x: x + 6,
      y: gutterTop + Math.max(0, Math.round((actualLineH - gutterFontSize * 1.25) / 2)),
      text: gutterText,
      width: gutterW - 12,
      fontSize: cfg.codeFontSize,
      fontFamily: 3,
      lineHeight: 1.25,
      textAlign: 'right',
      strokeColor: '#94a3b8',
      groupIds: [blockGroupId]
    }));
  }

  elems.push(...codeTextRes.elements);
  return { elements: elems, height: totalH };
}

function renderSlideBlocks({ blocks, startX, startY, width, cfg, stamp, slideIdx, colTag = 'm' }) {
  const elems = [];
  let curY = startY;

  for (let bIdx = 0; bIdx < (blocks || []).length; bIdx++) {
    const block = blocks[bIdx];
    const blockGroupId = `grp_blk_${stamp}_${slideIdx}_${colTag}_${bIdx}`;

    if (block.type === 'subheading') {
      const subRes = createWrappedTextBox({
        x: startX + 10,
        y: curY - 5,
        text: block.text,
        width: width - 5,
        fontSize: cfg.subheadFontSize,
        fontFamily: 2,
        strokeColor: PALETTE.purple,
        groupIds: [blockGroupId]
      });
      elems.push(createElem('rectangle', {
        x: startX,
        y: curY + 2,
        width: 4,
        height: Math.max(18, subRes.height - 14),
        strokeColor: PALETTE.purple,
        backgroundColor: PALETTE.purple,
        fillStyle: 'solid',
        strokeWidth: 0,
        roughness: 0,
        roundness: { type: 3 },
        groupIds: [blockGroupId]
      }));
      elems.push(...subRes.elements);
      curY += subRes.height + 6;
    } else if (block.type === 'paragraph') {
      const paraRes = createWrappedTextBox({
        x: startX - 5,
        y: curY - 5,
        text: block.text,
        width: width + 10,
        fontSize: cfg.bodyFontSize,
        fontFamily: 2,
        strokeColor: PALETTE.ink
      });
      elems.push(...paraRes.elements);
      curY += paraRes.height + Math.max(6, cfg.paraGap - 8);
    } else if (block.type === 'list') {
      for (const item of block.items) {
        const isNumbered = /^\d+\.$/.test(item.marker);
        const markerIndent = isNumbered ? 32 : 24;

        if (isNumbered) {
          const numStr = item.marker.replace('.', '');
          const badgeGroup = `${blockGroupId}_num_${numStr}`;
          elems.push(createElem('rectangle', {
            x: startX,
            y: curY,
            width: 22,
            height: 22,
            strokeColor: '#93c5fd',
            backgroundColor: PALETTE.blueSoft,
            fillStyle: 'solid',
            strokeWidth: 1,
            roughness: 0,
            roundness: { type: 3 },
            groupIds: [badgeGroup]
          }));
          elems.push(createElem('text', {
            x: startX + (numStr.length > 1 ? 3 : 6),
            y: curY + 3,
            text: numStr,
            fontSize: 12,
            fontFamily: 3,
            strokeColor: PALETTE.blue,
            groupIds: [badgeGroup]
          }));
        } else {
          elems.push(createElem('ellipse', {
            x: startX + 4,
            y: curY + 7,
            width: 7,
            height: 7,
            strokeColor: PALETTE.blue,
            backgroundColor: PALETTE.blue,
            fillStyle: 'solid',
            strokeWidth: 0,
            roughness: 0
          }));
        }

        const itemRes = createWrappedTextBox({
          x: startX + markerIndent - 5,
          y: curY - 5,
          text: item.text,
          width: width - markerIndent + 10,
          fontSize: cfg.bodyFontSize,
          fontFamily: 2,
          strokeColor: PALETTE.ink
        });
        elems.push(...itemRes.elements);
        curY += Math.max(24, itemRes.height) + Math.max(4, cfg.bulletGap - 6);
      }
      curY += Math.max(6, cfg.listGap - 4);
    } else if (block.type === 'callout') {
      const theme = getCalloutTheme(block.text);
      const textRes = createWrappedTextBox({
        x: startX + cfg.calloutPadX + 1,
        y: curY + cfg.calloutPadY - 5,
        text: block.text,
        width: width - cfg.calloutPadX * 2 + 2,
        fontSize: cfg.bodyFontSize,
        fontFamily: 2,
        strokeColor: PALETTE.ink,
        groupIds: [blockGroupId]
      });
      const boxH = textRes.height + Math.max(12, (cfg.calloutPadY - 5) * 2);

      elems.push(createElem('rectangle', {
        x: startX,
        y: curY,
        width,
        height: boxH,
        strokeColor: theme.border,
        backgroundColor: theme.bg,
        fillStyle: 'solid',
        strokeWidth: 1.5,
        roughness: 0,
        roundness: { type: 3 },
        groupIds: [blockGroupId]
      }));
      elems.push(createElem('rectangle', {
        x: startX,
        y: curY + 8,
        width: 5,
        height: Math.max(20, boxH - 16),
        strokeColor: theme.stripe,
        backgroundColor: theme.stripe,
        fillStyle: 'solid',
        strokeWidth: 0,
        roughness: 0,
        roundness: { type: 3 },
        groupIds: [blockGroupId]
      }));
      elems.push(...textRes.elements);
      curY += boxH + cfg.calloutGap;
    } else if (block.type === 'table') {
      const tbl = block.layout || computeTableLayout(block.headers, block.rows, width, cfg);
      const { colWidths, headerH, rowHeights, tableFontSize } = tbl;
      const allRows = [{ cells: block.headers, height: headerH, isHeader: true }].concat(
        (block.rows || []).map((cells, rIdx) => ({
          cells,
          height: rowHeights[rIdx] || headerH,
          isHeader: false,
          isAlt: rIdx % 2 === 1
        }))
      );

      let tableY = curY;
      for (const rowObj of allRows) {
        let cellX = startX;
        let actualRowH = rowObj.height;
        const cellResults = rowObj.cells.map((cellText, cIdx) => {
          const cw = colWidths[cIdx] || Math.floor(width / rowObj.cells.length);
          const res = createWrappedTextBox({
            x: cellX,
            y: tableY,
            width: cw,
            minHeight: rowObj.height,
            text: cellText || ' ',
            fontSize: tableFontSize,
            fontFamily: 2,
            strokeColor: rowObj.isHeader ? PALETTE.blueDark : PALETTE.ink,
            backgroundColor: rowObj.isHeader
              ? PALETTE.blueSoft
              : (rowObj.isAlt ? PALETTE.cardAltBg : PALETTE.cardBg),
            borderColor: PALETTE.codeBorder,
            strokeWidth: 1,
            textAlign: 'left',
            verticalAlign: 'middle',
            roundness: null,
            groupIds: [`${blockGroupId}_c${cIdx}`]
          });
          if (res.height > actualRowH) actualRowH = res.height;
          cellX += cw;
          return res;
        });
        cellResults.forEach(res => {
          if (res.elements[0] && res.elements[0].height < actualRowH) {
            res.elements[0].height = actualRowH;
          }
          elems.push(...res.elements);
        });
        tableY += actualRowH;
      }
      curY = tableY + cfg.paraGap;
    } else if (block.type === 'code') {
      const codeRes = renderPrettyCodeBlock({
        x: startX,
        y: curY,
        width,
        block,
        cfg,
        blockGroupId
      });
      elems.push(...codeRes.elements);
      curY += codeRes.height + cfg.codeGap;
    }
  }

  return { elements: elems, endY: curY };
}

function buildExcalidrawElementsForSlides(slides, layoutMode = 'wide', originX = 100, originY = 100) {
  const cfg = getSlideLayoutConfig(layoutMode);
  const { slideW, slideH, padX, gapY } = cfg;
  const contentW = slideW - padX * 2;
  const deckTitle = slides[0]?.title ? String(slides[0].title).slice(0, cfg.isShorts ? 26 : 48) : 'CS Primer';

  const allElements = [];
  let firstCard = null;
  let curSlideTop = originY;
  const stamp = Date.now();

  slides.forEach((slide, idx) => {
    const sx = originX;
    const sy = curSlideTop;
    const frameGroupId = `grp_slide_${stamp}_${idx}`;

    // Soft Elevation Drop Shadow
    const shadow = createElem('rectangle', {
      x: sx + 8, y: sy + 8, width: slideW, height: slideH,
      strokeColor: PALETTE.shadowBg,
      backgroundColor: PALETTE.shadowBg,
      fillStyle: 'solid',
      strokeWidth: 0,
      roughness: 0,
      opacity: 50,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    });
    allElements.push(shadow);

    // Main Slide Card
    const card = createElem('rectangle', {
      x: sx, y: sy, width: slideW, height: slideH,
      strokeColor: PALETTE.border,
      backgroundColor: PALETTE.cardBg,
      fillStyle: 'solid',
      strokeWidth: 1.5,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId],
      customData: { csSlide: true, slideOrder: idx }
    });
    if (!firstCard) firstCard = card;
    allElements.push(card);

    // Bottom Progress Track + Footer Labels
    const progressRatio = (idx + 1) / Math.max(1, slides.length);
    const progressTrack = createElem('rectangle', {
      x: sx + padX,
      y: sy + slideH - 44,
      width: contentW,
      height: 3,
      strokeColor: PALETTE.divider,
      backgroundColor: PALETTE.divider,
      fillStyle: 'solid',
      strokeWidth: 0,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    });
    allElements.push(progressTrack);

    const progressFill = createElem('rectangle', {
      x: sx + padX,
      y: sy + slideH - 44,
      width: Math.max(24, Math.round(contentW * progressRatio)),
      height: 3,
      strokeColor: PALETTE.blue,
      backgroundColor: PALETTE.blue,
      fillStyle: 'solid',
      strokeWidth: 0,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    });
    allElements.push(progressFill);

    const footerLabel = createElem('text', {
      x: sx + padX,
      y: sy + slideH - 31,
      text: deckTitle,
      fontSize: 11,
      fontFamily: 2,
      strokeColor: PALETTE.subtle,
      opacity: 85,
      groupIds: [frameGroupId]
    });
    allElements.push(footerLabel);

    const slideNumStr = `${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    const slideNumW = Math.ceil(measureTextWidthPx(slideNumStr, 11, 3));
    const slideNumEl = createElem('text', {
      x: sx + slideW - padX - slideNumW,
      y: sy + slideH - 31,
      text: slideNumStr,
      fontSize: 11,
      fontFamily: 3,
      strokeColor: PALETTE.subtle,
      groupIds: [frameGroupId]
    });
    allElements.push(slideNumEl);

    const ensureSlideFitsY = (bottomY) => {
      if (bottomY + 56 > card.height + sy) {
        const nextH = (bottomY - sy) + 58;
        card.height = nextH;
        shadow.height = nextH;
        progressTrack.y = sy + nextH - 44;
        progressFill.y = sy + nextH - 44;
        footerLabel.y = sy + nextH - 31;
        slideNumEl.y = sy + nextH - 31;
      }
    };

    if (slide.type === 'title') {
      // Subtle decorative geometric accents in top-right corner
      if (!cfg.isShorts) {
        allElements.push(createElem('rectangle', {
          x: sx + slideW - 210, y: sy + 36, width: 150, height: 150,
          strokeColor: '#dbeafe', backgroundColor: '#dbeafe',
          fillStyle: 'solid', strokeWidth: 0, roughness: 0, opacity: 38,
          roundness: { type: 3 }, groupIds: [frameGroupId]
        }));
        allElements.push(createElem('rectangle', {
          x: sx + slideW - 140, y: sy + 110, width: 100, height: 100,
          strokeColor: '#ede9fe', backgroundColor: '#ede9fe',
          fillStyle: 'solid', strokeWidth: 0, roughness: 0, opacity: 50,
          roundness: { type: 3 }, groupIds: [frameGroupId]
        }));
      }

      const tyStart = sy + Math.round(slideH * 0.29);
      let ty = tyStart;

      // Vertical left editorial accent stripe
      const accentBar = createElem('rectangle', {
        x: sx + padX,
        y: tyStart - 4,
        width: 6,
        height: 120,
        strokeColor: PALETTE.blue,
        backgroundColor: PALETTE.blue,
        fillStyle: 'solid',
        strokeWidth: 0,
        roughness: 0,
        roundness: { type: 3 }
      });
      allElements.push(accentBar);

      const titleTextX = sx + padX + 26;
      const titleMaxW = cfg.isShorts ? (contentW - 26) : (contentW - 160);

      if (slide.meta && slide.meta.length > 0) {
        const badgeText = slide.meta.join('  ·  ');
        const badgeW = Math.min(titleMaxW, Math.ceil(measureTextWidthPx(badgeText, 12, 2)) + 26);
        const badgeRes = createWrappedTextBox({
          x: titleTextX,
          y: ty - 46,
          width: badgeW,
          minHeight: 28,
          text: badgeText,
          fontSize: 12,
          fontFamily: 2,
          strokeColor: PALETTE.blue,
          backgroundColor: PALETTE.blueSoft,
          borderColor: '#93c5fd',
          strokeWidth: 1,
          textAlign: 'center',
          verticalAlign: 'middle',
          roundness: { type: 3 },
          groupIds: [`grp_badge_${stamp}_${idx}`]
        });
        allElements.push(...badgeRes.elements);
      }

      const titleRes = createWrappedTextBox({
        x: titleTextX - 5,
        y: ty - 5,
        text: slide.title,
        width: titleMaxW + 10,
        fontSize: cfg.titleFontSize,
        fontFamily: 2,
        strokeColor: PALETTE.blueDark
      });
      allElements.push(...titleRes.elements);
      ty += titleRes.height + 12;

      if (slide.subtitle) {
        const subRes = createWrappedTextBox({
          x: titleTextX - 5,
          y: ty - 5,
          text: slide.subtitle,
          width: titleMaxW + 10,
          fontSize: cfg.bodyFontSize + 1,
          fontFamily: 2,
          strokeColor: PALETTE.muted
        });
        allElements.push(...subRes.elements);
        ty += subRes.height;
      }

      accentBar.height = Math.max(70, (ty - tyStart) + 4);
      ensureSlideFitsY(ty);
      curSlideTop += card.height + gapY;
      return;
    }

    // Content Slide: Sleek Top Accent Pill + Slide Index Tag
    allElements.push(createElem('rectangle', {
      x: sx + padX,
      y: sy + 24,
      width: 46,
      height: 5,
      strokeColor: PALETTE.blue,
      backgroundColor: PALETTE.blue,
      fillStyle: 'solid',
      strokeWidth: 0,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    }));

    const indexTag = `${String(idx + 1).padStart(2, '0')}`;
    allElements.push(createElem('rectangle', {
      x: sx + slideW - padX - 38,
      y: sy + 24,
      width: 38,
      height: 24,
      strokeColor: '#bfdbfe',
      backgroundColor: PALETTE.blueSoft,
      fillStyle: 'solid',
      strokeWidth: 1,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    }));
    allElements.push(createElem('text', {
      x: sx + slideW - padX - 28,
      y: sy + 29,
      text: indexTag,
      fontSize: 11,
      fontFamily: 3,
      strokeColor: PALETTE.blue,
      groupIds: [frameGroupId]
    }));

    const headingRes = createWrappedTextBox({
      x: sx + padX - 5,
      y: sy + cfg.headerTop - 5,
      text: slide.title,
      width: contentW - 44,
      fontSize: cfg.headerFontSize,
      fontFamily: 2,
      strokeColor: PALETTE.blueDark
    });
    allElements.push(...headingRes.elements);

    const dividerY = sy + cfg.headerTop + headingRes.height + 6;
    allElements.push(createElem('line', {
      x: sx + padX,
      y: dividerY,
      points: [[0, 0], [contentW, 0]],
      strokeColor: PALETTE.divider,
      strokeWidth: 1.5,
      roughness: 0,
      groupIds: [frameGroupId]
    }));

    const bodyStartY = dividerY + cfg.bodyTopOffset;
    let maxEndY = bodyStartY;

    if (slide.layout === 'split-code' && !cfg.isShorts) {
      const leftW = Math.round(contentW * 0.43);
      const colGap = 28;
      const rightW = contentW - leftW - colGap;

      const leftRes = renderSlideBlocks({
        blocks: slide.leftBlocks || [],
        startX: sx + padX,
        startY: bodyStartY,
        width: leftW,
        cfg,
        stamp,
        slideIdx: idx,
        colTag: 'L'
      });
      const rightRes = renderSlideBlocks({
        blocks: [slide.rightCodeBlock],
        startX: sx + padX + leftW + colGap,
        startY: bodyStartY,
        width: rightW,
        cfg,
        stamp,
        slideIdx: idx,
        colTag: 'R'
      });
      allElements.push(...leftRes.elements, ...rightRes.elements);
      maxEndY = Math.max(leftRes.endY, rightRes.endY);
    } else {
      const stackRes = renderSlideBlocks({
        blocks: slide.blocks || [],
        startX: sx + padX,
        startY: bodyStartY,
        width: contentW,
        cfg,
        stamp,
        slideIdx: idx,
        colTag: 'S'
      });
      allElements.push(...stackRes.elements);
      maxEndY = stackRes.endY;
    }

    ensureSlideFitsY(maxEndY);
    curSlideTop += card.height + gapY;
  });

  return { elements: allElements, firstCard };
}

function generateMarkdownSlidesOnCanvas() {
  if (!state.excalidrawAPI) return;
  const input = document.getElementById('md-slides-input')?.value || '';
  const layoutMode = document.getElementById('md-layout-mode')?.value || 'wide';
  const replaceCanvas = Boolean(document.getElementById('md-replace-canvas')?.checked);

  const slides = parseMarkdownToSlidesClient(input, 'auto', layoutMode);
  if (slides.length === 0) {
    showToast('Please write or paste some Markdown text first', 'error');
    return;
  }

  const existing = replaceCanvas ? [] : state.excalidrawAPI.getSceneElements().filter(e => !e.isDeleted);
  let originX = 100;
  let originY = 100;
  if (existing.length > 0) {
    const maxY = existing.reduce((m, el) => Math.max(m, (el.y || 0) + (el.height || 0)), 0);
    originY = Math.round(maxY + 100);
  }

  const { elements, firstCard } = buildExcalidrawElementsForSlides(slides, layoutMode, originX, originY);
  state.excalidrawAPI.updateScene({
    elements: [...existing, ...elements]
  });

  closeMarkdownSlidesModal();
  state.currentSlideIdx = 0;
  updateSlideNavUI([...existing, ...elements]);

  if (firstCard && state.excalidrawAPI.scrollToContent) {
    setTimeout(() => {
      state.excalidrawAPI.scrollToContent(firstCard, { fitToViewport: true, viewportZoomFactor: 0.85 });
    }, 60);
  }

  showToast(`🚀 Generated ${slides.length} slide${slides.length === 1 ? '' : 's'} top to bottom!`);
}

// ==================== 8. MAGNIFYING GLASS, FULLSCREEN & SHORTCUTS ====================
function initMagnifier() {
  window.addEventListener('mousemove', (e) => {
    if (!state.magnifierActive) return;
    state.magnifierPos = { x: e.clientX, y: e.clientY };
    state.magnifierHoveringUI = Boolean(
      e.target?.closest?.('.canvas-top-bar, .slideout-drawer.open, .dynamic-modal-overlay')
    );
  });

  document.addEventListener('mouseleave', () => {
    if (!state.magnifierActive) return;
    const lens = document.getElementById('magnifier-lens');
    if (lens) lens.style.display = 'none';
  });

  window.addEventListener('wheel', (e) => {
    if (!state.magnifierActive || !e.altKey) return;
    e.preventDefault();
    adjustMagnifierZoom(e.deltaY < 0 ? 0.25 : -0.25);
  }, { passive: false });
}

function toggleMagnifier(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.magnifierActive;
  state.magnifierActive = next;
  const btn = document.getElementById('btn-magnifier');
  const lens = document.getElementById('magnifier-lens');
  if (btn) btn.classList.toggle('active', next);

  if (next) {
    state.magnifierHoveringUI = false;
    startMagnifierLoop();
    showToast(`🔍 Magnifier ON (${state.magnifierZoom.toFixed(1)}×) — hover canvas, [ ] to zoom, Z or Esc to exit`);
  } else {
    if (state.magnifierRaf) {
      cancelAnimationFrame(state.magnifierRaf);
      state.magnifierRaf = null;
    }
    if (lens) lens.style.display = 'none';
  }
}

function adjustMagnifierZoom(delta) {
  state.magnifierZoom = Math.min(4.0, Math.max(1.4, Math.round((state.magnifierZoom + delta) * 10) / 10));
  showToast(`🔍 Magnifier Zoom: ${state.magnifierZoom.toFixed(1)}×`);
}

function startMagnifierLoop() {
  if (state.magnifierRaf) cancelAnimationFrame(state.magnifierRaf);
  const tick = () => {
    if (!state.magnifierActive) return;
    renderMagnifierFrame();
    state.magnifierRaf = requestAnimationFrame(tick);
  };
  state.magnifierRaf = requestAnimationFrame(tick);
}

function renderMagnifierFrame() {
  const lens = document.getElementById('magnifier-lens');
  const lensCanvas = document.getElementById('magnifier-canvas');
  if (!lens || !lensCanvas) return;

  if (!state.magnifierPos || state.magnifierHoveringUI) {
    lens.style.display = 'none';
    return;
  }

  let canvases = Array.from(document.querySelectorAll('#excalidraw-root canvas.excalidraw__canvas'));
  if (canvases.length === 0) {
    canvases = Array.from(document.querySelectorAll('#excalidraw-root canvas'));
  }
  const primary = canvases[0];
  if (!primary) {
    lens.style.display = 'none';
    return;
  }

  const rect = primary.getBoundingClientRect();
  const { x: mx, y: my } = state.magnifierPos;
  if (mx < rect.left || mx > rect.right || my < rect.top || my > rect.bottom) {
    lens.style.display = 'none';
    return;
  }

  const size = state.magnifierSize;
  const half = size / 2;
  lens.style.display = 'block';
  lens.style.width = `${size}px`;
  lens.style.height = `${size}px`;
  lens.style.left = `${Math.round(mx - half)}px`;
  lens.style.top = `${Math.round(my - half)}px`;

  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const targetPx = Math.round(size * dpr);
  if (lensCanvas.width !== targetPx || lensCanvas.height !== targetPx) {
    lensCanvas.width = targetPx;
    lensCanvas.height = targetPx;
  }

  const ctx = lensCanvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.filter = 'none';
  ctx.fillStyle = window.getComputedStyle(document.body).backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, targetPx, targetPx);

  const zoom = state.magnifierZoom;
  const srcCssW = size / zoom;
  const srcCssH = size / zoom;

  for (const c of canvases) {
    const cRect = c.getBoundingClientRect();
    if (!cRect.width || !cRect.height || !c.width || !c.height) continue;

    const scaleX = c.width / cRect.width;
    const scaleY = c.height / cRect.height;
    const srcW = srcCssW * scaleX;
    const srcH = srcCssH * scaleY;
    const relX = (mx - cRect.left) * scaleX;
    const relY = (my - cRect.top) * scaleY;
    const sx = relX - srcW / 2;
    const sy = relY - srcH / 2;

    const sx0 = Math.max(0, sx);
    const sy0 = Math.max(0, sy);
    const sx1 = Math.min(c.width, sx + srcW);
    const sy1 = Math.min(c.height, sy + srcH);

    if (sx1 > sx0 && sy1 > sy0) {
      const sw = sx1 - sx0;
      const sh = sy1 - sy0;
      const dx = ((sx0 - sx) / srcW) * targetPx;
      const dy = ((sy0 - sy) / srcH) * targetPx;
      const dw = (sw / srcW) * targetPx;
      const dh = (sh / srcH) * targetPx;

      const cFilter = window.getComputedStyle(c).filter;
      ctx.filter = (cFilter && cFilter !== 'none') ? cFilter : 'none';
      ctx.drawImage(c, sx0, sy0, sw, sh, dx, dy, dw, dh);
    }
  }
  ctx.restore();
}

function getCanvasSlideCards(elementsArg) {
  const raw = elementsArg || (state.excalidrawAPI ? state.excalidrawAPI.getSceneElements() : []);
  return raw
    .filter(el => !el.isDeleted && el.type === 'rectangle' && (
      el.customData?.csSlide === true ||
      (Array.isArray(el.groupIds) && el.groupIds.some(g => g.startsWith('grp_slide_')) && el.strokeWidth === 1.5 && el.width >= 480)
    ))
    .sort((a, b) => (a.y || 0) - (b.y || 0));
}

function updateSlideNavUI(elementsArg) {
  const pill = document.getElementById('slide-nav-pill');
  const counter = document.getElementById('slide-nav-counter');
  if (!pill || !counter) return;

  const cards = getCanvasSlideCards(elementsArg);
  if (cards.length === 0) {
    pill.style.display = 'none';
    state.currentSlideIdx = 0;
    return;
  }

  state.currentSlideIdx = Math.max(0, Math.min(cards.length - 1, state.currentSlideIdx));
  pill.style.display = 'inline-flex';
  counter.textContent = `${state.currentSlideIdx + 1} / ${cards.length}`;
}

function jumpToSlide(delta) {
  if (!state.excalidrawAPI) return;
  const cards = getCanvasSlideCards();
  if (cards.length === 0) {
    showToast('No slides on canvas yet', 'error');
    return;
  }

  state.currentSlideIdx = Math.max(0, Math.min(cards.length - 1, state.currentSlideIdx + delta));
  const target = cards[state.currentSlideIdx];
  updateSlideNavUI(null);

  if (target && state.excalidrawAPI.scrollToContent) {
    state.excalidrawAPI.scrollToContent(target, {
      fitToViewport: true,
      viewportZoomFactor: state.activeFraming === 'shorts' ? 0.78 : 0.86,
      animate: true
    });
  }
}

function getElementsBounds(elements) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of elements) {
    if (Array.isArray(el.points) && el.points.length > 0) {
      for (const [px, py] of el.points) {
        const ax = (el.x || 0) + px;
        const ay = (el.y || 0) + py;
        if (ax < minX) minX = ax;
        if (ay < minY) minY = ay;
        if (ax > maxX) maxX = ax;
        if (ay > maxY) maxY = ay;
      }
    } else {
      const x1 = el.x || 0;
      const y1 = el.y || 0;
      const x2 = x1 + (el.width || 0);
      const y2 = y1 + (el.height || 0);
      if (x1 < minX) minX = x1;
      if (y1 < minY) minY = y1;
      if (x2 > maxX) maxX = x2;
      if (y2 > maxY) maxY = y2;
    }
  }
  return { minX, minY, maxX, maxY };
}

function duplicateStepDown() {
  if (!state.excalidrawAPI) return;
  const appState = state.excalidrawAPI.getAppState();
  const allElements = state.excalidrawAPI.getSceneElements();
  const selectedIds = appState.selectedElementIds || {};
  const selected = allElements.filter(el => !el.isDeleted && selectedIds[el.id]);

  if (selected.length === 0) {
    showToast('Select a diagram on the canvas first, then click ⬇ Step (Shift+D)', 'error');
    return;
  }

  const { minX, minY, maxX, maxY } = getElementsBounds(selected);
  const gap = 46;
  const dy = Math.max(40, (maxY - minY) + gap);
  const stamp = Date.now();
  const idMap = new Map();
  const grpMap = new Map();

  selected.forEach((el, idx) => {
    idMap.set(el.id, `el_step_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`);
    if (Array.isArray(el.groupIds)) {
      for (const gid of el.groupIds) {
        if (!grpMap.has(gid)) {
          grpMap.set(gid, `grp_step_${stamp}_${grpMap.size}`);
        }
      }
    }
  });

  const cloned = selected.map(el => {
    const copy = {
      ...el,
      id: idMap.get(el.id),
      y: (el.y || 0) + dy,
      groupIds: Array.isArray(el.groupIds) ? el.groupIds.map(g => grpMap.get(g) || g) : [],
      containerId: el.containerId ? (idMap.get(el.containerId) || null) : null,
      boundElements: Array.isArray(el.boundElements)
        ? el.boundElements.map(b => ({ ...b, id: idMap.get(b.id) || b.id }))
        : null,
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 2147483647),
      updated: stamp
    };
    return copy;
  });

  // Subtle downward transition arrow between steps
  const centerX = Math.round((minX + maxX) / 2);
  const stepArrow = createElem('arrow', {
    x: centerX,
    y: Math.round(maxY + 8),
    points: [[0, 0], [0, gap - 16]],
    strokeColor: PALETTE.subtle,
    strokeWidth: 2
  });

  const nextSelected = {};
  cloned.forEach(c => { nextSelected[c.id] = true; });

  state.excalidrawAPI.updateScene({
    elements: [...allElements, stepArrow, ...cloned],
    appState: { selectedElementIds: nextSelected }
  });

  showToast('⬇ Duplicated step below');
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

function initKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'PageUp') {
      e.preventDefault();
      jumpToSlide(-1);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      jumpToSlide(1);
    } else if (e.shiftKey && (e.key === 'd' || e.key === 'D')) {
      e.preventDefault();
      duplicateStepDown();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 's' || e.key === 'S') {
      toggleDrawer('stencils');
    } else if ((e.key === 'd' || e.key === 'D') && !e.shiftKey) {
      openDynamicModal();
    } else if (e.key === 'm' || e.key === 'M') {
      openMarkdownSlidesModal();
    } else if (e.key === 'z' || e.key === 'Z') {
      toggleMagnifier();
    } else if (state.magnifierActive && e.key === '[') {
      adjustMagnifierZoom(-0.25);
    } else if (state.magnifierActive && e.key === ']') {
      adjustMagnifierZoom(0.25);
    } else if (e.key === 'Escape') {
      if (state.magnifierActive) toggleMagnifier(false);
      closeDynamicModal();
      closeMarkdownSlidesModal();
      const stencilsDrawer = document.getElementById('drawer-stencils');
      if (stencilsDrawer) stencilsDrawer.classList.remove('open');
    }
  });
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  if (type === 'error') toast.style.borderLeftColor = 'var(--error)';
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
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
