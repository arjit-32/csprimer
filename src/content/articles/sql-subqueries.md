---
title: Subqueries in MySQL
meta_title: MySQL Subqueries Explained | CS Primer
description: Learn scalar, row and table subqueries, IN vs EXISTS, correlated subqueries, derived tables, and when to use a subquery instead of a JOIN in MySQL.
series: sql
categories: ["Development"]
draft: false
year: 2025
---

A subquery is a query written inside another query. The inner query runs first (logically), and its result is used by the outer query.

Subqueries help when one question depends on the answer to another, for example:
- which orders are above the average order value?
- which users have never placed an order?

Subqueries are always written inside parentheses `()`.

We will use the same `users` and `orders` tables from the Joins article.

---

## Types of Subqueries

Subqueries are usually grouped by what they return.

| Type | Returns | Used with |
|---|---|---|
| Scalar | One value (1 row, 1 column) | `=`, `>`, `<` etc. |
| Row | One row, many columns | `=` with a row constructor |
| Table | Many rows (one or more columns) | `IN`, `EXISTS`, or in `FROM` |

### Scalar Subquery

Returns a single value, so it can be used anywhere a normal value could be used.

```sql
SELECT id, total
FROM orders
WHERE total > (
  SELECT AVG(total)
  FROM orders
);
```

This returns orders whose total is higher than the average order total.

If a scalar subquery returns more than one row, MySQL throws an error (`Subquery returns more than 1 row`).

### Row Subquery

Returns one row with multiple columns, compared against several columns at once.

```sql
SELECT full_name
FROM users
WHERE (country, age) = (
  SELECT country, age
  FROM users
  WHERE id = 1
)
AND id <> 1;
```

This finds users with the same country and age as user 1. Row subqueries are not very common, but good to know.

### Table Subquery

Returns multiple rows. It is used with `IN`, or as a derived table in `FROM` (covered below).

---

## IN and NOT IN

```sql
SELECT full_name
FROM users
WHERE id IN (
  SELECT user_id
  FROM orders
  WHERE total > 300
);
```

This returns users who have at least one order above 300.

**Be careful with NOT IN and NULL**

```sql
SELECT full_name
FROM users
WHERE id NOT IN (
  SELECT user_id
  FROM orders
);
```

This finds users with no orders. But if even one `orders.user_id` is `NULL`, `NOT IN` returns **no rows at all**. This is because `id NOT IN (1, NULL)` evaluates to `UNKNOWN`, never `TRUE`. Prefer `NOT EXISTS` for this kind of query.

---

## EXISTS and NOT EXISTS

`EXISTS` checks whether the subquery returns at least one row. It does not care about the values, so `SELECT 1` is the convention.

```sql
-- Users who have placed at least one order
SELECT full_name
FROM users u
WHERE EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.user_id = u.id
);

-- Users who have never placed an order
SELECT full_name
FROM users u
WHERE NOT EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.user_id = u.id
);
```

`NOT EXISTS` is safe with `NULL` values, unlike `NOT IN`.

---

## Correlated Subqueries

A correlated subquery refers to a column from the outer query. Because of this, it is evaluated once per outer row (conceptually) and cannot run on its own.

In the `EXISTS` examples above, `o.user_id = u.id` is what makes the subquery correlated.

```sql
-- Orders bigger than that same user's average order
SELECT o.id, o.user_id, o.total
FROM orders o
WHERE o.total > (
  SELECT AVG(o2.total)
  FROM orders o2
  WHERE o2.user_id = o.user_id
);
```

You can also use a scalar subquery in the `SELECT` list:

```sql
SELECT
  u.full_name,
  (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count
FROM users u;
```

Correlated subqueries are easy to read, but they can be slow on large tables if the inner query cannot use an index (here, an index on `orders.user_id` helps a lot, and the foreign key already creates it).

---

## Derived Tables (Subquery in FROM)

A subquery in the `FROM` clause acts like a temporary table. In MySQL, a derived table **must have an alias**.

```sql
SELECT AVG(order_count) AS avg_orders_per_user
FROM (
  SELECT user_id, COUNT(*) AS order_count
  FROM orders
  GROUP BY user_id
) AS counts;
```

You first aggregate, then aggregate the result again. This is something a single `GROUP BY` cannot do.

You can also join a derived table with another table:

```sql
SELECT u.full_name, t.order_count
FROM users u
JOIN (
  SELECT user_id, COUNT(*) AS order_count
  FROM orders
  GROUP BY user_id
  HAVING COUNT(*) > 1
) AS t ON t.user_id = u.id;
```

In MySQL 8.0, a derived table cannot refer to other tables in the same `FROM` clause unless you use `LATERAL`, and CTEs (covered in a later article) are often a cleaner way to write the same thing.

---

## Subquery vs JOIN

Many problems can be solved with either.

```sql
-- Subquery
SELECT full_name
FROM users
WHERE id IN (SELECT user_id FROM orders);

-- JOIN
SELECT DISTINCT u.full_name
FROM users u
JOIN orders o ON o.user_id = u.id;
```

Both return users who have placed an order. Note the `DISTINCT` in the JOIN version, without it Alice would appear once per order.

| Use a JOIN when | Use a subquery when |
|---|---|
| You need columns from both tables | You only need to filter, not fetch columns from the inner table |
| You want the simplest, most index-friendly form | Comparing against an aggregate (like `AVG`) |
| | You need "does not exist" logic (`NOT EXISTS`) |

In modern MySQL (8.0+), the optimizer often rewrites `IN` and `EXISTS` subqueries into semi-joins automatically, so the performance gap is usually small. Do not guess, check with `EXPLAIN`, as you learned in the Query Performance article.

---

## MySQL Specifics

- **Cannot modify and select from the same table.** This fails with error 1093:

```sql
DELETE FROM orders
WHERE total < (SELECT AVG(total) FROM orders);
```

The common workaround is wrapping the subquery in a derived table:

```sql
DELETE FROM orders
WHERE total < (
  SELECT avg_total FROM (
    SELECT AVG(total) AS avg_total FROM orders
  ) AS t
);
```

- **LIMIT inside IN is not supported.** `WHERE id IN (SELECT ... LIMIT 5)` gives an error. Use a derived table or a JOIN instead.
- **Aliases.** Every derived table needs an alias, and the column names inside must be unique.
- **Version.** Subqueries have been in MySQL for a long time, but the optimizer improvements (semi-join, derived table merging) are much better in 8.0 than in 5.6 and earlier.
