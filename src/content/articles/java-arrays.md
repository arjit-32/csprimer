---
title: Working with Arrays in Java
meta_title: Java Arrays- Programming Basics | CS Primer
description: Creating 1D, 2D and jagged arrays, the Arrays utility methods, sorting with comparators, copying correctly and converting to lists.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Arrays are the most-used structure in DSA problems. They have a fixed size, constant-time indexing and the best memory efficiency in Java, so know their utilities well.

## Creating Arrays

```java
int[] a = new int[5];             // [0, 0, 0, 0, 0]  default values
int[] b = {1, 2, 3};              // with values
int[] c = new int[]{4, 5, 6};     // same, usable inside return / arguments
boolean[] seen = new boolean[10]; // all false
String[] names = new String[3];   // all null
```

Defaults: `0` for numbers, `false` for `boolean`, `'\u0000'` for `char`, `null` for objects.

| Thing | Length |
|-------|--------|
| array | `a.length` (a field, no parentheses) |
| `String` | `s.length()` |
| `List` / `Map` / `Set` | `list.size()` |

Invalid index throws `ArrayIndexOutOfBoundsException`; a negative size throws `NegativeArraySizeException`. An array variable holds a **reference**, so `int[] d = a;` makes an alias, not a copy.

---
## 2D and Jagged Arrays

```java
int[][] grid = new int[3][4];           // 3 rows, 4 columns, zeros
int rows = grid.length, cols = grid[0].length;
int[][] m = {{1, 2}, {3, 4}};

int[][] jagged = new int[3][];          // rows of different lengths
for (int i = 0; i < 3; i++) jagged[i] = new int[i + 1];   // lengths 1, 2, 3

for (int i = 0; i < rows; i++)
    for (int j = 0; j < cols; j++) grid[i][j] = i * j;
```

A 2D array is an array of row arrays. **Memory:** an `int[10_000][10_000]` needs about 400 MB; check constraints before allocating.

---
## `java.util.Arrays` Cheatsheet

```java
import java.util.Arrays;

int[] a = {5, 2, 9, 1};
Arrays.sort(a);                              // [1, 2, 5, 9]
System.out.println(Arrays.toString(a));      // [1, 2, 5, 9]

int[] b = {9, 8, 7, 6};
Arrays.sort(b, 1, 3);                        // sorts indexes [1, 3) -> [9, 7, 8, 6]

int[] f = new int[4];
Arrays.fill(f, 7);                           // [7, 7, 7, 7]
Arrays.fill(f, 1, 3, 0);                     // [7, 0, 0, 7]

Arrays.copyOf(a, 6);                         // [1, 2, 5, 9, 0, 0]  pads with zeros
Arrays.copyOfRange(a, 1, 3);                 // [2, 5]              "to" is exclusive

Arrays.binarySearch(new int[]{1, 3, 5, 7}, 5);   // 2
Arrays.binarySearch(new int[]{1, 3, 5, 7}, 4);   // -3 = -(insertion point 2) - 1
```

The array must already be sorted for `binarySearch`.

**Equality and printing**

```java
int[] p = {1, 2}, q = {1, 2};
System.out.println(p == q);                  // false (different objects)
System.out.println(p.equals(q));             // false (also reference comparison)
System.out.println(Arrays.equals(p, q));     // true

int[][] g = {{1, 2}, {3, 4}};
System.out.println(Arrays.deepToString(g));  // [[1, 2], [3, 4]]
System.out.println(Arrays.deepEquals(g, new int[][]{{1, 2}, {3, 4}}));  // true
```

Printing an array directly (`System.out.println(a)`) shows an address like `[I@1b6d3586`; use `Arrays.toString`.

**Copy a range inside or between arrays**

```java
int[] src = {1, 2, 3, 4, 5}, dst = new int[5];
System.arraycopy(src, 1, dst, 0, 3);         // dst = [2, 3, 4, 0, 0]
```

**Stream helpers** (see `java-lambdas-streams-essentials`)

```java
int total = Arrays.stream(a).sum();          // 17
int max = Arrays.stream(a).max().getAsInt(); // 9
```

---
## Sorting with a Comparator

`Arrays.sort(arr, comparator)` only works on **object arrays** (`Integer[]`, `String[]`, `int[][]`), never on `int[]`.

```java
Integer[] boxed = {3, 1, 2};
Arrays.sort(boxed, Collections.reverseOrder());          // [3, 2, 1]  (import java.util.*)

int[][] intervals = {{5, 8}, {1, 3}, {2, 6}};
Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));   // by start: [[1,3],[2,6],[5,8]]
Arrays.sort(intervals, Comparator.comparingInt(x -> x[1]));       // by end
```

- Prefer `Integer.compare(x, y)` over `x - y`; subtraction can overflow.
- To sort an `int[]` in descending order: sort ascending, then reverse in place (below).

---
## Converting Between Arrays and Lists

```java
import java.util.*;
import java.util.stream.Collectors;

int[] a = {3, 1, 2};

List<Integer> list = new ArrayList<>();
for (int v : a) list.add(v);                                       // simplest
List<Integer> list2 = Arrays.stream(a).boxed().collect(Collectors.toList());
int[] back = list.stream().mapToInt(Integer::intValue).toArray();  // List<Integer> -> int[]

Integer[] boxed = {3, 1, 2};
List<Integer> view = Arrays.asList(boxed);   // fixed-size view backed by the array
```

**`Arrays.asList(int[])` pitfall:** with a primitive array it returns a `List<int[]>` containing **one element** (the array), not a `List<Integer>`. It only works as expected with object arrays. The result also cannot grow (`add` throws `UnsupportedOperationException`).

---
## Copying and Filling Correctly

```java
int[] copy = a.clone();                  // independent copy of a 1D array

int[][] g = {{1, 2}, {3, 4}};
int[][] shallow = g.clone();             // rows are SHARED
shallow[0][0] = 99;                      // g[0][0] is now 99 as well

int[][] deep = new int[g.length][];
for (int i = 0; i < g.length; i++) deep[i] = g[i].clone();   // true copy
```

Filling a 2D array (common in DP tables):

```java
int[][] dp = new int[5][5];
for (int[] row : dp) Arrays.fill(row, -1);   // correct
// Arrays.fill(dp, -1);                      // compiles, but throws ArrayStoreException at runtime
// Arrays.fill(dp, new int[5]);              // bug: every row is the SAME array
```

---
## Array of Lists (Adjacency List)

```java
int n = 5;
List<Integer>[] adj = new ArrayList[n];      // unchecked warning is expected and harmless
for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
adj[0].add(1);
// new List<Integer>[n] is illegal: generic array creation
```

Alternative: `List<List<Integer>> adj = new ArrayList<>();` and add `new ArrayList<>()` n times.

---
## Swap and Reverse in Place

```java
static void swap(int[] a, int i, int j) {
    int t = a[i]; a[i] = a[j]; a[j] = t;
}

static void reverse(int[] a) {
    for (int i = 0, j = a.length - 1; i < j; i++, j--) swap(a, i, j);
}
```

Swapping two `int` variables inside a helper method does not work (pass-by-value); swap **array slots** instead. See `java-methods-functions`.
