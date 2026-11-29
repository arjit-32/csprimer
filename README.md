# Computer Science Primer (CSPrimer) 🚀

> **A high-performance, zero-hydration computer science learning platform built with Astro v4, MDX, embedded Monaco Editor, server-rendered visualizers, and custom developer tooling.**

[![Built with Astro](https://img.shields.io/badge/Astro-v4-FF5D01.svg)](https://astro.build/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38BDF8.svg)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6.svg)](https://www.typescriptlang.org/)
[![Monaco Editor](https://img.shields.io/badge/Monaco-Editor-blue.svg)](https://microsoft.github.io/monaco-editor/)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)](#license--terms)

---

## 🏗️ Technical Architecture & Engineering Design

CSPrimer is engineered with an uncompromising focus on **runtime performance**, **instant page navigation**, and **zero-hydration content delivery**. Rather than relying on heavy Single Page Application (SPA) client frameworks, the platform utilizes Astro's Static Site Generation (SSG) with isolated interactive islands, custom build-time plugins, and globally cached editor runtimes.

```
                              ┌───────────────────────────────────┐
                              │     Astro v4 SSG Build Engine     │
                              └─────────────────┬─────────────────┘
                                                │
         ┌──────────────────────────────┼──────────────────────────────┐
         ▼                              ▼                              ▼
┌──────────────────┐          ┌──────────────────┐          ┌───────────────────┐
│ Zero-JS MDX Core │          │ In-Browser IDE   │          │ Static API Layer  │
│  • Astro Islands │          │  • Monaco Editor │          │  • Pre-compiled   │
│  • Rehype Lazy   │          │  • Test Runner   │          │    questions.json │
│  • Zero Runtime  │          │  • DOM Sandbox   │          │  • WebP Assets    │
└──────────────────┘          └──────────────────┘          └───────────────────┘
```

---

## ⚡ Key Technical Features & Implementations

### 1. Zero-Hydration Island Architecture & View Transitions
- **Pure Static Delivery:** All educational guides and articles are compiled into static HTML. Standard content pages load with 0 KB of client-side framework JavaScript.
- **Astro View Transitions:** Employs client-side SPA routing across static pages. Page changes maintain scroll positions, preserve tab states, and prevent hard-refresh browser flashes.
- **Speculative Tap Prefetching:** Configured with `prefetch: { defaultStrategy: 'tap' }` in `astro.config.mjs`, initiating background fetching on hover or tap for instant route switching.

### 2. In-Browser IDE & Code Execution Environment (`TryCode.astro`)
- **Lazy Monaco Dynamic Imports:** Monaco Editor is never included in the initial page bundle. It is asynchronously fetched via code-splitting only when the learner clicks "Practice".
- **Global Runtime Caching:** The instantiated Monaco runtime is cached on `window.__monacoPromise`. Subsequent practice problems across different articles reuse the warm instance with zero network re-fetch.
- **Dual Execution Modes:**
  - **Function Mode:** Executes JavaScript algorithms within a client-side sandbox against dynamic test assertions, comparing actual vs. expected outputs in real-time.
  - **DOM Playground Mode:** A multi-tab editor (HTML / CSS / JavaScript) rendering live into a sandboxed `iframe` with live DOM evaluation.
- **Persistent State Sync:** Integrates browser `localStorage` to automatically persist in-progress code per problem ID across sessions and navigation.
- **Keyboard Shortcuts:** Built-in shortcut bindings (e.g. `Ctrl + Enter` to run test suites).

### 3. Server-Rendered Interactive Visualizers (Zero-CLS)
- **Pre-Rendered Initial Frames:** Rather than rendering empty canvas containers that flash during client hydration, visualizers compute and output their initial SVG/HTML state during static build time. This achieves a Cumulative Layout Shift (CLS) score of **0.00**.
- **`AlgoVisualizer.astro`:** Modular pure renderers for:
  - *Linear Structures:* Dynamic arrays, linked lists, stacks, queues, and double-ended queues.
  - *Non-Linear Structures:* Trees, binary search trees, heaps, and directed/undirected graphs.
  - *Tabulation Visualizers:* Hash maps, sets, and 2D Dynamic Programming matrices.
  - *Playback Controls:* Forward/backward step scrubbing, timeline slider, adjustable playback speeds (1x–4x), and live variable state watches.
- **`GitVisualizer.astro`:** Interactive Directed Acyclic Graph (DAG) simulating git branch creation, commits, fast-forward/three-way merges, rebasing, and HEAD pointer transitions.
- **`UIUXVisualizer.astro`:** Interactive simulator demonstrating browser layout tree calculations, CSS box models, and render pipeline reflows.

### 4. Spaced Repetition (SRS) Engine (`AnkiRevisionModal.astro`)
- **Active Recall Modal:** Integrated flashcard review modal enabling quick-revision on fundamental definitions and architectural tradeoffs.
- **Client-Side Scheduling:** Calculates next review intervals based on learner confidence ratings (Easy, Good, Hard), persisting spaced repetition metadata in `localStorage`.

### 5. Static Data Pipeline & Pre-Compiled APIs
- **Compile-Time JSON Generation (`/api/questions.json`):** Converts large collections of YAML interview questions into an optimized, pre-resolved static JSON endpoint.
- **Build-Time Asset Resolution:** Markdown answers are parsed at build time via `markdownify()`, and related diagrams are processed through Astro's image service (`getImage({ format: 'webp' })`), ensuring search queries never trigger backend compute.

### 6. Build Tooling & Optimization Pipeline
- **AutoImport Shortcodes:** Integrated via `astro-auto-import` to make components (`<TryCode>`, `<Tabs>`, `<Accordion>`, `<Youtube>`, `<Badge>`) available globally in `.mdx` without manual import statements.
- **Custom Rehype Lazy-Loading:** Custom AST transformation plugin (`rehypeLazyImages`) automatically attaches `loading="lazy"` and `decoding="async"` to all images.
- **Remark TOC Engine:** Generates accessible, zero-JS collapsible table of contents using `remark-toc` and `remark-collapse`.
- **CSS Architecture:** Tailwind CSS JIT paired with Dart Sass using the new modern compiler API (`modern-compiler`), with aggressive CSS code-splitting and minification via `esbuild`.

---

## 🧰 Local CMS & Scaffolding Tooling (`scripts/`)

The repository includes a custom, developer-first content management system and tooling suite to eliminate manual frontmatter errors and automate asset pipelines:

- **Local CMS Server (`scripts/dev-server.mjs`):** Runs a local administrative web UI (default: port `4323`) to manage content collections:
  - Syllabus and roadmap visual editor with drag-and-drop course ordering.
  - Image conversion pipeline utilizing [Sharp](https://github.com/lovell/sharp) for bulk WebP generation and optional Cloudinary CDN synchronization.
  - Algorithm step previewer and TryCode problem validator.
- **Scaffolding Automation (`scripts/scaffold.mjs`):** CLI utility for programmatic creation of articles, course series, interview topics, and frontmatter validation.

---

## 📁 Repository Directory Structure

```text
├── .github/
│   ├── ISSUE_TEMPLATE/           # Structured issue forms (Bug report, Errata, Discussion)
│   ├── labels.yml                # Label taxonomy configuration
│   └── pull_request_template.md
├── problems/                     # Algorithm & frontend coding problem specifications
│   ├── algorithms/               # Step generation logic & default inputs for visualizers
│   └── frontend/                 # TryCode problem definitions, starter code, and test cases
├── public/                       # Static public assets, favicons, manifests
├── scripts/                      # Developer tooling & local CMS suite
│   ├── dev-server.mjs            # In-house local CMS dev server (port 4323)
│   └── scaffold.mjs              # Automation for content generation & Sharp image processing
├── src/
│   ├── assets/                   # Raw images processed via Astro image pipeline (WebP)
│   ├── components/               # UI component hierarchy
│   │   ├── features/             # Domain modules: TryCode, AlgoVisualizer, question dialogs
│   │   ├── layout/               # Header, Footer, Cta, and navigation partials
│   │   ├── mdx/                  # Shortcodes: Tabs, Accordion, Youtube, TryCode
│   │   └── ui/                   # Buttons, Badges, Modals, Breadcrumbs
│   ├── config/                   # Global configuration (config.json, menu.json)
│   ├── content/                  # Astro Content Collections (strictly typed schemas)
│   │   ├── articles/             # 315+ MDX guides and tutorials
│   │   ├── authors/              # Contributor profiles
│   │   ├── interview-questions/  # Curated interview question sets (YAML)
│   │   └── series/               # Syllabi navigation and roadmap definitions
│   ├── layouts/                  # Base.astro HTML shell and BlogSingle.astro reader
│   ├── lib/                      # Text converters, author helpers, taxonomy utilities
│   ├── pages/                    # Astro file-based routes (/articles, /courses, /contributors)
│   ├── styles/                   # Global SCSS partials and Tailwind directives
│   └── visualizations/           # Dedicated visualizer sub-systems (Git, UI/UX)
├── astro.config.mjs              # Astro integrations, Vite settings, and compiler config
├── tailwind.config.cjs           # Tailwind theme configuration
├── tsconfig.json                 # Strict TypeScript configuration
└── package.json                  # Scripts and dependencies
```

---

## 🛠️ Getting Started

### Prerequisites
- **Node.js:** `>= 18.0.0`
- **npm:** `>= 9.0.0`

### 1. Installation
```bash
git clone https://github.com/arjit-32/csprimer.git
cd csprimer
npm install
```

### 2. Development Servers
To start the Astro development server with Hot Module Replacement (HMR):
```bash
npm run dev
```
Navigate to [http://localhost:4321](http://localhost:4321).

To launch the local content management and scaffolding suite:
```bash
node scripts/dev-server.mjs
```
Navigate to [http://localhost:4323](http://localhost:4323).

### 3. Production Build
To run TypeScript checks and compile the optimized static site into `dist/`:
```bash
npm run build
```

To preview the built static output locally:
```bash
npm run preview
```

---

## 🤝 Contributing

We welcome community pull requests and issue submissions:

| Goal | Issue Template | Description |
| :--- | :--- | :--- |
| **Fix Typo or Errata** | [📝 Content Typo or Inaccuracy](https://github.com/arjit-32/csprimer/issues/new?template=content_issue.yml) | Report wording typos, technical corrections, or broken code snippets. |
| **Request / Discussion** | [💬 General Request / Discussion](https://github.com/arjit-32/csprimer/issues/new?template=topic_request.yml) | Propose a course/topic, suggest a project series, or discuss ideas. |
| **Platform Bug** | [🐛 Bug Report (Site or CMS)](https://github.com/arjit-32/csprimer/issues/new?template=bug_report.yml) | Report bugs in the public website, reader, visualizers, editor, or local CMS. |

Please review our **[CONTRIBUTING.md](CONTRIBUTING.md)** and **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** before submitting.

---

## 📄 License & Terms

All rights reserved. Copyright © 2026 CSPrimer.

The platform architecture, interactive visualizers, code editor implementation, and educational content are proprietary assets created and maintained by Arjit Sharma. Community contributions submitted via issues and pull requests are welcomed under the repository's contributing terms. Unauthorized mass reproduction, scraping, or commercial reselling is strictly prohibited.
