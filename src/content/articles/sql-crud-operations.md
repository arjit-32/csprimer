---
title: CRUD Operations in MySQL
meta_title: MySQL CRUD Operations Guide | CS Primer
description: Learn Create, Read, Update, and Delete operations in MySQL with practical examples and best practices.
series: sql
categories: ["Development"]
draft: false
year: 2025
---

CRUD stands for Create, Read, Update and Delete. These are the four basic operations performed on database records.

In SQL to do this is - 

- `INSERT` → Create data
- `SELECT` → Read data
- `UPDATE` → Modify data
- `DELETE` → Remove data

---

## Insert Data

```sql

-- Insert single row
INSERT INTO users (email, full_name, age)
VALUES ('arjit@example.com', 'Arjit', 25);

-- Insert multiple rows
INSERT INTO users (email, full_name, age)
VALUES ('bob@example.com', 'Bob', 30), ('charlie@example.com', 'Charlie', 22);
```

**Get last inserted ID:**

```sql
SELECT LAST_INSERT_ID();
```

This returns the last auto-generated AUTO_INCREMENT value for the current connection. After a multi-row insert it returns the id of the *first* inserted row.

---

## Read Data

```sql
-- Select all users
SELECT full_name, age
FROM users;

-- Select with condition
SELECT full_name, age
FROM users
WHERE is_active = TRUE;
```

---

## Upsert (Insert or Update)

An upsert means insert the row if it does not exist, otherwise update the existing row.

MySQL supports this using:

```sql
INSERT INTO users (
  email,
  full_name,
  age
)
VALUES (
  'alice@example.com',
  'Alice',
  31
) AS new

ON DUPLICATE KEY UPDATE
  full_name = new.full_name,
  age = new.age;
```

`AS new` is a row alias (MySQL 8.0.19+). Older tutorials use `VALUES(full_name)` instead, which still works but is deprecated.

This works when a *PRIMARY KEY* or *UNIQUE constraint* would otherwise cause a duplicate key error.

---

## Update Data

```sql
UPDATE users
SET age = 26
WHERE full_name = 'Alice';
```

This updates Alice’s age to 26.


---

## Delete Data

```sql
DELETE FROM users
WHERE email = 'spam@example.com';
```

**Batch Deletes with LIMIT**

Deleting millions of rows at once can lock tables, create heavy disk activity and other issues so batch deletes are safer for large production database.

```sql
DELETE FROM logs
WHERE created_at<'2023-01-01'
LIMIT 10000;
```

This deletes old rows in smaller batches instead of removing everything at once. Run it repeatedly (from a script or an event) until it affects 0 rows.

---


## Important Warning About UPDATE & DELETE

Always be careful with UPDATE and DELETE queries, without a WHERE clause:

```sql
UPDATE users SET age = 26;
```

every row in the table would be updated.


**Soft Deletes**

In production systems it is very common to use soft delete instead of deleting the data. Instead of deleting rows, mark them as:

```sql
is_deleted = true
```

This needs an `is_deleted BOOLEAN DEFAULT FALSE` column on the table, and every read query must remember to filter on it.

