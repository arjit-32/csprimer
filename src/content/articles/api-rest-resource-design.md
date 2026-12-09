---
title: Designing REST Resources and Endpoints
meta_title: REST Resource Design- CS Guide | CS Primer
description: Learn how to model resources, name URLs, pick HTTP methods and choose the right status codes for a clean REST API.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

Most of the pain in an API comes from decisions made in the first week: what the resources are called, which method does what, and which status code comes back. This article turns the ideas from [REST - Representational State Transfer](/articles/api-rest-architecture) and [HTTP - The Backbone of API Communication](/articles/api-http-backbone) into concrete rules, using our coffee shop API (`/drinks`, `/orders`, `/customers`).

---

## Resources, Not Actions

The URL names a *thing*; the HTTP method says what to do with it.

| Avoid | Prefer |
| --- | --- |
| `POST /createOrder` | `POST /orders` |
| `GET /getDrinkById?id=7` | `GET /drinks/7` |
| `POST /deleteCustomer/3` | `DELETE /customers/3` |

URL conventions:

- Plural nouns for collections - `/drinks`, `/drinks/7`
- Lowercase, kebab-case for multi-word segments - `/loyalty-cards`
- No verbs, no file extensions, no trailing slash - `/orders`, not `/orders/`
- Identifiers are opaque - clients should not parse them
- Keep nesting shallow (about two levels) - `/customers/3/orders` is fine; `/customers/3/orders/9/items/2/modifiers` is not. Once an item has its own identity, expose it at the top level: `/orders/9`

---

## Mapping CRUD to Methods

| Operation | Request | Success |
| --- | --- | --- |
| List | `GET /orders` | `200` |
| Read | `GET /orders/9` | `200` |
| Create | `POST /orders` | `201` + `Location` |
| Replace | `PUT /orders/9` | `200` or `204` |
| Partial update | `PATCH /orders/9` | `200` or `204` |
| Delete | `DELETE /orders/9` | `204` |

Properties defined by RFC 9110:

| Method | Safe | Idempotent |
| --- | --- | --- |
| GET, HEAD, OPTIONS | yes | yes |
| PUT, DELETE | no | yes |
| POST, PATCH | no | no (not by definition) |

- **Safe** - the client does not request a state change, so crawlers and prefetchers may call it freely. Never mutate on GET.
- **Idempotent** - repeating the request leaves the server in the same state as sending it once. This is what makes retries possible, see [Idempotency, Retries and Timeouts](/articles/api-idempotency-and-retries).

---

## PUT vs PATCH

- `PUT` replaces the whole resource. Omitted fields are reset or rejected.
- `PATCH` changes part of it. The body format must be defined by a patch media type.

JSON Merge Patch (RFC 7396, `application/merge-patch+json`) - simple, send only the changed fields; `null` means "remove this field":

```http
PATCH /drinks/7
Content-Type: application/merge-patch+json

{ "price": 4.8, "description": null }
```

JSON Patch (RFC 6902, `application/json-patch+json`) - an explicit list of operations, needed for array edits and `test` preconditions:

```json
[
  { "op": "test", "path": "/size", "value": "small" },
  { "op": "replace", "path": "/size", "value": "large" }
]
```

Merge Patch cannot target a single array element or set a field to a literal `null`; JSON Patch can.

---

## Actions That Do Not Fit CRUD

Some operations are state transitions or commands, not data edits. Model them as a sub-resource with `POST`:

```http
POST /orders/9/cancel
POST /drinks/7/restock
```

This is a pragmatic convention, not a standard. Prefer a noun when you can (`POST /orders/9/cancellations` creates a record you can later `GET`), and reserve verb-style endpoints for genuine commands.

---

## Choosing Status Codes

| Code | Use it when |
| --- | --- |
| `200 OK` | Success with a body |
| `201 Created` | `POST` created a resource; send `Location: /orders/9` |
| `202 Accepted` | Work is queued; return a status URL to poll |
| `204 No Content` | Success, no body (typical for `DELETE`) |
| `400 Bad Request` | Malformed syntax or JSON |
| `401 Unauthorized` | Missing or invalid credentials (it means unauthenticated) |
| `403 Forbidden` | Authenticated but not allowed |
| `404 Not Found` | No such resource (also used to hide existence) |
| `409 Conflict` | State conflict, e.g. cancelling an already-served order |
| `422 Unprocessable Content` | Well-formed JSON that fails validation |

The 400 vs 422 line is a team convention; pick one and document it. Details on error bodies are in [API Error Handling](/articles/api-error-handling).

---

## Request and Response Shape

- Return the resource itself, not a wrapper, unless you need metadata
- Use consistent field names and types (`createdAt` as an ISO 8601 / RFC 3339 UTC string)
- Return the created or updated representation so clients skip a round trip

```http
POST /orders
Content-Type: application/json

{ "customerId": 3, "items": [{ "drinkId": 7, "qty": 2 }] }
```

```http
HTTP/1.1 201 Created
Location: /orders/9

{ "id": 9, "status": "pending", "total": 9.0 }
```

Partial responses reduce payloads: `GET /drinks?fields=id,name,price`. Lists should always be paginated, see [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting).

---

## HATEOAS Pragmatics

Full hypermedia (clients discovering everything from links) is rare in practice. A useful middle ground is including links only for what changes with state:

```json
{
  "id": 9,
  "status": "pending",
  "links": { "self": "/orders/9", "cancel": "/orders/9/cancel" }
}
```

When an order is served, the `cancel` link disappears, so the client does not need to duplicate business rules. Describe everything in an [OpenAPI document](/articles/api-openapi-documentation) and plan for change with [versioning](/articles/api-versioning-and-deprecation).
