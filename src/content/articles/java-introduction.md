---
title: Introduction to Java
meta_title: Introduction to Java- Learn Basics | CS Primer
description: Why Java works well for DSA interviews, how to compile and run code, and what a DSA solution looks like.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Welcome to the **Java for DSA** series. The goal is simple: after these articles you should be able to solve DSA interview problems in Java without fighting the language. Syntax and concepts are covered in short, cheatsheet style, always with problem solving in mind.

## Why Java for DSA?

- **Rich standard library** - `ArrayList`, `HashMap`, `PriorityQueue`, `ArrayDeque`, `TreeMap` are built in, so you never write them from scratch.
- **Statically typed** - type mistakes are caught at compile time, not halfway through a test case.
- **Fast** - the JIT compiler turns hot code into native machine code.
- **Accepted everywhere** - LeetCode, GeeksforGeeks, HackerRank and most coding interviews.
- **Trade-off** - it is more verbose than Python. This series gives you the idioms that keep the code short.

## Structure of a Program

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!"); // Hello, World!
    }
}
```

- A file can hold many classes, but **at most one `public` class**, and its name must match the file name (`Main` goes in `Main.java`).
- `public static void main(String[] args)` is the entry point the JVM calls.

### Compile and run

```bash
javac Main.java   # compiles to Main.class (bytecode)
java Main         # runs the class
java Main.java    # Java 11+: compile in memory and run in one step
```

---

## What a DSA Solution Looks Like

You write a method inside `class Solution`; the platform (or interviewer) calls it with the test inputs.

```java
import java.util.HashMap;
import java.util.Map;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>(); // value -> index
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}
```

To try it locally, call the method from a `main`:

```java
public class Main {
    public static void main(String[] args) {
        int[] ans = new Solution().twoSum(new int[]{2, 7, 11, 15}, 9);
        System.out.println(java.util.Arrays.toString(ans));   // [0, 1]
    }
}
```

Testing habits and helpers are covered in `java-writing-dsa-solutions`.

---

## What This Series Covers

| Part | Articles |
|------|----------|
| Getting started | this article, writing and testing solutions |
| Foundations | basics, control flow, arrays, strings, methods, exceptions, utility classes |
| Classes and objects | node classes and records, static, nested classes, final and wrappers |
| Collections | generics, iterators, List, Queue, Set, Map, Comparable/Comparator |
| DSA toolkit | numbers and bits, lambdas and streams, cheatsheet, recursion, templates, pitfalls |
