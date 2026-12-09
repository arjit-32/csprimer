---
title: Set Interface
meta_title: Java Set Interface- HashSet & TreeSet | CS Primer
description: Master the Java Set interface. Learn HashSet, LinkedHashSet and TreeSet for fast lookups and duplicate detection in DSA.
series: java
categories: ["DSA"]
featured: false
draft: false
---

A `Set<E>` stores **unique** elements. Two elements are duplicates when `equals()` says so (and `hashCode()` matches for hash-based sets). Use a set whenever the question is "have I seen this before?".

| Class | Order | add / remove / contains | `null` | Backed by |
|-------|-------|-------------------------|--------|-----------|
| `HashSet` | none (unspecified) | O(1) average | one allowed | hash table |
| `LinkedHashSet` | insertion order | O(1) average | one allowed | hash table + linked list |
| `TreeSet` | sorted | O(log n) | not allowed | red-black tree |

Default to `HashSet`. Use `TreeSet` when you need sorted order or "nearest value" queries.

## Core operations

```java
import java.util.*;

Set<Integer> seen = new HashSet<>();
seen.add(5);          // true  – it was new
seen.add(5);          // false – already present, set unchanged
seen.contains(5);     // true
seen.remove(5);       // true
seen.size();          // 0
seen.isEmpty();       // true
```

`add` returns a boolean, which gives the shortest duplicate check:

```java
static boolean containsDuplicate(int[] nums) {
    Set<Integer> seen = new HashSet<>();
    for (int x : nums) {
        if (!seen.add(x)) return true;      // add failed -> already seen
    }
    return false;
}
```

Creating sets:

```java
Set<Integer> s1 = new HashSet<>(List.of(1, 2, 2, 3));        // {1, 2, 3} - duplicates dropped
int[] prim = {1, 2, 3};
Set<Integer> s3 = new HashSet<>();
for (int x : prim) s3.add(x);                                 // int[] needs a loop
Set<Character> vowels = Set.of('a', 'e', 'i', 'o', 'u');      // immutable; vowels.contains(ch)
```

`Set.of(...)` is immutable, rejects `null` and throws `IllegalArgumentException` on duplicates. Wrap it in `new HashSet<>(...)` for a mutable copy.

Iterate with for-each; to remove during iteration use `set.removeIf(...)` or an `Iterator` (see `java-iterable-iterator`).

---
## Set algebra

`addAll`, `retainAll` and `removeAll` modify the set they are called on, so copy first.

```java
Set<Integer> a = new HashSet<>(List.of(1, 2, 3, 4));
Set<Integer> b = new HashSet<>(List.of(3, 4, 5));

Set<Integer> union = new HashSet<>(a);  union.addAll(b);      // {1, 2, 3, 4, 5}
Set<Integer> inter = new HashSet<>(a);  inter.retainAll(b);   // {3, 4}
Set<Integer> diff  = new HashSet<>(a);  diff.removeAll(b);    // {1, 2}
a.containsAll(inter);                                          // true
```

Intersection of two arrays:

```java
static int[] intersection(int[] x, int[] y) {
    Set<Integer> set = new HashSet<>();
    for (int v : x) set.add(v);
    Set<Integer> out = new HashSet<>();
    for (int v : y) if (set.contains(v)) out.add(v);
    return out.stream().mapToInt(Integer::intValue).toArray();
}
```

---
## Iteration order

```java
Set<Integer> linked = new LinkedHashSet<>();
linked.add(3); linked.add(1); linked.add(2); linked.add(1);
System.out.println(linked);                  // [3, 1, 2]  first-insertion order, duplicate ignored

Set<Integer> tree = new TreeSet<>(List.of(3, 1, 2));
System.out.println(tree);                    // [1, 2, 3]  sorted
```

A `HashSet` gives no ordering guarantee. Small `Integer` values often *look* sorted, but never depend on it.

---
## TreeSet: sorted set and nearest-value queries

Declare the variable as `TreeSet` (or `NavigableSet`) to access the navigation methods. Each runs in O(log n).

```java
TreeSet<Integer> ts = new TreeSet<>(List.of(10, 20, 30, 40));

ts.first();        // 10   smallest
ts.last();         // 40   largest
ts.floor(25);      // 20   greatest element <= 25
ts.ceiling(25);    // 30   smallest element >= 25
ts.lower(20);      // 10   greatest element <  20
ts.higher(20);     // 30   smallest element >  20
ts.floor(5);       // null nothing qualifies (so don't unbox into an int blindly)

TreeSet<Integer> t2 = new TreeSet<>(List.of(10, 20, 30, 40, 50));
t2.headSet(30);            // [10, 20]          elements < 30   (headSet(30, true) includes 30)
t2.tailSet(30);            // [30, 40, 50]      elements >= 30
t2.subSet(20, 50);         // [20, 30, 40]      [from, to)
t2.descendingSet();        // [50, 40, 30, 20, 10]
t2.pollFirst();            // 10  removes and returns the smallest (null if empty)
t2.pollLast();             // 50  removes and returns the largest
```

`headSet`, `tailSet` and `subSet` are live views of the original set; `size()` on a view is O(n).

**In DSA problems:** calendar booking, "contains nearby almost duplicate", "closest value", sliding-window medians, and keeping a sorted active set all use `floor` / `ceiling` / `pollFirst`.

---
## Custom objects in a HashSet

Hash-based sets need `equals()` **and** `hashCode()`. A record provides both automatically.

```java
record Point(int x, int y) {}

Set<Point> visited = new HashSet<>();
visited.add(new Point(1, 2));
visited.contains(new Point(1, 2));     // true
```

With a regular class, override both (`Objects.hash(r, c)` is the usual `hashCode`). Without them, two equal-looking objects are treated as different. Keep elements immutable; changing a field after insertion breaks the lookup.

### Trap: arrays are compared by identity

```java
Set<int[]> bad = new HashSet<>();
bad.add(new int[]{1, 2});
bad.contains(new int[]{1, 2});          // false – different array objects

Set<List<Integer>> ok = new HashSet<>();
ok.add(List.of(1, 2));
ok.contains(List.of(1, 2));             // true  – List.equals compares contents

Set<String> enc = new HashSet<>();      // string key: r + "," + c
enc.add(1 + "," + 2);
Set<Integer> cells = new HashSet<>();   // or encode a grid cell as one int: r * cols + c
cells.add(1 * 10 + 2);
```

Same rule applies to `Map` keys (see `java-map-interface`).
