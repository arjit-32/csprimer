/**
 * CS Primer 🎨 Excalidraw Teaching Studio
 * Infinite vector canvas, OBS Studio & Shorts framing guides, canvas color palette,
 * dynamic data structure generator, and comprehensive 55+ vector stencils library.
 */

const THEME_PRESETS = {
  light: {
    theme: 'light',
    viewBackgroundColor: '#f4f2ec',
    label: 'Warm Paper Light'
  },
  dark: {
    theme: 'dark',
    // Under Excalidraw's dark theme filter (invert 93% + hue-rotate 180deg),
    // #efefef renders as a soft matte #202020 charcoal that is easy on the eyes.
    viewBackgroundColor: '#efefef',
    label: 'Soft Charcoal Dark'
  }
};

const PALETTE = {
  ink: '#1e293b',
  muted: '#475569',
  subtle: '#64748b',
  cardBg: '#ffffff',
  cardAltBg: '#f4f2ec',
  codeBg: '#e2e8f0',
  codeHeaderBg: '#d5dde8',
  codeBorder: '#94a3b8',
  calloutBg: '#fef3c7',
  border: '#cbd5e1',
  blue: '#0369a1',
  blueSoft: '#e0f2fe',
  green: '#059669',
  greenSoft: '#d1fae5',
  amber: '#b45309',
  amberSoft: '#fef3c7',
  purple: '#6d28d9',
  purpleSoft: '#ede9fe',
  red: '#dc2626'
};

const state = {
  excalidrawAPI: null,
  activeFraming: 'shorts', // 'shorts' | 'wide'
  webcamVisible: true,
  dimMaskActive: false,
  canvasTheme: localStorage.getItem('csprimer_canvas_theme') === 'light' ? 'light' : 'dark',
  activeStencilCategory: 'general',
  activeDynTab: 'array',
  teachingArticlesLoaded: false
};

// ==================== 1. INITIALIZATION & LIFECYCLE ====================
document.addEventListener('DOMContentLoaded', () => {
  initExcalidrawMount();
  initWebcamDrag();
  initKeyboardShortcuts();
  renderStencils('general');
  setThemeMode(state.canvasTheme, false);
});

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

  const App = () => {
    return React.createElement(
      'div',
      { style: { width: '100%', height: '100%' } },
      React.createElement(Excalidraw, {
        excalidrawAPI: (api) => {
          state.excalidrawAPI = api;
          console.log('Excalidraw API ready.');
          setThemeMode(state.canvasTheme, false);
          populateNativeExcalidrawLibrary();
          seedDemoTeachingBoard();
        },
        theme: state.canvasTheme,
        UIOptions: {
          canvasActions: {
            changeViewBackgroundColor: false,
            toggleTheme: false,
            theme: false,
            export: { saveFileToDisk: true },
            loadScene: true,
            saveToActiveFile: false
          }
        }
      })
    );
  };

  const root = ReactDOM.createRoot(container);
  root.render(React.createElement(App));
}

// ==================== 2. EYE-FRIENDLY LIGHT / DARK THEME ====================
function setThemeMode(mode = 'dark', showNotification = true) {
  const nextMode = mode === 'light' ? 'light' : 'dark';
  const preset = THEME_PRESETS[nextMode];
  state.canvasTheme = nextMode;
  localStorage.setItem('csprimer_canvas_theme', nextMode);
  localStorage.removeItem('csprimer_canvas_bg');

  if (state.excalidrawAPI) {
    state.excalidrawAPI.updateScene({
      appState: {
        viewBackgroundColor: preset.viewBackgroundColor,
        theme: preset.theme
      }
    });
  }

  document.body.classList.toggle('theme-light', nextMode === 'light');
  document.body.classList.toggle('theme-dark', nextMode === 'dark');

  syncThemeUI();

  if (showNotification) {
    showToast(`🎨 Switched to ${preset.label}`);
  }
}

function syncThemeUI() {
  const lightBtn = document.getElementById('btn-theme-light');
  const darkBtn = document.getElementById('btn-theme-dark');
  if (lightBtn) lightBtn.classList.toggle('active', state.canvasTheme === 'light');
  if (darkBtn) darkBtn.classList.toggle('active', state.canvasTheme === 'dark');
}

function toggleCanvasTheme() {
  setThemeMode(state.canvasTheme === 'light' ? 'dark' : 'light');
}

function toggleDimMask() {
  state.dimMaskActive = !state.dimMaskActive;
  const layer = document.getElementById('framing-overlay-layer');
  layer.classList.toggle('dim-active', state.dimMaskActive);
  document.getElementById('btn-toggle-dim').classList.toggle('active', state.dimMaskActive);
  showToast(state.dimMaskActive ? '🕶️ Outer area dimmed' : '💡 Outer area bright & clear');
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

// Seed initial canvas with an array and teaching title
function seedDemoTeachingBoard() {
  const elements = [
    createElem('rectangle', {
      x: 100, y: 100, width: 490, height: 108,
      strokeColor: PALETTE.blue,
      backgroundColor: PALETTE.blueSoft,
      fillStyle: 'solid', strokeWidth: 2, roughness: 0, roundness: { type: 3 }
    }),
    createElem('text', {
      x: 122, y: 118, text: 'CS Primer Teaching Studio',
      fontSize: 22, fontFamily: 2, strokeColor: PALETTE.blue
    }),
    createElem('text', {
      x: 122, y: 152,
      text: '• Switch Light / Dark mode anytime using the top toggle\n• Click 📝 MD → Slides to paste or import Markdown as slides\n• Use ⚡ Dynamic DSA & 📦 Stencils to insert diagrams',
      fontSize: 13, fontFamily: 2, strokeColor: PALETTE.muted
    }),
    ...generateArrayElements(100, 250, [2, 7, 11, 15, 20, 24, 30, 35, 42, 50], {
      showL: true, showMid: true, showR: true, showIndices: true
    })
  ];

  state.excalidrawAPI.updateScene({ elements });
}

// Populate Excalidraw's built-in Library icon with all vector stencils
function populateNativeExcalidrawLibrary() {
  if (!state.excalidrawAPI) return;
  const libraryItems = [];

  for (const [key, item] of Object.entries(STENCILS_CATALOG)) {
    try {
      const elements = item.generate(0, 0);
      libraryItems.push({
        id: `lib_${key}`,
        status: 'published',
        elements,
        name: item.name
      });
    } catch (e) {
      console.warn('Could not register library item:', key, e);
    }
  }

  try {
    state.excalidrawAPI.updateLibrary({ libraryItems, merge: false });
    console.log(`✅ Loaded ${libraryItems.length} vector stencils into Excalidraw native library.`);
  } catch (err) {
    console.error('Failed to update native library:', err);
  }
}

// ==================== 4. FRAMING & OBS GUIDES ====================
function toggleFramingGuide(mode) {
  state.activeFraming = mode;
  const shortsBox = document.getElementById('shorts-guide-box');
  const wideBox = document.getElementById('wide-guide-box');
  const btnShorts = document.getElementById('btn-frame-shorts');
  const btnWide = document.getElementById('btn-frame-wide');

  if (mode === 'shorts') {
    shortsBox.style.display = 'block';
    wideBox.style.display = 'none';
    btnShorts.classList.add('active');
    btnWide.classList.remove('active');
    showToast('📱 9:16 Shorts Framing Guide Active (1080×1920)');
  } else {
    shortsBox.style.display = 'none';
    wideBox.style.display = 'block';
    btnShorts.classList.remove('active');
    btnWide.classList.add('active');
    showToast('🖥️ 16:9 OBS Widescreen Guide Active');
  }
}

function toggleWebcamZone() {
  state.webcamVisible = !state.webcamVisible;
  const zone = document.getElementById('webcam-safe-zone');
  zone.style.display = state.webcamVisible ? 'block' : 'none';
  document.getElementById('btn-toggle-webcam').classList.toggle('active', state.webcamVisible);
}

function initWebcamDrag() {
  const zone = document.getElementById('webcam-safe-zone');
  let isDragging = false;
  let startX = 0, startY = 0, initLeft = 0, initTop = 0;

  zone.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = zone.getBoundingClientRect();
    initLeft = rect.left;
    initTop = rect.top;
    e.stopPropagation();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    zone.style.left = `${Math.max(10, initLeft + dx)}px`;
    zone.style.top = `${Math.max(60, initTop + dy)}px`;
    zone.style.bottom = 'auto';
    zone.style.right = 'auto';
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });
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

  const activeBtn = Array.from(document.querySelectorAll('.dyn-tab-btn')).find(b => b.textContent.toLowerCase().includes(tab.toLowerCase()));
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

function insertElementsToCanvas(newElems) {
  const existing = state.excalidrawAPI.getSceneElements();
  state.excalidrawAPI.updateScene({
    elements: [...existing, ...newElems]
  });
}

// ==================== 6. EXTENSIVE 55+ VECTOR STENCILS CATALOG ====================
const STENCILS_CATALOG = {
  // ==================== A. GENERAL TEACHING STENCILS ====================
  'gen-stickman': {
    category: 'general', icon: '👤', name: 'Human Stick Figure / User',
    desc: 'Developer, end user, or client stick figure actor with label',
    generate: (cx, cy) => {
      const groupId = `grp_stick_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const headR = 28;
      const stroke = isLight ? '#0f172a' : '#f8fafc';
      return [
        // Head
        createElem('ellipse', {
          x: cx - headR / 2, y: cy - 70, width: headR, height: headR,
          strokeColor: stroke, backgroundColor: isLight ? '#e2e8f0' : '#334155', fillStyle: 'solid', strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Spine Body
        createElem('line', {
          x: cx, y: cy - 42, points: [[0, 0], [0, 48]], strokeColor: stroke, strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Arms
        createElem('line', {
          x: cx - 28, y: cy - 22, points: [[0, 10], [28, 0], [56, 10]], strokeColor: stroke, strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Left Leg
        createElem('line', {
          x: cx, y: cy + 6, points: [[0, 0], [-20, 42]], strokeColor: stroke, strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Right Leg
        createElem('line', {
          x: cx, y: cy + 6, points: [[0, 0], [20, 42]], strokeColor: stroke, strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Badge Label
        createElem('rectangle', {
          x: cx - 44, y: cy + 54, width: 88, height: 24, strokeColor: '#0284c7',
          backgroundColor: isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 36, y: cy + 58, text: 'User / Actor', fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
        })
      ];
    }
  },
  'gen-client-server': {
    category: 'general', icon: '🔄', name: 'Client-Server HTTP Flow',
    desc: 'Browser client, API server, HTTP request & JSON response arrows',
    generate: (cx, cy) => {
      const groupId = `grp_cs_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        // Client Box
        createElem('rectangle', {
          x: cx - 180, y: cy - 40, width: 100, height: 75,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 165, y: cy - 26, text: '🖥️ Client', fontSize: 14, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 168, y: cy - 4, text: '(Browser/App)', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#64748b' : '#94a3b8', groupIds: [groupId]
        }),
        // Server Box
        createElem('rectangle', {
          x: cx + 80, y: cy - 40, width: 105, height: 75,
          strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx + 92, y: cy - 26, text: '⚙️ Server', fontSize: 14, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId]
        }),
        createElem('text', {
          x: cx + 95, y: cy - 4, text: ':8080 API', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#64748b' : '#94a3b8', groupIds: [groupId]
        }),
        // Request Arrow ->
        createElem('arrow', {
          x: cx - 75, y: cy - 14, points: [[0, 0], [150, 0]], strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 45, y: cy - 34, text: 'GET /api/v1 ➔', fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
        }),
        // Response Arrow <-
        createElem('arrow', {
          x: cx + 75, y: cy + 14, points: [[0, 0], [-150, 0]], strokeColor: '#10b981', strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 48, y: cy + 20, text: '⬅ 200 OK (JSON)', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId]
        })
      ];
    }
  },
  'gen-terminal': {
    category: 'general', icon: '💻', name: 'Terminal / CLI Shell',
    desc: 'Bash terminal window with traffic light buttons, prompt, and command',
    generate: (cx, cy) => {
      const groupId = `grp_term_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 260, h = 135;
      return [
        // Window Frame
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: isLight ? '#cbd5e1' : '#334155', backgroundColor: isLight ? '#f8fafc' : '#0f172a',
          fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        // Top Title Bar Line
        createElem('line', {
          x: cx - w/2, y: cy - h/2 + 28, points: [[0, 0], [w, 0]], strokeColor: isLight ? '#e2e8f0' : '#1e293b', strokeWidth: 1.5, groupIds: [groupId]
        }),
        // 3 Dots
        createElem('ellipse', { x: cx - w/2 + 12, y: cy - h/2 + 10, width: 8, height: 8, strokeColor: '#ef4444', backgroundColor: '#ef4444', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx - w/2 + 25, y: cy - h/2 + 10, width: 8, height: 8, strokeColor: '#f59e0b', backgroundColor: '#f59e0b', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx - w/2 + 38, y: cy - h/2 + 10, width: 8, height: 8, strokeColor: '#10b981', backgroundColor: '#10b981', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - 35, y: cy - h/2 + 8, text: 'bash ~ csprimer', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#64748b' : '#94a3b8', groupIds: [groupId] }),
        // Command Lines
        createElem('text', { x: cx - w/2 + 16, y: cy - 25, text: '$ node server.js', fontSize: 13, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 16, y: cy - 2, text: '[✓] Ready on port :3000', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 16, y: cy + 20, text: '$ ▋', fontSize: 13, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] })
      ];
    }
  },
  'gen-laptop': {
    category: 'general', icon: '💻', name: 'Laptop Workstation',
    desc: 'Laptop screen showing code brackets and keyboard base',
    generate: (cx, cy) => {
      const groupId = `grp_lap_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        // Bezel / Screen
        createElem('rectangle', {
          x: cx - 75, y: cy - 65, width: 150, height: 95,
          strokeColor: '#0284c7', backgroundColor: isLight ? '#ffffff' : '#0f172a', fillStyle: 'solid', roundness: { type: 2 }, strokeWidth: 2, groupIds: [groupId]
        }),
        // Top Camera Dot
        createElem('ellipse', { x: cx - 2, y: cy - 61, width: 4, height: 4, strokeColor: '#64748b', backgroundColor: '#64748b', fillStyle: 'solid', groupIds: [groupId] }),
        // Code inside
        createElem('text', { x: cx - 30, y: cy - 30, text: '{ code }', fontSize: 16, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        // Base / Keyboard
        createElem('rectangle', {
          x: cx - 95, y: cy + 30, width: 190, height: 16,
          strokeColor: '#64748b', backgroundColor: isLight ? '#e2e8f0' : '#1e293b', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 1.5, groupIds: [groupId]
        }),
        // Trackpad Notch
        createElem('rectangle', {
          x: cx - 20, y: cy + 33, width: 40, height: 9,
          strokeColor: isLight ? '#94a3b8' : '#475569', backgroundColor: 'transparent', roundness: { type: 1 }, strokeWidth: 1, groupIds: [groupId]
        })
      ];
    }
  },
  'gen-mobile': {
    category: 'general', icon: '📱', name: 'Mobile Smartphone',
    desc: 'Mobile device with camera notch and UI mock screen',
    generate: (cx, cy) => {
      const groupId = `grp_mob_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        // Phone Body
        createElem('rectangle', {
          x: cx - 45, y: cy - 80, width: 90, height: 160,
          strokeColor: isLight ? '#0f172a' : '#94a3b8', backgroundColor: isLight ? '#ffffff' : '#0f172a', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Top Notch
        createElem('rectangle', {
          x: cx - 18, y: cy - 76, width: 36, height: 7,
          strokeColor: '#475569', backgroundColor: '#475569', fillStyle: 'solid', roundness: { type: 1 }, groupIds: [groupId]
        }),
        // Mock App Card 1
        createElem('rectangle', {
          x: cx - 36, y: cy - 50, width: 72, height: 35,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', roundness: { type: 2 }, groupIds: [groupId]
        }),
        // Mock App Card 2
        createElem('rectangle', {
          x: cx - 36, y: cy - 5, width: 72, height: 28,
          strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.2)', fillStyle: 'solid', roundness: { type: 2 }, groupIds: [groupId]
        }),
        // Home Indicator Bar
        createElem('line', {
          x: cx - 18, y: cy + 68, points: [[0, 0], [36, 0]], strokeColor: '#94a3b8', strokeWidth: 2.5, groupIds: [groupId]
        })
      ];
    }
  },
  'gen-cloud': {
    category: 'general', icon: '☁️', name: 'Cloud / Internet WAN',
    desc: 'Public cloud network icon representing internet (0.0.0.0/0)',
    generate: (cx, cy) => {
      const groupId = `grp_cld_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('ellipse', { x: cx - 75, y: cy - 25, width: 65, height: 60, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx - 35, y: cy - 55, width: 85, height: 75, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx + 15, y: cy - 25, width: 65, height: 60, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 55, y: cy - 10, width: 110, height: 45, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', strokeWidth: 0, groupIds: [groupId] }),
        createElem('text', { x: cx - 42, y: cy - 5, text: '☁️ The Cloud', fontSize: 14, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('text', { x: cx - 28, y: cy + 14, text: '0.0.0.0/0', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#64748b' : '#94a3b8', groupIds: [groupId] })
      ];
    }
  },
  'gen-lock': {
    category: 'general', icon: '🔒', name: 'Security Lock / TLS Auth',
    desc: 'Padlock icon with shackle, keyhole, and security status',
    generate: (cx, cy) => {
      const groupId = `grp_lock_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        // Shackle Arch
        createElem('line', {
          x: cx - 25, y: cy - 15, points: [[0, 0], [0, -30], [50, -30], [50, 0]],
          strokeColor: '#f59e0b', strokeWidth: 4, strokeSharpness: 'round', groupIds: [groupId]
        }),
        // Lock Body
        createElem('rectangle', {
          x: cx - 40, y: cy - 15, width: 80, height: 65,
          strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.25)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        // Keyhole
        createElem('ellipse', { x: cx - 6, y: cy + 4, width: 12, height: 12, strokeColor: '#f59e0b', backgroundColor: '#f59e0b', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('line', { x: cx, y: cy + 14, points: [[0, 0], [0, 14]], strokeColor: '#f59e0b', strokeWidth: 3, groupIds: [groupId] }),
        createElem('text', { x: cx - 35, y: cy + 56, text: 'TLS / HTTPS', fontSize: 12, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },
  'gen-checklist': {
    category: 'general', icon: '✅', name: 'Checklist / Roadmap Tasks',
    desc: 'To-do card with checkboxes, completed items, and in-progress task',
    generate: (cx, cy) => {
      const groupId = `grp_chk_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 190, h = 130;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: isLight ? '#cbd5e1' : '#475569', backgroundColor: isLight ? '#ffffff' : '#0f172a', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 12, text: '📋 Roadmap Tasks', fontSize: 13, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        // Item 1 (Done)
        createElem('text', { x: cx - w/2 + 14, y: cy - 18, text: '✅ Architecture Design', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        // Item 2 (Done)
        createElem('text', { x: cx - w/2 + 14, y: cy + 6, text: '✅ Core API Implementation', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        // Item 3 (Pending)
        createElem('text', { x: cx - w/2 + 14, y: cy + 30, text: '⏳ Production Deploy', fontSize: 12, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },
  'gen-schedule': {
    category: 'general', icon: '⏱️', name: 'Clock / Schedule & TTL',
    desc: 'Round clock face with hands representing cron, timeout, or TTL',
    generate: (cx, cy) => {
      const groupId = `grp_clk_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const r = 60;
      return [
        createElem('ellipse', {
          x: cx - r/2, y: cy - r/2 - 10, width: r, height: r,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', strokeWidth: 2.5, groupIds: [groupId]
        }),
        // Center Pin
        createElem('ellipse', { x: cx - 3, y: cy - 13, width: 6, height: 6, strokeColor: '#0284c7', backgroundColor: '#0284c7', fillStyle: 'solid', groupIds: [groupId] }),
        // Minute Hand (pointing up)
        createElem('line', { x: cx, y: cy - 10, points: [[0, 0], [0, -20]], strokeColor: '#0284c7', strokeWidth: 2.5, groupIds: [groupId] }),
        // Hour Hand (pointing 3 o'clock)
        createElem('line', { x: cx, y: cy - 10, points: [[0, 0], [14, 0]], strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId] }),
        // Label
        createElem('text', { x: cx - 44, y: cy + 28, text: 'Cron / TTL / Timeout', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'gen-git': {
    category: 'general', icon: '🌿', name: 'Git Branch & Merge',
    desc: 'Main branch with feature branch split and pull request merge',
    generate: (cx, cy) => {
      const groupId = `grp_git_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const cr = 14;
      return [
        // Main line
        createElem('line', { x: cx - 120, y: cy + 20, points: [[0, 0], [240, 0]], strokeColor: '#0284c7', strokeWidth: 2.5, groupIds: [groupId] }),
        createElem('text', { x: cx - 165, y: cy + 12, text: 'main', fontSize: 13, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        // Commits on main
        createElem('ellipse', { x: cx - 100 - cr/2, y: cy + 20 - cr/2, width: cr, height: cr, strokeColor: '#0284c7', backgroundColor: '#0284c7', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx - 20 - cr/2, y: cy + 20 - cr/2, width: cr, height: cr, strokeColor: '#0284c7', backgroundColor: '#0284c7', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('ellipse', { x: cx + 80 - cr/2, y: cy + 20 - cr/2, width: cr, height: cr, strokeColor: '#10b981', backgroundColor: '#10b981', fillStyle: 'solid', groupIds: [groupId] }),
        // Feature Branch Arc
        createElem('line', { x: cx - 100, y: cy + 20, points: [[0, 0], [30, -40], [110, -40], [180, 0]], strokeColor: '#a855f7', strokeWidth: 2.5, strokeSharpness: 'round', groupIds: [groupId] }),
        createElem('text', { x: cx - 10, y: cy - 48, text: 'feature/auth', fontSize: 12, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        // Commit on feature
        createElem('ellipse', { x: cx + 10 - cr/2, y: cy - 20 - cr/2, width: cr, height: cr, strokeColor: '#a855f7', backgroundColor: '#a855f7', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx + 65, y: cy + 30, text: 'Merge PR', fontSize: 11, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'gen-file': {
    category: 'general', icon: '📄', name: 'Code File / Document',
    desc: 'Document with dog-eared folded corner and code lines',
    generate: (cx, cy) => {
      const groupId = `grp_file_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 110, h = 140;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: isLight ? '#0284c7' : '#38bdf8', backgroundColor: isLight ? '#ffffff' : '#0f172a', fillStyle: 'solid', roundness: { type: 2 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 12, y: cy - h/2 + 14, text: '📄 app.ts', fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        // Code lines
        createElem('line', { x: cx - w/2 + 14, y: cy - 20, points: [[0, 0], [60, 0]], strokeColor: '#10b981', strokeWidth: 3, groupIds: [groupId] }),
        createElem('line', { x: cx - w/2 + 14, y: cy - 5, points: [[0, 0], [75, 0]], strokeColor: '#f59e0b', strokeWidth: 3, groupIds: [groupId] }),
        createElem('line', { x: cx - w/2 + 14, y: cy + 10, points: [[0, 0], [45, 0]], strokeColor: isLight ? '#94a3b8' : '#64748b', strokeWidth: 3, groupIds: [groupId] }),
        createElem('line', { x: cx - w/2 + 14, y: cy + 25, points: [[0, 0], [70, 0]], strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId] })
      ];
    }
  },

  // ==================== B. SYSTEM DESIGN & ARCHITECTURE ====================
  'sys-database': {
    category: 'system', icon: '🛢️', name: 'SQL Relational Database',
    desc: '3D Cylinder storage with database disc levels',
    generate: (cx, cy) => {
      const groupId = `grp_db_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 120, h = 90;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2 + 15, width: w, height: h - 15,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.1)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('ellipse', {
          x: cx - w/2, y: cy - h/2, width: w, height: 30,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.2)' : 'rgba(56, 189, 248, 0.3)', fillStyle: 'solid', groupIds: [groupId]
        }),
        createElem('ellipse', {
          x: cx - w/2, y: cy + h/2 - 15, width: w, height: 30,
          strokeColor: '#0284c7', backgroundColor: 'transparent', groupIds: [groupId]
        }),
        createElem('line', {
          x: cx - w/2, y: cy + 5, points: [[0, 0], [w, 0]], strokeColor: '#0284c7', strokeStyle: 'dashed', groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 38, y: cy - 2, text: 'PostgreSQL', fontSize: 15, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
        })
      ];
    }
  },
  'sys-nosql': {
    category: 'system', icon: '📄', name: 'NoSQL Document Store',
    desc: 'MongoDB / DynamoDB JSON document store card',
    generate: (cx, cy) => {
      const groupId = `grp_nosql_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 135, h = 75;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 48, y: cy - 26, text: '📄 MongoDB', fontSize: 14, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('text', { x: cx - 56, y: cy - 2, text: '{\n  "_id": "usr_99",\n  "tier": "pro"\n}', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-redis': {
    category: 'system', icon: '⚡', name: 'Redis Cache (In-Memory)',
    desc: 'Sub-millisecond latency cache with lightning badge',
    generate: (cx, cy) => {
      const groupId = `grp_redis_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 140, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#ef4444', backgroundColor: isLight ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.15)', fillStyle: 'solid',
          roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 48, y: cy - 18, text: '⚡ REDIS', fontSize: 16, fontFamily: 3, strokeColor: '#ef4444', groupIds: [groupId]
        }),
        createElem('text', {
          x: cx - 56, y: cy + 6, text: 'In-Memory Cache', fontSize: 12, fontFamily: 1, strokeColor: isLight ? '#b91c1c' : '#fca5a5', groupIds: [groupId]
        })
      ];
    }
  },
  'sys-kafka': {
    category: 'system', icon: '📬', name: 'Kafka / Message Broker',
    desc: 'Partitioned event stream message queue',
    generate: (cx, cy) => {
      const groupId = `grp_kafka_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 150, h = 55;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#d97706', backgroundColor: isLight ? 'rgba(217, 119, 6, 0.08)' : 'rgba(245, 158, 11, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('line', { x: cx - w/2 + 50, y: cy - h/2, points: [[0, 0], [0, h]], strokeColor: '#d97706', strokeStyle: 'dashed', groupIds: [groupId] }),
        createElem('line', { x: cx - w/2 + 100, y: cy - h/2, points: [[0, 0], [0, h]], strokeColor: '#d97706', strokeStyle: 'dashed', groupIds: [groupId] }),
        createElem('text', { x: cx - 44, y: cy - 16, text: 'KAFKA TOPIC', fontSize: 13, fontFamily: 3, strokeColor: '#d97706', groupIds: [groupId] }),
        createElem('text', { x: cx - 52, y: cy + 4, text: '[P0]  [P1]  [P2]', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#475569' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-loadbalancer': {
    category: 'system', icon: '⚖️', name: 'Load Balancer / NGINX',
    desc: 'Traffic distributor with round-robin fan-out arrows',
    generate: (cx, cy) => {
      const groupId = `grp_lb_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 130, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 52, y: cy - 18, text: '⚖️ Load Balancer', fontSize: 14, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('text', { x: cx - 42, y: cy + 4, text: 'Round Robin', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#64748b' : '#94a3b8', groupIds: [groupId] }),
        createElem('arrow', { x: cx + w/2, y: cy - 12, points: [[0, 0], [35, -20]], strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + w/2, y: cy, points: [[0, 0], [35, 0]], strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + w/2, y: cy + 12, points: [[0, 0], [35, 20]], strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId] })
      ];
    }
  },
  'sys-gateway': {
    category: 'system', icon: '🛡️', name: 'API Gateway & Auth',
    desc: 'Rate limiting, SSL termination, and JWT auth shield',
    generate: (cx, cy) => {
      const groupId = `grp_gw_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 135, h = 65;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.1)' : 'rgba(168, 85, 247, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 52, y: cy - 20, text: '🛡️ API Gateway', fontSize: 14, fontFamily: 1, strokeColor: '#9333ea', groupIds: [groupId] }),
        createElem('text', { x: cx - 48, y: cy + 4, text: 'Auth · Rate Limit', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-s3': {
    category: 'system', icon: '🪣', name: 'AWS S3 Object Storage',
    desc: 'Cloud blob and image storage bucket',
    generate: (cx, cy) => {
      const groupId = `grp_s3_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 110, h = 75;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2 + 10, width: w, height: h - 10,
          strokeColor: '#f97316', backgroundColor: isLight ? 'rgba(249, 115, 22, 0.1)' : 'rgba(249, 115, 22, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('ellipse', {
          x: cx - w/2, y: cy - h/2, width: w, height: 24,
          strokeColor: '#f97316', backgroundColor: isLight ? 'rgba(249, 115, 22, 0.2)' : 'rgba(249, 115, 22, 0.3)', fillStyle: 'solid', groupIds: [groupId]
        }),
        createElem('text', { x: cx - 36, y: cy, text: 'AWS S3', fontSize: 15, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] })
      ];
    }
  },
  'sys-cdn': {
    category: 'system', icon: '🌐', name: 'CDN Edge Server (Cloudflare)',
    desc: 'Global geo-distributed edge cache with Hit/Miss routing',
    generate: (cx, cy) => {
      const groupId = `grp_cdn_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 140, h = 65;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#06b6d4', backgroundColor: isLight ? 'rgba(6, 182, 212, 0.08)' : 'rgba(6, 182, 212, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 50, y: cy - 20, text: '🌐 CDN Edge', fontSize: 14, fontFamily: 1, strokeColor: '#0891b2', groupIds: [groupId] }),
        createElem('text', { x: cx - 58, y: cy + 4, text: 'Geo-Cache · 5ms', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-vectordb': {
    category: 'system', icon: '🧬', name: 'Vector Database (Pinecone)',
    desc: 'Embeddings storage with k-NN similarity cosine search',
    generate: (cx, cy) => {
      const groupId = `grp_vdb_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 145, h = 65;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#ec4899', backgroundColor: isLight ? 'rgba(236, 72, 153, 0.08)' : 'rgba(236, 72, 153, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 56, y: cy - 20, text: '🧬 Vector DB', fontSize: 14, fontFamily: 1, strokeColor: '#db2777', groupIds: [groupId] }),
        createElem('text', { x: cx - 58, y: cy + 4, text: 'cosine k-NN (d=1536)', fontSize: 11, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-firewall': {
    category: 'system', icon: '🧱', name: 'WAF & DDoS Firewall',
    desc: 'Web application firewall filtering bad traffic and botnets',
    generate: (cx, cy) => {
      const groupId = `grp_waf_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 135, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#f43f5e', backgroundColor: isLight ? 'rgba(244, 63, 94, 0.08)' : 'rgba(244, 63, 94, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 44, y: cy - 18, text: '🧱 Cloud WAF', fontSize: 14, fontFamily: 1, strokeColor: '#e11d48', groupIds: [groupId] }),
        createElem('text', { x: cx - 52, y: cy + 4, text: 'DDoS · Bot Guard', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'sys-sharding': {
    category: 'system', icon: '✂️', name: 'Database Horizontal Sharding',
    desc: 'Range-based or hash-based sharding across DB nodes',
    generate: (cx, cy) => {
      const groupId = `grp_shard_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 140, y: cy - 25, width: 125, height: 50, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 132, y: cy - 12, text: 'Shard 1 [A - M]', fontSize: 13, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 15, y: cy - 25, width: 125, height: 50, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 25, y: cy - 12, text: 'Shard 2 [N - Z]', fontSize: 13, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] })
      ];
    }
  },
  'sys-client': {
    category: 'system', icon: '💻', name: 'Client Devices (Laptop / Mobile)',
    desc: 'Frontend browser client and iOS/Android app',
    generate: (cx, cy) => {
      const groupId = `grp_client_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 60, y: cy - 35, width: 80, height: 50, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.1)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('line', { x: cx - 75, y: cy + 18, points: [[0, 0], [110, 0]], strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId] }),
        createElem('text', { x: cx - 46, y: cy - 16, text: 'Browser', fontSize: 13, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 45, y: cy - 32, width: 28, height: 48, strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.1)' : 'rgba(168, 85, 247, 0.1)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] })
      ];
    }
  },
  'sys-microservice': {
    category: 'system', icon: '🧩', name: 'Microservice RPC Node',
    desc: 'Containerized service node with REST and gRPC endpoints',
    generate: (cx, cy) => {
      const groupId = `grp_ms_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 130, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }),
        createElem('text', { x: cx - 50, y: cy - 18, text: 'Orders Service', fontSize: 14, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] }),
        createElem('text', { x: cx - 36, y: cy + 6, text: ':50051 gRPC', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'sys-pubsub': {
    category: 'system', icon: '📣', name: 'Pub/Sub Message Bus',
    desc: 'Event Publisher broadcasting to multiple subscriber queues',
    generate: (cx, cy) => {
      const groupId = `grp_pubsub_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 130, y: cy - 25, width: 80, height: 50, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 120, y: cy - 10, text: 'Publisher', fontSize: 13, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 50, y: cy, points: [[0, 0], [40, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('ellipse', { x: cx - 10, y: cy - 25, width: 50, height: 50, strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.15)' : 'rgba(168, 85, 247, 0.25)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - 4, y: cy - 10, text: 'BUS', fontSize: 13, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 40, y: cy, points: [[0, 0], [40, -25]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + 40, y: cy, points: [[0, 0], [40, 25]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx + 85, y: cy - 35, text: 'Sub 1', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('text', { x: cx + 85, y: cy + 20, text: 'Sub 2', fontSize: 12, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },

  // ==================== C. CORE COMPUTER SCIENCE ====================
  'core-memory': {
    category: 'corecs', icon: '🧠', name: 'Process Memory Layout',
    desc: 'Stack (down) vs Heap (up), BSS, Data, and Text segments',
    generate: (cx, cy) => {
      const groupId = `grp_mem_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 150, h = 180;
      const startX = cx - w/2, startY = cy - h/2;
      return [
        createElem('rectangle', { x: startX, y: startY, width: w, height: 35, strokeColor: '#ef4444', backgroundColor: isLight ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.15)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: startX + 22, y: startY + 8, text: 'STACK ⬇ (Local)', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#991b1b' : '#fca5a5', groupIds: [groupId] }),
        createElem('rectangle', { x: startX, y: startY + 35, width: w, height: 40, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.12)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: startX + 24, y: startY + 46, text: 'HEAP ⬆ (malloc)', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#92400e' : '#fcd34d', groupIds: [groupId] }),
        createElem('rectangle', { x: startX, y: startY + 75, width: w, height: 35, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.12)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: startX + 32, y: startY + 84, text: 'BSS & DATA', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#0369a1' : '#7dd3fc', groupIds: [groupId] }),
        createElem('rectangle', { x: startX, y: startY + 110, width: w, height: 35, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.12)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: startX + 26, y: startY + 118, text: 'TEXT (Code)', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#065f46' : '#6ee7b7', groupIds: [groupId] })
      ];
    }
  },
  'core-cpu': {
    category: 'corecs', icon: '💻', name: 'CPU Architecture & Registers',
    desc: 'Arithmetic Logic Unit (ALU), PC, and RAX/RBX Registers',
    generate: (cx, cy) => {
      const groupId = `grp_cpu_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 160, h = 100;
      return [
        createElem('rectangle', { x: cx - w/2, y: cy - h/2, width: w, height: h, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.1)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 62, y: cy - 42, text: 'CPU Core Architecture', fontSize: 13, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 68, y: cy - 18, width: 55, height: 50, strokeColor: '#d97706', backgroundColor: isLight ? 'rgba(217, 119, 6, 0.1)' : 'rgba(245, 158, 11, 0.15)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - 56, y: cy - 2, text: 'ALU', fontSize: 14, fontFamily: 3, strokeColor: '#d97706', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 2, y: cy - 18, width: 70, height: 50, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx + 8, y: cy - 12, text: 'RAX, RBX\nPC, SP', fontSize: 11, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'core-cache': {
    category: 'corecs', icon: '⚡', name: 'Memory Hierarchy Pyramid',
    desc: 'Registers (0.5ns), L1, L2, L3, RAM, and SSD storage latency',
    generate: (cx, cy) => {
      const groupId = `grp_cache_${Date.now()}`;
      const levels = [
        { label: 'CPU Registers (0.5ns)', w: 110, color: '#ef4444' },
        { label: 'L1 Cache (1ns)', w: 140, color: '#f59e0b' },
        { label: 'L2 / L3 Cache (4-10ns)', w: 175, color: '#0284c7' },
        { label: 'Main RAM (100ns)', w: 215, color: '#10b981' }
      ];
      const elems = [];
      let curY = cy - 65;
      levels.forEach(lvl => {
        elems.push(createElem('rectangle', {
          x: cx - lvl.w / 2, y: curY, width: lvl.w, height: 28,
          strokeColor: lvl.color, backgroundColor: `${lvl.color}1f`, fillStyle: 'solid', groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: cx - (lvl.label.length * 3.6), y: curY + 6, text: lvl.label,
          fontSize: 11, fontFamily: 3, strokeColor: lvl.color, groupIds: [groupId]
        }));
        curY += 32;
      });
      return elems;
    }
  },
  'core-process': {
    category: 'corecs', icon: '🔄', name: 'OS Process State Machine',
    desc: 'New → Ready → Running → Waiting → Terminated states',
    generate: (cx, cy) => {
      const groupId = `grp_proc_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 180, y: cy - 20, width: 75, height: 40, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 165, y: cy - 10, text: 'READY', fontSize: 13, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 105, y: cy, points: [[0, 0], [40, 0]], strokeColor: '#94a3b8', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 60, y: cy - 20, width: 85, height: 40, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 48, y: cy - 10, text: 'RUNNING', fontSize: 13, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 25, y: cy, points: [[0, 0], [40, 0]], strokeColor: '#94a3b8', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 70, y: cy - 20, width: 85, height: 40, strokeColor: '#ef4444', backgroundColor: isLight ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 78, y: cy - 10, text: 'WAITING', fontSize: 13, fontFamily: 3, strokeColor: '#ef4444', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 110, y: cy + 20, points: [[0, 0], [0, 30], [-250, 30], [-250, 0]], strokeColor: '#94a3b8', strokeStyle: 'dashed', groupIds: [groupId] })
      ];
    }
  },
  'core-mutex': {
    category: 'corecs', icon: '🔒', name: 'Mutex Lock & Critical Section',
    desc: 'Thread 1 holding mutex while Thread 2 is blocked',
    generate: (cx, cy) => {
      const groupId = `grp_mutex_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 140, y: cy - 35, width: 90, height: 70, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 132, y: cy - 22, text: 'Thread 1\nAcquired\n🔒 Lock', fontSize: 13, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 30, y: cy - 40, width: 110, height: 80, strokeColor: '#ef4444', backgroundColor: isLight ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.15)', fillStyle: 'solid', strokeWidth: 3, roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 22, y: cy - 22, text: 'CRITICAL\nSECTION\n(Shared)', fontSize: 13, fontFamily: 3, strokeColor: '#ef4444', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 100, y: cy - 35, width: 90, height: 70, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 108, y: cy - 22, text: 'Thread 2\nBLOCKED\n⏳ Waiting', fontSize: 13, fontFamily: 1, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },
  'core-tcp': {
    category: 'corecs', icon: '🤝', name: 'TCP 3-Way Handshake',
    desc: 'SYN → SYN-ACK → ACK client-server connection setup',
    generate: (cx, cy) => {
      const groupId = `grp_tcp_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('text', { x: cx - 110, y: cy - 70, text: 'CLIENT', fontSize: 15, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('text', { x: cx + 70, y: cy - 70, text: 'SERVER', fontSize: 15, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('line', { x: cx - 85, y: cy - 45, points: [[0, 0], [0, 110]], strokeColor: '#64748b', groupIds: [groupId] }),
        createElem('line', { x: cx + 95, y: cy - 45, points: [[0, 0], [0, 110]], strokeColor: '#64748b', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 85, y: cy - 30, points: [[0, 0], [180, 25]], strokeColor: '#0284c7', strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 35, y: cy - 38, text: '1. SYN (seq=x)', fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 95, y: cy, points: [[0, 0], [-180, 25]], strokeColor: '#10b981', strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 55, y: cy - 6, text: '2. SYN-ACK (ack=x+1)', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 85, y: cy + 30, points: [[0, 0], [180, 25]], strokeColor: '#a855f7', strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 35, y: cy + 22, text: '3. ACK (ack=y+1)', fontSize: 12, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] })
      ];
    }
  },
  'core-osi': {
    category: 'corecs', icon: '📶', name: 'OSI 7-Layer Protocol Stack',
    desc: 'Application down to Physical layer protocol model',
    generate: (cx, cy) => {
      const groupId = `grp_osi_${Date.now()}`;
      const layers = [
        '7. Application (HTTP/DNS)',
        '6. Presentation (SSL/TLS)',
        '5. Session (RPC/Sockets)',
        '4. Transport (TCP/UDP)',
        '3. Network (IP/ICMP)',
        '2. Data Link (Ethernet/MAC)',
        '1. Physical (Cables/Bits)'
      ];
      const elems = [];
      let curY = cy - 90;
      layers.forEach((l, i) => {
        const color = i === 3 ? '#ef4444' : (i === 4 ? '#f59e0b' : '#0284c7');
        elems.push(createElem('rectangle', {
          x: cx - 100, y: curY, width: 200, height: 24,
          strokeColor: color, backgroundColor: `${color}15`, fillStyle: 'solid', groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: cx - 90, y: curY + 4, text: l,
          fontSize: 11, fontFamily: 3, strokeColor: color, groupIds: [groupId]
        }));
        curY += 26;
      });
      return elems;
    }
  },
  'core-virtualmem': {
    category: 'corecs', icon: '🗂️', name: 'Virtual Memory & Page Table',
    desc: 'VPN → Page Table Frame Lookup → Physical RAM address translation',
    generate: (cx, cy) => {
      const groupId = `grp_vmem_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 140, y: cy - 30, width: 90, height: 60, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 132, y: cy - 18, text: 'Virtual Addr\nVPN: 0x4F\nOffset: 12b', fontSize: 11, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 50, y: cy, points: [[0, 0], [35, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 15, y: cy - 40, width: 80, height: 80, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 8, y: cy - 30, text: 'PAGE\nTABLE\n0x4F→PFN9', fontSize: 11, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 65, y: cy, points: [[0, 0], [35, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 100, y: cy - 30, width: 90, height: 60, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 108, y: cy - 18, text: 'Physical RAM\nFrame: 9\nByte Data', fontSize: 11, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'core-deadlock': {
    category: 'corecs', icon: '🛑', name: 'Deadlock Circular Wait Cycle',
    desc: '4-Node Coffman cycle: Process 1 holds Res 1, waiting for Res 2 held by P2',
    generate: (cx, cy) => {
      const groupId = `grp_dead_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('ellipse', { x: cx - 75, y: cy - 65, width: 45, height: 45, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - 64, y: cy - 54, text: 'P1', fontSize: 16, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 30, y: cy - 65, width: 45, height: 45, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx + 42, y: cy - 54, text: 'R1', fontSize: 16, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] }),
        createElem('ellipse', { x: cx + 30, y: cy + 20, width: 45, height: 45, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx + 42, y: cy + 31, text: 'P2', fontSize: 16, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 75, y: cy + 20, width: 45, height: 45, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.2)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - 64, y: cy + 31, text: 'R2', fontSize: 16, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 30, y: cy - 42, points: [[0, 0], [60, 0]], strokeColor: '#ef4444', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + 52, y: cy - 20, points: [[0, 0], [0, 40]], strokeColor: '#ef4444', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx + 30, y: cy + 42, points: [[0, 0], [-60, 0]], strokeColor: '#ef4444', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx - 52, y: cy + 20, points: [[0, 0], [0, -40]], strokeColor: '#ef4444', strokeWidth: 2, groupIds: [groupId] })
      ];
    }
  },
  'core-bitwise': {
    category: 'corecs', icon: '0️⃣', name: 'Bitwise Logic & Registers',
    desc: 'Bit manipulation: AND (&), OR (|), XOR (^), Left Shift (<< 1)',
    generate: (cx, cy) => {
      const groupId = `grp_bit_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 130, y: cy - 35, width: 260, height: 70, strokeColor: '#0284c7', backgroundColor: isLight ? '#f8fafc' : '#0f172a', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId] }),
        createElem('text', { x: cx - 115, y: cy - 25, text: 'A:       0 0 1 0 1 1 0 0  (44)\nB:       0 0 0 1 1 1 0 1  (29)\nA & B:   0 0 0 0 1 1 0 0  (12)\nA ^ B:   0 0 1 1 0 0 0 1  (49)', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#38bdf8', groupIds: [groupId] })
      ];
    }
  },

  // ==================== D. AI & MACHINE LEARNING ENGINEERING ====================
  'ai-transformer': {
    category: 'ai', icon: '🤖', name: 'Transformer Block',
    desc: 'Multi-Head Attention + Add & Norm + Feed Forward',
    generate: (cx, cy) => {
      const groupId = `grp_trans_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 160, h = 140;
      return [
        createElem('rectangle', { x: cx - w/2, y: cy - h/2, width: w, height: 36, strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.15)' : 'rgba(168, 85, 247, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 62, y: cy - h/2 + 8, text: 'Feed-Forward (MLP)', fontSize: 13, fontFamily: 1, strokeColor: '#9333ea', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - w/2, y: cy - h/2 + 45, width: w, height: 30, strokeColor: '#64748b', backgroundColor: isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.6)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 44, y: cy - h/2 + 52, text: 'Add & LayerNorm', fontSize: 12, fontFamily: 3, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - w/2, y: cy - h/2 + 84, width: w, height: 38, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 68, y: cy - h/2 + 94, text: 'Multi-Head Attention', fontSize: 13, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] })
      ];
    }
  },
  'ai-rag': {
    category: 'ai', icon: '🔍', name: 'RAG Pipeline Architecture',
    desc: 'Query → Embedder → Vector DB Search → Top-K Context → LLM',
    generate: (cx, cy) => {
      const groupId = `grp_rag_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const steps = [
        { label: 'Query', color: '#0284c7' },
        { label: 'Vector DB', color: '#a855f7' },
        { label: 'Context', color: '#f59e0b' },
        { label: 'LLM Gen', color: '#10b981' }
      ];
      const elems = [];
      const boxW = 85, boxH = 40, gap = 35;
      const startX = cx - (steps.length * (boxW + gap) - gap) / 2;

      steps.forEach((s, i) => {
        const bx = startX + i * (boxW + gap);
        elems.push(createElem('rectangle', {
          x: bx, y: cy - boxH/2, width: boxW, height: boxH,
          strokeColor: s.color, backgroundColor: `${s.color}22`, fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: bx + 12, y: cy - 8, text: s.label,
          fontSize: 13, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId]
        }));
        if (i < steps.length - 1) {
          elems.push(createElem('arrow', {
            x: bx + boxW, y: cy, points: [[0, 0], [gap - 5, 0]],
            strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId]
          }));
        }
      });
      return elems;
    }
  },
  'ai-embeddings': {
    category: 'ai', icon: '🌌', name: 'Vector Embeddings Space',
    desc: '2D/3D coordinate vector projection with semantic clustering',
    generate: (cx, cy) => {
      const groupId = `grp_emb_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('line', { x: cx - 90, y: cy + 50, points: [[0, 0], [180, 0]], strokeColor: '#64748b', strokeWidth: 2, groupIds: [groupId] }),
        createElem('line', { x: cx - 90, y: cy + 50, points: [[0, 0], [0, -110]], strokeColor: '#64748b', strokeWidth: 2, groupIds: [groupId] }),
        createElem('arrow', { x: cx - 90, y: cy + 50, points: [[0, 0], [80, -70]], strokeColor: '#0284c7', strokeWidth: 3, groupIds: [groupId] }),
        createElem('text', { x: cx + 2, y: cy - 35, text: '"king" (v1)', fontSize: 13, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 90, y: cy + 50, points: [[0, 0], [130, -50]], strokeColor: '#a855f7', strokeWidth: 3, groupIds: [groupId] }),
        createElem('text', { x: cx + 48, y: cy - 12, text: '"queen" (v2)', fontSize: 13, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        createElem('text', { x: cx - 35, y: cy + 62, text: 'cos(θ) ≈ 0.94', fontSize: 13, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'ai-agent': {
    category: 'ai', icon: '🔄', name: 'Autonomous AI Agent Loop',
    desc: 'Perceive → Plan / Reason → Tool Call → Environment feedback',
    generate: (cx, cy) => {
      const groupId = `grp_agent_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const steps = [
        { label: '1. Perceive', x: cx, y: cy - 55, color: '#0284c7' },
        { label: '2. Reason / Plan', x: cx + 80, y: cy, color: '#a855f7' },
        { label: '3. Tool Call', x: cx, y: cy + 55, color: '#f59e0b' },
        { label: '4. Environment', x: cx - 80, y: cy, color: '#10b981' }
      ];
      const elems = [];
      steps.forEach(s => {
        elems.push(createElem('rectangle', {
          x: s.x - 55, y: s.y - 18, width: 110, height: 36,
          strokeColor: s.color, backgroundColor: `${s.color}15`, fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: s.x - 48, y: s.y - 8, text: s.label,
          fontSize: 12, fontFamily: 1, strokeColor: s.color, groupIds: [groupId]
        }));
      });
      return elems;
    }
  },
  'ai-neuralnet': {
    category: 'ai', icon: '🧠', name: 'Neural Network Layer (MLP)',
    desc: 'Input nodes, hidden layer, and output neuron with weights',
    generate: (cx, cy) => {
      const groupId = `grp_nn_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const r = 24;
      const inNodes = [cy - 40, cy, cy + 40];
      const hiddenNodes = [cy - 60, cy - 20, cy + 20, cy + 60];
      const elems = [];

      inNodes.forEach(y1 => {
        hiddenNodes.forEach(y2 => {
          elems.push(createElem('line', { x: cx - 70, y: y1, points: [[0, 0], [70, y2 - y1]], strokeColor: '#64748b', opacity: 50, groupIds: [groupId] }));
        });
      });

      inNodes.forEach(y => {
        elems.push(createElem('ellipse', { x: cx - 82, y: y - r/2, width: r, height: r, strokeColor: '#0284c7', backgroundColor: '#0284c733', fillStyle: 'solid', groupIds: [groupId] }));
      });
      hiddenNodes.forEach(y => {
        elems.push(createElem('ellipse', { x: cx - 12, y: y - r/2, width: r, height: r, strokeColor: '#a855f7', backgroundColor: '#a855f733', fillStyle: 'solid', groupIds: [groupId] }));
      });
      elems.push(createElem('ellipse', { x: cx + 60, y: cy - r/2, width: r, height: r, strokeColor: '#10b981', backgroundColor: '#10b98133', fillStyle: 'solid', groupIds: [groupId] }));
      return elems;
    }
  },
  'ai-tokens': {
    category: 'ai', icon: '🪟', name: 'LLM Context Window Tokens',
    desc: 'Visual representation of System Prompt, Tools, and Output tokens',
    generate: (cx, cy) => {
      const groupId = `grp_tokens_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 240, h = 45;
      return [
        createElem('rectangle', { x: cx - w/2, y: cy - h/2, width: w, height: h, strokeColor: '#0284c7', backgroundColor: isLight ? '#f8fafc' : '#0f172a', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId] }),
        createElem('rectangle', { x: cx - w/2 + 4, y: cy - h/2 + 4, width: 55, height: h - 8, strokeColor: '#a855f7', backgroundColor: 'rgba(168, 85, 247, 0.25)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 8, y: cy - 7, text: 'System', fontSize: 12, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - w/2 + 62, y: cy - h/2 + 4, width: 105, height: h - 8, strokeColor: '#0284c7', backgroundColor: 'rgba(2, 132, 199, 0.25)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 75, y: cy - 7, text: 'User Prompt', fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - w/2 + 170, y: cy - h/2 + 4, width: 65, height: h - 8, strokeColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.25)', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 178, y: cy - 7, text: 'Output', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'ai-kvcache': {
    category: 'ai', icon: '⚡', name: 'LLM Key-Value (KV) Cache',
    desc: 'Pre-computed Key/Value matrix avoiding recomputation per token',
    generate: (cx, cy) => {
      const groupId = `grp_kv_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 120, y: cy - 35, width: 100, height: 70, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 110, y: cy - 20, text: 'K-Cache\n(Keys B×H×S×D)\nO(1) Step', fontSize: 11, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 20, y: cy - 35, width: 100, height: 70, strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.1)' : 'rgba(168, 85, 247, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 30, y: cy - 20, text: 'V-Cache\n(Values Matrix)\nAppends Next', fontSize: 11, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        createElem('text', { x: cx - 60, y: cy + 46, text: 'Speedup: 10× Throughput', fontSize: 13, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  },
  'ai-mcp': {
    category: 'ai', icon: '🔌', name: 'Model Context Protocol (MCP)',
    desc: 'LLM Host Client ↔ Standardized MCP Server ↔ External Tools & Resources',
    generate: (cx, cy) => {
      const groupId = `grp_mcp_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('rectangle', { x: cx - 140, y: cy - 25, width: 80, height: 50, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 130, y: cy - 10, text: 'LLM Host', fontSize: 13, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('arrow', { x: cx - 60, y: cy, points: [[0, 0], [40, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 20, y: cy - 28, width: 75, height: 56, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.15)', fillStyle: 'solid', strokeWidth: 2, roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 12, y: cy - 12, text: 'MCP\nServer', fontSize: 12, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('arrow', { x: cx + 55, y: cy, points: [[0, 0], [40, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 95, y: cy - 25, width: 75, height: 50, strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 104, y: cy - 10, text: 'Tools DB', fontSize: 12, fontFamily: 1, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },
  'ai-tokenizer': {
    category: 'ai', icon: '✂️', name: 'Subword Tokenizer (BPE)',
    desc: 'Byte-Pair Encoding word breakdown: "unbreakable" → "un" + "break" + "able"',
    generate: (cx, cy) => {
      const groupId = `grp_tok_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      return [
        createElem('text', { x: cx - 110, y: cy - 40, text: 'Input: "unbreakable"', fontSize: 13, fontFamily: 3, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 110, y: cy - 15, width: 60, height: 35, strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.15)' : 'rgba(56, 189, 248, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 96, y: cy - 6, text: '"un"', fontSize: 13, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx - 40, y: cy - 15, width: 75, height: 35, strokeColor: '#a855f7', backgroundColor: isLight ? 'rgba(168, 85, 247, 0.15)' : 'rgba(168, 85, 247, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - 32, y: cy - 6, text: '"break"', fontSize: 13, fontFamily: 3, strokeColor: '#a855f7', groupIds: [groupId] }),
        createElem('rectangle', { x: cx + 45, y: cy - 15, width: 65, height: 35, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(168, 85, 129, 0.15)' : 'rgba(16, 185, 129, 0.2)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 56, y: cy - 6, text: '"able"', fontSize: 13, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('text', { x: cx - 110, y: cy + 32, text: 'Token IDs: [482, 1205, 319]', fontSize: 12, fontFamily: 3, strokeColor: '#f59e0b', groupIds: [groupId] })
      ];
    }
  },

  // ==================== E. TEACHING CALLOUTS & ANNOTATIONS ====================
  'callout-insight': {
    category: 'callouts', icon: '💡', name: 'Key Takeaway / Core Insight',
    desc: 'Bright takeaway card with lightbulb icon',
    generate: (cx, cy) => {
      const groupId = `grp_ins_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 240, h = 90;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 15, y: cy - h/2 + 12, text: '💡 Core Insight', fontSize: 16, fontFamily: 1, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 15, y: cy - h/2 + 38, text: 'We reduce search space from\nO(N) to O(log N) by halving.', fontSize: 13, fontFamily: 1, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'callout-complexity': {
    category: 'callouts', icon: '⏱️', name: 'Time & Space Complexity Card',
    desc: 'O(N log N) time and O(1) space complexity badge',
    generate: (cx, cy) => {
      const groupId = `grp_comp_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 200, h = 75;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 12, text: '⏱️ Time:   O(N log N)', fontSize: 15, fontFamily: 3, strokeColor: '#059669', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 40, text: '💾 Space:  O(1) in-place', fontSize: 15, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] })
      ];
    }
  },
  'callout-compare': {
    category: 'callouts', icon: '⚖️', name: 'Brute Force vs Optimal',
    desc: 'Side-by-side comparison for algorithmic tradeoffs',
    generate: (cx, cy) => {
      const groupId = `grp_comp_side_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 135, h = 90;
      return [
        createElem('rectangle', { x: cx - w - 10, y: cy - h/2, width: w, height: h, strokeColor: '#ef4444', backgroundColor: isLight ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx - w + 2, y: cy - h/2 + 12, text: '❌ Brute Force', fontSize: 14, fontFamily: 1, strokeColor: '#ef4444', groupIds: [groupId] }),
        createElem('text', { x: cx - w + 2, y: cy - h/2 + 38, text: '• Nested Loops\n• O(N²) Time\n• TLE on LeetCode', fontSize: 12, fontFamily: 1, strokeColor: isLight ? '#991b1b' : '#fca5a5', groupIds: [groupId] }),

        createElem('rectangle', { x: cx + 10, y: cy - h/2, width: w, height: h, strokeColor: '#10b981', backgroundColor: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId] }),
        createElem('text', { x: cx + 22, y: cy - h/2 + 12, text: '✅ Optimal', fontSize: 14, fontFamily: 1, strokeColor: '#10b981', groupIds: [groupId] }),
        createElem('text', { x: cx + 22, y: cy - h/2 + 38, text: '• Two Pointers\n• O(N) Time\n• Accepted 🚀', fontSize: 12, fontFamily: 1, strokeColor: isLight ? '#065f46' : '#86efac', groupIds: [groupId] })
      ];
    }
  },
  'callout-edgecase': {
    category: 'callouts', icon: '⚠️', name: 'Critical Edge Case Alert',
    desc: 'High-visibility amber alert card for boundary conditions',
    generate: (cx, cy) => {
      const groupId = `grp_edge_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 230, h = 85;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#f59e0b', backgroundColor: isLight ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 10, text: '⚠️ Edge Cases to Check', fontSize: 15, fontFamily: 1, strokeColor: '#d97706', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 34, text: '• Empty array / NULL head\n• Single element (N=1)\n• Integer overflow (low+high)/2', fontSize: 12, fontFamily: 1, strokeColor: isLight ? '#334155' : '#cbd5e1', groupIds: [groupId] })
      ];
    }
  },
  'callout-steps': {
    category: 'callouts', icon: '🎯', name: '3-Step Framework Bar',
    desc: 'Sequential problem-solving process roadmap',
    generate: (cx, cy) => {
      const groupId = `grp_steps_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const steps = ['1. Base Case', '2. Transition DP', '3. Return Result'];
      const elems = [];
      const boxW = 105, h = 38, gap = 20;
      const startX = cx - (3 * boxW + 2 * gap) / 2;
      steps.forEach((s, i) => {
        const bx = startX + i * (boxW + gap);
        elems.push(createElem('rectangle', {
          x: bx, y: cy - h/2, width: boxW, height: h,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.15)', fillStyle: 'solid', roundness: { type: 3 }, groupIds: [groupId]
        }));
        elems.push(createElem('text', {
          x: bx + 8, y: cy - 7, text: s, fontSize: 12, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId]
        }));
        if (i < 2) {
          elems.push(createElem('arrow', { x: bx + boxW, y: cy, points: [[0, 0], [gap - 4, 0]], strokeColor: '#94a3b8', strokeWidth: 2, groupIds: [groupId] }));
        }
      });
      return elems;
    }
  },
  'callout-speech': {
    category: 'callouts', icon: '💬', name: 'Teacher Speech Bubble',
    desc: 'Comic speech bubble for speaking tips or commentary',
    generate: (cx, cy) => {
      const groupId = `grp_speech_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 210, h = 60;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2 - 10, width: w, height: h,
          strokeColor: '#a855f7', backgroundColor: isLight ? '#ffffff' : '#1e1b4b', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 15, y: cy - h/2 + 4, text: '💬 "Notice how the pointers\nnever cross each other!"', fontSize: 14, fontFamily: 1, strokeColor: isLight ? '#0f172a' : '#fff', groupIds: [groupId] }),
        createElem('line', { x: cx - 20, y: cy + h/2 - 10, points: [[0, 0], [-15, 20], [10, 0]], strokeColor: '#a855f7', strokeWidth: 2, groupIds: [groupId] })
      ];
    }
  },
  'callout-sticky': {
    category: 'callouts', icon: '📝', name: 'Yellow Sticky Note',
    desc: 'Classic sticky note with pin for quick teacher reminders',
    generate: (cx, cy) => {
      const groupId = `grp_sticky_${Date.now()}`;
      const w = 150, h = 130;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#eab308', backgroundColor: '#fef08a', fillStyle: 'solid', roughness: 2, groupIds: [groupId]
        }),
        createElem('ellipse', { x: cx - 6, y: cy - h/2 + 6, width: 12, height: 12, strokeColor: '#dc2626', backgroundColor: '#ef4444', fillStyle: 'solid', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 12, y: cy - h/2 + 25, text: 'Remember:\n• Always check\n  base cases first\n• Watch 0-index!', fontSize: 14, fontFamily: 1, strokeColor: '#713f12', groupIds: [groupId] })
      ];
    }
  },
  'callout-math': {
    category: 'callouts', icon: '📐', name: 'Master Theorem Recurrence',
    desc: 'Formula box for recurrence relations T(N) = aT(N/b) + f(N)',
    generate: (cx, cy) => {
      const groupId = `grp_math_${Date.now()}`;
      const isLight = true; // Base ink palette adapts cleanly in Light & Dark modes via Excalidraw's theme filter
      const w = 220, h = 65;
      return [
        createElem('rectangle', {
          x: cx - w/2, y: cy - h/2, width: w, height: h,
          strokeColor: '#0284c7', backgroundColor: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.12)', fillStyle: 'solid', roundness: { type: 3 }, strokeWidth: 2, groupIds: [groupId]
        }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 10, text: 'T(N) = 2T(N/2) + O(N)', fontSize: 16, fontFamily: 3, strokeColor: '#0284c7', groupIds: [groupId] }),
        createElem('text', { x: cx - w/2 + 14, y: cy - h/2 + 36, text: 'Case 2:  ⇒ O(N log N)', fontSize: 13, fontFamily: 3, strokeColor: '#10b981', groupIds: [groupId] })
      ];
    }
  }
};

function switchCategory(cat) {
  state.activeStencilCategory = cat;
  document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
  const activeBtn = Array.from(document.querySelectorAll('.cat-tab')).find(b => 
    b.getAttribute('onclick')?.includes(`'${cat}'`) || b.textContent.toLowerCase().includes(cat.slice(0, 3).toLowerCase())
  );
  if (activeBtn) activeBtn.classList.add('active');
  renderStencils(cat);
}

function renderStencils(category) {
  const container = document.getElementById('stencils-list');
  const items = Object.entries(STENCILS_CATALOG).filter(([_, item]) => item.category === category);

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

// ==================== 7. MARKDOWN TO SLIDES IMPORTER & GENERATOR ====================
async function openMarkdownSlidesModal() {
  const modal = document.getElementById('markdown-slides-modal');
  if (!modal) return;
  modal.style.display = 'flex';

  const layoutSelect = document.getElementById('md-layout-mode');
  if (layoutSelect) {
    layoutSelect.value = state.activeFraming === 'shorts' ? 'shorts' : 'wide';
  }

  if (!state.teachingArticlesLoaded) {
    loadTeachingArticlesPicker();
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

async function loadTeachingArticlesPicker() {
  const select = document.getElementById('md-article-select');
  if (!select) return;
  try {
    const res = await fetch('/api/teaching/articles');
    const articles = await res.json();
    if (!Array.isArray(articles)) return;
    select.innerHTML = '<option value="">Load course article...</option>' + articles.map(a =>
      `<option value="${escapeHtml(a.slug)}">${escapeHtml(a.series ? `[${a.series}] ` : '')}${escapeHtml(a.title)}</option>`
    ).join('');
    state.teachingArticlesLoaded = true;
  } catch (err) {
    console.warn('Could not load teaching articles list:', err);
  }
}

async function loadSelectedArticleMarkdown() {
  const select = document.getElementById('md-article-select');
  const slug = select?.value;
  if (!slug) {
    showToast('Select an article first', 'error');
    return;
  }
  try {
    const res = await fetch(`/api/article?slug=${encodeURIComponent(slug)}`);
    const data = await res.json();
    if (!res.ok || data.error) {
      showToast(data.error || 'Failed to load article', 'error');
      return;
    }
    const fm = data.frontmatter || {};
    const fmLines = ['---'];
    if (fm.title) fmLines.push(`title: "${fm.title}"`);
    if (fm.subtitle) fmLines.push(`subtitle: "${fm.subtitle}"`);
    if (fm.description) fmLines.push(`description: "${fm.description}"`);
    if (fm.series) fmLines.push(`series: "${fm.series}"`);
    if (Array.isArray(fm.categories) && fm.categories.length) fmLines.push(`category: "${fm.categories[0]}"`);
    if (fm.difficulty) fmLines.push(`difficulty: "${fm.difficulty}"`);
    fmLines.push('---', '');

    const textarea = document.getElementById('md-slides-input');
    textarea.value = fmLines.join('\n') + (data.rawContent || data.content || '').trim();
    updateMarkdownSlidesPreview();
    showToast(`📄 Loaded "${fm.title || slug}"`);
  } catch (err) {
    showToast('Failed to load article: ' + err.message, 'error');
  }
}

function handleMarkdownFileSelect(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  readMarkdownFile(file);
  event.target.value = '';
}

function handleMarkdownDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add('drag-over');
}

function handleMarkdownDragLeave(event) {
  event.currentTarget.classList.remove('drag-over');
}

function handleMarkdownFileDrop(event) {
  event.preventDefault();
  event.currentTarget.classList.remove('drag-over');
  const file = event.dataTransfer?.files?.[0];
  if (file) readMarkdownFile(file);
}

function readMarkdownFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const textarea = document.getElementById('md-slides-input');
    if (textarea) {
      textarea.value = String(e.target?.result || '');
      updateMarkdownSlidesPreview();
      showToast(`📂 Imported "${file.name}"`);
    }
  };
  reader.onerror = () => showToast('Failed to read Markdown file', 'error');
  reader.readAsText(file);
}

function loadSampleMarkdownSlides() {
  const sample = `---
title: "Binary Search — First Principles"
description: "How halving the search space achieves O(log N) lookup"
category: "DSA"
difficulty: "Easy"
---

## Why Linear Search is Too Slow
- Scanning every element takes O(N) time
- For 1 billion items, linear scan takes ~1 billion steps
- If the array is sorted, we can discard half on each step

> 💡 Core Insight: Every comparison cuts the remaining search space in half!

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
- Watch out for empty arrays and integer overflow in (L + R) / 2`;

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
      headerTop: 32,
      bodyTopOffset: 24,
      bodyBottom: 790,
      cols: 4,
      gapX: 80,
      gapY: 80,
      titleFontSize: 25,
      headerFontSize: 20,
      subheadFontSize: 16,
      bodyFontSize: 15,
      codeFontSize: 12,
      lineHeight: 1.4,
      lineH: 23,
      codeLineH: 18,
      maxTitleChars: 24,
      maxSubChars: 34,
      maxHeadingChars: 30,
      maxChars: 34,
      maxCodeChars: 33,
      paraGap: 16,
      bulletGap: 10,
      listGap: 14,
      subheadH: 36,
      calloutPadX: 14,
      calloutPadY: 14,
      calloutGap: 16,
      codeHeaderH: 26,
      codePadX: 14,
      codePadY: 12,
      codeGap: 18
    };
  }
  return {
    isShorts: false,
    slideW: 1120,
    slideH: 640,
    padX: 64,
    headerTop: 36,
    bodyTopOffset: 28,
    bodyBottom: 584,
    cols: 2,
    gapX: 100,
    gapY: 100,
    titleFontSize: 34,
    headerFontSize: 25,
    subheadFontSize: 19,
    bodyFontSize: 17,
    codeFontSize: 14,
    lineHeight: 1.4,
    lineH: 26,
    codeLineH: 21,
    maxTitleChars: 36,
    maxSubChars: 60,
    maxHeadingChars: 52,
    maxChars: 68,
    maxCodeChars: 66,
    paraGap: 18,
    bulletGap: 12,
    listGap: 14,
    subheadH: 38,
    calloutPadX: 18,
    calloutPadY: 16,
    calloutGap: 18,
    codeHeaderH: 28,
    codePadX: 18,
    codePadY: 14,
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

function paginateSlidesForLayout(rawSlides, layoutMode = 'wide') {
  const cfg = getSlideLayoutConfig(layoutMode);
  const contentW = cfg.slideW - cfg.padX * 2;
  const bodyLinePx = Math.ceil(cfg.bodyFontSize * cfg.lineHeight) + 2;
  const codeLinePx = Math.ceil(cfg.codeFontSize * 1.45) + 1;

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

    let curBlocks = [];
    let curY = 0;
    let pageNum = 1;
    const getCurTitle = () => (pageNum === 1 ? slide.title : `${slide.title} (${pageNum})`);
    let maxBodyH = getSlideMaxBodyHeight(getCurTitle(), cfg, contentW);

    const flushPage = () => {
      if (curBlocks.length === 0) return;
      finalSlides.push({
        type: 'content',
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
        const lines = wrapTextToPixelWidth(block.text, contentW, cfg.subheadFontSize, 2, 0.90);
        const h = lines.length * Math.ceil(cfg.subheadFontSize * 1.32) + 14;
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
        const wrapped = wrapTextToPixelWidth(block.text, contentW - 24, cfg.bodyFontSize, 2, 0.90);
        const h = wrapped.length * bodyLinePx + cfg.calloutPadY * 2 + cfg.calloutGap;
        if (curY + h > maxBodyH && curBlocks.length > 0) flushPage();
        curBlocks.push({ ...block, wrapped });
        curY += h;
      } else if (block.type === 'list') {
        let chunkItems = [];
        for (const item of block.items) {
          const wrapped = wrapTextToPixelWidth(`${item.marker} ${item.text}`, contentW - 8, cfg.bodyFontSize, 2, 0.90);
          const itemH = wrapped.length * bodyLinePx + cfg.bulletGap;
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
        // Never chop code lines mid-expression; paginate only whole lines if code is taller than a slide
        const rawCodeLines = block.code.split('\n');
        const codeInnerW = contentW - 28;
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
  const splitMode = document.getElementById('md-split-mode')?.value || 'auto';
  const layoutMode = document.getElementById('md-layout-mode')?.value || 'wide';
  const countLabel = document.getElementById('md-slides-count-label');
  const chipsContainer = document.getElementById('md-slides-preview-chips');
  if (!countLabel || !chipsContainer) return;

  const slides = parseMarkdownToSlidesClient(input, splitMode, layoutMode);
  countLabel.textContent = `${slides.length} slide${slides.length === 1 ? '' : 's'} detected`;

  if (slides.length === 0) {
    chipsContainer.innerHTML = '<span style="font-size: 0.74rem; color: var(--text-dim);">Paste or import Markdown above to preview slides...</span>';
    return;
  }

  chipsContainer.innerHTML = slides.map((s, idx) => {
    const kind = s.type === 'title' ? 'Title' : `${(s.blocks || []).length} block${(s.blocks || []).length === 1 ? '' : 's'}`;
    return `
      <span class="md-slide-chip" title="${escapeHtml(s.title)}">
        <span class="md-slide-chip-num">${idx + 1}.</span>
        <span>${escapeHtml(s.title.length > 28 ? s.title.slice(0, 27) + '…' : s.title)}</span>
        <span style="color: var(--text-dim);">(${kind})</span>
      </span>
    `;
  }).join('');
}

function createFixedWidthText({ x, y, text, width, fontSize, fontFamily = 2, lineHeight = 1.4, strokeColor = PALETTE.ink }) {
  const unwrapped = String(text || '');
  const wrappedLines = wrapTextToPixelWidth(unwrapped, width, fontSize, fontFamily);
  const wrappedText = wrappedLines.join('\n');
  const linePx = Math.ceil(fontSize * lineHeight);
  const height = Math.max(linePx, wrappedLines.length * linePx);

  const el = createElem('text', {
    x,
    y,
    text: wrappedText,
    originalText: unwrapped,
    width,
    height,
    autoResize: false,
    fontSize,
    fontFamily,
    lineHeight,
    strokeColor
  });
  return { element: el, height, lineCount: wrappedLines.length };
}

function createBoundBoxElements({
  x,
  y,
  width,
  height,
  text,
  fontSize,
  fontFamily = 2,
  lineHeight = 1.4,
  strokeColor = PALETTE.ink,
  backgroundColor = PALETTE.cardBg,
  borderColor = PALETTE.border,
  strokeWidth = 1,
  textAlign = 'left',
  verticalAlign = 'top',
  roundness = { type: 3 }
}) {
  const rawText = String(text || '');
  if (typeof window !== 'undefined' && window.ExcalidrawLib?.convertToExcalidrawElements) {
    const converted = window.ExcalidrawLib.convertToExcalidrawElements([{
      type: 'rectangle',
      x,
      y,
      width,
      height,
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
      if (rect.height < height) rect.height = height;
      textEl.lineHeight = lineHeight;
      return { elements: converted, actualHeight: rect.height };
    }
  }

  // Fallback for non-Excalidraw environments (e.g. Node verification)
  const wrappedLines = wrapTextToPixelWidth(rawText, Math.max(80, width - 20), fontSize, fontFamily);
  const rect = createElem('rectangle', {
    x,
    y,
    width,
    height,
    strokeColor: borderColor,
    backgroundColor,
    fillStyle: 'solid',
    strokeWidth,
    roughness: 0,
    roundness
  });
  const boundText = createElem('text', {
    x: x + 10,
    y: y + 8,
    text: wrappedLines.join('\n'),
    originalText: rawText,
    width: Math.max(60, width - 20),
    height: Math.max(Math.ceil(fontSize * lineHeight), wrappedLines.length * Math.ceil(fontSize * lineHeight)),
    autoResize: true,
    fontSize,
    fontFamily,
    lineHeight,
    textAlign,
    verticalAlign,
    containerId: rect.id,
    strokeColor
  });
  rect.boundElements = [{ id: boundText.id, type: 'text' }];
  return { elements: [rect, boundText], actualHeight: height };
}

function buildExcalidrawElementsForSlides(slides, layoutMode = 'wide', originX = 100, originY = 100) {
  const cfg = getSlideLayoutConfig(layoutMode);
  const { slideW, slideH, padX, cols, gapX, gapY } = cfg;
  const contentW = slideW - padX * 2;

  const allElements = [];
  let firstCard = null;
  let curRowTop = originY;
  let curRowMaxH = slideH;

  slides.forEach((slide, idx) => {
    const col = idx % cols;
    if (idx > 0 && col === 0) {
      curRowTop += curRowMaxH + gapY;
      curRowMaxH = slideH;
    }
    const sx = originX + col * (slideW + gapX);
    const sy = curRowTop;
    const frameGroupId = `grp_slide_${Date.now()}_${idx}`;

    // Slide Card Background
    const card = createElem('rectangle', {
      x: sx, y: sy, width: slideW, height: slideH,
      strokeColor: PALETTE.border,
      backgroundColor: PALETTE.cardBg,
      fillStyle: 'solid',
      strokeWidth: 2,
      roughness: 0,
      roundness: { type: 3 },
      groupIds: [frameGroupId]
    });
    if (!firstCard) firstCard = card;
    allElements.push(card);

    // Top Accent Bar
    allElements.push(createElem('rectangle', {
      x: sx, y: sy, width: slideW, height: 8,
      strokeColor: PALETTE.blue,
      backgroundColor: PALETTE.blue,
      fillStyle: 'solid',
      strokeWidth: 1,
      roughness: 0,
      roundness: null,
      groupIds: [frameGroupId]
    }));

    // Slide Number Footer Badge
    const slideNumEl = createElem('text', {
      x: sx + slideW - padX - 60,
      y: sy + slideH - 32,
      text: `${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`,
      fontSize: 12,
      fontFamily: 3,
      strokeColor: PALETTE.subtle,
      groupIds: [frameGroupId]
    });
    allElements.push(slideNumEl);

    const ensureSlideFitsY = (bottomY) => {
      if (bottomY + 44 > card.height + sy) {
        card.height = (bottomY - sy) + 46;
        slideNumEl.y = sy + card.height - 32;
        if (card.height > curRowMaxH) curRowMaxH = card.height;
      }
    };

    if (slide.type === 'title') {
      let ty = sy + Math.round(slideH * 0.3);

      if (slide.meta && slide.meta.length > 0) {
        const badgeText = slide.meta.join('  ·  ');
        const badgeW = Math.min(contentW, Math.ceil(measureTextWidthPx(badgeText, 13, 2)) + 28);
        const badgeBox = createBoundBoxElements({
          x: sx + padX,
          y: ty - 48,
          width: badgeW,
          height: 30,
          text: badgeText,
          fontSize: 13,
          fontFamily: 2,
          strokeColor: PALETTE.blue,
          backgroundColor: PALETTE.blueSoft,
          borderColor: PALETTE.blue,
          strokeWidth: 1,
          textAlign: 'center',
          verticalAlign: 'middle'
        });
        allElements.push(...badgeBox.elements);
      }

      const titleRes = createFixedWidthText({
        x: sx + padX,
        y: ty,
        text: slide.title,
        width: contentW,
        fontSize: cfg.titleFontSize,
        fontFamily: 2,
        lineHeight: 1.3,
        strokeColor: PALETTE.ink
      });
      allElements.push(titleRes.element);
      ty += titleRes.height + 22;

      if (slide.subtitle) {
        const subRes = createFixedWidthText({
          x: sx + padX,
          y: ty,
          text: slide.subtitle,
          width: contentW,
          fontSize: cfg.bodyFontSize + 1,
          fontFamily: 2,
          lineHeight: cfg.lineHeight,
          strokeColor: PALETTE.muted
        });
        allElements.push(subRes.element);
        ty += subRes.height;
      }
      ensureSlideFitsY(ty);
      return;
    }

    // Content Slide Header (Formal Helvetica)
    const headingRes = createFixedWidthText({
      x: sx + padX,
      y: sy + cfg.headerTop,
      text: slide.title,
      width: contentW,
      fontSize: cfg.headerFontSize,
      fontFamily: 2,
      lineHeight: 1.28,
      strokeColor: PALETTE.blue
    });
    allElements.push(headingRes.element);

    const dividerY = sy + cfg.headerTop + headingRes.height + 14;
    allElements.push(createElem('line', {
      x: sx + padX,
      y: dividerY,
      points: [[0, 0], [contentW, 0]],
      strokeColor: PALETTE.border,
      strokeWidth: 1.5,
      roughness: 0,
      groupIds: [frameGroupId]
    }));

    let curY = dividerY + cfg.bodyTopOffset;

    for (const block of (slide.blocks || [])) {
      if (block.type === 'subheading') {
        const subRes = createFixedWidthText({
          x: sx + padX,
          y: curY,
          text: block.text,
          width: contentW,
          fontSize: cfg.subheadFontSize,
          fontFamily: 2,
          lineHeight: 1.3,
          strokeColor: PALETTE.purple
        });
        allElements.push(subRes.element);
        curY += subRes.height + 12;
      } else if (block.type === 'paragraph') {
        const paraRes = createFixedWidthText({
          x: sx + padX,
          y: curY,
          text: block.text,
          width: contentW,
          fontSize: cfg.bodyFontSize,
          fontFamily: 2,
          lineHeight: cfg.lineHeight,
          strokeColor: PALETTE.ink
        });
        allElements.push(paraRes.element);
        curY += paraRes.height + cfg.paraGap;
      } else if (block.type === 'list') {
        for (const item of block.items) {
          const itemRes = createFixedWidthText({
            x: sx + padX + 4,
            y: curY,
            text: `${item.marker} ${item.text}`,
            width: contentW - 8,
            fontSize: cfg.bodyFontSize,
            fontFamily: 2,
            lineHeight: cfg.lineHeight,
            strokeColor: PALETTE.ink
          });
          allElements.push(itemRes.element);
          curY += itemRes.height + cfg.bulletGap;
        }
        curY += cfg.listGap;
      } else if (block.type === 'callout') {
        const wrapped = block.wrapped || wrapTextToPixelWidth(block.text, contentW - 24, cfg.bodyFontSize, 2, 0.92);
        const boxH = wrapped.length * cfg.lineH + cfg.calloutPadY * 2;
        const calloutBox = createBoundBoxElements({
          x: sx + padX,
          y: curY,
          width: contentW,
          height: boxH,
          text: block.text,
          fontSize: cfg.bodyFontSize,
          fontFamily: 2,
          lineHeight: cfg.lineHeight,
          strokeColor: PALETTE.ink,
          backgroundColor: PALETTE.calloutBg,
          borderColor: PALETTE.amber,
          strokeWidth: 1.5,
          textAlign: 'left',
          verticalAlign: 'middle'
        });
        allElements.push(...calloutBox.elements);
        curY += calloutBox.actualHeight + cfg.calloutGap;
      } else if (block.type === 'table') {
        const tbl = block.layout || computeTableLayout(block.headers, block.rows, contentW, cfg);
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
          let cellX = sx + padX;
          let actualRowH = rowObj.height;
          const rowCellResults = rowObj.cells.map((cellText, cIdx) => {
            const cw = colWidths[cIdx] || Math.floor(contentW / rowObj.cells.length);
            const res = createBoundBoxElements({
              x: cellX,
              y: tableY,
              width: cw,
              height: rowObj.height,
              text: cellText || ' ',
              fontSize: tableFontSize,
              fontFamily: 2,
              lineHeight: 1.35,
              strokeColor: rowObj.isHeader ? PALETTE.blue : PALETTE.ink,
              backgroundColor: rowObj.isHeader
                ? PALETTE.codeHeaderBg
                : (rowObj.isAlt ? PALETTE.cardAltBg : PALETTE.cardBg),
              borderColor: PALETTE.codeBorder,
              strokeWidth: 1,
              textAlign: 'left',
              verticalAlign: 'middle',
              roundness: null
            });
            if (res.actualHeight > actualRowH) actualRowH = res.actualHeight;
            cellX += cw;
            return res;
          });
          // Equalize row cell heights if Excalidraw grew any cell
          rowCellResults.forEach(res => {
            if (res.elements[0] && res.elements[0].height < actualRowH) {
              res.elements[0].height = actualRowH;
            }
            allElements.push(...res.elements);
          });
          tableY += actualRowH;
        }
        curY = tableY + cfg.paraGap;
      } else if (block.type === 'code') {
        const codeLines = block.lines || block.code.split('\n');
        const rawCode = codeLines.join('\n');
        const visualRows = block.visualRows || codeLines.reduce((acc, l) =>
          acc + Math.max(1, wrapTextToPixelWidth(l || ' ', contentW - 28, cfg.codeFontSize, 3, 0.90).length), 0);
        const codeBodyH = Math.max(52, visualRows * cfg.codeLineH + cfg.codePadY * 2);

        // Separate slim language header strip above the bound code box
        const langBox = createBoundBoxElements({
          x: sx + padX,
          y: curY,
          width: contentW,
          height: cfg.codeHeaderH,
          text: (block.lang || 'code').toUpperCase(),
          fontSize: 11,
          fontFamily: 3,
          lineHeight: 1.2,
          strokeColor: PALETTE.blue,
          backgroundColor: PALETTE.codeHeaderBg,
          borderColor: PALETTE.codeBorder,
          strokeWidth: 1,
          textAlign: 'left',
          verticalAlign: 'middle'
        });
        allElements.push(...langBox.elements);

        const codeBox = createBoundBoxElements({
          x: sx + padX,
          y: curY + cfg.codeHeaderH - 1,
          width: contentW,
          height: codeBodyH,
          text: rawCode,
          fontSize: cfg.codeFontSize,
          fontFamily: 3,
          lineHeight: 1.4,
          strokeColor: PALETTE.ink,
          backgroundColor: PALETTE.codeBg,
          borderColor: PALETTE.codeBorder,
          strokeWidth: 1,
          textAlign: 'left',
          verticalAlign: 'top'
        });
        allElements.push(...codeBox.elements);
        curY += cfg.codeHeaderH + codeBox.actualHeight + cfg.codeGap;
      }
    }

    ensureSlideFitsY(curY);
  });

  return { elements: allElements, firstCard };
}

function generateMarkdownSlidesOnCanvas() {
  if (!state.excalidrawAPI) return;
  const input = document.getElementById('md-slides-input')?.value || '';
  const splitMode = document.getElementById('md-split-mode')?.value || 'auto';
  const layoutMode = document.getElementById('md-layout-mode')?.value || 'wide';
  const replaceCanvas = Boolean(document.getElementById('md-replace-canvas')?.checked);

  const slides = parseMarkdownToSlidesClient(input, splitMode, layoutMode);
  if (slides.length === 0) {
    showToast('Please paste or import some Markdown first', 'error');
    return;
  }

  const existing = replaceCanvas ? [] : state.excalidrawAPI.getSceneElements().filter(e => !e.isDeleted);
  let originX = 100;
  let originY = 100;
  if (existing.length > 0) {
    const maxY = existing.reduce((m, el) => Math.max(m, (el.y || 0) + (el.height || 0)), 0);
    originY = Math.round(maxY + 120);
  }

  const { elements, firstCard } = buildExcalidrawElementsForSlides(slides, layoutMode, originX, originY);
  state.excalidrawAPI.updateScene({
    elements: [...existing, ...elements]
  });

  closeMarkdownSlidesModal();

  if (firstCard && state.excalidrawAPI.scrollToContent) {
    setTimeout(() => {
      state.excalidrawAPI.scrollToContent(firstCard, { fitToViewport: true, viewportZoomFactor: 0.85 });
    }, 60);
  }

  showToast(`🚀 Generated ${slides.length} slide${slides.length === 1 ? '' : 's'} on canvas!`);
}

// ==================== 8. EXPORT & FULLSCREEN HELPERS ====================
async function exportBoardWebP() {
  if (!state.excalidrawAPI || !window.ExcalidrawLib) return;
  try {
    const elements = state.excalidrawAPI.getSceneElements();
    const { exportToBlob } = window.ExcalidrawLib;
    const isDark = state.canvasTheme === 'dark';
    const preset = THEME_PRESETS[state.canvasTheme];
    const blob = await exportToBlob({
      elements,
      appState: { exportWithDarkMode: isDark, exportBackground: true, viewBackgroundColor: preset.viewBackgroundColor },
      files: state.excalidrawAPI.getFiles(),
      mimeType: 'image/webp'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csprimer-canvas-${Date.now()}.webp`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('🖼️ Canvas exported to WebP!');
  } catch (err) {
    showToast(`Export error: ${err.message}`, 'error');
  }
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
    if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 's' || e.key === 'S') {
      toggleDrawer('stencils');
    } else if (e.key === 'd' || e.key === 'D') {
      openDynamicModal();
    } else if (e.key === 'm' || e.key === 'M') {
      openMarkdownSlidesModal();
    } else if (e.key === 't' || e.key === 'T') {
      toggleCanvasTheme();
    } else if (e.key === 'Escape') {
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
