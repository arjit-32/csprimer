---
title: Collections Cheat Sheet for Problem Solving
meta_title: Java Collections Cheat Sheet for DSA | CS Primer
description: A one-page guide to picking the right Java data structure, its time complexity, conversions, sorting and the one-liners you reach for every day.
series: java
categories: ["DSA"]
featured: false
draft: false
---

In an interview you have a few seconds to decide which structure to reach for. This page is the decision guide, the complexity table, and the idioms you will type over and over. Details of each interface are in java-list-interface, java-queue-interface, java-set-interface and java-map-interface.

```java
import java.util.*;
```

---
## Which structure for which problem?

| You need | Use | Declare as |
|----------|-----|-----------|
| Stack (LIFO) | `ArrayDeque` | `Deque<Integer> st = new ArrayDeque<>();` |
| Queue (FIFO), BFS | `ArrayDeque` | `Queue<int[]> q = new ArrayDeque<>();` |
| Both ends, sliding window max | `ArrayDeque` | `Deque<Integer> dq = new ArrayDeque<>();` |
| Always get the smallest / largest | `PriorityQueue` | `PriorityQueue<Integer> pq = new PriorityQueue<>();` |
| "Have I seen this?" / dedupe | `HashSet` | `Set<Integer> seen = new HashSet<>();` |
| Count or look up by key | `HashMap` | `Map<String, Integer> freq = new HashMap<>();` |
| Sorted keys, floor / ceiling, range queries | `TreeMap` / `TreeSet` | `TreeMap<Integer, String> tm = new TreeMap<>();` |
| Keep insertion order, or LRU cache (see java-map-interface) | `LinkedHashMap` | `Map<K, V> m = new LinkedHashMap<>();` |
| Dynamic array, index access | `ArrayList` | `List<Integer> list = new ArrayList<>();` |
| Graph adjacency | list of lists | `List<List<Integer>> g = new ArrayList<>();` |
| Grid | 2D array | `int[][] grid = new int[m][n];` |
| Visited flags | `boolean[]` (or `BitSet` for huge ranges) | `boolean[] seen = new boolean[n];` |
| Union-Find | `int[]` parent array | `int[] parent = new int[n];` |
| Fixed small alphabet counts | `int[26]` or `int[128]` | `int[] cnt = new int[26];` |

Notes:
- Declare with the **interface** on the left (`Map`, `List`, `Deque`), the implementation on the right. Switching implementation later is then a one-word change.
- Do not use the legacy `Stack` class. Use `ArrayDeque` (`push`, `pop`, `peek`).
- `ArrayDeque` and `PriorityQueue` reject `null` elements.
- `Integer` objects compare with `.equals()`, not `==`. `==` only works reliably for values from -128 to 127.

---
## Time complexity

`n` is the number of elements. "Amortized" means occasional resizes average out.

| Structure | Add | Get / contains | Remove | Notes |
|-----------|-----|----------------|--------|-------|
| `ArrayList` | end: O(1) amortized; index: O(n) | `get(i)`: O(1); `contains`: O(n) | end: O(1); index: O(n) | Best default list |
| `LinkedList` | ends: O(1) | `get(i)`: O(n); `contains`: O(n) | ends: O(1) | Rarely better than `ArrayDeque` |
| `ArrayDeque` | both ends: O(1) | peek ends: O(1); `contains`: O(n) | both ends: O(1) | No index access |
| `PriorityQueue` | `offer`: O(log n) | `peek`: O(1); `contains`: O(n) | `poll`: O(log n); `remove(x)`: O(n) | Building from a collection: O(n) |
| `HashSet` / `HashMap` | O(1) average | O(1) average | O(1) average | Iteration order is unspecified |
| `LinkedHashMap` | O(1) | O(1) | O(1) | Keeps insertion (or access) order |
| `TreeSet` / `TreeMap` | O(log n) | O(log n) | O(log n) | Sorted; `floor`, `ceiling`, `first`, `last` in O(log n) |
| `Arrays.sort(int[])` | | | O(n log n) | Dual-pivot quicksort |
| `Arrays.sort(T[])`, `list.sort` | | | O(n log n) | Stable merge sort (TimSort) |

---
## Creating collections

```java
// Copy constructors: build from another collection
List<Integer> copy      = new ArrayList<>(other);
Set<Integer> unique     = new HashSet<>(list);
Map<String, Integer> m2 = new HashMap<>(map);
PriorityQueue<Integer> heap = new PriorityQueue<>(list);   // O(n) heapify
Deque<Integer> dq       = new ArrayDeque<>(list);

// Sub-list is a VIEW, copy it if you will change either side
List<Integer> part = new ArrayList<>(list.subList(1, 4));  // indices 1..3

// Arrays
int[] c1 = a.clone();
int[] c2 = Arrays.copyOf(a, a.length);
int[] c3 = Arrays.copyOfRange(a, 2, 5);          // indices 2..4
int[][] deep = new int[g.length][];
for (int i = 0; i < g.length; i++) deep[i] = g[i].clone();   // clone() on int[][] is shallow

// Initial capacity avoids resizing when you know the size
List<Integer> big = new ArrayList<>(100_000);

// Immutable factories (cannot be modified, no nulls)
List<Integer> l = List.of(1, 2, 3);
Set<String> s   = Set.of("a", "b");
Map<String, Integer> m = Map.of("a", 1, "b", 2);
// l.add(4) throws UnsupportedOperationException

// Fixed-size view over an array: set() works, add()/remove() throw
List<Integer> view = Arrays.asList(1, 2, 3);
```

Adjacency list, two ways:

```java
List<List<Integer>> g = new ArrayList<>();
for (int i = 0; i < n; i++) g.add(new ArrayList<>());

@SuppressWarnings("unchecked")
List<Integer>[] g2 = new ArrayList[n];           // generic arrays need this cast
for (int i = 0; i < n; i++) g2[i] = new ArrayList<>();
```

---
## Conversion matrix

| From | To | Code |
|------|----|------|
| `int[]` | `List<Integer>` | `Arrays.stream(a).boxed().toList()` (see java-lambdas-streams-essentials) |
| `Integer[]` | `List<Integer>` | `new ArrayList<>(Arrays.asList(arr))` |
| `List<Integer>` | `int[]` | `list.stream().mapToInt(Integer::intValue).toArray()` |
| `List<Integer>` | `Integer[]` | `list.toArray(new Integer[0])` |
| `List<String>` | `String[]` | `list.toArray(new String[0])` |
| `List` | `Set` | `new HashSet<>(list)` |
| `Set` | `List` | `new ArrayList<>(set)` |
| `Map` keys / values | `List` | `new ArrayList<>(map.keySet())`, `new ArrayList<>(map.values())` |
| `String` | `char[]` | `s.toCharArray()` |
| `char[]` | `String` | `new String(chars)` or `String.valueOf(chars)` |
| `String` | `String[]` of words | `s.split(" ")` |
| `String[]` / list | one `String` | `String.join(",", list)` |
| `char` | `int` digit | `c - '0'` |
| `int` digit | `char` | `(char) ('0' + d)` |
| `String` | `int` | `Integer.parseInt(s)` |
| `int` | `String` | `String.valueOf(n)` or `Integer.toString(n)` |

---
## Sorting

```java
Arrays.sort(a);                         // int[] ascending
Arrays.sort(a, 2, 6);                   // only indices 2..5 (end is exclusive)

Integer[] boxed = {3, 1, 2};
Arrays.sort(boxed, Collections.reverseOrder());     // descending needs Integer[], not int[]

String[] words = {"pear", "fig", "apple"};
Arrays.sort(words);                                  // alphabetical
Arrays.sort(words, Comparator.comparingInt(String::length));  // by length

List<Integer> list = new ArrayList<>(List.of(3, 1, 2));
Collections.sort(list);                 // or list.sort(null)
list.sort(Comparator.reverseOrder());   // [3, 2, 1]

int[][] iv = {{3, 4}, {1, 2}};
Arrays.sort(iv, (x, y) -> Integer.compare(x[0], y[0]));         // by start
```

Object sorts are stable (equal elements keep their relative order). Never write `a[0] - b[0]` as a comparator; use `Integer.compare`. For `int[]` descending, sort ascending and reverse the array. Multi-key sorts and more recipes are in `java-comparable-comparator`.

---
## TreeMap and TreeSet navigation

Use these for "closest value", "next larger", "count in range" problems. All run in O(log n).

| Question | `TreeSet` | `TreeMap` |
|----------|-----------|-----------|
| largest <= x | `floor(x)` | `floorKey(x)` / `floorEntry(x)` |
| smallest >= x | `ceiling(x)` | `ceilingKey(x)` / `ceilingEntry(x)` |
| largest < x / smallest > x | `lower(x)` / `higher(x)` | `lowerKey(x)` / `higherKey(x)` |
| smallest / largest | `first()` / `last()` | `firstKey()` / `lastKey()` |
| remove smallest | `pollFirst()` | `pollFirstEntry()` |

These methods return `null` when nothing qualifies, so guard before unboxing. Worked examples are in `java-set-interface` and `java-map-interface`.

---
## Looping over everything

```java
for (int x : arr) { }                            // array
for (int i = 0; i < arr.length; i++) { }
for (int[] row : grid) for (int v : row) { }     // 2D
for (int x : list) { }                           // list or set
for (char c : s.toCharArray()) { }               // characters of a string
for (Map.Entry<String, Integer> e : map.entrySet()) {
    String k = e.getKey(); int v = e.getValue();
}
for (String k : map.keySet()) { }
for (int v : map.values()) { }
while (!q.isEmpty()) { int x = q.poll(); }       // queue / deque / heap
Iterator<Integer> it = dq.descendingIterator();  // deque from the back
```

Do not add or remove while iterating with for-each; it throws `ConcurrentModificationException`. Use `list.removeIf(...)`, or an `Iterator` and `it.remove()`.

---
## Ten one-liners you will use constantly

```java
// 1. Frequency count
Map<Integer, Integer> freq = new HashMap<>();
for (int x : a) freq.merge(x, 1, Integer::sum);
int[] cnt = new int[26];
for (char c : s.toCharArray()) cnt[c - 'a']++;       // lowercase letters

// 2. Max / min
int mx = Arrays.stream(a).max().getAsInt();          // array (non-empty)
int mn = Collections.min(list);                      // collection (non-empty)

// 3. Sum (use long to avoid overflow)
long sum = Arrays.stream(a).asLongStream().sum();

// 4. Reverse
Collections.reverse(list);
String rev = new StringBuilder(s).reverse().toString();

// 5. Swap
int t = a[i]; a[i] = a[j]; a[j] = t;
Collections.swap(list, i, j);

// 6. Remove duplicates, keep first-seen order
List<Integer> uniq = new ArrayList<>(new LinkedHashSet<>(list));

// 7. Sort a map by value, descending
List<Map.Entry<String, Integer>> es = new ArrayList<>(map.entrySet());
es.sort((x, y) -> Integer.compare(y.getValue(), x.getValue()));

// 8. Print an array / 2D array
System.out.println(Arrays.toString(a));              // [1, 2, 3]
System.out.println(Arrays.deepToString(grid));       // [[1, 2], [3, 4]]

// 9. Join into a string
String joined = String.join(",", List.of("a", "b"));            // a,b
String nums = list.stream().map(String::valueOf)
                  .collect(java.util.stream.Collectors.joining(","));   // 1,2,3

// 10. Fill with a sentinel
Arrays.fill(dist, Integer.MAX_VALUE);
for (int[] row : dp) Arrays.fill(row, -1);           // 2D needs a loop
```

---
## Quick pitfalls

- `list.remove(int index)` versus `list.remove(Object o)`: for `List<Integer>`, `list.remove(1)` removes **index** 1. Use `list.remove(Integer.valueOf(1))` to remove the value.
- `Arrays.asList(int[])` gives a `List<int[]>` with one element. It only works as expected on `Integer[]` or object arrays.
- `PriorityQueue` iteration and `toString` are in heap order, not sorted order. Only `poll()` returns elements in order.
- `HashMap` and `HashSet` order is unspecified, so never depend on it in output. Use `LinkedHashMap` or `TreeMap` if order matters.
- More traps like these are collected in java-dsa-pitfalls.
