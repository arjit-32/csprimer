---
title: Idempotency, Retries and Timeouts
meta_title: API Idempotency & Retries- CS Guide | CS Primer
description: Learn how to make API calls safe to retry using idempotency keys, exponential backoff with jitter, timeouts and circuit breakers.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

Networks drop packets, load balancers restart, and servers crash after doing the work but before replying. A client that gets a timeout cannot know whether the order was placed. So clients retry, and APIs must be ready for it.

---

## The Double-Charge Problem

```http
POST /orders
{ "customerId": 3, "items": [{ "drinkId": 7, "qty": 2 }] }
```

1. The server creates the order and charges the card
2. The response is lost in transit
3. The client times out and retries
4. The customer is charged twice

Message queues and webhooks have the same issue: most deliver **at-least-once**, so duplicates are normal. Design for them.

---

## Idempotent Methods

RFC 9110 defines `GET`, `HEAD`, `OPTIONS`, `PUT` and `DELETE` as idempotent, so they are safe to retry automatically. `POST` and `PATCH` are not by definition.

- `PUT /orders/9` twice - same final state
- `DELETE /orders/9` twice - same state; the second call may return `404`, which is acceptable because idempotency is about server state, not the response
- `POST /orders` twice - two orders

---

## The Idempotency-Key Pattern

For non-idempotent operations, the client sends a unique key:

```http
POST /orders
Idempotency-Key: 6f1d2c9e-0b7a-4c58-9d3e-5a1b7c8e2f40
```

The `Idempotency-Key` header is a widely used convention (popularized by payment APIs) and is the subject of an IETF HTTP API working group draft. It is **not yet a published standard**, so check how your provider implements it.

Server logic:

1. Look up the key (scoped per client or account)
2. Not seen - process the request, then store the key, a hash of the request, and the response (status and body)
3. Seen with the same request - return the stored response without re-running
4. Seen with a different payload - reject, typically `422` (the draft suggests `422`; `409` is used when the original is still in flight)
5. Expire keys after a window (commonly 24 hours)

Notes:

- The key check and the side effect must be atomic, for example a unique constraint on `(account_id, key)` inserted in the same transaction
- Keys should be random (UUID v4), generated once per *logical* operation and reused across its retries
- Store failures too, except transient `5xx`, so retries get a consistent answer

---

## Exponential Backoff with Jitter

Retrying immediately makes an outage worse. Wait longer after each failure and add randomness so thousands of clients do not retry in lockstep.

```js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// "Full jitter": random wait between 0 and min(cap, base * 2^attempt)
function backoffDelay(attempt, base = 100, cap = 5000) {
  return Math.random() * Math.min(cap, base * 2 ** attempt);
}

async function fetchWithRetry(url, options = {}, { retries = 4, timeoutMs = 2000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
      const retryable = [429, 502, 503, 504].includes(res.status);
      if (!retryable || attempt === retries) return res;
      const ra = Number(res.headers.get("retry-after")); // seconds form only
      await sleep(ra > 0 ? ra * 1000 : backoffDelay(attempt));
    } catch (err) {
      if (attempt === retries) throw err; // network error or timeout
      await sleep(backoffDelay(attempt));
    }
  }
}
```

Only call this for idempotent requests, or `POST` with an `Idempotency-Key`. `Retry-After` can also be an HTTP date; this sketch handles seconds only.

---

## Retry Budgets

Retries multiply load: 3 retries across 3 layers can turn 1 request into 27.

- Retry at one layer only, usually the outermost client
- Cap attempts (3 to 5) and total elapsed time
- Use a budget, for example retries may add at most 10% extra traffic
- Never retry `4xx` errors other than `408`, `429`

---

## Timeouts and Deadlines

- Always set a timeout; the default in many clients is "forever"
- Set separate connect and read timeouts where possible
- Pass a **deadline** downstream: if the caller gives up at 2 s, do not spend 10 s on its behalf
- Timeout of the whole retry loop should be shorter than the user's patience

---

## Circuit Breakers

When a dependency is clearly down, stop calling it. A circuit breaker counts failures and moves through states:

- **Closed** - normal traffic
- **Open** - fail fast without calling, for a cool-down period
- **Half-open** - allow a few trial requests; success closes the circuit

This protects both your threads and the struggling service. Pair it with sensible fallbacks. See also [API Error Handling](/articles/api-error-handling) for which responses are retryable and [API Optimization & Performance Patterns](/articles/api-performance-patterns).
