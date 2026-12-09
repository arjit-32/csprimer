---
title: Writing and Testing DSA Solutions in Java
meta_title: Writing DSA Solutions in Java- Solution Class and Testing | CS Primer
description: Learn the shape of a LeetCode or interview solution in Java, how to test it from main, and how to build and print arrays, lists, linked lists and trees.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Every DSA problem in Java has the same shape: a class, one public method with a fixed signature, and helper methods around it. This article shows that shape and a small harness for testing it on your own machine.

## The solution shape

```java
class Solution {
    public int[] twoSum(int[] nums, int target) {   // signature is given by the problem
        // ... your code ...
        return new int[0];
    }
}
```

Common parameter and return types:

| Problem input | Java type |
|---------------|-----------|
| list of numbers | `int[]` or `List<Integer>` |
| grid / matrix | `int[][]` or `char[][]` |
| text | `String` |
| groups of values | `List<List<Integer>>` |
| intervals / pairs | `int[][]` |
| linked list | `ListNode` (supplied by the platform) |
| binary tree | `TreeNode` (supplied by the platform) |

The platform supplies `ListNode` and `TreeNode`; you only define them yourself when you test locally.

---
## Helpers: private methods with extra parameters

The given signature rarely has room for extra state such as an index or a memo table. Put that state in a `private` helper.

```java
class Solution {
    public boolean isPalindrome(String s) {
        return check(s, 0, s.length() - 1);
    }

    private boolean check(String s, int lo, int hi) {   // extra parameters live here
        if (lo >= hi) return true;
        if (s.charAt(lo) != s.charAt(hi)) return false;
        return check(s, lo + 1, hi - 1);
    }
}
```

Write a one-line comment with the time and space complexity above the method. It forces you to think about it, and interviewers expect it.

---
## Testing from `main`

Put a `main` in a separate class, call the method and print the result.

```java
import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}

public class Main {
    public static void main(String[] args) {
        Solution sol = new Solution();
        System.out.println(Arrays.toString(sol.twoSum(new int[]{2, 7, 11, 15}, 9)));   // [0, 1]
        System.out.println(Arrays.toString(sol.twoSum(new int[]{3, 3}, 6)));            // [0, 1]
    }
}
```

Create a new `Solution` per test if your solution keeps fields (see java-static-keyword). In an interview you usually write only the method; add a `main` if the interviewer asks you to run it.

---
## Building inputs

```java
int[] nums = {4, 1, 2};                          // array literal in a declaration
int[] again = new int[]{4, 1, 2};                // needed when passing it directly to a method
int[][] intervals = {{1, 3}, {2, 6}, {8, 10}};
List<Integer> list = List.of(3, 1, 2);           // immutable; use new ArrayList<>(...) to modify
String s = "racecar";

// char[][] grid from rows of text
String[] rows = {"11000", "11010", "00100"};
char[][] grid = new char[rows.length][];
for (int i = 0; i < rows.length; i++) grid[i] = rows[i].toCharArray();
```

---
## Printing results

```java
int[] a = {1, 2, 3};
int[][] m = {{1, 2}, {3, 4}};
List<List<Integer>> groups = List.of(List.of(1, 2), List.of(3));

System.out.println(Arrays.toString(a));          // [1, 2, 3]
System.out.println(Arrays.deepToString(m));      // [[1, 2], [3, 4]]
System.out.println(groups);                      // [[1, 2], [3]]
System.out.println(String.join(",", List.of("x", "y")));   // x,y
// System.out.println(a);                        // prints something like [I@1b6d3586, not the contents
```

---
## A tiny check helper

Comparing expected and actual output by eye does not scale. This helper works for numbers, strings, lists and arrays (including 2D).

```java
static void check(String name, Object expected, Object actual) {
    boolean ok = Objects.deepEquals(expected, actual);
    System.out.println((ok ? "PASS " : "FAIL ") + name
        + (ok ? "" : "  expected=" + Arrays.deepToString(new Object[]{expected})
                    + " actual=" + Arrays.deepToString(new Object[]{actual})));
}

// check("basic", new int[]{0, 1}, sol.twoSum(new int[]{2, 7, 11, 15}, 9));   // PASS basic
// check("size",  3, someList.size());                                         // PASS size
```

`Objects.deepEquals` compares array contents; `==` and `equals` on arrays compare identity (see java-dsa-pitfalls).

---
## ListNode and TreeNode for local testing

The platform defines these. Copy them to test linked list and tree problems.

```java
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
}

class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}
```

Build from an array and print:

```java
static ListNode listFrom(int... vals) {
    ListNode dummy = new ListNode(0), tail = dummy;
    for (int v : vals) { tail.next = new ListNode(v); tail = tail.next; }
    return dummy.next;
}

static String show(ListNode head) {
    StringBuilder sb = new StringBuilder();
    for (ListNode cur = head; cur != null; cur = cur.next) {
        sb.append(cur.val);
        if (cur.next != null) sb.append("->");
    }
    return sb.toString();
}
// show(listFrom(1, 2, 3)) -> "1->2->3"
```

Trees use the same level-order format as the problem statements, with `null` for a missing child:

```java
static TreeNode treeFrom(Integer... vals) {          // treeFrom(1, 2, 3, null, 4)
    if (vals.length == 0 || vals[0] == null) return null;
    TreeNode root = new TreeNode(vals[0]);
    Queue<TreeNode> q = new ArrayDeque<>();
    q.offer(root);
    int i = 1;
    while (!q.isEmpty() && i < vals.length) {
        TreeNode cur = q.poll();
        if (i < vals.length && vals[i] != null) { cur.left = new TreeNode(vals[i]); q.offer(cur.left); }
        i++;
        if (i < vals.length && vals[i] != null) { cur.right = new TreeNode(vals[i]); q.offer(cur.right); }
        i++;
    }
    return root;
}

static void inorder(TreeNode node, List<Integer> out) {
    if (node == null) return;
    inorder(node.left, out);
    out.add(node.val);
    inorder(node.right, out);
}
// List<Integer> out = new ArrayList<>(); inorder(treeFrom(1, 2, 3, null, 4), out); -> [2, 4, 1, 3]
```

---
## Edge cases to test every time

- empty input (`new int[0]`, `""`, `null` head or root)
- one element
- all elements equal, duplicates, negatives and zero
- already sorted and reverse sorted
- the largest values the constraints allow: sums and products may need `long` (see java-numbers-math-bits)
