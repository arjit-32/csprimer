---
title: HTTP Caching for APIs
meta_title: HTTP Caching for APIs- CS Guide | CS Primer
description: Learn Cache-Control, ETag validators, conditional requests and safe caching of authenticated API responses.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

The fastest request is the one never sent, and the second fastest is a `304` with no body. HTTP caching (RFC 9111) is built into browsers, CDNs and proxies, so a few headers can cut latency and load without extra infrastructure.

![Diagram of a cache between a client and backing store](https://upload.wikimedia.org/wikipedia/commons/3/3d/Cache%2Cbasic.svg)
*A cache serves repeated requests without hitting the origin. Image: Stannered, CC BY-SA 3.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cache,basic.svg).*

---

## What Is Cacheable

- `GET` (and `HEAD`) responses are cacheable by default rules; `POST` responses are rarely cached in practice
- Unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) are not cached, and a successful one invalidates the cached entry for that URL
- Only cache `200`-class responses you intend to; error caching is usually unwanted

| Cache | Shared? | Examples |
| --- | --- | --- |
| Private | one user | Browser cache |
| Shared | many users | CDN, reverse proxy |

---

## Cache-Control Directives

```http
Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=30
```

| Directive | Meaning |
| --- | --- |
| `max-age=N` | Fresh for N seconds (all caches) |
| `s-maxage=N` | Like `max-age`, shared caches only; overrides it there |
| `public` | Shared caches may store it, even if the request had `Authorization` |
| `private` | Only the end user's cache may store it |
| `no-cache` | May store, but must **revalidate** before each reuse |
| `no-store` | Do not store at all (sensitive data) |
| `immutable` | Will not change while fresh; skip revalidation on reload |
| `stale-while-revalidate=N` | May serve stale for N seconds while refreshing in the background (RFC 5861 extension) |

`no-cache` does not mean "do not cache"; `no-store` does.

- `GET /drinks` (menu, changes rarely) - `public, max-age=300`
- `GET /orders/9` (per-user) - `private, no-cache` with an ETag
- `GET /payment-methods` - `no-store`
- Fingerprinted assets like `menu.a1b2c3.png` - `public, max-age=31536000, immutable`

---

## Validators: ETag and 304

When a response goes stale, the cache can ask "has it changed?" instead of re-downloading.

```http
HTTP/1.1 200 OK
ETag: "v42"
Cache-Control: no-cache
```
```http
GET /drinks/7
If-None-Match: "v42"
```
```http
HTTP/1.1 304 Not Modified
ETag: "v42"
```

- `ETag` is an opaque version token: a content hash, a row version, or an updated-at counter
- `Last-Modified` / `If-Modified-Since` is the date-based equivalent; coarser (one-second resolution) so prefer ETag
- A `304` has no body, saving bandwidth, but still costs a round trip

Minimal Node server (built-in modules only), exercised against itself:

```js
const http = require("http");
const crypto = require("crypto");

const drinks = [{ id: 1, name: "Flat White", price: 4.5 }];

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/drinks") {
    const body = JSON.stringify(drinks);
    const etag = '"' + crypto.createHash("sha256").update(body).digest("base64url").slice(0, 16) + '"';
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", "public, max-age=60");
    if (req.headers["if-none-match"] === etag) {
      res.statusCode = 304;
      return res.end();
    }
    res.setHeader("Content-Type", "application/json");
    return res.end(body);
  }
  res.statusCode = 404;
  res.end();
});

server.listen(0, async () => {
  const url = `http://127.0.0.1:${server.address().port}/drinks`;
  const first = await fetch(url);
  const etag = first.headers.get("etag");
  console.log(first.status, etag);                      // 200 "..."
  const second = await fetch(url, { headers: { "If-None-Match": etag } });
  console.log(second.status);                           // 304
  server.close();
});
```

The strict string comparison is a simplification: real servers should handle `*`, comma-separated lists and weak validators (`W/"v42"`) per RFC 9110.

---

## Vary

`Vary` lists request headers that change the response, so caches key on them.

```http
Vary: Accept-Encoding, Accept-Language
```

- Forgetting `Vary: Accept-Language` can serve French menus to English users
- Avoid `Vary: Cookie` or `Vary: Authorization` on shared caches; it fragments the cache to near zero hits

---

## Caching Authenticated Responses Safely

- Per-user data - `Cache-Control: private`, so CDNs never store it
- Very sensitive data - `no-store`
- Shared cache plus `Authorization` header - by default (RFC 9111) shared caches will not reuse such responses unless `public`, `s-maxage` or `must-revalidate` allows it; use that only for data identical for every user
- Never put user-specific data under a URL cached as `public`; a mistake here leaks one customer's order to another
- Do not put tokens in the URL, since URLs end up in cache keys and logs

See [Authentication and Authorization](/articles/api-authentication-authorization) for the auth side.

---

## Optimistic Concurrency with If-Match

The same ETag protects against lost updates when two clients edit one resource.

```http
GET /drinks/7
ETag: "v42"
```
```http
PUT /drinks/7
If-Match: "v42"
Content-Type: application/json

{ "name": "Flat White", "price": 4.8 }
```

- ETag still matches - update applies, return `200` with the new `ETag`
- Changed in the meantime - `412 Precondition Failed`; the client re-fetches and merges
- Requiring the header and finding it absent - `428 Precondition Required` (RFC 6585)

---

## Checklist

- Always send an explicit `Cache-Control`; do not rely on heuristics
- Add `ETag` to cacheable `GET` responses
- Pick `private` vs `public` deliberately
- Test through your CDN, not just locally

Related: [API Optimization & Performance Patterns](/articles/api-performance-patterns), [Designing REST Resources and Endpoints](/articles/api-rest-resource-design).
