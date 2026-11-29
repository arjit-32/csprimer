# CSPrimer Algorithm Visualizer — LLM Generator Prompt & Guide

> **Purpose**: Use this file as a system prompt or context document for any LLM (Gemini, Claude, GPT-4, etc.) to convert any DSA problem solution code into a clean, idiomatic, ready-to-run TypeScript visualization file for the CSPrimer visualizer engine.

---

## 1. Quick Copy-Paste Prompt for LLMs

When generating a visualizer from your code, copy and paste the block below into your AI chat, attaching this guide:

```markdown
You are an expert algorithm visualization engineer for CSPrimer.
Your task is to convert the following algorithm solution into a production-grade CSPrimer TypeScript visualizer file.

Follow these strict requirements:
1. File path: `src/problems/algorithms/<slug-id>.ts`
2. Enforce Kebab-Case Slug: The problem ID must be a lowercase slug (e.g. `01-running-sum`, `two-sum`, `ship-within-days`).
3. Multi-Data Structure Support: You can display multiple data structures concurrently in the same step (e.g., multiple arrays `arrays: [...]`, array + hashmap, array + stack, multiple linked lists).
4. No Visual Bloat: If search space or numbers are large (e.g., 10 to 55), NEVER generate a 46-box array blowout. Use meaningful checkpoints or multi-tier adaptive arrays.
5. Clean Step Metadata:
   - `title`: Short imperative action (e.g. "Compare nums[mid] with target"). Omit generic "Step 0" labels.
   - `codeLine`: Valid Java code executing at this step. Omit generic placeholder comments.
   - `variables`: Key-value runtime state pills (e.g. `{ low: 10, high: 55, mid: 32 }`).
   - `description`: Plain-English explanation (optional; omit if code and variables are self-explanatory).
6. Pointer Colors: Choose from `'blue'` | `'purple'` | `'amber'` | `'emerald'` | `'rose'` | `'cyan'`.
7. Cell Highlights: Choose from `'current'` (blue) | `'compare'` (amber) | `'match'` / `'found'` (green) | `'window'` (indigo) | `'visited'` (slate).

Here is the problem details and code:
- Problem Title: <Problem Title>
- Slug ID: <slug-id>
- Category: <Category e.g. Arrays, Sliding Window, Two Pointers, Trees, Graphs, DP>
- Solution Code:
```java
// Paste your solution code here
```
```

---

## 2. File Architecture & Anatomy

Every visualizer file is a self-contained TypeScript module located at:
`src/problems/algorithms/<slug-id>.ts`

```typescript
import type { AlgorithmDefinition, ExecutionStep } from './types';
import { StepBuilder } from './builder';

export const algoIdentifier: AlgorithmDefinition = {
  id: 'slug-id',                     // Enforced kebab-case slug (e.g. '01-running-sum', 'two-sum')
  title: 'Two Sum',                  // Human-readable title
  category: 'Hash Map',              // Topic/Category (Arrays, Two Pointers, Sliding Window, DP, etc.)
  description: 'Find two numbers that add up to target using a hash map.',
  visualizationTypes: ['array', 'hashmap'], // Primary visualizer modes
  defaultInputs: {
    nums: [2, 7, 11, 15],
    target: 9
  },
  inputSchema: [
    {
      name: 'nums',
      label: 'Numbers Array',
      type: 'number-array',
      defaultValue: [2, 7, 11, 15],
      placeholder: '2, 7, 11, 15'
    },
    {
      name: 'target',
      label: 'Target Sum',
      type: 'number',
      defaultValue: 9
    }
  ],
  generateSteps: (inputs: Record<string, any>): ExecutionStep[] => {
    const builder = new StepBuilder();
    const nums: number[] = inputs.nums || [2, 7, 11, 15];
    const target: number = inputs.target ?? 9;

    // --- STEP GENERATION LOGIC GOES HERE ---

    return builder.build();
  }
};

export default algoIdentifier;
```

---

## 3. StepBuilder API & Shorthands

### Step Configuration Object (`builder.step({ ... })`)

| Property | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` (optional) | Step action title (e.g. `"Check complement in Map"`). Omit if obvious. |
| `codeLine` | `string` (optional) | Exact line of Java code (e.g. `if (map.containsKey(diff))`). |
| `variables` | `Record<string, any>` | Runtime state pills shown above step (e.g. `{ i: 1, num: 7, complement: 2 }`). |
| `description` | `string` (optional) | Detailed explanation. Omit if visual feel alone conveys the intuition. |
| `array` | `SimpleArrayConfig` | Single array state (see below). |
| `arrays` | `SimpleArrayConfig[]` | **Multiple arrays** concurrently rendered (e.g. Input, Auxiliary, Output). |
| `hashmap` | `HashMapState` | Hash map entries and search query. |
| `hashmaps` | `HashMapState[]` | **Multiple hashmaps** in one step. |
| `linkedList` | `LinkedListState` | Singly linked list nodes and pointers. |
| `linkedLists`| `LinkedListState[]`| **Multiple linked lists** (e.g. `list1`, `list2`, `merged`). |
| `stack` | `StackQueueState` | LIFO stack items (`[BOTTOM ... TOP]`). |
| `queue` | `StackQueueState` | FIFO queue items (`[FRONT ... REAR]`). |
| `tree` | `TreeState` | Binary tree nodes and current active node. |
| `dpTable` | `DPTableState` | 1D / 2D DP grid with cell highlights and formulas. |

---

### Data Structure Configurations

#### A. Single & Multiple Arrays
```typescript
// Single Array
builder.step({
  array: {
    label: 'Numbers',
    values: [2, 7, 11, 15],
    pointers: [
      { name: 'i', index: 1, color: 'blue' }
    ],
    highlights: [
      { index: 1, state: 'current' },
      { index: 0, state: 'match' }
    ],
    window: { start: 0, end: 1 } // Subarray bracket
  }
});

// Multiple Arrays (e.g. Binary Search Search Space + Daily Loads)
builder.step({
  arrays: [
    {
      label: 'Packages',
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      highlights: [{ index: 0, state: 'visited' }]
    },
    {
      label: 'Daily Loads (Limit = 15)',
      values: [15, 15, 14, 11],
      pointers: [{ name: 'day', index: 2, color: 'amber' }]
    },
    {
      label: 'Search Space [low .. high]',
      values: [10, 15, 32, 55],
      pointers: [
        { name: 'low', index: 0, color: 'blue' },
        { name: 'mid', index: 1, color: 'purple' },
        { name: 'high', index: 3, color: 'rose' }
      ]
    }
  ]
});
```

#### B. Pointers & Highlights Reference
- **Pointer Colors**:
  - `'blue'`: Primary pointer (`i`, `low`, `left`, `head`).
  - `'purple'`: Secondary pointer (`j`, `high`, `right`, `mid`).
  - `'amber'`: Temporary, candidate, or accumulator pointer (`k`, `curr`).
  - `'emerald'`: Match / Success pointer (`found`, `target`).
  - `'rose'`: Boundary / Limit pointer (`max`, `limit`).
  - `'cyan'`: Auxiliary pointer (`fast`, `peek`).
- **Highlight States**:
  - `'current'`: Blue cell background. Currently inspected element.
  - `'compare'`: Amber cell background. Comparison between elements.
  - `'match'` / `'found'`: Green cell background. Target found or matched.
  - `'window'`: Indigo cell background. Element inside current active window.
  - `'visited'`: Slate/muted background. Already processed element.

#### C. HashMap
```typescript
builder.step({
  hashmap: {
    label: 'Seen Numbers (num → index)',
    entries: [
      { key: 2, value: 0 },
      { key: 7, value: 1, state: 'match' }
    ],
    searchKey: 2,           // Highlight query key
    searchResult: 'found'   // 'searching' | 'found' | 'not-found'
  }
});
```

#### D. Stack & Queue
```typescript
builder.step({
  stack: {
    label: 'Character Stack',
    items: ['(', '{', '['] // Top is rightmost '['
  }
});

builder.step({
  queue: {
    label: 'BFS Queue',
    items: [10, 20, 30]    // Front is leftmost 10
  }
});
```

#### E. Linked List
```typescript
builder.step({
  linkedList: {
    label: 'Singly Linked List',
    nodes: [
      { id: 0, value: 1, state: 'reversed' },
      { id: 1, value: 2, state: 'curr' },
      { id: 2, value: 3, state: 'next' }
    ],
    pointers: [
      { name: 'prev', nodeId: 0, color: 'purple' },
      { name: 'curr', nodeId: 1, color: 'blue' },
      { name: 'next', nodeId: 2, color: 'amber' }
    ]
  }
});
```

---

## 4. Best Practices for High Quality Visualizations

1. **Keep Step Counts Concise (10 to 40 steps)**
   Do not step through 500 loop iterations. Only record milestones:
   - Loop entry & pointer advancement.
   - Condition check (match vs mismatch).
   - State mutation (array update, map insertion, stack push/pop).
   - Final return / answer found.

2. **Synchronize Code Line, Variables, and Canvas**
   At every step:
   - `codeLine` shows what Java statement is running.
   - `variables` shows exact values at that instant.
   - Canvas reflects pointers and highlights matching that code line.

3. **Avoid Search Space Bloat**
   If an algorithm searches between 10 and 55, **never** output 46 boxes (`10, 11, 12, ... 55`).
   Instead, display the active bounds:
   `values: [low, mid, high]` with `low`, `mid`, `high` pointers, or show the current tested candidate.

---

## 5. Complete Reference Example: Two Sum

```typescript
import type { AlgorithmDefinition, ExecutionStep } from './types';
import { StepBuilder } from './builder';

export const twoSum: AlgorithmDefinition = {
  id: '02-two-sum',
  title: 'Two Sum',
  category: 'Hash Map',
  description: 'Find two indices in nums whose values sum up to target using an index HashMap.',
  visualizationTypes: ['array', 'hashmap'],
  defaultInputs: {
    nums: [2, 7, 11, 15],
    target: 9
  },
  inputSchema: [
    {
      name: 'nums',
      label: 'Numbers Array',
      type: 'number-array',
      defaultValue: [2, 7, 11, 15],
      placeholder: '2, 7, 11, 15'
    },
    {
      name: 'target',
      label: 'Target Sum',
      type: 'number',
      defaultValue: 9
    }
  ],
  generateSteps: (inputs: Record<string, any>): ExecutionStep[] => {
    const builder = new StepBuilder();
    const nums: number[] = inputs.nums || [2, 7, 11, 15];
    const target: number = inputs.target ?? 9;

    builder.step({
      title: 'Initialize Map',
      codeLine: 'Map<Integer, Integer> map = new HashMap<>();',
      variables: { target },
      array: { values: nums },
      hashmap: { entries: [] }
    });

    const map = new Map<number, number>();

    for (let i = 0; i < nums.length; i++) {
      const complement = target - nums[i];

      builder.step({
        title: `Inspect nums[${i}] = ${nums[i]}`,
        codeLine: 'int complement = target - nums[i];',
        variables: { i, 'nums[i]': nums[i], complement },
        array: {
          values: nums,
          pointers: [{ name: 'i', index: i, color: 'blue' }],
          highlights: [{ index: i, state: 'current' }]
        },
        hashmap: {
          entries: Array.from(map.entries()).map(([k, v]) => ({ key: k, value: v })),
          searchKey: complement,
          searchResult: map.has(complement) ? 'found' : 'searching'
        }
      });

      if (map.has(complement)) {
        const matchIdx = map.get(complement)!;
        builder.step({
          title: `Match Found! nums[${matchIdx}] + nums[${i}] = ${target}`,
          codeLine: 'return new int[] { map.get(complement), i };',
          variables: { result: `[${matchIdx}, ${i}]` },
          array: {
            values: nums,
            pointers: [
              { name: 'match', index: matchIdx, color: 'emerald' },
              { name: 'i', index: i, color: 'emerald' }
            ],
            highlights: [
              { index: matchIdx, state: 'match' },
              { index: i, state: 'match' }
            ]
          },
          hashmap: {
            entries: Array.from(map.entries()).map(([k, v]) => ({
              key: k,
              value: v,
              state: k === complement ? 'match' : 'default'
            })),
            searchKey: complement,
            searchResult: 'found'
          }
        });
        return builder.build();
      }

      map.set(nums[i], i);
      builder.step({
        title: `Store ${nums[i]} in Map`,
        codeLine: 'map.put(nums[i], i);',
        variables: { i, 'nums[i]': nums[i] },
        array: {
          values: nums,
          pointers: [{ name: 'i', index: i, color: 'blue' }],
          highlights: [{ index: i, state: 'visited' }]
        },
        hashmap: {
          entries: Array.from(map.entries()).map(([k, v]) => ({ key: k, value: v }))
        }
      });
    }

    return builder.build();
  }
};

export default twoSum;
```
