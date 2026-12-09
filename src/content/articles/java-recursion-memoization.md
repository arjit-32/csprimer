---
title: Recursion, Memoization and Backtracking in Java
meta_title: Java Recursion, Memoization and DP Templates | CS Primer
description: How the call stack limits recursion in Java, and ready-to-use memoization, tabulation and backtracking templates.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Recursion, dynamic programming and backtracking are most of a DSA course. This article covers what Java adds on top of the idea: stack limits, how to store memo tables, and how to avoid sharing mutable state by accident.

## The call stack

Every call pushes a frame (parameters, locals, return address) onto the thread's stack, and every return pops it.

```java
static long sumTo(int n) {          // sumTo(3)
    if (n == 0) return 0;           // frames: sumTo(3) -> sumTo(2) -> sumTo(1) -> sumTo(0)
    return n + sumTo(n - 1);        // then they return 0, 1, 3, 6 in reverse
}
```

The default stack is small: about 10,000 to 20,000 frames for simple methods. Going deeper throws `StackOverflowError`.

```java
sumTo(10);          // 55
sumTo(1_000_000);   // StackOverflowError
```

Space complexity of a recursive solution includes the depth of the call stack.

---

## When depth is too large (about 10^4 and above)

Typical cases: DFS on a skewed tree, a long linked structure, a path-shaped graph.

**Fix: iterative DFS with an explicit stack**

```java
static void dfs(List<List<Integer>> g, int start, boolean[] seen) {
    Deque<Integer> stack = new ArrayDeque<>();
    stack.push(start);
    seen[start] = true;
    while (!stack.isEmpty()) {
        int u = stack.pop();
        for (int v : g.get(u)) {
            if (!seen[v]) {
                seen[v] = true;
                stack.push(v);
            }
        }
    }
}
```

Java does not optimize tail recursion, so a "tail call" still uses a frame. Rewrite it as a loop when depth matters.

---

## Memoization (top-down)

If a recursive function is pure (same inputs give the same output) and calls repeat, store results. Choose the table by the state:

| State | Table |
|---|---|
| One small integer | `int[]` or `long[]` filled with -1 |
| Two small integers | `int[][]` filled with -1, or `Integer[][]` (null means "not computed") |
| Large or sparse state | `HashMap<Long, Integer>` with an encoded key |

```java
// Fibonacci: O(n) time instead of O(2^n)
static long[] memo = new long[91];
static { Arrays.fill(memo, -1); }

static long fib(int n) {
    if (n < 2) return n;
    if (memo[n] != -1) return memo[n];
    return memo[n] = fib(n - 1) + fib(n - 2);
}
// fib(50) -> 12586269025
```

Use -1 as "unvisited" only when -1 is not a valid answer. When any value can be valid, use `Integer[][]` or a separate `boolean[][] done`.

```java
// Grid paths with Integer[][]: null means "not computed yet"
static int paths(int r, int c, Integer[][] memo) {
    if (r == 0 || c == 0) return 1;
    if (memo[r][c] != null) return memo[r][c];
    return memo[r][c] = paths(r - 1, c, memo) + paths(r, c - 1, memo);
}
// paths(2, 2, new Integer[3][3]) -> 6
```

```java
// Two-string state (LCS): memo[i][j] = answer for suffixes a[i..] and b[j..]
static int lcs(String a, String b, int i, int j, int[][] memo) {
    if (i == a.length() || j == b.length()) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    if (a.charAt(i) == b.charAt(j)) return memo[i][j] = 1 + lcs(a, b, i + 1, j + 1, memo);
    return memo[i][j] = Math.max(lcs(a, b, i + 1, j, memo), lcs(a, b, i, j + 1, memo));
}

// Setup: int[][] memo = new int[a.length()][b.length()];
//        for (int[] row : memo) Arrays.fill(row, -1);
// lcs("abcde", "ace", 0, 0, memo) -> 3
```

### Encoding a state into a map key

```java
Map<Long, Integer> memo = new HashMap<>();
long key = (long) i * (m + 1) + j;     // unique for 0 <= j <= m
Integer cached = memo.get(key);
if (cached != null) return cached;
```

A `String` key such as `i + "," + j` also works but is much slower. For several values, see arrays as keys in java-dsa-pitfalls.

---

## Tabulation (bottom-up)

Fill the table from the smallest subproblems up. It uses no recursion, so there is no stack depth problem, and it makes space optimization easy.

```java
// Climbing stairs: dp[i] = dp[i-1] + dp[i-2]
static int climb(int n) {
    if (n <= 1) return 1;
    int prev2 = 1, prev1 = 1;           // rolling variables instead of a full array
    for (int i = 2; i <= n; i++) {
        int cur = prev1 + prev2;
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
// climb(5) -> 8
```

```java
// 0/1 knapsack with a 1D array: iterate capacity downwards so each item is used once
static int knapsack(int[] wt, int[] val, int W) {
    int[] dp = new int[W + 1];
    for (int i = 0; i < wt.length; i++) {
        for (int w = W; w >= wt[i]; w--) {
            dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
        }
    }
    return dp[W];
}
// knapsack(new int[]{1, 3, 4}, new int[]{15, 20, 30}, 4) -> 35
```

A 2D table `dp[i][j]` that only reads row `i - 1` can be reduced to one or two rows.

**Top-down or bottom-up?** Top-down is easier to write and only computes reachable states. Bottom-up is faster, avoids stack overflow, and allows rolling arrays.

---

## Backtracking template

Choose, explore, un-choose. Copy the path when you save it.

```java
static void subsets(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));                  // snapshot, not the live list
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);                           // choose
        subsets(nums, i + 1, path, res);             // explore
        path.remove(path.size() - 1);                // un-choose (remove by index)
    }
}
// subsets(new int[]{1, 2, 3}, 0, new ArrayList<>(), res)
// res -> [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
```

For permutations, track a `boolean[] used` instead of a `start` index and mark and unmark it around the recursive call. For pruning, return early when the partial path can no longer lead to an answer.

---

## Pass by value and recursion

Java passes primitives by value, so a recursive call cannot change your caller's `int`. Objects and arrays are shared through their reference.

```java
static void bad(int count) { count++; }              // the caller never sees this

static int[] counter = new int[1];                   // option 1: a one-element array
static int total = 0;                                // option 2: a field
// option 3: return the value and combine it in the caller (usually the cleanest)
static int countNodes(TreeNode n) {
    return n == null ? 0 : 1 + countNodes(n.left) + countNodes(n.right);
}
```

Because arrays and lists are shared, any change made in a deeper call stays after returning. That is why backtracking must undo its changes, and why a shared `visited` array needs resetting between independent searches. Reset static or field state at the start of each test case (see java-dsa-pitfalls).

---

## Complexity one-liners

| Recurrence | Result | Example |
|---|---|---|
| T(n) = T(n-1) + O(1) | O(n) | `sumTo`, linked list recursion |
| T(n) = 2T(n-1) + O(1) | O(2^n) | naive Fibonacci, subsets |
| T(n) = 2T(n/2) + O(n) | O(n log n) | merge sort |
| T(n) = T(n/2) + O(1) | O(log n) | binary search |
| Memoized | states x work per state | LCS: O(n * m) |
| Permutations | O(n! * n) | generating all orderings |

Recursion space is the maximum depth of the call stack, plus any memo table.

Related reading: java-numbers-math-bits for modulo in DP counts, and java-collections-cheatsheet for `Deque` and `Map` methods used above.
