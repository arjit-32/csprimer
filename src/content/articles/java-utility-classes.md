---
title: Other Utility Classes in Java
meta_title: Java Utility Classes- Math, Wrappers | CS Primer
description: Learn the Java utility classes every DSA solution uses- Math, Integer, Character, Objects, Collections, Random and immutable factories.
series: java
categories: ["DSA"]
featured: false
draft: false
---

A handful of standard utility classes appear in almost every solution. This article is a quick reference with the traps called out.

## Math

```java
Math.max(3, 7); Math.min(3, 7);   // 7, 3
Math.abs(-5);                     // 5
Math.pow(2, 10);                  // 1024.0   returns double
(int) Math.pow(2, 10);            // 1024
Math.sqrt(25);                    // 5.0
Math.ceil(7 / 2);                 // 3.0   integer division happens first!
Math.ceil(7 / 2.0);               // 4.0
(7 + 2 - 1) / 2;                  // 4     integer ceil-division for positives: (a + b - 1) / b
Math.floor(-1.5);                 // -2.0
Math.round(2.5);                  // 3     (returns long; rounds half up, so round(-2.5) is -2)
-7 / 2;                           // -3    int division truncates toward zero
Math.floorDiv(-7, 2);             // -4
-7 % 3;                           // -1
Math.floorMod(-7, 3);             // 2     use for circular indexes: Math.floorMod(i - 1, n)
```

**Traps**

- `Math.abs(Integer.MIN_VALUE)` is still `-2147483648`, because `+2147483648` does not fit in `int`.
- `Math.pow` works in `double`, which is exact only up to 2⁵³. For big integer powers, loop with `long` and a modulus.
- `(long) Math.sqrt(n)` can be off by one for large `n`; verify with `r * r <= n`.
- Logarithms: `Math.log(x)` is natural log. `Math.log(x) / Math.log(2)` has rounding error; for the floor of log₂ of an `int` use `31 - Integer.numberOfLeadingZeros(x)`.

**Overflow detection**

```java
try {
    Math.multiplyExact(1_000_000, 1_000_000);   // also addExact, subtractExact
} catch (ArithmeticException e) {
    System.out.println("overflow");
}
int safe = Math.toIntExact(123L);               // throws if the long does not fit in an int
```

---
## Wrapper Classes: Integer, Long, Double, Character

| Call | Result / purpose |
|------|------------------|
| `Integer.MAX_VALUE`, `Integer.MIN_VALUE` | `2147483647`, `-2147483648` |
| `Long.MAX_VALUE` | `9223372036854775807` |
| `Double.POSITIVE_INFINITY` | useful as an initial "infinity" |
| `Integer.compare(a, b)` | negative / 0 / positive, overflow-safe |
| `Integer.parseInt("42")`, `Long.parseLong(s)` | string to number |
| `Integer.toString(42)`, `String.valueOf(42)` | number to string |
| `Integer.toBinaryString(5)` | `"101"` |
| `Integer.bitCount(7)` | `3` set bits (more bit helpers in `java-numbers-math-bits`) |
| `Integer::sum`, `Integer::max` | method references, e.g. `reduce(0, Integer::sum)` |
| `Character.isDigit('5')`, `isLetter(c)`, `isLetterOrDigit(c)` | classify characters |
| `Character.isUpperCase(c)`, `isLowerCase(c)`, `isWhitespace(c)` | case / space checks |
| `Character.toUpperCase('a')`, `toLowerCase('A')` | `'A'`, `'a'` |
| `Character.getNumericValue('7')` | `7` |
| `Double.compare(a, b)`, `Double.parseDouble(s)` | compare / parse doubles |

**Infinity idiom:** with `int INF = Integer.MAX_VALUE;`, the expression `INF + 1` overflows to a negative number (a classic shortest-path bug). Use `Integer.MAX_VALUE / 2` as "infinity" when you add distances, or use `long`.

**Equality trap:** never compare boxed `Integer` / `Long` values with `==` (see `java-final-finalize-wrapper`). Compare `double`s with a tolerance: `Math.abs(x - y) < 1e-9`.

---
## Objects

```java
import java.util.Objects;

Objects.equals(null, null);          // true  (null-safe equals)
Objects.equals("a", "a");            // true
Objects.hash(1, 2, 3);               // combined hash code, for hashCode() implementations
Objects.requireNonNull(x, "x must not be null");   // throws NullPointerException with a message
```

For `HashSet` / `HashMap` keys such as grid cells, use a **record**, which generates `equals` and `hashCode` for you (see `java-oops-intro`).

---
## Collections (the utility class)

```java
import java.util.*;

List<Integer> list = new ArrayList<>(List.of(3, 1, 2));
Collections.sort(list);                              // [1, 2, 3]
Collections.sort(list, Collections.reverseOrder());  // [3, 2, 1]
Collections.reverse(list);                           // [1, 2, 3]
Collections.swap(list, 0, 2);                        // [3, 2, 1]
Collections.max(list); Collections.min(list);        // 3, 1
Collections.frequency(list, 2);                      // 1
```

More on `Arrays` is in `java-arrays`; the rest of the collections API is in `java-collections-cheatsheet`.

---
## Immutable Factories

```java
List<Integer> l = List.of(1, 2, 3);                  // immutable, no nulls
Set<String> s = Set.of("a", "b");                    // duplicates throw IllegalArgumentException
Map<String, Integer> m = Map.of("a", 1, "b", 2);     // up to 10 pairs; Map.ofEntries for more
l.add(4);                                            // UnsupportedOperationException
List<Integer> mutable = new ArrayList<>(l);          // copy when you need to modify
```

`Arrays.asList(...)` is different: fixed-size, so `set` works but `add` / `remove` throw.

---
## Random

```java
import java.util.Random;

Random rnd = new Random(42);   // fixed seed gives repeatable output
rnd.nextInt(10);               // 0..9 (upper bound exclusive)
Math.random();                 // double in [0, 1)
```

**In DSA problems:** random pivots for quickselect, and generating test arrays for your own checks.

---
## System Helpers

```java
int[] src = {1, 2, 3, 4, 5}, dst = new int[5];
System.arraycopy(src, 1, dst, 0, 3);                 // dst = [2, 3, 4, 0, 0]
System.arraycopy(src, 0, src, 1, 4);                 // shift right inside one array: [1, 1, 2, 3, 4]
```

`System.arraycopy` is the fastest way to move a block of elements; `Arrays.copyOfRange` builds a new array from a slice.
---
## Optional (Minimal)

Some APIs return `Optional` instead of `null`, for example stream results:

```java
import java.util.Optional;

Optional<Integer> mx = List.of(4, 9, 2).stream().max(Integer::compare);
int v = mx.orElse(-1);                  // 9   (-1 if the list were empty)
boolean found = mx.isPresent();         // true
// For int[]: Arrays.stream(a).max() returns OptionalInt -> getAsInt() / orElse(...)
```

Call `get()` only after checking `isPresent()`; an empty `Optional` throws `NoSuchElementException`.
