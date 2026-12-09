---
title: Final and Wrapper Classes
meta_title: Java Final & Wrapper Classes | CS Primer
description: Learn final and wrapper classes with autoboxing, the Integer cache and the common DSA pitfalls they cause.
series: java
categories: ["DSA"]
featured: false
draft: false
---

## final

`final` means "cannot change after assignment".

| Applied to | Effect |
|------------|--------|
| Variable | assigned once (constant if also `static`) |
| Class | cannot be subclassed (`String`, `Integer` are final) |

```java
final int MOD = 1_000_000_007;
final int[] arr = {1, 2, 3};
arr[0] = 99;          // allowed: the array's contents can change
// arr = new int[3];  // compile error: the reference cannot change
```

`final` locks the **reference**, not the object. For a constant in a solution use `static final int MOD = 1_000_000_007;` (see java-static-keyword). A local variable must be `final` or effectively final to be captured by a lambda.

## Wrapper Classes

Each primitive has an object twin: `Integer`, `Long`, `Double`, `Character`, `Boolean`, `Byte`, `Short`, `Float`. **Generics only accept objects**, so `List<int>` is illegal and you write `List<Integer>`.

**Autoboxing** converts primitive to wrapper, **unboxing** does the reverse, both automatically:

```java
Integer boxed = 5;          // autoboxing, same as Integer.valueOf(5)
int prim = boxed;           // unboxing, same as boxed.intValue()

List<Integer> list = new ArrayList<>();
list.add(3);                // boxes
int x = list.get(0);        // unboxes
```

Useful static methods:

```java
int a = Integer.parseInt("42");            // 42
Integer b = Integer.valueOf("42");         // 42
int cmp = Integer.compare(3, 7);           // -1 (safe, no overflow)
int big = Integer.MAX_VALUE, small = Integer.MIN_VALUE;
String s = Integer.toString(255);          // "255"
String bin = Integer.toBinaryString(5);    // "101"
```

## Pitfall 1: == on Wrappers (Integer Cache)

`Integer.valueOf` caches values from **-128 to 127**. Outside that range each boxing creates a new object, so `==` compares references.

```java
Integer a = 127, b = 127;
System.out.println(a == b);       // true  (same cached object)

Integer c = 1000, d = 1000;
System.out.println(c == d);       // false (two objects)
System.out.println(c.equals(d));  // true
```

**Always compare wrappers with `.equals()`**, or unbox first: `c.intValue() == d.intValue()`. This breaks silently when comparing values from `map.get(...)` or `list.get(...)`.

## Pitfall 2: NullPointerException on Unboxing

`map.get` returns `null` for a missing key; unboxing `null` throws.

```java
Map<String, Integer> count = new HashMap<>();
// int n = count.get("a");                   // NullPointerException
int n = count.getOrDefault("a", 0);          // 0
count.merge("a", 1, Integer::sum);           // frequency counting idiom
```

## Pitfall 3: List<Integer>.remove(int) vs remove(Object)

```java
List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
list.remove(1);                    // removes the element at INDEX 1  -> [10, 30]
list.remove(Integer.valueOf(10));  // removes the VALUE 10            -> [30]
```

## Pitfall 4: Boxing Cost

Each `Integer` is a heap object (about 16 bytes plus a pointer) and boxing allocates. In loops with millions of elements prefer primitives.

```java
int[] dp = new int[n + 1];            // fast, compact
List<Integer> dpList = new ArrayList<>(); // slower, more memory
```

Use `int[]`/`long[]` for DP tables and counters; use `List<Integer>` / `Map<Integer, Integer>` only when you need the collection features. Also, `char` has `Character`: `Character.isDigit(c)`, `Character.isLetter(c)`, `c - 'a'` for an index (see java-strings).

**In DSA problems:** mixing `int` and `long` in arithmetic is automatic widening, but `Integer` vs `Long` comparisons via `equals` return `false` for the same numeric value (`Integer.valueOf(1).equals(1L)` is `false`).
