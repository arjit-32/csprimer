---
title: Generics in Java
meta_title: Java Generics- Programming Guide | CS Primer
description: Just enough Java generics to read and write collection types, generic nodes and pairs, and to avoid the generic-array trap in DSA code.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Every collection you will use in DSA (`List<Integer>`, `Map<String, List<Integer>>`, `PriorityQueue<int[]>`) is a generic type. This article gives you just enough to read and write them without surprises.

## Why generics?

- **Compile-time type checking** – a `List<String>` refuses an `Integer`.
- **No casts** when reading elements out.
- **One implementation, many types** – write `Node<T>` once, use it for any `T`.

```java
List<String> names = new ArrayList<>();   // <> (diamond) lets the compiler infer String
names.add("Alice");
// names.add(42);                          // compile error
String first = names.get(0);               // no cast needed
```

Avoid *raw types* (`List names = new ArrayList();`). They switch type checking off and cause runtime `ClassCastException`s.

---
## Generic classes

A type parameter (`T`, `A`, `B`, `K`, `V`, `E`) is a placeholder filled in when you use the class.

```java
class Node<T> {                 // linked list / tree node for any value type
    T val;
    Node<T> next;
    Node(T val) { this.val = val; }
}

class Pair<A, B> {              // two values of different types
    final A first;
    final B second;
    Pair(A first, B second) { this.first = first; this.second = second; }
}

Node<Integer> head = new Node<>(1);
head.next = new Node<>(2);

Pair<String, Integer> p = new Pair<>("Alice", 30);
System.out.println(p.first + " " + p.second);   // Alice 30
```

For a quick immutable pair, a record is shortest (Java 16+): `record Pair<A, B>(A first, B second) {}`.

---
## Generic methods

Put `<T>` before the return type.

```java
static <T> void swap(T[] arr, int i, int j) {
    T tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
}

Integer[] a = {1, 2, 3};
swap(a, 0, 2);                       // [3, 2, 1]   (works on Integer[], NOT on int[])
```

### Bounded types

`<T extends Comparable<T>>` means "any `T` that knows how to compare itself", so you may call `compareTo`.

```java
static <T extends Comparable<T>> T max(List<T> list) {
    T best = list.get(0);
    for (T x : list) if (x.compareTo(best) > 0) best = x;
    return best;
}

max(List.of(3, 9, 4));               // 9
max(List.of("pear", "fig"));         // "pear"
```

---
## Primitives are not allowed – use wrappers

```java
// List<int> bad = new ArrayList<>();      // compile error
List<Integer> ok = new ArrayList<>();      // int <-> Integer is converted automatically (autoboxing)
ok.add(5);                                 // boxes 5
int x = ok.get(0);                         // unboxes
```

Two DSA traps:

- Unboxing `null` throws `NullPointerException` (e.g. `int c = map.get(missingKey);`).
- Compare wrapper values with `.equals()`, never `==`. `Integer a = 1000, b = 1000; a == b` is `false` (only -128..127 are cached).

Also see `java-final-finalize-wrapper`.

---
## Wildcards (enough to read signatures)

`?` means "some unknown type".

```java
static double sum(List<? extends Number> nums) {     // can READ Numbers from it
    double s = 0;
    for (Number n : nums) s += n.doubleValue();
    return s;
}

sum(List.of(1, 2, 3));        // 6.0   List<Integer> is accepted
sum(List.of(1.5, 2.5));       // 4.0   List<Double> is accepted
```

| Wildcard | Meaning | Use it to |
|----------|---------|-----------|
| `? extends T` | `T` or a subtype | **read** (producer) |
| `? super T` | `T` or a supertype | **write** (consumer) |

That is why `new PriorityQueue<Integer>(Comparator<? super Integer>)` happily accepts a comparator that works on `Number` or `Object`.

---
## Type erasure and generic arrays

Generic types exist only at compile time; at runtime `List<Integer>` and `List<String>` are both just `List`. Consequence: you cannot create an array of a type parameter.

```java
// T[] arr = new T[n];                    // compile error
// List<Integer>[] g = new List<Integer>[n];   // compile error

List<Integer>[] graph = new ArrayList[n];     // allowed (unchecked warning)
for (int i = 0; i < n; i++) graph[i] = new ArrayList<>();   // initialize EVERY slot

// Usually simpler and warning-free:
List<List<Integer>> adj = new ArrayList<>();
for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
```

Inside your own generic class (e.g. a custom heap or stack) the standard workaround is:

```java
@SuppressWarnings("unchecked")
T[] data = (T[]) new Object[capacity];
```

