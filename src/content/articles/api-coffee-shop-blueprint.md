---
title: Designing the Coffee Shop API - A Practical Blueprint
meta_title: Design a Coffee Shop REST API - Step by Step | CS Primer
description: A design-first walkthrough of a Coffee Shop REST API - participants, requirements, resources and endpoints, mock responses, security and evolution - applying the principles from this series.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

A good API design doesn’t start with code. It starts with modeling real-world interactions and making thoughtful design choices that allow different software components to communicate clearly and consistently.

In this article, we’ll walk through designing a **Coffee Shop API** by applying the principles we learned in previous articles. This won’t involve an implementation, just design decisions that shape a future-proof interface.

---

## Step 1: Think in Real-World Terms

Mainly think about → **Participants** *(who will use the app)* and **Activities** *(what will they do with the app)*

**Participants**

- **Customer** - wants to place orders and view the menu
- **Cashier** - helps place orders on behalf of customers

**Activities**

- Customer browses coffee options
- Customer builds/modifies a cart
- Customer places or cancels an order

---

## Step 2: Define Requirements

Let’s identify what the API must do:

### Functional Requirements

- Browse *menu,* look at a specific *item*
- Add/remove/clear items in a *cart*
- Place/cancel an *order*

### Non-Functional Requirements

- Secure endpoints via authentication
- Scalable and simple to maintain

Based on our requirements, we can identify entities of our API →

`menu` , `cart` and `order`

---

## Step 3: Defining Architecture of API

### Architectural Style: REST

We choose **REST over HTTP** for this API because it’s **resource-oriented** (ideal for entities like `menu`, `cart`, and `order`) and on top of that it fits CRUD style well.

### Data Format: JSON

JSON as it's readable and sufficient for our domain.

### Protocol: HTTP/1.1

HTTP/1.1 is enough here, as we don't need multiplexing or streaming. Its persistent connections (keep-alive) already let a client reuse one connection for several calls. In practice, the CDN or gateway in front will negotiate HTTP/2 or 3 with clients anyway, so this is rarely a decision that affects the API design.

### Map Resources to HTTP Verbs and Endpoints

Based on activities, we define the resources and the operations each supports. We also chose a versioning technique (version in the URL path) and endpoints based on that. Collections are plural nouns (`orders`), and the cart is a single per-user resource.

| **Resource** | **Action** | **HTTP Method** | **Endpoint** |
| --- | --- | --- | --- |
| **menu** | View menu | *GET* | **/v1/menu** |
|  | Get an item's details | *GET* | **/v1/menu/items/{itemId}** |
| **cart** | View cart | *GET* | **/v1/cart** |
|  | Add item to cart | *POST* | **/v1/cart/items** |
|  | Remove item from cart | *DELETE* | **/v1/cart/items/{itemId}** |
|  | Clear cart | *DELETE* | **/v1/cart** |
| **order** | Place order | *POST* | **/v1/orders** |
|  | View order | *GET* | **/v1/orders/{orderId}** |
|  | Cancel order | *POST* | **/v1/orders/{orderId}/cancel** |

A few choices worth noticing -

- Cancelling is a *state change*, not a deletion: we want to keep the order for history and reporting. So we use an action sub-resource (`POST .../cancel`) instead of `DELETE`. (`PATCH` with `{"status": "cancelled"}` is another valid option.)
- `POST /v1/orders` should return `201 Created` with a `Location: /v1/orders/{orderId}` header. If the customer double-taps "Place order" or the request is retried after a timeout, they must not get two coffees. See [Idempotency and Retries](/articles/api-idempotency-and-retries).
- Resource naming and URL conventions in more depth: [REST Resource Design](/articles/api-rest-resource-design).

---

## Step 4: Mock & Prototype Before Coding

Before implementing in code, create static mock responses (JSON) for each endpoint. Validate naming, structure, and flow *(tools like Swagger/OpenAPI, Postman mock server)* might help. See [API Documentation with OpenAPI](/articles/api-openapi-documentation).

In our case, we just take example requests:

- Looking at cappuccino details →

```json
// GET /v1/menu/items/123
{
  "id": "123",
  "name": "Cappuccino",
  "price": 140,
  "currency": "INR"
}
```

- Adding cappuccino to cart →

```json
// POST /v1/cart/items
{
  "itemId": "123",
  "quantity": 1
}
```

*Similarly we can mock all the API endpoints to find holes in our design.*

---

## Step 5: Security

For a small coffee shop, simple *authentication* with JWT access tokens is enough. *Authorization* then decides what each role can do -

- Customer: GET menu, manage *their own* cart, place orders, and view or cancel *their own* orders while they are still waiting to be prepared.
- Cashier: place orders for customers and cancel any order, including after preparation has started (a special case).

The important check is that a customer can only access their *own* cart and orders, not just that they are logged in. Authentication, token handling and the common API attacks are covered in [API Authentication and Authorization](/articles/api-authentication-authorization) and [API Security and the OWASP API Top 10](/articles/api-security-owasp).

---

## Step 6: API Evolution

Design should accommodate change. We can add filters (`GET /v1/orders?status=cancelled&date=today`) or new endpoints (e.g., `/v1/customer/preferences`), and new optional fields to responses, without breaking existing clients. Breaking changes (renaming or removing fields, changing behavior) go into a new version (`/v2/...`) while `/v1` keeps working through a deprecation period. See [API Versioning and Deprecation](/articles/api-versioning-and-deprecation) and [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting).

---

## Final Summary

Using this simple example we saw a whole timeline of how decisions are made while building an API. We went from identifying entities, choosing architecture and mapping endpoints, to prototyping, security and evolution. This **design-first approach** helps make our API scalable, secure, and easy to use before writing a single line of code.
