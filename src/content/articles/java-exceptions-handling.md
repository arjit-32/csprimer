---
title: Exception Handling in Java
meta_title: Java Exception Handling Guide | CS Primer
description: try, catch, throw and the runtime exceptions you meet in DSA problems, with how to read a stack trace.
series: java
categories: ["DSA"]
featured: false
draft: false
---

An exception is an event that disrupts normal execution. In DSA you mostly *avoid* them by checking conditions, but you must recognise them: a judge's "Runtime Error" is almost always one of the exceptions below.

## try, catch, finally

```java
try {
    int[] arr = new int[2];
    arr[3] = 5;                                   // throws ArrayIndexOutOfBoundsException
    System.out.println("not reached");
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("Index error: " + e.getMessage());
} finally {
    System.out.println("always runs");            // cleanup code
}
System.out.println("program continues");
// Index error: Index 3 out of bounds for length 2
// always runs
// program continues
```

- Catch the **most specific** type first; handle several with `catch (NumberFormatException | ArithmeticException e)`.
- `finally` runs whether or not an exception occurred, even after a `return` (it does not run if the JVM exits via `System.exit`).

---
## throw and throws

`throw` raises an exception. In interviews you mostly throw an unchecked exception to reject invalid input.

```java
static int divide(int a, int b) {
    if (b == 0) throw new IllegalArgumentException("b must not be 0");
    return a / b;
}
```

`throws` in a method signature declares a **checked** exception the method may pass to its caller. DSA code rarely needs it.

---
## Checked vs Unchecked

| | Checked | Unchecked |
|---|---------|-----------|
| Superclass | `Exception` (not `RuntimeException`) | `RuntimeException` or `Error` |
| Compiler | forces `try/catch` or `throws` | does not force anything |
| Meaning | recoverable outside conditions (files, network) | programming bug or fatal condition |
| Examples | `IOException`, `FileNotFoundException` | `NullPointerException`, `ArithmeticException`, `StackOverflowError` |

---
## Exceptions You Will Meet in DSA

| Exception | Typical cause | Fix |
|-----------|---------------|-----|
| `ArrayIndexOutOfBoundsException` | `a[n]`, `a[-1]`, loop with `i <= n` | check bounds, use `i < n` |
| `StringIndexOutOfBoundsException` | `s.charAt(s.length())`, bad `substring` range | indexes run `0..length-1` |
| `IndexOutOfBoundsException` | `list.get(i)` with `i >= size()` | check `size()` |
| `NullPointerException` | `int c = map.get(k);` when `k` is missing (unboxing `null`); `node.left` on a `null` node | `map.getOrDefault(k, 0)`; null checks |
| `NumberFormatException` | `Integer.parseInt("12a")`, `""`, `" 5"` | `trim()`, validate first |
| `ArithmeticException` | integer `/` or `%` by zero (`double` gives `Infinity`/`NaN` instead); `Math.addExact` overflow | check the divisor |
| `StackOverflowError` | recursion too deep or with no base case | iterate, or add a base case; see `java-recursion-memoization` |
| `ConcurrentModificationException` | removing from a list inside for-each | `removeIf`, `Iterator.remove()`, or loop backwards |
| `NoSuchElementException` | `pop()`, `removeFirst()`, `getFirst()` on an empty `ArrayDeque`; `Optional.get()` on empty | check `isEmpty()`, or use `poll()` / `peek()` (return `null`) |
| `UnsupportedOperationException` | `add` on `List.of(...)` or `Arrays.asList(...)` | copy into `new ArrayList<>(...)` |
| `ClassCastException` | invalid downcast, raw types | use generics and `instanceof` |
| `NegativeArraySizeException` | `new int[n]` with `n < 0` | validate `n` |

### Reading a stack trace

```
Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 5 out of bounds for length 5
    at Main.sumAll(Main.java:7)
    at Main.main(Main.java:12)
```

Read the first line for **what** went wrong (`Index 5 ... length 5`), then the first `at` line for **where** (`Main.java`, line 7). The lines below show the call chain.

### Rules of thumb

- Do not catch an exception just to hide it; handle it or let it surface.
- Do not use exceptions for normal control flow in hot loops: throwing is slow. Check the condition instead (`if (!stack.isEmpty())`).
- Do not catch `Error` types such as `StackOverflowError` in solutions; fix the algorithm.
