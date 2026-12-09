---
title: Query Performance and EXPLAIN
meta_title: MySQL Query Performance Optimization | CS Primer
description: Understand query optimization techniques, execution plans, and performance tuning strategies in MySQL.
series: sql
categories: ["Development"]
draft: false
year: 2025
---

As databases grow:
- slow queries become expensive,
- APIs become slower,
- dashboards lag,
- and servers consume more resources.

Good query performance is essential for scalable applications, backend systems and production databases.

---

## What Does `EXPLAIN` Do?

It shows how MySQL plans to execute a query.

Instead of running the query directly, MySQL displays:
- which indexes are used,
- how tables are scanned,
- estimated row counts,
- and execution strategies.

It is one of the most important tools for debugging slow SQL queries.

**Important EXPLAIN Columns**
- type: Shows how rows are accessed. 

| Value   | Meaning                   |
| ------- | ------------------------- |
| `ALL`   | Full table scan           |
| `ref`   | Indexed lookup            |
| `range` | Range scan using an index |

- key: Shows which index MySQL selected for the query.
*Example - idx_users_email*
If key is NULL, no index was used.

- rows: Estimated number of rows MySQL expects to scan.

*Other `type` values you will see: `const` (at most one row, e.g. lookup by primary key or unique index, the best case) and `index` (full scan of an index).*

---

## Example Interpretation

```sql
EXPLAIN
SELECT *
FROM users
WHERE email = 'alice@example.com';
```

Result -

| type | key             | rows |
| ---- | --------------- | ---- |
| ref  | idx_users_email | 1    |

This means:

- MySQL used the idx_users_email index,
- only a small number of rows were scanned,
- and the query is likely efficient.


**Warning Sign: Full Table Scan**

| type | key  | rows    |
| ---- | ---- | ------- |
| ALL  | NULL | 5000000 |

This means:

- no index was used,
- every row is scanned,
- and performance may degrade badly on large tables.

---

## Common Reasons Indexes are Ignored

Indexes are not always used automatically. Common reasons include querying unindexed columns, low-selectivity filters, inefficient query patterns.

**Example**
```sql
WHERE email LIKE '%gmail.com'
```

This usually cannot use a normal index efficiently because the query starts with a wildcard.

Better Query Pattern

```sql
WHERE email LIKE 'alice%'
```

Wrapping an indexed column in a function also stops the index from being used:

```sql
-- Cannot use an index on created_at
WHERE YEAR(created_at) = 2026

-- Can use it
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'
```

---

## EXPLAIN ANALYZE

`EXPLAIN` only shows the plan and estimates. `EXPLAIN ANALYZE` (MySQL 8.0.18+) actually **runs** the query and shows real row counts and timings next to the estimates.

```sql
EXPLAIN ANALYZE
SELECT * FROM users WHERE email = 'alice@example.com';
```

Be careful using it on slow or write queries, since the query really executes.

---

## Important Performance Tips

- Select Only Required Columns. ( Avoid unnecessary SELECT *)
- Add Indexes Carefully. Indexes improve read performance but: increase storage usage and slow down inserts, updates, and deletes.
