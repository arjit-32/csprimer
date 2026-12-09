---
title: Java Pitfalls in DSA Problems
meta_title: Common Java Pitfalls in DSA and Interviews | CS Primer
description: The Java gotchas that turn correct algorithms into wrong answers, runtime errors, or solutions that are too slow, with fixes.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Each pitfall below follows the same shape: the trap, then the fix. Skim the list once, then use the checklist at the end before every submission.

## Comparing and hashing

### 1. `==` on `Integer` and `String`

`==` compares references. Small boxed integers (-128 to 127) are cached, so tests can pass by accident.

```java
Integer a = 127, b = 127;   // a == b -> true  (cached)
Integer c = 128, d = 128;   // c == d -> false (different objects)
c.equals(d);                // true
String s = new String("hi");
s == "hi";                  // false
s.equals("hi");             // true
```

Compare boxed values with `equals`, or unbox: `list.get(i).intValue() == list.get(j).intValue()`.

### 2. Custom keys need `equals` and `hashCode`

Without them, two equal-looking objects are different keys. A `record` (Java 16+) generates both.

```java
record Point(int r, int c) {}
Set<Point> seen = new HashSet<>();
seen.add(new Point(1, 2));
seen.contains(new Point(1, 2));   // true
```

### 3. Arrays as map or set keys

Arrays use identity for `equals` and `hashCode`.

```java
Set<int[]> bad = new HashSet<>();
bad.add(new int[]{1, 2});
bad.contains(new int[]{1, 2});   // false
```

Fixes: use a record, `List.of(1, 2)`, a String key such as `r + "," + c`, or encode to one `long`: `(long) r * COLS + c`. For anagram keys, use `new String(sortedChars)` or `Arrays.toString(count)`.

---

## Collections

### 4. `remove(int)` vs `remove(Object)`

```java
List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
list.remove(1);                     // removes the element at index 1 -> [10, 30]
list.remove(Integer.valueOf(10));   // removes the value 10 -> [30]
```

### 5. `Arrays.asList` with primitives, and fixed size

```java
int[] p = {1, 2, 3};
List<int[]> wrong = Arrays.asList(p);          // a list with ONE element: the array
Integer[] boxed = {1, 2, 3};
List<Integer> fixed = Arrays.asList(boxed);    // fixed size: add() throws UnsupportedOperationException
List<Integer> ok = new ArrayList<>(Arrays.asList(boxed));   // resizable copy
```

`List.of(...)` is immutable: `add`, `remove` and `set` all throw.

### 6. Modifying a collection while iterating

```java
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));
// for (int x : nums) if (x == 1) nums.remove(Integer.valueOf(x));  // ConcurrentModificationException
nums.removeIf(x -> x % 2 == 0);                                     // [1, 3]
// or use Iterator.remove(), or loop by index from the end
```

### 7. Saving the same mutable list in results

```java
List<List<Integer>> res = new ArrayList<>();
List<Integer> path = new ArrayList<>();
// res.add(path);                  // every entry is the same object; later changes show up everywhere
res.add(new ArrayList<>(path));    // snapshot copy
```

### 8. Generic array creation

```java
// List<Integer>[] g = new ArrayList<Integer>[n];   // compile error
List<Integer>[] g = new ArrayList[n];               // allowed (unchecked warning)
for (int i = 0; i < n; i++) g[i] = new ArrayList<>();   // elements start as null
// Alternative: List<List<Integer>> g = new ArrayList<>(); then add n empty lists
```

### 9. Stack, Queue and null returns

`Stack` is a legacy synchronized class. Prefer `Deque`.

```java
Deque<Integer> st = new ArrayDeque<>();
st.push(1); st.push(2);
st.peek();           // 2 (null when empty)
st.pop();            // 2 (NoSuchElementException when empty)

Queue<Integer> q = new ArrayDeque<>();
// int x = q.poll();   // poll() returns null when empty, unboxing it throws NullPointerException
if (!q.isEmpty()) { int x = q.poll(); }
```

`ArrayDeque` and `PriorityQueue` reject `null` elements, and `TreeMap` rejects `null` keys (`NullPointerException`). Use sentinel values instead. See java-queue-interface.

### 10. `map.get` returns null for a missing key

```java
Map<String, Integer> count = new HashMap<>();
// int c = count.get("a");                  // NullPointerException
int c = count.getOrDefault("a", 0);         // 0
count.merge("a", 1, Integer::sum);          // increment, creating the key if needed
```

---

## Arrays and sorting

### 11. 2D arrays: shallow copies and `Arrays.fill`

```java
int[][] grid = new int[3][3];
int[][] shallow = grid.clone();             // rows are shared with grid
int[][] deep = new int[3][];
for (int i = 0; i < 3; i++) deep[i] = grid[i].clone();   // independent copy

int[][] dp = new int[4][5];
// Arrays.fill(dp, -1);                     // compiles but throws ArrayStoreException
for (int[] row : dp) Arrays.fill(row, -1);
```

### 12. Comparator by subtraction

Subtraction overflows for large or opposite-sign values.

```java
// (a, b) -> a - b             // wrong for a = Integer.MIN_VALUE, b = 1
(a, b) -> Integer.compare(a, b)
```

### 13. Sorting `int[]` in descending order

`Arrays.sort(int[], Comparator)` does not exist, because comparators work on objects.

```java
Integer[] boxed = {3, 1, 2};
Arrays.sort(boxed, Collections.reverseOrder());   // [3, 2, 1]
int[] a = {3, 1, 2};
Arrays.sort(a);                                   // then read it from the end, or reverse it
```

---

## Strings and characters

### 14. `String +=` in a loop

Each `+=` copies the whole string, so the loop is O(n^2).

```java
StringBuilder sb = new StringBuilder();
for (int i = 0; i < n; i++) sb.append(i);
String s = sb.toString();
```

`substring` copies its characters (O(length)), while `charAt` is O(1). Convert once with `toCharArray()` if you index heavily.

### 15. `split` takes a regex

```java
"a.b".split(".");        // [] (every character matches)
"a.b".split("\\.");      // [a, b]
"a|b".split("\\|");      // [a, b]
"a,b,,".split(",");      // [a, b]  (trailing empty strings dropped)
"a,b,,".split(",", -1);  // [a, b, , ]
```

### 16. `char` plus `int`

```java
System.out.println('a' + 1);          // 98
System.out.println((char) ('a' + 1)); // b
System.out.println("" + 'a' + 1);     // a1 (string concatenation)
```

### 17. `substring` end index is exclusive

```java
String s = "hello";
s.substring(1, 3);          // "el" (length 3 - 1 = 2)
s.substring(0, s.length()); // "hello"
```

---

## Numbers and types

### 18. Integer division and promotion

```java
double half = 1 / 2;          // 0.0
double half2 = 1 / 2.0;       // 0.5
double avg = (double) sum / n;
```

### 19. `int` loop counters and overflow

```java
long total = 0;
for (int i = 1; i <= 100_000; i++) total += i * i;        // i * i overflows int
for (int i = 1; i <= 100_000; i++) total += (long) i * i; // correct
```

More in java-numbers-math-bits.

---

## Structure and scope

### 20. Static or shared state between test cases

Platforms call your method many times, often on the same class. Static fields keep values from the previous test.

```java
class Solution {
    static int count = 0;                 // survives across calls: wrong answers from the 2nd test on
    public int solve(int[] a) {
        count = 0;                        // fix: reset at the start, or use a local variable
        for (int x : a) count += x;
        return count;
    }
}
```

### 21. A local variable shadows a field

```java
class Cache {
    int[] memo;
    Cache(int n) { int[] memo = new int[n]; }   // fills a local; the field stays null
    // fix: this.memo = new int[n];
}
```

### 22. Recursion depth

Java's default stack handles roughly 10,000 to 20,000 frames. Deep DFS needs an iterative version. See java-recursion-memoization.

---

## Pre-submit checklist

- Is any product or sum possibly above 2 * 10^9? Use `long`, and cast before multiplying.
- Are all `Integer`, `String` and array comparisons using `equals` or `Arrays.equals`?
- Are arrays or mutable lists used as keys, or stored in results without copying?
- Could `poll`, `get` or `peek` return `null` and be unboxed?
- Is `%` ever applied to a negative number? Use `Math.floorMod`.
- Are indices at the edges right: `0`, `n - 1`, `substring(i, j)` exclusive end?
- Is state reset for every call, and is recursion depth safe?
- Does the code handle empty input, one element, all equal elements and the maximum size?
