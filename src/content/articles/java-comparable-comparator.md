---
title: Comparable and Comparators
meta_title: Java Comparable & Comparator | CS Primer
description: Define orderings with Comparable and Comparator for sorting, heaps and TreeMap, with the sorting recipes DSA problems need.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Sorting objects, building heaps and using `TreeSet` / `TreeMap` all need an *ordering*. Java gives you two ways to define one:

| | `Comparable<T>` | `Comparator<T>` |
|---|---|---|
| Where | inside the class (`compareTo`) | outside the class (`compare`) |
| Meaning | the **natural** order | any **custom** order |
| How many | one per class | as many as you like |
| Typical use | `String`, `Integer`, your own entity | sort by different keys, library classes |

Both return a **negative** number (first is smaller), **zero** (equal) or a **positive** number (first is larger).

## Comparable: the natural order

```java
record Person(String name, int age) implements Comparable<Person> {
    @Override
    public int compareTo(Person other) {
        return Integer.compare(this.age, other.age);   // ascending by age
    }
}

List<Person> people = new ArrayList<>(List.of(new Person("Bob", 30), new Person("Carol", 25)));
Collections.sort(people);       // uses compareTo -> Carol, Bob
```

`TreeSet`, `TreeMap` and `PriorityQueue` use `compareTo` when you do not give them a comparator.

### Never compare with subtraction

```java
return this.age - other.age;                 // BUG: overflows for large/negative values
return Integer.compare(this.age, other.age); // always correct (also Long.compare, Double.compare)
```

Example: `-2_000_000_000 - 2_000_000_000` overflows to a *positive* number, so the "smaller" value is reported as larger. The same applies to `(a, b) -> a[0] - b[0]` in lambdas.

---
## Comparator: custom orders

```java
// Lambda
Comparator<Person> byAge = (a, b) -> Integer.compare(a.age(), b.age());

// Factory methods – the cleanest style
people.sort(Comparator.comparingInt(Person::age));                       // by age
people.sort(Comparator.comparing(Person::name));                         // by name
people.sort(Comparator.comparingInt(Person::age).reversed());            // oldest first
people.sort(Comparator.comparingInt(Person::age).thenComparing(Person::name)); // age, ties by name
```

When chaining `.reversed()` or `.thenComparing()`, write a method reference (`Person::age`). With a bare lambda the compiler cannot infer the type: `comparingInt((Person p) -> p.age()).reversed()` needs the explicit `Person`.

Other handy ones: `Comparator.naturalOrder()`, `Comparator.reverseOrder()`, `Collections.reverseOrder()`.

---
## Sorting recipes

```java
// Integer[] / String[] / List: comparators allowed
Integer[] boxed = {3, 1, 2};
Arrays.sort(boxed, Collections.reverseOrder());                // [3, 2, 1]

String[] words = {"pear", "fig", "apple"};
Arrays.sort(words);                                            // [apple, fig, pear]  (lexicographic)
Arrays.sort(words, Comparator.comparingInt(String::length));   // [fig, pear, apple]

// int[][] – intervals, points, pairs
int[][] pairs = {{3, 1}, {1, 2}, {1, 0}};
Arrays.sort(pairs, (a, b) -> Integer.compare(a[0], b[0]));     // by first column
Arrays.sort(pairs, (a, b) -> a[0] != b[0]
        ? Integer.compare(a[0], b[0])                          // first asc
        : Integer.compare(b[1], a[1]));                        // then second desc

// Primitive arrays (int[], char[], ...) have NO comparator overload
int[] nums = {3, 1, 2};
Arrays.sort(nums);                                             // ascending only
for (int i = 0, j = nums.length - 1; i < j; i++, j--) {        // descending: reverse after sorting
    int t = nums[i]; nums[i] = nums[j]; nums[j] = t;
}
// or box it:  Integer[] b = Arrays.stream(nums).boxed().toArray(Integer[]::new);

// Sorting the characters of a string (anagram key)
char[] cs = "listen".toCharArray();
Arrays.sort(cs);
String key = new String(cs);                                   // "eilnst"
```

**Classic trick (Largest Number):** order strings by which concatenation is bigger.

```java
Arrays.sort(strs, (a, b) -> (b + a).compareTo(a + b));         // {"3","30","34"} -> 34, 3, 30
```

---
## Stability

- Sorting **objects** (`Integer[]`, `List`, ...) uses TimSort: **stable** (equal elements keep their original order) and always O(n log n). Stability lets you sort by several keys by sorting repeatedly.
- Sorting **primitives** (`int[]`, `long[]`, ...) uses dual-pivot quicksort: very fast and the right default. Stability is meaningless for primitives because equal values are indistinguishable.

---
## Comparators define "equal" in TreeSet / TreeMap

Tree structures treat `compare(a, b) == 0` as "the same element", not `equals`.

```java
Set<String> t = new TreeSet<>(Comparator.comparingInt(String::length));
t.add("ab"); t.add("cd"); t.add("xyz");
System.out.println(t);       // [ab, xyz]   "cd" is dropped: same length -> compare == 0
```

Add a tie-breaker (`.thenComparing(Comparator.naturalOrder())`) if distinct elements must all be kept. See `java-set-interface` and `java-map-interface`.
