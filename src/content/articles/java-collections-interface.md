---
title: Collections Interface
meta_title: Java Collections Interface | CS Primer
description: The Java Collections hierarchy, the methods every collection shares, immutable factories and the Collections helper class.
series: java
categories: ["DSA"]
featured: false
draft: false
---

The **Collections Framework** is Java's ready-made toolbox of data structures: lists, sets, queues and maps, all sharing common interfaces.

![image.png](https://res.cloudinary.com/dwa6rcttw/image/upload/f_auto,q_auto,w_800/v1745530784/image_yipjxr.png)

## The hierarchy

```
Iterable<E>
 └── Collection<E>
      ├── List<E>     ArrayList, LinkedList
      ├── Set<E>      HashSet, LinkedHashSet, TreeSet
      └── Queue<E>    PriorityQueue, ArrayDeque (via Deque), LinkedList

Map<K,V>  (NOT a Collection)   HashMap, LinkedHashMap, TreeMap
```

**Program to the interface:** declare `List<Integer> list = new ArrayList<>();`, not `ArrayList<Integer> list = ...`. You can swap the implementation later without touching the rest of the code.

> `Collection` (singular) is the **interface**. `Collections` (plural) is a **utility class** full of static helpers. They are different things.

---
## Methods every Collection has

```java
import java.util.*;

Collection<Integer> c = new ArrayList<>();
c.add(10);                 // true if the collection changed
c.addAll(List.of(20, 30)); // [10, 20, 30]
c.contains(20);            // true
c.remove(20);              // removes ONE matching element -> true   (c = [10, 30])
c.size();                  // 2
c.isEmpty();               // false
c.removeIf(x -> x > 15);   // remove by condition                    (c = [10])
c.clear();                 // empty it
```

`addAll`, `removeAll`, `retainAll` and `containsAll` work on whole collections (union, difference, intersection, subset). They are covered with examples in `java-set-interface`.

Copy any collection with its copy constructor: `new ArrayList<>(other)`, `new HashSet<>(other)`. Conversions between arrays, lists and sets are in `java-collections-cheatsheet`.

---
## Immutable collections: `List.of`, `Set.of`

```java
List<Integer> fixed = List.of(1, 2, 3);
// fixed.add(4);        // UnsupportedOperationException
// List.of(1, null);    // NullPointerException - nulls are not allowed
// Set.of(1, 1);        // IllegalArgumentException - duplicates are not allowed

List<Integer> mutable = new ArrayList<>(List.of(1, 2, 3));   // mutable copy
```

`Collections.unmodifiableList(list)` is different: a read-only *view*, so changes made to the original list still show through it.

---
## The `Collections` helper class

```java
List<Integer> nums = new ArrayList<>(List.of(5, 1, 4, 2));

Collections.sort(nums);                          // [1, 2, 4, 5]
Collections.reverse(nums);                       // [5, 4, 2, 1]
Collections.swap(nums, 0, 3);                    // [1, 4, 2, 5]
Collections.max(nums);                           // 5
Collections.min(nums);                           // 1
Collections.frequency(nums, 2);                  // 1
Collections.binarySearch(sortedList, key);       // index, or -(insertionPoint) - 1 if absent
```

**In DSA problems:** `Collections.sort` / `list.sort(...)` for ordering, `max` / `min` for quick extremes, `swap` / `reverse` for in-place tricks. For arrays use `Arrays.*` (see `java-arrays`). Sorting with custom orders is in `java-comparable-comparator`.
