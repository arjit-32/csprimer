---
title: Queue Interface
meta_title: Java Queue Interface Explained | CS Primer
description: Queue, Deque and PriorityQueue in Java - ArrayDeque as queue and stack, heaps with comparators, BFS, sliding window and k-th largest patterns.
series: java
categories: ["DSA"]
featured: false
draft: false
---

A `Queue` is **FIFO** (first in, first out). `Deque` (double-ended queue) works at both ends and doubles as a **stack**. `PriorityQueue` is a **heap**: it always gives you the smallest (or largest) element first. These three cover queues, stacks, BFS, sliding windows, heaps and Dijkstra.

![image.png](https://res.cloudinary.com/dwa6rcttw/image/upload/f_auto,q_auto,w_800/v1745530784/image_yipjxr.png)

## Queue methods: two families

| Action | Throws on failure | Returns special value |
|--------|-------------------|-----------------------|
| Insert at tail | `add(e)` | `offer(e)` |
| Remove head | `remove()` | `poll()` (null if empty) |
| Look at head | `element()` | `peek()` (null if empty) |

In DSA code use `offer` / `poll` / `peek`, and guard with `isEmpty()`.

```java
import java.util.*;

Queue<Integer> q = new ArrayDeque<>();   // best general-purpose queue
q.offer(1); q.offer(2); q.offer(3);      // head -> [1, 2, 3] <- tail
q.peek();                                // 1
q.poll();                                // 1
q.poll();                                // 2
q.size();                                // 1
q.isEmpty();                             // false
```

---
## Deque: both ends, and the stack

| End | Insert | Remove | Look |
|-----|--------|--------|------|
| Front | `offerFirst` / `addFirst` | `pollFirst` / `removeFirst` | `peekFirst` / `getFirst` |
| Back | `offerLast` / `addLast` | `pollLast` / `removeLast` | `peekLast` / `getLast` |

Stack methods work on the **front**: `push` = `addFirst`, `pop` = `removeFirst`, `peek` = `peekFirst`.

```java
Deque<Integer> stack = new ArrayDeque<>();
stack.push(1); stack.push(2); stack.push(3);
System.out.println(stack);     // [3, 2, 1]   top is on the LEFT
stack.peek();                  // 3  (null if empty)
stack.pop();                   // 3  (NoSuchElementException if empty)
```

Why not `java.util.Stack`? It is a legacy `Vector` subclass (synchronized, slower, prints bottom-first). `ArrayDeque` is faster and is the standard answer.

`ArrayDeque` does **not** accept `null`. `LinkedList` does, but then `poll()`/`peek()` returning `null` becomes ambiguous, and it uses more memory. Prefer `ArrayDeque`.

---
## BFS on a grid (queue of `int[]`)

```java
static int bfs(int[][] grid) {             // 0 = open, 1 = wall; (0,0) -> (R-1,C-1)
    int R = grid.length, C = grid[0].length;
    int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    boolean[][] seen = new boolean[R][C];
    Queue<int[]> q = new ArrayDeque<>();
    q.offer(new int[]{0, 0});
    seen[0][0] = true;
    int steps = 0;
    while (!q.isEmpty()) {
        for (int sz = q.size(); sz > 0; sz--) {          // one BFS level at a time
            int[] cur = q.poll();
            if (cur[0] == R - 1 && cur[1] == C - 1) return steps;
            for (int[] d : dirs) {
                int r = cur[0] + d[0], c = cur[1] + d[1];
                if (r < 0 || c < 0 || r >= R || c >= C || seen[r][c] || grid[r][c] == 1) continue;
                seen[r][c] = true;                       // mark when ENQUEUING
                q.offer(new int[]{r, c});
            }
        }
        steps++;
    }
    return -1;
}
```

## Monotonic deque: sliding window maximum

```java
static int[] maxSliding(int[] nums, int k) {
    int n = nums.length;
    int[] res = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();                  // indices; values decreasing
    for (int i = 0; i < n; i++) {
        if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();            // left the window
        while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();   // can never be max
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
    }
    return res;
}
// {1,3,-1,-3,5,3,6,7}, k = 3  ->  [3, 3, 5, 5, 6, 7]
```

---
## PriorityQueue (heap)

Min-heap by default. `offer`/`poll` are O(log n), `peek` is O(1).

```java
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());

minHeap.offer(20); minHeap.offer(10); minHeap.offer(15);
minHeap.peek();                   // 10
System.out.println(minHeap);      // [10, 20, 15]  <- internal heap array, NOT sorted!

while (!minHeap.isEmpty()) System.out.print(minHeap.poll() + " ");   // 10 15 20  (poll = sorted order)
```

Never rely on printing or iterating a `PriorityQueue` for sorted order; only `poll()` is ordered. `remove(Object)` and `contains` are O(n). Ties are broken arbitrarily. `null` is not allowed.

### Custom ordering

```java
// int[] {node, distance}, smallest distance first
PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
// equivalent: new PriorityQueue<>(Comparator.comparingInt((int[] a) -> a[1]));

// Max-heap of ints: use reverseOrder(), not (a, b) -> b - a (subtraction can overflow)

// Records make heap entries readable (Dijkstra)
record Edge(int to, int w) {}
PriorityQueue<Edge> heap = new PriorityQueue<>(Comparator.comparingInt(Edge::w));
```

More comparator patterns: `java-comparable-comparator`.

### Pattern: k-th largest with a size-k min-heap, O(n log k)

```java
static int kthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();     // holds the k largest seen so far
    for (int x : nums) {
        heap.offer(x);
        if (heap.size() > k) heap.poll();                    // drop the smallest
    }
    return heap.peek();
}
// kthLargest({3, 2, 1, 5, 6, 4}, 2)  ->  5
```

Build a heap from existing values in O(n) with `new PriorityQueue<>(list)`.

---
## Big-O summary

| Structure | Insert | Remove | Peek | Notes |
|-----------|--------|--------|------|-------|
| `ArrayDeque` | O(1) either end | O(1) either end | O(1) | no index access, no nulls |
| `LinkedList` | O(1) either end | O(1) either end | O(1) | allows null, more memory |
| `PriorityQueue` | O(log n) | O(log n) poll, O(n) `remove(Object)` | O(1) | heap order only |
