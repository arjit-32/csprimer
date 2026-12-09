---
title: REST - Representational State Transfer
meta_title: REST Explained - Constraints and HTTP Usage | CS Primer
description: What REST really is (an architectural style with six constraints), how requests and responses map to HTTP, and why most "REST APIs" are only partly RESTful.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

REST isn't a protocol or standard, it is an **architectural style** defined by constraints (from Roy Fielding's 2000 dissertation). It focuses on *resources*, their *state*, and how that state is transferred over a network *(typically via HTTP, as HTTP fits its constraints)*

**REST Concept →**

- Resource: Anything that can be named (documents, services, collections)
- Representation: The data format sent (e.g., JSON, XML) - a snapshot of the resource's state

---

## REST Architectural Constraints

1. **Client-server architecture** - Client manages user interface while server manages data storage and logic.
2. **Statelessness** - Each request carries all the information needed to process it. The server doesn't keep session state between requests, so any server instance can handle any request (which makes horizontal scaling easy).
3. **Cacheability** - Responses must label themselves cacheable or not, so clients and intermediaries can reuse them. See [HTTP Caching](/articles/api-http-caching).
4. **Layered System** - Client cannot know whether it's directly connected to the server or to intermediaries *(e.g., load balancers, caching servers, API gateways, security layers)*
5. **Code on demand** *(Optional)* - Server can send executable code to Client *(e.g., JavaScript)*.
6. **Uniform Interface** - 
    - Resource identification via URI (e.g., `/users/1`)
    - Resource manipulation through representations (e.g., JSON/XML)
    - Self-descriptive messages (method + headers + body)
    - Hypermedia as the Engine of Application State **(HATEOAS)** - Client interacts with the application entirely through hypermedia (links) provided dynamically by the server.

```json
{
  "id": 42,
  "status": "placed",
  "_links": {
    "self": { "href": "/orders/42" },
    "cancel": { "href": "/orders/42/cancel", "method": "POST" }
  }
}
```

*Note - Most APIs called "REST APIs" in practice are resource-oriented HTTP + JSON APIs and skip HATEOAS, so strictly speaking they are not fully RESTful. That's fine for most products, but know the difference. Designing the resources and URLs well is covered in [REST Resource Design](/articles/api-rest-resource-design).*

---

## REST Requests

Each REST request typically includes:

- HTTP method *(GET, POST, PUT, PATCH, DELETE)*
- URI to identify the resource
- Headers *(e.g., Content-Type, Accept, Authorization)*
- Body *(for methods like POST/PUT/PATCH)*
- Body *(for methods like POST/PUT)*

### Example

```http
POST https://api.example.com/users
Content-Type: application/json

{
  "name": "arjit",
  "job": "engineer"
}
```

A typical response -

```http
HTTP/1.1 201 Created
Location: /users/42
Content-Type: application/json

{
  "id": 42,
  "name": "arjit",
  "job": "engineer"
}
```

---

## REST Response

Responses include:

- Status code *(e.g., 200 OK, 404 Not Found)*
- Headers
- Body *(if applicable)*

### HTTP Status Codes

Pick the code that matches what happened, clients (and retry logic) act on it. The full table is in [HTTP - The Backbone of API Communication](/articles/api-http-backbone). The ones you use most in REST -

- `200 OK` for a successful GET/PUT/PATCH, `201 Created` (+ `Location` header) for a successful POST that creates something, `204 No Content` when there's nothing to return (typical for DELETE)
- `202 Accepted` when work was accepted but isn't finished yet
- `400` / `422` for invalid input, `401` when the caller isn't authenticated, `403` when authenticated but not allowed, `404` when the resource doesn't exist, `409` for a conflict
- `429` when rate limited, `500` for an unexpected server error, `502`/`503`/`504` when an upstream or the service itself is unavailable

For the error body format see [API Error Handling](/articles/api-error-handling).

---

## Why APIs Use REST Over HTTPS

REST over HTTP *(or more specifically, HTTPS)* became popular because:

- **Built on familiar infrastructure -** Works with proxies, CDNs, firewalls, and load balancers
- **Browser-compatible -** Native support in JavaScript for calling REST endpoints
- **Firewall-friendly -** Uses standard ports: *80* (HTTP), *443* (HTTPS)
- **Protocol evolution -** HTTP/2 and HTTP/3 improve performance (multiplexing, compression) without changing the REST interface
