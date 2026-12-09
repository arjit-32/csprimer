---
title: Control Flow and Logic in Java
meta_title: Control Flow in Java- Learn Logic | CS Primer
description: if/else, switch, the loop shapes DSA solutions use, labeled break, and an off-by-one checklist with a binary search template.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Almost every DSA solution is a combination of conditions and loops. The syntax is small; the skill is choosing the right loop shape and avoiding off-by-one errors.

## if / else if / else

Conditions are checked top to bottom and the **first match wins**, so put the most specific case first.

```java
for (int i = 1; i <= 15; i++) {
    if (i % 15 == 0)      System.out.println("FizzBuzz");
    else if (i % 3 == 0)  System.out.println("Fizz");
    else if (i % 5 == 0)  System.out.println("Buzz");
    else                  System.out.println(i);
}
```

If `i % 3` were checked first, `15` would print `Fizz` and never reach `FizzBuzz`.

---
## switch

Use `switch` to branch on one value (`int`, `char`, `String`, `enum`).

**Classic form** - needs `break`, otherwise execution **falls through** into the next case:

```java
int x = 1;
switch (x) {
    case 1: System.out.println("one");   // no break: falls through
    case 2: System.out.println("two"); break;
    default: System.out.println("other");
}
// prints: one
//         two
```

**Modern form (Java 14+)** - arrows never fall through, and `switch` can return a value:

```java
char op = '*';
int a = 6, b = 3;
int result = switch (op) {
    case '+' -> a + b;
    case '-' -> a - b;
    case '*', 'x' -> a * b;       // several labels in one case
    default -> {
        System.out.println("unknown operator");
        yield 0;                   // yield returns a value from a block
    }
};
System.out.println(result);        // 18
```

**In DSA problems:** expression evaluators, state machines and direction handling (`'U'`, `'D'`, `'L'`, `'R'`).

---
## Loops

| Loop | Use when |
|------|----------|
| `for` | you know the count or need the index |
| `while` | you repeat until a condition changes (two pointers, BFS queue) |
| `do-while` | the body must run at least once |
| for-each | you only need each element, not the index |

```java
for (int i = 0; i < 5; i++) { /* runs for i = 0..4 */ }

int n = 27, steps = 0;
while (n != 1) {                     // Collatz steps
    n = (n % 2 == 0) ? n / 2 : 3 * n + 1;
    steps++;
}
System.out.println(steps);           // 111

int tries = 0;
do { tries++; } while (tries < 3);   // body runs 3 times

String[] names = {"Alice", "Bob"};
for (String name : names) System.out.println(name);
```

For-each cannot change primitive array elements through the loop variable, and removing from a collection while for-each iterates over it throws `ConcurrentModificationException`.

---
## break, continue and Labeled break

- `break` leaves the nearest loop. `continue` skips to the next iteration.
- A **label** lets `break` leave an *outer* loop, handy when searching a grid:

```java
int[][] grid = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
int target = 5, row = -1, col = -1;
search:
for (int i = 0; i < grid.length; i++) {
    for (int j = 0; j < grid[i].length; j++) {
        if (grid[i][j] == target) { row = i; col = j; break search; }
    }
}
System.out.println(row + "," + col);   // 1,1
```

---
## Loop Idioms for DSA

```java
// Reverse traversal
for (int i = n - 1; i >= 0; i--) { }

// Step by 2 (e.g. check odd/even positions)
for (int i = 0; i < n; i += 2) { }

// All pairs (i < j): O(n^2)
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++) { }

// Two pointers from both ends
int lo = 0, hi = n - 1;
while (lo < hi) { lo++; hi--; }

// Grid neighbours (4 directions)
int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
for (int[] d : DIRS) {
    int nr = r + d[0], nc = c + d[1];
    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;  // stay inside the grid
}
```

**Binary search template** - note `lo <= hi` and the overflow-safe midpoint:

```java
static int binarySearch(int[] a, int key) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;   // (lo + hi) / 2 can overflow
        if (a[mid] == key) return mid;
        if (a[mid] < key) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
```

### Off-by-one checklist

- Arrays and strings end at index `length - 1`: use `i < n`, not `i <= n`.
- Loop `while (lo <= hi)` when both ends are inclusive; `while (lo < hi)` when `hi` is exclusive or you stop before they meet.
- A loop like `for (int i = 0; i <= Integer.MAX_VALUE; i++)` never ends, because `i` wraps around.
