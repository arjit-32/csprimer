---
title: Methods and Functions in Java
meta_title: Java Methods- Learn Functions | CS Primer
description: Static and instance methods, overloading, varargs, pass-by-value, returning several values and helper methods for recursion.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Methods break a solution into small, testable steps. In DSA you write them constantly: helpers, recursive functions, and the method the judge calls.

## Defining and Calling Methods

```java
public class Main {
    static int gcd(int a, int b) {              // static: callable without an object
        return b == 0 ? a : gcd(b, a % b);
    }

    static void printTwice(String s) {          // void: returns nothing
        System.out.println(s);
        System.out.println(s);
    }

    public static void main(String[] args) {
        System.out.println(gcd(12, 18));        // 6
        printTwice("hi");
    }
}
```

Anatomy: `[modifiers] returnType name(parameters) { body }`.

- `main` is `static`, so it can call only `static` methods directly. Calling an instance method gives the compile error *non-static method cannot be referenced from a static context*. Make the helper `static`, or create an object first.
- LeetCode's `class Solution` methods are instance methods; helpers you add can be `private` or `private static`.

---
## Overloading

Same name, **different parameter list** (count or types). The return type alone is not enough. The compiler picks the version at compile time.

```java
static int max(int a, int b)          { return a > b ? a : b; }
static int max(int a, int b, int c)   { return max(max(a, b), c); }
static double max(double a, double b) { return a > b ? a : b; }

max(3, 7);        // 7    int version
max(1, 2.5);      // 2.5  double version (the int is widened)
```

---
## Varargs

`int... nums` accepts any number of arguments and is seen inside the method as an `int[]`. It must be the **last** parameter.

```java
static int sum(int... nums) {
    int total = 0;
    for (int v : nums) total += v;
    return total;
}

sum();                       // 0
sum(1, 2, 3);                // 6
sum(new int[]{4, 5});        // 9
```

---
## Pass by Value

Java is **always pass-by-value**: the method receives a *copy* of whatever you pass.

- For a **primitive**, the copy is the number itself, so the caller's variable never changes.
- For an **object or array**, the copy is the *reference*. Both references point to the same object, so changes to its **contents** are visible, but **reassigning** the parameter is not.

```java
static void swapBad(int a, int b) { int t = a; a = b; b = t; }   // swaps copies only

static void setFirst(int[] arr)  { arr[0] = 99; }                // mutates the shared array
static void reassign(int[] arr)  { arr = new int[]{7, 7}; }      // changes only the local reference

int x = 1, y = 2;
swapBad(x, y);                   // x = 1, y = 2 (unchanged)

int[] data = {1, 2, 3};
reassign(data);                  // data is still [1, 2, 3]
setFirst(data);                  // data is now [99, 2, 3]
```

That is why `swap(int[] arr, int i, int j)` works and `swap(int a, int b)` cannot.

---
## Returning More Than One Value

A method returns a single value, so DSA code uses these patterns:

```java
import java.util.*;

// 1. Return an array
static int[] minMax(int[] a) {
    int mn = a[0], mx = a[0];
    for (int v : a) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    return new int[]{mn, mx};
}

// 2. Return a list of arrays (e.g. intervals, pairs)
List<int[]> res = new ArrayList<>();
res.add(new int[]{1, 3});
int[][] asArray = res.toArray(new int[0][]);      // List<int[]> -> int[][]

// 3. Mutate a collection passed in (backtracking, DFS)
static void collect(int n, List<Integer> out) { for (int i = 1; i <= n; i++) out.add(i); }

// 4. One-element array as a mutable counter shared across calls
int[] count = new int[1];
```

---
## Helper Methods with Extra Parameters

Judges fix the signature, but recursion often needs extra state (indexes, a path, a memo table). Write a `private` helper with the extra parameters and call it from the required method.

```java
class Solution {
    public boolean isPalindrome(String s) {          // signature given by the judge
        return check(s, 0, s.length() - 1);
    }

    private boolean check(String s, int lo, int hi) {
        if (lo >= hi) return true;                   // base case
        if (s.charAt(lo) != s.charAt(hi)) return false;
        return check(s, lo + 1, hi - 1);
    }
}
```

Recursion needs a **base case** and progress toward it. Deep recursion can hit `StackOverflowError`; see `java-recursion-memoization`.

---
## LeetCode Method Habits

- Never change the given method name, parameter types or return type.
- Return the right "empty" value: `new int[0]`, `new ArrayList<>()`, `-1`, `""`.
- **Avoid mutable `static` fields in `Solution`**: they keep their values between test cases. Use instance fields, and reset them at the start of the method.
- Do not modify input arrays unless the problem allows it; clone first if you need the original.
