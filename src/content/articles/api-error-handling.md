---
title: API Error Handling
meta_title: API Error Handling- CS Guide | CS Primer
description: Learn to design consistent API errors with RFC 9457 problem details, correct status codes and retry guidance for clients.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

Clients spend most of their code on the unhappy path. A consistent error shape lets them handle failures generically, and the status code tells them whether to fix the request, wait, or retry.

![HTTP 404 error page](https://upload.wikimedia.org/wikipedia/commons/5/59/HTTP_404.png)
*A 404 is one of the most familiar HTTP error responses. Image: Karsten Hoffmeyer, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:HTTP_404.png).*

---

## 4xx vs 5xx

- **4xx** - the client did something wrong; repeating the identical request will fail again (except 408, 409, 425 and 429, which may succeed later)
- **5xx** - the server failed; the same request may succeed later

| Code | Meaning | Typical cause |
| --- | --- | --- |
| `400` | Bad Request | Malformed JSON |
| `401` | Unauthorized | No or invalid credentials |
| `403` | Forbidden | Not allowed |
| `404` | Not Found | Unknown resource |
| `409` | Conflict | State conflict |
| `422` | Unprocessable Content | Validation failed |
| `429` | Too Many Requests (RFC 6585) | Rate limit hit |
| `500` | Internal Server Error | Unhandled bug |
| `502`, `504` | Bad Gateway, Gateway Timeout | Upstream failure |
| `503` | Service Unavailable | Overload, maintenance |

Never return `200` with `{"success": false}`; it breaks caches, monitoring and client libraries.

---

## Problem Details (RFC 9457)

RFC 9457 defines `application/problem+json` and obsoletes RFC 7807. It is a standard, so use it rather than inventing a shape.

| Member | Purpose |
| --- | --- |
| `type` | URI identifying the problem type (defaults to `about:blank`) |
| `title` | Short, stable summary of the type |
| `status` | HTTP status code, repeated in the body |
| `detail` | Explanation specific to this occurrence |
| `instance` | URI identifying this occurrence |

You can add extension members. For validation, an `errors` list is a common one:

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.coffee.example/problems/validation-error",
  "title": "Your request is not valid",
  "status": 422,
  "detail": "2 fields failed validation.",
  "instance": "/orders",
  "requestId": "req_8f3a1c",
  "errors": [
    { "pointer": "/items/0/qty", "message": "must be at least 1" },
    { "pointer": "/customerId", "message": "customer does not exist" }
  ]
}
```

- Clients branch on `type` (stable), not on `title` or `detail` (human text that may change)
- JSON Pointers (RFC 6901) like `/items/0/qty` pinpoint the failing field
- Report all validation problems at once, not one per request

---

## Do Not Leak Internals

```json
{ "type": "about:blank", "title": "Internal Server Error", "status": 500, "requestId": "req_8f3a1c" }
```

- No stack traces, SQL, file paths or library versions in responses
- Log the full detail server-side, keyed by the request ID
- Return the same shape for "wrong password" and "unknown user" to avoid account enumeration

Related hardening is in [API Security and the OWASP API Top 10](/articles/api-security-owasp).

---

## Correlation IDs

Generate an ID per request (or accept a trusted one from the gateway), put it in every log line, and return it in a response header and in the error body.

```http
X-Request-Id: req_8f3a1c
```

`X-Request-Id` is a common convention, not a standard. When a customer reports a failure, support finds the whole trace from one string.

---

## Rate Limiting

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/problem+json

{ "type": "https://api.coffee.example/problems/rate-limited", "title": "Too many requests", "status": 429 }
```

`Retry-After` (RFC 9110) is either seconds or an HTTP date. The same header may accompany `503`. Clients must honor it. The `RateLimit-*` headers for advertising quotas are still an IETF draft, not a standard.

---

## How Clients Should React

| Response | Client action |
| --- | --- |
| `400`, `422` | Fix the request; do not retry |
| `401` | Refresh the token once, then re-authenticate |
| `403`, `404` | Do not retry |
| `409` | Re-fetch state, then decide |
| `429` | Wait for `Retry-After`, then retry |
| `502`, `503`, `504` | Retry with backoff, only if safe or idempotent |
| `500` | Retry cautiously, limited attempts |
| Network error, timeout | Retry only if idempotent |

The mechanics are in [Idempotency, Retries and Timeouts](/articles/api-idempotency-and-retries). For auth failures see [Authentication and Authorization](/articles/api-authentication-authorization), and publish your error types in your [OpenAPI document](/articles/api-openapi-documentation).
