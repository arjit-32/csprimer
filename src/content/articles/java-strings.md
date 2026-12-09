---
title: Working with Strings in Java
meta_title: Java Strings- Programming Guide | CS Primer
description: Learn Java strings and StringBuilder. Master common methods, comparison, and conversions for string problems in DSA.
series: java
categories: ["DSA"]
featured: false
draft: false
---

String problems are a huge part of DSA. Knowing the right method and its cost saves both bugs and slow solutions.

## Immutability and Comparison

A `String` can never change; every "modification" returns a **new** string.

```java
String s = "hello";
s.toUpperCase();                    // result is discarded
System.out.println(s);              // hello
s = s.toUpperCase();                // HELLO
```

Use `.equals()` for content. `==` compares references.

```java
String a = "hi";
String b = new String("hi");
System.out.println(a == b);         // false
System.out.println(a.equals(b));    // true
System.out.println("hi".equals(null)); // false, no exception
```

---
## Indexing and Slicing

```java
String s = "banana";
s.length();             // 6
s.charAt(0);            // 'b'   last char: s.charAt(s.length() - 1)
s.substring(1, 4);      // "ana"  [start, end) - end is exclusive
s.substring(2);         // "nana"
s.indexOf('a');         // 1      -1 if not found
s.indexOf("an", 2);     // 3      search from index 2
s.lastIndexOf('a');     // 5
s.contains("nan");      // true   also startsWith / endsWith
```

---
## Common Methods

```java
"  hi  ".strip();                     // "hi"  (trim() also works)
"   ".isBlank();                      // true   "".isEmpty() -> true
"Ab".toLowerCase();                   // "ab"
"ab".repeat(3);                       // "ababab"  (Java 11+)
"apple".compareTo("banana");          // negative: sign tells the order, not the exact value
"Hello".equalsIgnoreCase("hELLO");    // true
String.join("-", "a", "b", "c");      // "a-b-c"   also String.join(",", list)
String.valueOf(123);                  // "123"
String.format("%d items, %.2f", 3, 4.5);  // "3 items, 4.50"   %05d -> zero padded
```

**split** takes a **regex**, so special characters need escaping:

```java
"a,b,c".split(",");            // [a, b, c]
"a.b".split(".");              // []  - '.' matches every character!
"a.b".split("\\.");            // [a, b]
"x|y".split("\\|");            // [x, y]
"  a   b ".trim().split("\\s+"); // [a, b]  - split on runs of whitespace
"a,b,,".split(",");            // [a, b]  - trailing empties dropped
"a,b,,".split(",", -1);        // [a, b, , ]  - keep them
```

---
## StringBuilder

Because strings are immutable, `+=` in a loop copies the whole string every time: **O(n²)**. `StringBuilder` is a mutable buffer with amortised O(1) `append`.

```java
String bad = "";
for (int i = 0; i < 100_000; i++) bad += i;       // slow: n copies

StringBuilder sb = new StringBuilder();
for (int i = 0; i < 100_000; i++) sb.append(i);   // fast
String good = sb.toString();
```

```java
StringBuilder sb2 = new StringBuilder();
sb2.append("ab").append('c').append(42);   // abc42
sb2.insert(0, "X");                        // Xabc42
sb2.reverse();                             // 24cbaX
sb2.deleteCharAt(0);                       // 4cbaX
sb2.setCharAt(0, '#');                     // #cbaX
sb2.setLength(sb2.length() - 1);           // #cba   (also undoes the last append in backtracking)
sb2.length(); sb2.charAt(1);               // 4, 'c'
System.out.println(sb2.toString());        // #cba
```

`sb.equals(other)` compares references; convert first: `sb.toString().equals(s)`. Operations at the front (`insert(0, ..)`, `deleteCharAt(0)`) are O(n); at the end they are O(1).

---
## Strings and Characters

```java
char[] cs = "dcba".toCharArray();      // String -> char[]
Arrays.sort(cs);                       // [a, b, c, d]  (import java.util.Arrays)
String sorted = new String(cs);        // "abcd"   or String.valueOf(cs)

int n = Integer.parseInt("123");       // 123      Long.parseLong for big values
int d = '7' - '0';                     // 7        (or Character.getNumericValue('7'))
char c = (char) ('0' + 7);             // '7'
System.out.println('a' + 1 + "x");     // 98x      char + int is arithmetic
System.out.println("" + 'a' + 'b');    // ab       start from a String to concatenate
```

**Frequency array** for lowercase letters:

```java
int[] freq = new int[26];
for (char ch : "banana".toCharArray()) freq[ch - 'a']++;
// freq[0] (a) = 3, freq[1] (b) = 1, freq[13] (n) = 2
```

---
## Patterns You Will Reuse

**Anagram key and grouping**

```java
import java.util.*;

static String key(String s) {
    char[] cs = s.toCharArray();
    Arrays.sort(cs);
    return new String(cs);
}
// key("listen").equals(key("silent")) -> true

Map<String, List<String>> groups = new HashMap<>();
for (String w : new String[]{"eat", "tea", "tan"})
    groups.computeIfAbsent(key(w), k -> new ArrayList<>()).add(w);
// {aet=[eat, tea], ant=[tan]}   (map order may vary)
```

**Palindrome check (two pointers)**

```java
static boolean isPalindrome(String s) {
    int i = 0, j = s.length() - 1;
    while (i < j) {
        if (s.charAt(i++) != s.charAt(j--)) return false;
    }
    return true;
}
```

**Run-length encoding with StringBuilder**

```java
static String compress(String s) {
    StringBuilder sb = new StringBuilder();
    int i = 0;
    while (i < s.length()) {
        int j = i;
        while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
        sb.append(s.charAt(i)).append(j - i);
        i = j;
    }
    return sb.toString();
}
// compress("aaabcc") -> "a3b1c2"
```

---
## Complexity Cheat Sheet

| Operation | Cost |
|-----------|------|
| `length()`, `charAt(i)` | O(1) |
| `substring(i, j)` | O(j − i) (it copies) |
| `s1 + s2`, `concat` | O(n + m) |
| `equals`, `compareTo` | O(min(n, m)) |
| `indexOf`, `contains` | O(n · m) worst case |
| `toCharArray()` | O(n) |
| `hashCode()` | O(n) first time, then cached |
| `sb.append(x)` | O(1) amortised |
| `sb.insert(0, x)`, `sb.deleteCharAt(0)` | O(n) |
| `sb.reverse()`, `sb.toString()` | O(n) |

**In DSA problems:** convert to `char[]` for in-place edits and sorting, use `StringBuilder` to build output, and use `int[26]` instead of a `HashMap` when the alphabet is small.
