---
title: DSA Code Templates in Java
meta_title: Java DSA Templates for Interviews | CS Primer
description: Short, correct, copy-ready Java skeletons for the patterns that cover most DSA problems, from binary search to Dijkstra and union-find.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Most DSA problems are a known pattern plus a twist. This page keeps each pattern as a small Java skeleton so that you only write the twist. Library details are in java-collections-cheatsheet; testing a solution locally is in java-writing-dsa-solutions.

All snippets assume:

```java
import java.util.*;
import java.util.function.*;
```

Helper types used below:

```java
class ListNode { int val; ListNode next; ListNode(int val) { this.val = val; } }
class TreeNode { int val; TreeNode left, right; TreeNode(int val) { this.val = val; } }
```

---
## Binary search

**Classic: find an exact value in a sorted array.**

```java
static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;          // never (lo + hi) / 2: it can overflow
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
```

**Lower bound: first index with `a[i] >= target`** (insertion point; `a.length` if none).

```java
static int lowerBound(int[] a, int target) {
    int lo = 0, hi = a.length;                 // hi is exclusive
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= target) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

**First true: binary search on the answer.** Use it when "can we do it with value `x`?" is false, false, ..., true, true.

```java
// Smallest x in [lo, hi] with ok(x) true; hi + 1 if none.
static int firstTrue(int lo, int hi, IntPredicate ok) {
    int l = lo, r = hi + 1;
    while (l < r) {
        int mid = l + (r - l) / 2;
        if (ok.test(mid)) r = mid; else l = mid + 1;
    }
    return l;
}
// smallest x with x * x >= n:
// firstTrue(1, 46341, x -> (long) x * x >= n)
```

---
## Two pointers

**Sorted array: pair with a given sum.**

```java
static int[] twoSumSorted(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return new int[]{l, r};
        if (s < target) l++; else r--;
    }
    return new int[]{-1, -1};
}
```

---
## Sliding window

**Variable window with a count array: longest substring without repeating characters.**

```java
static int longestUnique(String s) {
    int[] cnt = new int[128];
    int best = 0, l = 0;
    for (int r = 0; r < s.length(); r++) {
        cnt[s.charAt(r)]++;
        while (cnt[s.charAt(r)] > 1) cnt[s.charAt(l++)]--;   // shrink until valid
        best = Math.max(best, r - l + 1);
    }
    return best;
}
```

**Variable window with a map: longest substring with at most `k` distinct characters.**

```java
static int longestAtMostKDistinct(String s, int k) {
    Map<Character, Integer> cnt = new HashMap<>();
    int best = 0, l = 0;
    for (int r = 0; r < s.length(); r++) {
        cnt.merge(s.charAt(r), 1, Integer::sum);
        while (cnt.size() > k) {
            char c = s.charAt(l++);
            if (cnt.merge(c, -1, Integer::sum) == 0) cnt.remove(c);
        }
        best = Math.max(best, r - l + 1);
    }
    return best;
}
```

**Fixed window of size `k`: maximum sum.**

```java
static int maxWindowSum(int[] a, int k) {          // requires 1 <= k <= a.length
    int sum = 0, best = Integer.MIN_VALUE;
    for (int i = 0; i < a.length; i++) {
        sum += a[i];
        if (i >= k) sum -= a[i - k];               // element leaving the window
        if (i >= k - 1) best = Math.max(best, sum);
    }
    return best;
}
```

---
## Prefix sums

**Range sum in O(1) after O(n) setup.**

```java
long[] prefix = new long[a.length + 1];
for (int i = 0; i < a.length; i++) prefix[i + 1] = prefix[i] + a[i];
long rangeSum = prefix[r + 1] - prefix[l];         // sum of a[l..r]
```

**Count subarrays with sum `k` (works with negatives).**

```java
static int subarraySumK(int[] a, int k) {
    Map<Integer, Integer> seen = new HashMap<>();
    seen.put(0, 1);                                // empty prefix
    int sum = 0, count = 0;
    for (int x : a) {
        sum += x;
        count += seen.getOrDefault(sum - k, 0);
        seen.merge(sum, 1, Integer::sum);
    }
    return count;
}
```

---
## Monotonic stack and deque

**Next greater element (stack of indices with decreasing values).**

```java
static int[] nextGreater(int[] a) {
    int[] res = new int[a.length];
    Arrays.fill(res, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i < a.length; i++) {
        while (!st.isEmpty() && a[st.peek()] < a[i]) res[st.pop()] = a[i];
        st.push(i);
    }
    return res;
}
```

**Sliding window maximum (deque of indices with decreasing values).**

```java
static int[] maxSlidingWindow(int[] a, int k) {    // requires 1 <= k <= a.length
    if (a.length == 0) return new int[0];
    int[] res = new int[a.length - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();
    for (int i = 0; i < a.length; i++) {
        while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();      // out of window
        while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();      // dominated
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = a[dq.peekFirst()];
    }
    return res;
}
```

---
## Linked list

```java
static ListNode reverse(ListNode head) {            // iterative reverse
    ListNode prev = null;
    while (head != null) {
        ListNode next = head.next;
        head.next = prev;
        prev = head;
        head = next;
    }
    return prev;
}

static ListNode middle(ListNode head) {             // fast / slow pointers
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    return slow;                                    // second middle for even length
}

static boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) return true;
    }
    return false;
}

static ListNode mergeSorted(ListNode a, ListNode b) {   // dummy-node pattern
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else                { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;
    return dummy.next;
}
```

Use a dummy head whenever the real head might be removed or replaced.

---
## Binary tree

**Recursive DFS: pre-order, in-order and post-order differ only in where you record the node.**

```java
static void dfs(TreeNode n, List<Integer> pre, List<Integer> in, List<Integer> post) {
    if (n == null) return;
    pre.add(n.val);
    dfs(n.left, pre, in, post);
    in.add(n.val);
    dfs(n.right, pre, in, post);
    post.add(n.val);
}

static int height(TreeNode n) { return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right)); }
```

**Iterative in-order with an explicit stack** (avoids deep recursion on skewed trees).

```java
static List<Integer> inorder(TreeNode root) {
    List<Integer> out = new ArrayList<>();
    Deque<TreeNode> st = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop();
        out.add(cur.val);
        cur = cur.right;
    }
    return out;
}
```

**BFS level order.**

```java
static List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>();
    q.offer(root);
    while (!q.isEmpty()) {
        int size = q.size();                        // nodes in this level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode n = q.poll();
            level.add(n.val);
            if (n.left != null) q.offer(n.left);
            if (n.right != null) q.offer(n.right);
        }
        res.add(level);
    }
    return res;
}
```

---
## Graphs

**Build an adjacency list from an edge list.**

```java
int n = 5;
int[][] edges = {{0, 1}, {1, 2}, {0, 3}};
List<List<Integer>> g = new ArrayList<>();
for (int i = 0; i < n; i++) g.add(new ArrayList<>());
for (int[] e : edges) {
    g.get(e[0]).add(e[1]);
    g.get(e[1]).add(e[0]);                          // delete this line for a directed graph
}
```

**Weighted edges: use a small record** (records are covered in java-oops-intro).

```java
record Edge(int to, int w) {}
List<List<Edge>> wg = new ArrayList<>();
for (int i = 0; i < n; i++) wg.add(new ArrayList<>());
wg.get(0).add(new Edge(1, 7));                      // 0 -> 1 with weight 7
```

**DFS, recursive and iterative.**

```java
static void dfs(List<List<Integer>> g, int u, boolean[] seen) {
    seen[u] = true;
    for (int v : g.get(u)) if (!seen[v]) dfs(g, v, seen);
}

static void dfsIterative(List<List<Integer>> g, int start) {
    boolean[] seen = new boolean[g.size()];
    Deque<Integer> st = new ArrayDeque<>();
    st.push(start);
    while (!st.isEmpty()) {
        int u = st.pop();
        if (seen[u]) continue;
        seen[u] = true;
        for (int v : g.get(u)) if (!seen[v]) st.push(v);
    }
}
```

Count connected components: loop over every node, and each time you find an unseen one, call `dfs` and add 1. Very deep recursion can overflow the stack; see java-recursion-memoization.

**Grid BFS: shortest path from top-left to bottom-right (0 = open, 1 = wall).**

```java
static int shortestPath(int[][] grid) {
    if (grid.length == 0) return -1;
    int m = grid.length, n = grid[0].length;
    if (grid[0][0] == 1 || grid[m - 1][n - 1] == 1) return -1;
    int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    boolean[][] seen = new boolean[m][n];
    Queue<int[]> q = new ArrayDeque<>();
    q.offer(new int[]{0, 0, 0});                    // row, col, distance
    seen[0][0] = true;
    while (!q.isEmpty()) {
        int[] cur = q.poll();
        if (cur[0] == m - 1 && cur[1] == n - 1) return cur[2];
        for (int[] d : dirs) {
            int r = cur[0] + d[0], c = cur[1] + d[1];
            if (r < 0 || c < 0 || r >= m || c >= n || grid[r][c] == 1 || seen[r][c]) continue;
            seen[r][c] = true;                      // mark when enqueuing, not when polling
            q.offer(new int[]{r, c, cur[2] + 1});
        }
    }
    return -1;
}
```

**Topological sort (Kahn's algorithm). Returns an empty list if there is a cycle.**

```java
static List<Integer> topoSort(int n, int[][] edges) {   // edge {a, b} means a before b
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    int[] indeg = new int[n];
    for (int[] e : edges) { g.get(e[0]).add(e[1]); indeg[e[1]]++; }

    Queue<Integer> q = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);

    List<Integer> order = new ArrayList<>();
    while (!q.isEmpty()) {
        int u = q.poll();
        order.add(u);
        for (int v : g.get(u)) if (--indeg[v] == 0) q.offer(v);
    }
    return order.size() == n ? order : new ArrayList<>();
}
```

**Dijkstra: shortest paths from `src` with non-negative weights.**

```java
// g.get(u) holds {v, weight} pairs
static int[] dijkstra(List<List<int[]>> g, int src) {
    int[] dist = new int[g.size()];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
    pq.offer(new int[]{src, 0});                    // {node, distance}
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int u = cur[0], d = cur[1];
        if (d > dist[u]) continue;                  // stale entry
        for (int[] e : g.get(u)) {
            int nd = d + e[1];
            if (nd < dist[e[0]]) {
                dist[e[0]] = nd;
                pq.offer(new int[]{e[0], nd});
            }
        }
    }
    return dist;                                    // unreachable nodes stay Integer.MAX_VALUE
}
```

**Union-Find (disjoint set) with path compression and union by rank.**

```java
class UnionFind {
    private final int[] parent, rank;
    private int components;

    UnionFind(int n) {
        parent = new int[n];
        rank = new int[n];
        components = n;
        for (int i = 0; i < n; i++) parent[i] = i;
    }

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];          // path halving
            x = parent[x];
        }
        return x;
    }

    boolean union(int a, int b) {                   // false if already connected
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (rank[ra] < rank[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) rank[ra]++;
        components--;
        return true;
    }

    int components() { return components; }
}
```

---
## Trie

```java
class Trie {
    private static class Node {
        Node[] next = new Node[26];                 // use Map<Character, Node> for larger alphabets
        boolean end;
    }
    private final Node root = new Node();

    void insert(String word) {
        Node cur = root;
        for (char ch : word.toCharArray()) {
            int i = ch - 'a';
            if (cur.next[i] == null) cur.next[i] = new Node();
            cur = cur.next[i];
        }
        cur.end = true;
    }

    boolean search(String word)     { Node n = find(word); return n != null && n.end; }
    boolean startsWith(String pre)  { return find(pre) != null; }

    private Node find(String s) {
        Node cur = root;
        for (char ch : s.toCharArray()) {
            cur = cur.next[ch - 'a'];
            if (cur == null) return null;
        }
        return cur;
    }
}
```

---
## Heaps

**k-th largest element: keep a min-heap of size `k`.**

```java
static int kthLargest(int[] a, int k) {             // requires 1 <= k <= a.length
    PriorityQueue<Integer> minHeap = new PriorityQueue<>();
    for (int x : a) {
        minHeap.offer(x);
        if (minHeap.size() > k) minHeap.poll();     // drop the smallest
    }
    return minHeap.peek();
}
```

**Custom ordering with a record: highest priority first, ties by smaller time.**

```java
record Task(String name, int priority, int time) {}

PriorityQueue<Task> pq = new PriorityQueue<>(
        Comparator.comparingInt(Task::priority).reversed()
                  .thenComparingInt(Task::time));
pq.offer(new Task("a", 1, 5));
pq.offer(new Task("b", 3, 9));
pq.offer(new Task("c", 3, 2));
pq.poll().name();   // "c"   (priority 3, time 2)
pq.poll().name();   // "b"
pq.poll().name();   // "a"
```

A max-heap of integers is `new PriorityQueue<>(Collections.reverseOrder())`.

---
## Intervals

**Merge overlapping intervals.**

```java
static int[][] merge(int[][] intervals) {
    if (intervals.length == 0) return new int[0][];
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));   // by start
    List<int[]> out = new ArrayList<>();
    int[] cur = intervals[0];
    for (int i = 1; i < intervals.length; i++) {
        if (intervals[i][0] <= cur[1]) cur[1] = Math.max(cur[1], intervals[i][1]);
        else { out.add(cur); cur = intervals[i]; }
    }
    out.add(cur);
    return out.toArray(new int[0][]);
}
```

---
## Backtracking

Always add a **copy** of the path to the result (`new ArrayList<>(path)`), because the same `path` list keeps changing.

**Subsets.**

```java
static List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    backtrack(nums, 0, new ArrayList<>(), res);
    return res;
}

private static void backtrack(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);                          // choose
        backtrack(nums, i + 1, path, res);          // explore
        path.remove(path.size() - 1);               // un-choose (removes by index)
    }
}
// subsets(new int[]{1, 2}) -> [[], [1], [1, 2], [2]]
```

**Permutations.**

```java
static void permute(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> res) {
    if (path.size() == nums.length) { res.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        path.add(nums[i]);
        permute(nums, used, path, res);
        path.remove(path.size() - 1);
        used[i] = false;
    }
}
// call: permute(nums, new boolean[nums.length], new ArrayList<>(), res);
```

---
## Dynamic programming

**1D bottom-up: house robber (max sum with no two adjacent).**

```java
static int rob(int[] a) {
    int n = a.length;
    if (n == 0) return 0;
    if (n == 1) return a[0];
    int[] dp = new int[n];
    dp[0] = a[0];
    dp[1] = Math.max(a[0], a[1]);
    for (int i = 2; i < n; i++) dp[i] = Math.max(dp[i - 1], dp[i - 2] + a[i]);
    return dp[n - 1];
}
```

**1D with a sentinel: minimum coins.**

```java
static int coinChange(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, amount + 1);                    // "infinity" that cannot overflow when +1
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}
```

**2D: longest common subsequence.**

```java
static int lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];             // row/col 0 = empty prefix
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                    ? dp[i - 1][j - 1] + 1
                    : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[m][n];
}
```

---
## LRU cache

```java
class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LRUCache(int capacity) {
        super(capacity, 0.75f, true);               // true = order by access, not insertion
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;                   // called after every put
    }
}

// LRUCache<Integer, String> c = new LRUCache<>(2);
// c.put(1, "a"); c.put(2, "b"); c.get(1); c.put(3, "c");
// c.keySet() -> [1, 3]   (key 2 was least recently used and was evicted)
```

---
## Edge-case checklist

- Empty array, empty string, `null` head or root.
- A single element, or `n = 1` in graph and DP problems.
- Negative numbers and zeros (they break greedy shortcuts and prefix-sum assumptions).
- Overflow: use `long` for sums and products, and `Integer.MAX_VALUE + 1` wraps to a negative number.
- Duplicates (sets, sorting ties, permutation pruning).
- Off-by-one: is the end index inclusive or exclusive?

Common Java-specific mistakes are listed in java-dsa-pitfalls.
