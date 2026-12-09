---
title: The static Keyword in Java
meta_title: Java static Keyword Explained | CS Primer
description: Static variables, methods and constants in Java, and the static pitfalls in DSA solutions and memoization.
series: java
categories: ["DSA"]
featured: false
draft: false
---

`static` attaches a member to the **class** instead of to each object. One copy exists, shared by everyone. Almost every DSA solution uses it, because `main` and helper methods are static.

## Static vs Instance

```java
class Counter {
    static int total = 0;      // one copy for the whole class
    int mine = 0;              // one copy per object

    void inc() { total++; mine++; }
}

Counter a = new Counter(), b = new Counter();
a.inc(); a.inc(); b.inc();
System.out.println(Counter.total); // 3  (access via class name)
System.out.println(a.mine);        // 2
System.out.println(b.mine);        // 1
```

## Static Methods

A static method belongs to the class, so it has **no `this`** and can only use other static members directly.

```java
public class Main {
    int value = 5;                          // instance field

    static int square(int x) { return x * x; }

    public static void main(String[] args) {
        System.out.println(square(4));      // 16
        // System.out.println(value);       // compile error: non-static variable from static context
        Main m = new Main();
        System.out.println(m.value);        // 5  (create an object first)
    }
}
```

The error "non-static method/variable cannot be referenced from a static context" is the most common beginner compile error. Fix it by making the member `static` or by creating an object.

## Constants: static final

```java
static final int MOD = 1_000_000_007;
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
static final int INF = Integer.MAX_VALUE / 2;   // leaves room to add without overflow
```

Constants are `UPPER_SNAKE_CASE`. `final` stops reassignment but a `static final` array's contents can still change.

## Helper Methods and Class-Level State in Solutions

Platforms call your code through a class. Helpers that don't need object state are written `static`, and shared data such as a memo or counter is a static field so recursion can reach it without passing it around.

```java
public class Main {
    static int[] memo;                       // shared by all recursive calls

    static int fib(int n) {
        if (n <= 1) return n;
        if (memo[n] != -1) return memo[n];
        return memo[n] = fib(n - 1) + fib(n - 2);
    }

    public static void main(String[] args) {
        memo = new int[31];
        java.util.Arrays.fill(memo, -1);
        System.out.println(fib(30));         // 832040
    }
}
```

Static recursion helpers avoid the creation of a `Solution` object, but note the pitfall below.

## Pitfall: Static State Leaks Between Test Cases

A judge runs many test cases in the same JVM, so static fields keep their old values from one test case to the next, even if each test gets a new `Solution` object.

```java
class Solution {
    static int count = 0;          // BAD: survives into the next test case
    static int[] memo;

    public int solve(int n) {
        count = 0;                          // reset on entry
        memo = new int[n + 1];              // size it per call
        java.util.Arrays.fill(memo, -1);
        // ...
        return count;
    }
}
```

Rules: reset or reallocate every static field at the start of the entry method, size memo tables from the current input, or use local variables and pass a memo parameter instead. Stale or too-small static arrays are a classic source of wrong answers that pass locally and fail on the judge.

## Static Nested Classes

A nested class marked `static` does not hold a reference to an outer object. This is how `Node` classes are declared (see java-nested-local-anonymous).

**In DSA problems:**
- Keep helpers `static` when `main` calls them; keep them non-static inside a `Solution` class where you use fields.
- Constants and direction arrays belong in `static final` fields.
- Reset static memo/state per test case.
