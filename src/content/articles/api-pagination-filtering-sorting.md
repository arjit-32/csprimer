---
title: Pagination, Filtering and Sorting
meta_title: API Pagination & Filtering- CS Guide | CS Primer
description: Learn offset, page and cursor pagination, plus filtering, sorting and field selection conventions for list endpoints.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

`GET /orders` works fine with 20 rows and falls over with 20 million. Every list endpoint needs a bounded page size, a stable order and a way to narrow results. This article covers the common designs and their trade-offs, building on [Designing REST Resources and Endpoints](/articles/api-rest-resource-design).

---

## Pagination Styles

| Style | Request | Good for | Weak spot |
| --- | --- | --- | --- |
| Offset/limit | `?offset=40&limit=20` | Simple, random access | Slow deep pages, drifting results |
| Page number | `?page=3&per_page=20` | UIs with page buttons | Same as offset |
| Cursor (keyset) | `?limit=20&cursor=eyJpZCI6...` | Feeds, large or changing data | No jump to page N |

### Offset problems

- **Cost** - `OFFSET 100000` makes the database walk and discard 100,000 rows before returning 20
- **Inconsistency** - if a new order is inserted while the client moves from page 1 to page 2, one row shifts and the client sees a duplicate (a delete causes a skipped row)

### Keyset in SQL

```sql
-- Offset: scans and discards 100000 rows
SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 100000;

-- Keyset: jumps straight to the position using an index
SELECT * FROM orders
WHERE (created_at, id) < ('2026-11-30T09:15:00Z', 8812)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Requirements: a deterministic order with a unique tie-breaker (`id`), and a composite index on `(created_at, id)`. The cursor encodes the last row's sort values. Treat it as opaque (for example base64url JSON) so you can change it later, and sign or validate it so clients cannot craft arbitrary values.

---

## Response Shape

Envelope - metadata in the body:

```json
{
  "data": [{ "id": 8811, "status": "served" }],
  "page": { "limit": 20, "nextCursor": "eyJpZCI6ODgxMX0", "hasMore": true }
}
```

Link header (RFC 8288) - navigation in headers, body stays a plain array:

```http
HTTP/1.1 200 OK
Link: </orders?limit=20&cursor=eyJpZCI6ODgxMX0>; rel="next"
```

Use `rel="next"`, `"prev"`, `"first"`, `"last"` (registered link relations). Clients follow the link rather than building URLs. Either approach works; the envelope is easier for browser JavaScript, the header keeps the body clean. Pick one and be consistent.

---

## Total Counts Are Not Free

`SELECT COUNT(*)` on a large filtered table can cost more than the page itself.

- Make it opt-in - `?include=total`
- Return `hasMore` instead, by fetching `limit + 1` rows
- Use an approximate count when exactness does not matter ("about 2M orders")

---

## Filtering and Sorting Conventions

There is no standard, so choose a style and document it.

```http
GET /orders?status=pending&customerId=3&createdAfter=2026-11-01
GET /orders?status=pending,served          # multiple values
GET /drinks?price[gte]=3&price[lte]=5      # operator style
GET /orders?sort=-createdAt,total          # "-" means descending
GET /drinks?fields=id,name,price           # field selection
```

- Whitelist filterable and sortable fields; reject unknown ones with `400` rather than silently ignoring them
- Always append a unique tie-breaker (`id`) to the sort internally
- Make sure filtered and sorted columns are indexed
- Do not let clients sort by arbitrary columns on huge tables

---

## Limits

- Set a **default** (for example 20) and a **maximum** (for example 100) page size
- If `limit` exceeds the max, either clamp it and report the applied value or return `400`
- Validate that `limit` is a positive integer

```http
GET /orders?limit=100000
```
```json
{ "type": "https://api.coffee.example/problems/invalid-parameter", "title": "limit must be between 1 and 100", "status": 400 }
```

Bounded pages also protect you from abuse; see [Rate limiting and API security](/articles/api-security-owasp) and [API Optimization & Performance Patterns](/articles/api-performance-patterns). Cacheable list responses are covered in [HTTP Caching for APIs](/articles/api-http-caching).

---

## Choosing

- Admin tables needing "go to page 7" and small data - offset
- Feeds, exports, large or write-heavy collections - cursor
- Whatever you pick, switching later is a breaking change, so decide early
