---
title: Numbers, Math and Bit Tricks
meta_title: Java Numbers, Math and Bit Manipulation for DSA | CS Primer
description: Avoid overflow, handle modulo and doubles correctly, and use bit manipulation and char arithmetic in Java problem solving.
series: java
categories: ["DSA"]
featured: false
draft: false
---

Most wrong answers on correct algorithms come from numbers: overflow, negative modulo, or floating point. This article is the cheat sheet. For the basic types see java-basics.

## Ranges you must remember

| Type | Range | Rule of thumb |
|---|---|---|
| `int` | -2,147,483,648 to 2,147,483,647 | about 2 * 10^9 |
| `long` | -9.22 * 10^18 to 9.22 * 10^18 | about 9 * 10^18 |
| `char` | 0 to 65,535 (unsigned) | UTF-16 code unit |

```java
System.out.println(Integer.MAX_VALUE);       // 2147483647
System.out.println(Integer.MAX_VALUE + 1);   // -2147483648 (wraps around, no error)
System.out.println(Long.MAX_VALUE);          // 9223372036854775807
```

If constraints reach 10^5 elements of value 10^9, sums need `long`. If values reach 10^9, products need `long`, and sometimes modulo.

---

## Overflow: widen before you multiply

The multiplication happens in `int` first; widening the result afterwards is too late.

```java
int a = 100_000, b = 100_000;
long bad  = a * b;          // 1410065408  (overflowed in int, then widened)
long good = (long) a * b;   // 10000000000

long sum = 0;
for (int x : new int[]{2_000_000_000, 2_000_000_000}) sum += x;   // 4000000000 (sum is long)
```

### Choosing "infinity"

Adding two infinities must not overflow (common in shortest path and DP).

```java
final int INF = Integer.MAX_VALUE / 2;     // 1073741823, INF + INF still fits
final int INF2 = 1_000_000_000;            // also safe for one addition
final long LINF = Long.MAX_VALUE / 4;      // safe for several additions
```

Do not use `Integer.MAX_VALUE` itself if you ever compute `dist + weight`.

### Midpoint in binary search

```java
int mid = lo + (hi - lo) / 2;   // safe
int mid2 = (lo + hi) >>> 1;     // also safe for non-negative lo and hi
// (lo + hi) / 2 can overflow when lo + hi > 2^31 - 1
```

### Math.abs trap

```java
System.out.println(Math.abs(Integer.MIN_VALUE));   // -2147483648, there is no +2147483648 in int
```

Convert to `long` first if the input can be `Integer.MIN_VALUE`.

---

## Modulo

In Java `%` keeps the sign of the dividend, so negative numbers give negative remainders.

```java
System.out.println(-7 % 3);               // -1
System.out.println(Math.floorMod(-7, 3)); // 2
int m = 3, x = -7;
System.out.println(((x % m) + m) % m);    // 2 (same result without floorMod)
```

Use it for circular indices: `idx = Math.floorMod(idx - 1, n);`

### Modulo 1e9+7 arithmetic

```java
final int MOD = 1_000_000_007;
long a = 999_999_999, b = 888_888_888;
long add = (a + b) % MOD;
long mul = (a * b) % MOD;               // a, b are long, product < 9.2e18, safe
long sub = ((a - b) % MOD + MOD) % MOD; // keep the result non-negative
```

Reduce after every multiplication. If `a` and `b` were `int`, cast one to `long` first.

---

## Division

```java
System.out.println(7 / 2);         // 3, integer division truncates toward zero
System.out.println(-7 / 2);        // -3
System.out.println(7 / 2.0);       // 3.5
int ceil = (7 + 2 - 1) / 2;        // 4, ceiling division for positive a and b
double avg = (double) sum / count; // cast before dividing, not after
```

---

## Doubles and Math

Doubles are binary approximations. Avoid them for exact counting; if you must compare, use an epsilon.

```java
System.out.println(0.1 + 0.2 == 0.3);                   // false
System.out.println(Math.abs((0.1 + 0.2) - 0.3) < 1e-9); // true
```

`Math.pow` and `Math.sqrt` return a `double`, so large exact integer powers lose precision. Use a loop or `1L << k`.

```java
int p = (int) Math.pow(2, 10);   // 1024, fine for small values

static boolean isPerfectSquare(int n) {
    if (n < 0) return false;
    long r = Math.round(Math.sqrt(n));
    return r * r == n;
}
```

Odd check: use `n % 2 != 0`, not `n % 2 == 1`, because `-3 % 2` is `-1`.

---

## Converting numbers and strings

```java
int n = Integer.parseInt("123");         // 123
long big = Long.parseLong("9999999999");
String s = String.valueOf(42);           // "42"
String bin = Integer.toBinaryString(10); // "1010"
```

`Integer.parseInt` throws `NumberFormatException` on bad input such as `"12a"` or an empty string.

---

## Bit manipulation cheat sheet

```java
// Operators
// &  and      |  or      ^  xor      ~  not
// << left shift          >> arithmetic right shift (keeps sign)
// >>> logical right shift (fills with 0)

int n = 0b1011;                  // 11
boolean isSet = ((n >> 2) & 1) == 1;   // check bit 2 -> false
n |= (1 << 2);                   // set bit 2     -> 1111 (15)
n &= ~(1 << 0);                  // clear bit 0   -> 1110 (14)
n ^= (1 << 3);                   // toggle bit 3  -> 0110 (6)
```

Use `1L << k` when `k` can be 31 or more:

```java
System.out.println(1 << 31);    // -2147483648
System.out.println(1 << 32);    // 1  (the shift count is taken modulo 32 for int)
System.out.println(1L << 40);   // 1099511627776
```

### Classic one-liners

```java
n & (n - 1)          // clears the lowest set bit; 12 (1100) -> 8 (1000)
(n & (n - 1)) == 0   // n is a power of two (for n > 0)
n & -n               // isolates the lowest set bit; 12 -> 4
(x ^ x) == 0         // XOR cancels equal values; (x ^ 0) == x
```

```java
// Single Number: every value appears twice except one
int single = 0;
for (int v : new int[]{4, 1, 2, 1, 2}) single ^= v;   // 4
```

### Integer helper methods

```java
Integer.bitCount(7);                  // 3 (number of 1 bits)
Integer.highestOneBit(10);            // 8
Integer.numberOfTrailingZeros(8);     // 3
Integer.numberOfLeadingZeros(1);      // 31
```

### Subsets with a bitmask

Every subset of `n` items corresponds to a number from 0 to 2^n - 1 (works for n up to about 20).

```java
int[] a = {1, 2, 3};
int n = a.length;
for (int mask = 0; mask < (1 << n); mask++) {
    List<Integer> subset = new ArrayList<>();
    for (int i = 0; i < n; i++) {
        if (((mask >> i) & 1) == 1) subset.add(a[i]);
    }
    System.out.println(subset);   // [], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]
}
```

Always put parentheses around bit expressions: `==` binds tighter than `&`, so `mask >> i & 1 == 1` is parsed as `mask >> i & (1 == 1)` and does not compile.

---

## char arithmetic

A `char` is a number, so arithmetic promotes it to `int`.

```java
char c = 'd';
int idx = c - 'a';                    // 3, index in alphabet
char next = (char) ('a' + 5);         // 'f'
int digit = '7' - '0';                // 7
int digit2 = Character.getNumericValue('7');   // 7
System.out.println('a' + 1);          // 98 (an int)
System.out.println((char) ('a' + 1)); // b

int[] freq = new int[26];
for (char ch : "hello".toCharArray()) freq[ch - 'a']++;   // freq['l' - 'a'] == 2
```

Related checks: `Character.isDigit(c)`, `Character.isLetter(c)`, `Character.isUpperCase(c)`, `Character.toLowerCase(c)`.

### Extracting digits

```java
int num = 4096;
int sum = 0;
while (num > 0) {
    sum += num % 10;   // last digit
    num /= 10;         // drop it
}
System.out.println(sum);   // 19
```

For many more traps see java-dsa-pitfalls. Recursive and DP number problems are in java-recursion-memoization.
