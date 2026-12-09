---
title: List Interface
meta_title: Java List Interface- CS Guide | CS Primer
description: ArrayList cheatsheet for DSA, the remove(int) vs remove(Object) trap, lists of lists, copying results, conversions and when LinkedList is not the answer.
series: java
categories: ["DSA"]
featured: false
draft: false
---

`List<E>` is an **ordered** collection with **index access** that **allows duplicates**. `ArrayList` is the default choice for almost every DSA problem.

![image.png](https://res.cloudinary.com/dwa6rcttw/image/upload/f_auto,q_auto,w_800/v1745530784/image_yipjxr.png)

## ArrayList cheatsheet

`ArrayList` is a resizable array: O(1) access by index, appends are amortized O(1).

```java
import java.util.*;

List<Integer> list = new ArrayList<>();   // declare as List, create as ArrayList
list.add(10);               // append                      [10]
list.add(0, 5);             // insert at index 0, O(n)     [5, 10]
list.get(1);                // 10
list.set(1, 99);            // replace, returns old value  [5, 99]
list.size();                // 2
list.contains(99);          // true  – O(n) scan
list.indexOf(99);           // 1     (-1 if absent), lastIndexOf also exists
list.remove(0);             // remove by INDEX             [99]
list.isEmpty();             // false
list.clear();

List<Integer> a = new ArrayList<>(List.of(3, 1, 2));    // from literals
List<Integer> copy = new ArrayList<>(a);                // independent copy
List<Integer> zeros = new ArrayList<>(Collections.nCopies(5, 0));  // five 0s
```

> `new ArrayList<>(5)` only reserves capacity. The size is still 0, so `list.set(0, x)` throws `IndexOutOfBoundsException`. Use `nCopies` (above) or `add` to fill it.

### Trap: `remove(int index)` vs `remove(Object o)`

```java
List<Integer> nums = new ArrayList<>(List.of(10, 20, 30, 1));
nums.remove(1);                     // int  -> by INDEX, removes 20  -> [10, 30, 1]
nums.remove(Integer.valueOf(1));    // Object -> by VALUE, removes 1 -> [10, 30]
```

### Traversal

```java
for (int x : list) { }                                 // read-only walk
for (int i = 0; i < list.size(); i++) list.get(i);     // when you need the index
```

Calling `list.remove(...)` inside a for-each throws `ConcurrentModificationException`. Use `removeIf` or an `Iterator` (see `java-iterable-iterator`).

---
## Sorting and common helpers

```java
List<Integer> a = new ArrayList<>(List.of(3, 1, 2));
Collections.sort(a);                    // [1, 2, 3]
a.sort(null);                           // natural order, same result
a.sort(Collections.reverseOrder());     // [3, 2, 1]
a.sort((x, y) -> Integer.compare(y, x));// custom comparator (see java-comparable-comparator)

Collections.reverse(a);                 // in place
Collections.swap(a, 0, 2);              // swap two positions
Collections.max(a);  Collections.min(a);
a.removeIf(x -> x % 2 == 0);            // filter in place
```

---
## Lists of lists and lists of arrays

```java
// Adjacency list: n nodes
int n = 5;
List<List<Integer>> adj = new ArrayList<>();
for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
adj.get(0).add(1);                      // edge 0 -> 1

// Intervals / pairs as int[]
List<int[]> intervals = new ArrayList<>();
intervals.add(new int[]{1, 3});
intervals.add(new int[]{0, 2});
intervals.sort((x, y) -> Integer.compare(x[0], y[0]));

int[][] arr = intervals.toArray(new int[0][]);          // List<int[]> -> int[][]
System.out.println(Arrays.deepToString(arr));           // [[0, 2], [1, 3]]
```

### Trap: store a copy of `path`, not `path` itself (backtracking)

A list holds *references*. If you add the same mutable list and keep changing it, the stored result changes too.

```java
List<List<Integer>> bad = new ArrayList<>(), good = new ArrayList<>();
List<Integer> path = new ArrayList<>(List.of(1, 2));

bad.add(path);                          // stores a reference
good.add(new ArrayList<>(path));        // stores a snapshot
path.remove(path.size() - 1);           // backtrack

System.out.println(bad);                // [[1]]     changed behind our back
System.out.println(good);               // [[1, 2]]
```

---
## Conversions

```java
// List<Integer> -> int[]
int[] prim = list.stream().mapToInt(Integer::intValue).toArray();

// int[] -> List<Integer>   (Java 16+; the result is immutable, wrap in new ArrayList<>(...) to modify)
List<Integer> boxed = Arrays.stream(prim).boxed().toList();

// Integer[] -> List (fixed-size view, writes go through to the array)
Integer[] objs = {3, 1, 2};
List<Integer> view = Arrays.asList(objs);
view.set(0, 9);                         // objs[0] is now 9
// view.add(4);                         // UnsupportedOperationException

// Primitive-array trap: asList(int[]) is a List<int[]> with ONE element
List<int[]> oops = Arrays.asList(new int[]{1, 2, 3});   // size() == 1
```

More on streams: `java-lambdas-streams-essentials`.

### `subList` is a view

```java
List<Integer> base = new ArrayList<>(List.of(0, 1, 2, 3, 4, 5));
List<Integer> mid = base.subList(1, 4);   // [1, 2, 3]   range is [from, to)
mid.set(0, 100);                          // base = [0, 100, 2, 3, 4, 5]
base.subList(1, 4).clear();               // removes a range in place -> [0, 4, 5]
List<Integer> snapshot = new ArrayList<>(base.subList(0, 2));   // independent copy
```

---
## ArrayList vs LinkedList

| Operation | ArrayList | LinkedList |
|-----------|-----------|------------|
| `get(i)` / `set(i)` | **O(1)** | O(n) |
| `add(e)` at end | O(1) amortized | O(1) |
| add/remove at front | O(n) | O(1) |
| add/remove in middle | O(n) shift | O(n) walk, then O(1) relink |
| `contains` / `indexOf` | O(n) | O(n) |
| Memory | compact array | one node object per element |

`LinkedList` implements both `List` and `Deque`, but it is slower in practice than `ArrayList` / `ArrayDeque` because of pointer chasing. Use `ArrayList` for lists and `ArrayDeque` for queues and stacks (see `java-queue-interface`). In linked-list *problems* you write your own `ListNode`.

Avoid the legacy `Stack` and `Vector` classes: use `ArrayDeque` and `ArrayList`.
