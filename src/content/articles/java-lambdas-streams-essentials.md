---
title: Lambdas and Streams Essentials
meta_title: Java Lambdas & Streams for DSA | CS Primer
description: The lambda, comparator and stream syntax you need to write short, correct Java solutions in DSA interviews.
series: java
categories: ["DSA"]
featured: false
draft: false
---

This article covers only what shows up in interview problems: comparators, map helpers and a handful of stream operations. Use them with the structures from java-collections-cheatsheet and the patterns in java-dsa-templates.

```java
import java.util.*;
import java.util.function.*;
import java.util.stream.*;
```

---
## Lambdas and functional interfaces

A lambda is a short way to write an object that has exactly one method to implement. The type it implements is called a **functional interface**.

```java
Comparator<String> byLength = (a, b) -> Integer.compare(a.length(), b.length());
Function<Integer, Integer> square = x -> x * x;             // T -> R
Predicate<String> isEmpty = s -> s.isEmpty();               // T -> boolean

square.apply(5);                 // 25
isEmpty.test("");                // true
```

Other functional interfaces you may see in signatures: `BiFunction` (two inputs), `Supplier` (no input), `Consumer` (no result), `BinaryOperator` (two values of one type, one result).

---
## Method references

When a lambda only calls one existing method, use `Class::method`.

```java
Comparator<Integer> cmp = Integer::compare;          // (a, b) -> Integer.compare(a, b)
BinaryOperator<Integer> sum = Integer::sum;          // (a, b) -> a + b
Function<String, Integer> len = String::length;      // s -> s.length()
Consumer<Object> print = System.out::println;        // x -> System.out.println(x)
```

---
## The capture rule: effectively final

A lambda can read a local variable only if that variable is never reassigned. This is the most common lambda compile error.

```java
int count = 0;
list.forEach(x -> count++);        // does NOT compile: count is modified

int[] counter = {0};               // fix 1: a one-element array is a mutable box
list.forEach(x -> counter[0]++);

for (int x : list) count++;        // fix 2 (best): use a plain loop
```

Fields and array elements are not locals, so they can be changed freely. `AtomicInteger` also works but is meant for threads.

---
## Comparator chains

Sorting by several keys is a chain of small comparators.

```java
String[] words = {"pear", "fig", "apple", "kiwi"};
Arrays.sort(words, Comparator.comparingInt(String::length)
                             .thenComparing(Comparator.naturalOrder()));
// [fig, kiwi, pear, apple]   shortest first, ties alphabetical

Arrays.sort(words, Comparator.comparingInt(String::length).reversed());
// longest first

int[][] pairs = {{3, 1}, {1, 2}, {3, 0}};
Arrays.sort(pairs, Comparator.comparingInt((int[] p) -> p[0])
                             .thenComparingInt(p -> p[1]));
// [[1, 2], [3, 0], [3, 1]]
```

Two rules of thumb:
- Write `Integer.compare(a, b)`, not `a - b`. Subtraction overflows for large values (`Integer.MIN_VALUE - 1`).
- When you add `.reversed()` after `comparingInt(...)`, use a method reference (`String::length`) or an explicit parameter type (`(int[] p) -> p[0]`). A bare `p -> p[0]` cannot be type-checked there.

See java-comparable-comparator for the underlying interfaces.

---
## Lambdas with collections

These methods replace common loops.

```java
List<Integer> nums = new ArrayList<>(List.of(5, 2, 8, 1));
nums.removeIf(x -> x % 2 == 0);                 // [5, 1]
nums.replaceAll(x -> x * 10);                   // [50, 10]
nums.sort(Comparator.reverseOrder());           // [50, 10]
nums.forEach(System.out::println);              // 50  10

Map<String, Integer> freq = new HashMap<>();
for (String w : List.of("a", "b", "a")) {
    freq.merge(w, 1, Integer::sum);             // add 1, or insert 1 if absent
}
// {a=2, b=1}

Map<Integer, List<String>> byLength = new HashMap<>();
for (String w : List.of("hi", "yo", "hey")) {
    byLength.computeIfAbsent(w.length(), k -> new ArrayList<>()).add(w);
}
// {2=[hi, yo], 3=[hey]}

freq.getOrDefault("z", 0);                      // 0
freq.forEach((k, v) -> System.out.println(k + "=" + v));
```

`merge` is the one-line frequency counter. `computeIfAbsent` is the one-line "group by" and the way to build adjacency lists in a map.

---
## Streams: only the useful bits

A stream is a pipeline: source, then transformations, then one terminal operation that produces a result.

```java
int[] a = {4, 1, 7, 3};
Arrays.stream(a).sum();                       // 15
Arrays.stream(a).max().getAsInt();            // 7
Arrays.stream(a).min().getAsInt();            // 1
Arrays.stream(a).average().orElse(0);         // 3.75
IntStream.range(0, 5).sum();                  // 10   (0..4)
IntStream.rangeClosed(1, 5).sum();            // 15   (1..5)
```

`max()`, `min()` and `average()` return an `OptionalInt` / `OptionalDouble` because the array may be empty. Call `getAsInt()` only when you know it is not, or use `orElse(default)`.

```java
List<Integer> r = Stream.of(5, 3, 5, 1, 4, 2)
        .distinct()                // 5 3 1 4 2
        .sorted()                  // 1 2 3 4 5
        .limit(3)                  // 1 2 3
        .map(x -> x * x)           // 1 4 9
        .toList();                 // [1, 4, 9]  (immutable list, Java 16+)

Stream.of(1, 2, 3).map(String::valueOf).collect(Collectors.joining(","));  // "1,2,3"

List<String> ws = List.of("a", "b", "a", "c", "a", "b");
Map<String, Long> counts = ws.stream()
        .collect(Collectors.groupingBy(w -> w, Collectors.counting()));
// {a=3, b=2, c=1}  (a HashMap, so do not rely on the order)

"banana".chars().filter(ch -> ch == 'a').count();   // 3
```

### Converting between int[], List and Set

Primitive streams (`IntStream`) and object streams (`Stream<Integer>`) are different types. `boxed()` goes from the first to the second, `mapToInt` goes back.

| From | To | Code |
|------|----|------|
| `int[]` | `List<Integer>` | `Arrays.stream(a).boxed().collect(Collectors.toList())` |
| `int[]` | `Set<Integer>` | `Arrays.stream(a).boxed().collect(Collectors.toSet())` |
| `List<Integer>` | `int[]` | `list.stream().mapToInt(Integer::intValue).toArray()` |
| `Set<Integer>` | `int[]` | `set.stream().mapToInt(Integer::intValue).toArray()` |
| `Integer[]` | `List<Integer>` | `new ArrayList<>(Arrays.asList(arr))` |
| `int[]` | sorted descending `int[]` | `Arrays.stream(a).boxed().sorted(Collections.reverseOrder()).mapToInt(Integer::intValue).toArray()` |

### When not to use streams

- **Hot loops and tight limits.** Boxing every element is several times slower than a plain `for`. Inside an O(n²) loop or a DP table fill, write the loop.
- **Early exit and index logic.** `break`, two pointers and sliding windows are clearer as loops.
- **Mutation.** If you find yourself updating an outside variable from inside a stream, switch to a loop.

Use a stream when it turns a 5-line loop into one readable line and the input is not performance critical.

