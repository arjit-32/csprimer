---
title: Map Interface
meta_title: Java Map Interface- Programming | CS Primer
description: HashMap, LinkedHashMap and TreeMap for DSA - frequency maps, grouping, two-sum, prefix sums, the LRU cache and nearest-key queries.
series: java
categories: ["DSA"]
featured: false
draft: false
---

A `Map<K,V>` stores **key -> value** pairs with unique keys. It does **not** extend `Collection` and is not `Iterable`; you iterate its `entrySet()`, `keySet()` or `values()`. Keys and values must be objects (`Map<Integer, Integer>`, never `Map<int, int>`).

![image.png](https://res.cloudinary.com/dwa6rcttw/image/upload/f_auto,q_auto,w_800/v1745532255/image_1_dks0ol.png)

| | `HashMap` | `LinkedHashMap` | `TreeMap` |
|---|---|---|---|
| Key order | unspecified | insertion (or access) order | sorted by key |
| `put` / `get` / `remove` / `containsKey` | O(1) average | O(1) average | O(log n) |
| `containsValue` | O(n) | O(n) | O(n) |
| `first` / `floor` / `ceiling` queries | no | no | O(log n) |
| `null` key | one allowed | one allowed | not allowed |

Default to `HashMap`. Internally it is an array of buckets (default load factor 0.75, doubles when full); long buckets turn into trees, so even bad collisions stay O(log n).

## Core operations

```java
import java.util.*;

Map<String, Integer> map = new HashMap<>();
map.put("a", 1);                  // returns the previous value, or null
map.get("a");                     // 1      (null if the key is absent)
map.getOrDefault("z", 0);         // 0      (absent key -> default)
map.containsKey("a");             // true
map.putIfAbsent("b", 5);          // inserts only if the key is absent
map.remove("a");                  // returns the removed value (or null)
map.size();  map.isEmpty();       // clear() empties the map
map.replace("b", 7);              // sets only if the key exists, returns the old value (5)
```

### Iteration

```java
for (Map.Entry<String, Integer> e : map.entrySet()) {
    System.out.println(e.getKey() + " -> " + e.getValue());   // e.setValue(...) also works
}
for (String k : map.keySet()) { }
for (int v : map.values()) { }

map.entrySet().removeIf(e -> e.getValue() == 0);   // the safe way to delete while looping
```

Adding or removing keys inside a for-each throws `ConcurrentModificationException` (see `java-iterable-iterator`).

---
## The DSA toolkit

**Counting (frequency map)**

```java
Map<Character, Integer> freq = new HashMap<>();
for (char ch : "banana".toCharArray()) {
    freq.merge(ch, 1, Integer::sum);          // same as freq.put(ch, freq.getOrDefault(ch, 0) + 1)
}
// {a=3, b=1, n=2}

freq.merge('a', -1, Integer::sum);            // decrement (sliding window)
if (freq.get('a') == 0) freq.remove('a');     // keep size() = number of distinct keys
```

**Grouping / adjacency list**

```java
Map<Integer, List<Integer>> graph = new HashMap<>();
graph.computeIfAbsent(1, k -> new ArrayList<>()).add(2);     // creates the list on first use
graph.computeIfAbsent(2, k -> new ArrayList<>()).add(1);
```

**Group anagrams**

```java
static List<List<String>> groupAnagrams(String[] words) {
    Map<String, List<String>> groups = new HashMap<>();
    for (String w : words) {
        char[] cs = w.toCharArray();
        Arrays.sort(cs);
        groups.computeIfAbsent(new String(cs), k -> new ArrayList<>()).add(w);
    }
    return new ArrayList<>(groups.values());
}
```

**Two Sum (value -> index)**

```java
static int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> idx = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        Integer j = idx.get(target - nums[i]);
        if (j != null) return new int[]{j, i};
        idx.put(nums[i], i);
    }
    return new int[0];
}
```

**Subarray sum equals k (prefix sums)**

```java
Map<Integer, Integer> cnt = new HashMap<>();
cnt.put(0, 1);
int sum = 0, ans = 0;
for (int x : nums) {
    sum += x;
    ans += cnt.getOrDefault(sum - k, 0);
    cnt.merge(sum, 1, Integer::sum);
}
```

`compute(key, (k, v) -> ...)` rewrites a value; returning `null` from it deletes the key.

---
## Pitfalls

```java
int c = map.get("missing");                  // NullPointerException (unboxing null) -> use getOrDefault
map.get(a) == map.get(b);                    // compares Integer references (wrong above 127) -> use .equals()

Map<int[], Integer> bad = new HashMap<>();   // arrays use identity hash/equals: lookups fail
Map<List<Integer>, Integer> ok = new HashMap<>();   // List, String or record keys compare by content
```

- Keys must be effectively immutable: changing a key object after inserting it loses the entry.
- `HashMap` iteration order is unspecified. Use `LinkedHashMap` (insertion order) or `TreeMap` (sorted) if order matters.

---
## LinkedHashMap and the LRU cache

`new LinkedHashMap<>(capacity, 0.75f, true)` keeps entries in **access order**; overriding `removeEldestEntry` gives an LRU cache in a few lines.

```java
class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;
    LRUCache(int capacity) {
        super(capacity, 0.75f, true);        // true = access order
        this.capacity = capacity;
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;            // evict the least recently used
    }
}
```

---
## TreeMap: sorted keys and nearest-key queries

```java
TreeMap<Integer, String> tm = new TreeMap<>();
tm.put(10, "a"); tm.put(20, "b"); tm.put(30, "c"); tm.put(40, "d");

tm.firstKey();        // 10        (NoSuchElementException if empty)
tm.lastKey();         // 40
tm.floorKey(25);      // 20   greatest key <= 25   (null if none)
tm.ceilingKey(25);    // 30   smallest key >= 25
tm.lowerKey(20);      // 10   greatest key <  20
tm.higherKey(20);     // 30   smallest key >  20
tm.firstEntry();      // 10=a (a Map.Entry, null if empty)
tm.headMap(30);       // {10=a, 20=b}          keys <  30
tm.tailMap(30);       // {30=c, 40=d}          keys >= 30
tm.subMap(20, 40);    // {20=b, 30=c}          [from, to)
tm.descendingMap();   // {40=d, 30=c, 20=b, 10=a}
tm.pollFirstEntry();  // 10=a   removes and returns the smallest entry
```

---
## Sorting a map by value

```java
Map<String, Integer> scores = new HashMap<>(Map.of("Alice", 3, "Bob", 9, "Carol", 5));
List<Map.Entry<String, Integer>> entries = new ArrayList<>(scores.entrySet());
entries.sort((a, b) -> Integer.compare(b.getValue(), a.getValue()));   // highest first
// [Bob=9, Carol=5, Alice=3]
```

For "top k frequent" problems, push entries into a `PriorityQueue` of size k (see `java-queue-interface`).

## Immutable maps

```java
Map<String, Integer> m = Map.of("a", 1, "b", 2);   // up to 10 pairs, read-only, no nulls
Map<String, Integer> editable = new HashMap<>(m);   // mutable copy
```
