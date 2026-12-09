---
title: Iterable and Iterator Interface
meta_title: Java Iterable & Iterator- CS Guide | CS Primer
description: How for-each, Iterable and Iterator work, how to build your own iterator for design problems, and how to remove elements safely while looping.
series: java
categories: ["DSA"]
featured: false
draft: false
---

![image.png](https://res.cloudinary.com/dwa6rcttw/image/upload/f_auto,q_auto,w_800/v1745530784/image_yipjxr.png)

`Iterable<T>` means "I can hand you an iterator"; `Iterator<T>` is the cursor that walks the elements. Every `Collection` is `Iterable`, which is why the for-each loop works on lists, sets and queues.

```java
public interface Iterable<T> {
    Iterator<T> iterator();
}

public interface Iterator<E> {
    boolean hasNext();     // is there another element?
    E next();              // return it and advance (NoSuchElementException if none)
    default void remove() { throw new UnsupportedOperationException("remove"); }  // optional
}
```

---
## How for-each really works

```java
for (String s : list) { System.out.println(s); }

// is compiled into:
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    String s = it.next();
    System.out.println(s);
}
```

Arrays are not `Iterable`; the compiler turns for-each over an array into a plain index loop. `Map` is not `Iterable` either: iterate `map.entrySet()`, `keySet()` or `values()` (see `java-map-interface`).

---
## Making your own class iterable

Implement `iterator()` and your class works in for-each. The same pattern solves "BST Iterator" and "Peeking Iterator" style problems.

```java
import java.util.Iterator;
import java.util.NoSuchElementException;

public class Range implements Iterable<Integer> {
    private final int start, end;                 // [start, end)

    public Range(int start, int end) { this.start = start; this.end = end; }

    @Override
    public Iterator<Integer> iterator() {
        return new Iterator<>() {                 // anonymous class, see java-nested-local-anonymous
            private int cur = start;

            @Override public boolean hasNext() { return cur < end; }

            @Override public Integer next() {
                if (!hasNext()) throw new NoSuchElementException();
                return cur++;
            }
        };
    }

    public static void main(String[] args) {
        for (int x : new Range(1, 4)) {
            System.out.print(x + " ");            // 1 2 3
        }
    }
}
```

---
## Removing while traversing

Calling `list.remove(...)` inside a for-each changes the list behind the iterator's back. The iterator detects this and throws `ConcurrentModificationException`.

```java
List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));

for (int x : nums) {
    if (x % 2 == 0) nums.remove(Integer.valueOf(x));   // ConcurrentModificationException
}
```

Three safe alternatives:

```java
// 1. Iterator.remove() – the only legal way to remove mid-iteration
Iterator<Integer> it = nums.iterator();
while (it.hasNext()) {
    if (it.next() % 2 == 0) it.remove();
}
// nums = [1, 3, 5]

// 2. removeIf – shortest, works on every Collection
nums.removeIf(x -> x % 2 == 0);

// 3. Index loop going BACKWARDS (removals don't shift the indexes you still have to visit)
for (int i = nums.size() - 1; i >= 0; i--) {
    if (nums.get(i) % 2 == 0) nums.remove(i);          // remove(int index)
}
```

Maps and sets follow the same rule: use `map.entrySet().removeIf(e -> e.getValue() == 0)` or an explicit `Iterator`.

---
**In DSA problems:** prefer index loops when you need positions, for-each when you only read, `removeIf` to filter in place.
