---
title: Basics of Java language
meta_title: Basics of Java- Programming Guide | CS Primer
description: Variables, primitive types, overflow, casting, char arithmetic and operators, with the small details that cause wrong answers in DSA problems.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Variables, types, casting and operators: the small details here (overflow, integer division, `char` arithmetic) cause most "wrong answer" bugs in DSA problems.

## Variables, Constants and `var`

```java
int age = 18;                   // declare + initialize
final int MOD = 1_000_000_007;  // constant: cannot be reassigned (UPPER_SNAKE_CASE)
var total = 0L;                 // Java 10+: type inferred (long); locals only, needs an initializer
```

Local variables have **no default value** and must be assigned before use. Fields and array elements default to `0` / `false` / `null`.

---
## Primitive Types

| Type | Size | Range | Typical use |
|------|------|-------|-------------|
| `byte` | 8 bit | -128 to 127 | raw data |
| `short` | 16 bit | -32,768 to 32,767 | rarely |
| `int` | 32 bit | about ±2.1 × 10⁹ (`-2147483648` to `2147483647`) | default integer |
| `long` | 64 bit | about ±9.2 × 10¹⁸ | sums, products, big counts |
| `float` | 32 bit | ~7 significant digits | rarely |
| `double` | 64 bit | ~15 significant digits | decimals |
| `char` | 16 bit | 0 to 65,535 (unsigned, a number!) | letters, digits |
| `boolean` | `true` / `false` | | conditions, `visited[]` |

```java
long visitors = 9_891_232_321L;  // L suffix needed beyond int range; _ is just a separator
float price = 99.99F;            // F suffix: decimal literals are double by default
int n = (int) 1e9;               // 1e9 is a double literal, so cast it
int big = Integer.MAX_VALUE;     // 2147483647
```

---
## Primitives vs References

A primitive variable **stores the value**. A reference variable (arrays, `String`, any object) **stores the address** of an object, or `null`.

```java
int[] a = {1, 2, 3};
int[] b = a;                 // copies the reference, not the array
b[0] = 99;
System.out.println(a[0]);    // 99 - same array
```

`==` compares values for primitives but **addresses** for objects (use `.equals()`, see `java-strings`).

---
## Integer Overflow

`int` arithmetic silently wraps around. No exception, just a wrong answer.

```java
int a = Integer.MAX_VALUE;
System.out.println(a + 1);            // -2147483648

int x = 100_000, y = 100_000;
System.out.println(x * y);            // 1410065408  (overflowed)
System.out.println((long) x * y);     // 10000000000 (cast BEFORE multiplying)
System.out.println((long) (x * y));   // 1410065408  (too late, already overflowed)
```

**In DSA problems:** if the constraints allow values near 10⁵ × 10⁵ or sums of many 10⁹ values, use `long`. Take results modulo `1_000_000_007` as required. See `java-numbers-math-bits`.

---
## Type Casting

Widening (automatic): `byte → short → int → long → float → double`, and `char → int`. Narrowing needs an explicit cast and can lose data.

```java
double d = 7;                  // 7.0 widening
int i = (int) 4.9;             // 4   truncates toward zero
int j = (int) -4.9;            // -4
byte b = (byte) 200;           // -56 wraps around

System.out.println(7 / 2);     // 3   int / int drops the fraction
System.out.println(7 / 2.0);   // 3.5
int sum = 7, n = 2;
double wrong = sum / n;            // 3.0 (division happened in int first)
double right = (double) sum / n;   // 3.5
```

Compound assignment hides a cast:

```java
byte x = 10;
x += 5;            // OK: x = (byte) (x + 5)
// x = x + 5;      // compile error: int cannot convert to byte
int k = 5;
k += 3.7;          // 8, k = (int) (5 + 3.7)
```

Negative remainders: `-7 % 3 == -1` in Java. For a non-negative result use `((x % m) + m) % m` or `Math.floorMod(x, m)`.

Casting `String` to number is **parsing**, not casting: `Integer.parseInt("42")`.

---
## `char` Arithmetic

A `char` is a number (its UTF-16 code), so you can calculate with it.

```java
char c = 'c';
int idx = c - 'a';                       // 2  (position in the alphabet)
char next = (char) (c + 1);              // 'd' (c + 1 is an int, cast back)
System.out.println('a' + 1);             // 98  (int!)
System.out.println((char) ('a' + 1));    // b
int digit = '7' - '0';                   // 7
char ch = (char) ('0' + 7);              // '7'
```

**In DSA problems:** `freq[c - 'a']++` with `int[26]` is the standard letter counter.

---
## Operators

```java
// Arithmetic:   +  -  *  /  %
// Relational:   ==  !=  <  >  <=  >=
// Logical:      &&  ||  !        (short-circuit)
// Assignment:   =  +=  -=  *=  /=  %=
// Unary:        i++ (use, then add)    ++i (add, then use)    i--   --i
int max = (a > b) ? a : b;               // ternary
```

**Short-circuit** is a safety idiom: the right side is skipped when the left decides the result.

```java
if (i < arr.length && arr[i] > 0) { /* never reads arr[arr.length] */ }
```

### Bitwise Operators

| Op | Meaning | Example |
|----|---------|---------|
| `&` `\|` `^` | AND, OR, XOR | `12 & 1` → `0` |
| `~` | NOT | `~12` → `-13` |
| `<<` | shift left (multiply by 2ᵏ) | `1 << 3` → `8` |
| `>>` | shift right, keeps sign | `-8 >> 1` → `-4` |
| `>>>` | shift right, fills with 0 | `-8 >>> 1` → `2147483644` |

```java
int x = 12;                  // 1100
boolean even = (x & 1) == 0; // true
int cleared = x & (x - 1);   // 8, clears the lowest set bit
long mask = 1L << 40;        // use 1L: 1 << 40 overflows int
```

**Precedence trap:** `x & 1 == 0` parses as `x & (1 == 0)` and does not compile. Always parenthesise: `(x & 1) == 0`.

---
## Output

```java
System.out.println("sum = " + 5);          // sum = 5   (+ concatenates)
System.out.print("no newline");
System.out.printf("%.2f%n", 45.678);       // 45.68   (%n = newline, %d int, %s string)
```

Testing a solution from `main` is covered in `java-writing-dsa-solutions`. Strings and arrays have their own articles: `java-strings` and `java-arrays`.
