---
title: API Optimization & Performance Patterns
meta_title: API Performance Patterns - Fetching, Caching, Rate Limiting | CS Primer
description: Practical ways to make an API faster and sturdier - client-specific responses, polling vs push, payload reduction, resource hints, gateways, debouncing, rate limiting, caching layers and monitoring.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Cool, you have a functional API but are you sure it will be able to handle the load and be optimized for the kind of device it is called from? Let's walk through some practical strategies to improve your API performance.

![Diagram of a load balancer distributing requests across servers](https://upload.wikimedia.org/wikipedia/commons/1/1f/Load_Balancing_Cluster_%28NAT%29.svg)
*Load balancing spreads requests across servers. Image: HFWMan, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Load_Balancing_Cluster_(NAT).svg).*

## Adapting API to Client Needs

APIs can be tailored according to end devices*(phones, laptops etc)* to improve performance.

- **Intermediate Adaption Layer (Backend for Frontend, BFF):** A layer in front of the core services that detects the client type *(say from headers)* and tailors the responses for it, e.g., a leaner payload for mobile. *Ex - Netflix*
- **Expandable Fields:** Design API such that client can request expanded version of objects by adding a parameter. *Ex - GET /users?expand=profile,preferences*
- **Field Selection:** Let the client list the fields it needs. *Ex - GET /users?fields=id,name*
- **GraphQL:** A query language for the API to only request the resources we need. See [GraphQL](/articles/api-graphql-modern-apps).

---

## Reducing Payload Size

- **Compression** - Send `Accept-Encoding: gzip, br` and let the server compress JSON responses. Text compresses very well (often 70-90% smaller).
- **Pagination** - Never return an unbounded list. See [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting).
- **Batching** - Allow one request to fetch or modify several items instead of many round trips (each round trip costs a full RTT, see [Network Performance](/articles/api-network-performance-guide)).
- **Connection reuse** - Keep-alive and HTTP/2 avoid repeating the TCP and TLS handshakes.
---

## Efficient Data Fetching Patterns

- Short Polling: Client requests data at regular intervals. Simple, but most requests return nothing new.
- Long Polling: Client stays connected to server until it gets the update or the waiting time is reached, then asks again *(unlike short polling)*. Also called hanging get.
- Server-Sent Events / WebSockets: The server pushes updates over an open connection (SSE one-way, WebSockets two-way). See [Event-Driven Protocols](/articles/api-event-driven-updates) and [WebSockets](/articles/api-websockets-realtime).

---

## Frontend Rendering Methods

- Server-Side Rendering (SSR): Generate a complete HTML doc on the server and send it to client as response. The page is visible quickly, and becomes interactive once the JS file is downloaded and "hydrates" it. The client makes fewer API calls on load, as the data comes bundled with the initial HTML (the server still makes its own calls to the API behind the scenes).

- Client-Side Rendering (CSR): Browser generates the complete web page, instead of on the server. Multiple API calls are made after page load and also has higher client-side processing.

---

## Resource Hints

Resource hints are instructions that help browser in managing resources *(webpages, images, and even APIs).* 

- **Preloading-** Fetch a resource right away at high priority, because it is crucial to the current page. For `fetch()` data, `as="fetch"` and `crossorigin` are required, otherwise the browser may fetch it twice or ignore the hint.

```html
<link rel="preload" href="/api/critical-data" as="fetch" crossorigin>
```

- **Prefetching-** Allows browser to fetch resources that might be needed later and store them in the browser's cache. Has a lower download priority than preload.

```html
<link rel="prefetch" href="/api/secondary-data">
```

- **Preconnect-** Helps browser establish a connection to a domain in advance *(DNS lookup, TCP connection and TLS negotiation done early)*. Add `crossorigin` when the connection is for CORS requests such as API calls.

```html
<link rel="preconnect" href="https://api.some-service.com" crossorigin>
```

---

## API Gateway

In cases of microservices architecture, clients shouldn’t talk to every service directly. That’s where we use an API Gateway as a central entry point. Its primary job is to -

- Handle routing, authentication, rate limiting, TLS termination, caching, and more in one place.
- Improve performance and reduce client complexity, e.g., by combining several backend calls into one response.

Trade-off: it is an extra network hop and a critical component, so it must be highly available and kept free of business logic.

---

## Debouncing

It is an optimization technique on the *client* side, where we limit how often an event triggers an API call. Imagine you're typing in a search box, so instead of making an API call for every keystroke, debouncing waits until you've paused typing (say 300 ms) before making the request. Throttling is the sibling technique: allow at most one call per interval, no matter how many events come.

```js
function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);              // reset the timer on every keystroke
    t = setTimeout(() => fn(...args), ms);
  };
}
const search = debounce(q => fetch(`/api/search?q=${encodeURIComponent(q)}`), 300);
// typing "c","co","cof","coff" quickly -> only one request, for "coff"
```

Also cancel the previous in-flight request (`AbortController`) so a slow old response doesn't overwrite a newer one.

---

## Rate Limiting

It is a mechanism that controls how many requests a client may make in a time period, to protect system resources and ensure fair use. Requests over the limit are rejected (HTTP `429 Too Many Requests`, ideally with a `Retry-After` header) or delayed (throttled).

- Counters must be fast and shared across servers, so they are usually kept in an in-memory store like Redis, so the limiter doesn't add much latency.
- Common Algorithms - *Fixed window counter, Sliding window (log or counter), Token bucket, Leaky bucket*. Token bucket allows short bursts (a bucket of N tokens refilled at a steady rate), fixed window is simplest but allows a double burst at the window boundary.
- Limit per API key or user (not just per IP, since many users can share an IP).

---

## Caching at different layers

A cache acts as a temporary store for frequently accessed API responses. When it fills up, an eviction policy such as LRU (Least Recently Used) or LFU (Least Frequently Used) decides what to remove, and a TTL (time to live) decides when an entry expires. The biggest question is *invalidation*: how stale can the data be?

### Caching Layers

- Browser’s has a built in cache.
- CDN Cache → Geographically distributed caching servers that store content closer to users for faster delivery.
- Server side →
    - API Gateway Cache- Stores frequent API responses to avoid redundant processing
    - Web Server Cache- Maintains commonly requested static web pages
    - Database Cache- Stores results of complex, time-consuming queries
    - Distributed Cache- Solutions like **Redis** and **Memcached** for scalable caching across servers

### HTTP Cache Headers

When the server sends an HTTP response, it also sends cache headers. The `Cache-Control` header defines caching policies like -

- Whether and how it may be cached: `no-store` (don't store at all), `no-cache` (may be stored, but must be revalidated with the server before reuse, e.g., with an `ETag`)
- Scope: `private` (browser only), `public` (shared caches/CDNs too)
- Expiration: `max-age` (browser and all caches), `s-maxage` (shared caches only)

Only safe methods like GET are normally cached. How validators (`ETag`, `Last-Modified`), `Vary` and CDN behavior work is covered in [HTTP Caching](/articles/api-http-caching).

---

## API Monitoring

Monitoring helps track API performance and identify issues before they affect users.

Types of Monitoring -

| Type | Description |
| --- | --- |
| Synthetic | Automated scripts that simulate user behavior from different locations |
| Real User | Tracking actual user interactions in production |

Key Metrics -

1. Performance Metrics - Requests per minute (RPM), Latency (response time) as percentiles (p50, p95, p99), because averages hide slow requests
2. Reliability Metrics - Availability (uptime), Failure rate (e.g., share of `5xx` responses)

Regular monitoring helps maintain API health and user satisfaction. There are many tools one can use for monitoring, like *Prometheus, Grafana, Datadog etc*. These metrics are the SLIs behind the SLOs we discussed in [Introduction to APIs](/articles/api-introduction).
