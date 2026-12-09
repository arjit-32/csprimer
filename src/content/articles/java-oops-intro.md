---
title: Introduction to Object-Oriented Programming (OOP)
meta_title: Introduction to OOP in Java | CS Primer
description: Start with OOP in Java. Learn classes, objects, constructors, access modifiers and the node classes used in DSA problems.
series: java
categories: ["DSA"]
featured: false
draft: false
---

OOP models a program as **objects**: bundles of data (fields) and behavior (methods). For DSA you will constantly write small classes such as `ListNode`, `TreeNode` and `TrieNode`, so this article focuses on exactly that.

## Classes and Objects

A **class** is a blueprint; an **object** is one instance created with `new`. Every class implicitly extends `java.lang.Object`.

```java
class Account {
    String owner;
    int balance;

    // Constructor: same name as class, no return type
    Account(String owner, int balance) {
        this.owner = owner;       // this.owner = field, owner = parameter
        this.balance = balance;
    }

    void deposit(int amount) {
        balance += amount;
    }
}

public class Main {
    public static void main(String[] args) {
        Account a = new Account("Alice", 100);
        a.deposit(50);
        System.out.println(a.balance); // 150
    }
}
```

- If you write **no** constructor, Java adds an empty default one. The moment you write any constructor, the default disappears.
- Fields get default values (`0`, `false`, `null`); local variables do not and must be assigned before use.

## References: Two Names, One Object

A variable of class type holds a **reference** (an address), not the object itself.

```java
Account a = new Account("Alice", 100);
Account b = a;          // copies the reference, not the object
b.deposit(50);
System.out.println(a.balance); // 150, same object

Account c = null;       // refers to nothing
// c.deposit(1);        // NullPointerException
```

**In DSA problems:** `==` on objects compares references. Linked-list and tree questions rely on this (`slow == fast` detects a cycle).

## The Node Classes Used in DSA

Problems give you these. Learn to write them from memory.

```java
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val; this.left = left; this.right = right;
    }
}

class TrieNode {
    TrieNode[] children = new TrieNode[26];  // all null initially
    boolean isEnd;
}
```

```java
ListNode head = new ListNode(1, new ListNode(2, new ListNode(3))); // 1 -> 2 -> 3
```

## Encapsulation and Access Modifiers

Encapsulation means keeping fields `private` so the class controls how its state changes.

- `private`: visible only inside the class. Use it for fields.
- *(no modifier)*: visible inside the same package. This is the default and is what most LeetCode classes use.
- `public`: visible everywhere. Use it for the methods a caller needs.
- `protected`: package plus subclasses; you will rarely need it in DSA code.

```java
class IntStack {
    private int[] data = new int[100];
    private int size;

    void push(int x) { data[size++] = x; }
    int pop()        { return data[--size]; }
    boolean isEmpty() { return size == 0; }
}
```

**In DSA problems:** LeetCode "design" questions (`MinStack`, `LRUCache`, `Trie`) grade you on a class with a constructor and methods. Keep state in private fields and initialize it in the constructor.

## Records: Immutable Tuples (Java 16+)

A record is a compact class with final fields, a constructor, getters, `equals`, `hashCode` and `toString` generated for you.

```java
import java.util.*;

record Pair(int a, int b) {}

Pair p = new Pair(3, 4);
System.out.println(p.a());   // 3
System.out.println(p);       // Pair[a=3, b=4]

Set<Pair> seen = new HashSet<>();
seen.add(new Pair(1, 2));
System.out.println(seen.contains(new Pair(1, 2))); // true
```

Because `equals`/`hashCode` compare fields, records work as `HashMap` keys and `HashSet` elements. Arrays do **not** (`new int[]{1,2}.equals(new int[]{1,2})` is `false`).

## int[] vs record vs class

| Need | Use |
|------|-----|
| Quick pair/triple in a `PriorityQueue` | `int[]` with a comparator: `(x, y) -> Integer.compare(x[0], y[0])` |
| Pair/tuple as a HashSet/HashMap key | `record` (or encode as a `String`/`long`) |
| Mutable state, methods, linked structures | `class` |

Compare with `Integer.compare` rather than subtraction, which can overflow (see java-comparable-comparator).
