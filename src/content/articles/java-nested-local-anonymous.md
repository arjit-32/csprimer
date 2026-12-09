---
title: Nested Classes for DSA
meta_title: Java Nested Classes for DSA | CS Primer
description: Learn static nested classes, how data structures declare their Node, and why lambdas replace anonymous classes.
series: java
categories: ["DSA"]
featured: false
draft: false
---

A class can be declared inside another class. This keeps a helper next to the only code that uses it, and it is how most data structures declare their `Node`.

| Kind | Declared | Holds outer instance? | Typical DSA use |
|------|----------|:--------------------:|-----------------|
| Static nested | `static class` in a class | no | `Node` of a linked list, trie, LRU cache |
| Inner (member) | `class` in a class | yes | iterators that read the outer's fields |
| Anonymous | `new Type() { ... }` | yes | one-off comparator or iterator (lambda is usually better) |

## Static Nested Class (use this by default)

```java
public class MyLinkedList {
    private static class Node {        // private: only MyLinkedList can see it
        int val;
        Node next;
        Node(int val) { this.val = val; }
    }

    private Node head;
    private int size;

    public void addFirst(int val) {
        Node n = new Node(val);
        n.next = head;
        head = n;
        size++;
    }

    public int peekFirst() { return head.val; }
}

MyLinkedList list = new MyLinkedList();
list.addFirst(7);
System.out.println(list.peekFirst()); // 7
```

Why `static`: a node does not need the list object, so it should not carry a hidden reference to it. Why `private`: callers never see or depend on `Node`. Outside code can name a non-private one as `Outer.Node`.

Library example: `Map.Entry<K, V>` is a nested interface of `Map`.

## Anonymous Class vs Lambda

An anonymous class creates a nameless subclass or implementation inline.

```java
import java.util.*;

// Anonymous class
PriorityQueue<int[]> pq1 = new PriorityQueue<>(new Comparator<int[]>() {
    @Override
    public int compare(int[] a, int[] b) {
        return Integer.compare(a[1], b[1]);   // order by second element
    }
});

// Same thing as a lambda (preferred for interfaces with one method)
PriorityQueue<int[]> pq2 = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
```

Use an anonymous class only when you need to implement an interface with several methods (such as `Iterator`) or override methods of a class. Otherwise write a lambda (see java-lambdas-streams-essentials).

**In DSA problems:**
- Declare helper nodes as `private static class Node` (or a top-level class, as LeetCode does for `ListNode`).
- Forgetting `static` on a nested class used from `main` is a very common compile error.
- A top-level class can only be `public` or package-private; `private` and `static` apply to nested classes only.
