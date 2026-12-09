---
title: GraphQL - Flexible APIs for Modern Apps
meta_title: GraphQL Explained - Queries, Mutations, Trade-offs | CS Primer
description: What GraphQL is, how schemas, resolvers, queries, mutations and subscriptions work, and the trade-offs against REST (error handling, caching, N+1 queries, query cost).
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Imagine building a food app *(Zomato)* where you need to display restaurants, their top-rated dishes, and customer ratings - all at once. In a REST API, you’d make multiple requests - 

- `GET /restaurants` - Get all restaurants
- `GET /restaurants/:id/` - Get restaurant info
- `GET /restaurants/:id/dishes` - Get all dishes in that restaurant
- `GET /restaurants/:id/ratings` - Get all reviews of that restaurant

As you can already see, it gets the job done in a clumsy way *(multiple endpoints, **overfetching** - gives more data than needed, **underfetching** - multiple round trips to get all data)*. GraphQL was designed to solve this. *(REST can reduce this too, with `?fields=` or `?expand=` parameters, see [API Optimization & Performance Patterns](/articles/api-performance-patterns), but GraphQL makes it the default.)*

![GraphQL logo](https://upload.wikimedia.org/wikipedia/commons/1/17/GraphQL_Logo.svg)
*The GraphQL logo. Image: Facebook, BSD, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:GraphQL_Logo.svg).*

---

## What is GraphQL ?

GraphQL is an **API query language**  and a **runtime for executing those queries**, developed by Facebook (open-sourced in 2015, now governed by the GraphQL Foundation). It allows the client to ask for *exactly* the data needed *(nothing more, nothing less)*

It is transport independent, but in practice it is almost always served over HTTP.

---

## GraphQL in Action

Let's say, as in the above example, we just need the restaurant's name with cuisine type, top 3 dishes and average customer rating. With REST this would be several separate requests, but in GraphQL you can ask all at once - 

```graphql
query {
  restaurant(id: 42) {
    name
    cuisine
    topDishes(limit: 3) {
      name
      price
    }
    rating {
      average
      totalReviews
    }
  }
}
```

The server may respond with something like - 

```json
{
  "data": {
    "restaurant": {
      "name": "Socials",
      "cuisine": "Multi-Cuisine",
      "topDishes": [
        { "name": "Chilli Garlic Momos", "price": 315 },
        { "name": "Oreo Shake", "price": 200 },
        { "name": "Loaded Nachos", "price": 280 }
      ],
      "rating": {
        "average": 4.6,
        "totalReviews": 1280
      }
    }
  }
}
```

---

## How GraphQL Works ?

- GraphQL server exposes a *single endpoint (typically `/graphql`)*, usually a POST with the query in the JSON body
- GraphQL server defines a **schema** (types of data and their relationships). Clients can inspect it through *introspection*.
- GraphQL server provides **resolvers** (functions that map each field in the schema to actual data - from database, cache, another api etc).

### Three types of Operations

GraphQL supports three operations →

- **Query** - for reading data, like our restaurant info above.
- **Mutation** - for modifying data.
- **Subscription** - for receiving updates pushed by the server (usually over WebSocket), like new reviews as they arrive.

Here’s how you might submit a new review using a mutation, passing values as *variables* instead of building the query string by hand (safer, and the query text stays constant) -

```graphql
mutation AddReview($restaurantId: ID!, $rating: Int!, $comment: String) {
  addReview(restaurantId: $restaurantId, rating: $rating, comment: $comment) {
    success
    reviewId
  }
}
```

with variables `{ "restaurantId": 42, "rating": 5, "comment": "Amazing food!" }`.

---

## Trade-offs vs REST

| Topic | GraphQL | REST |
| --- | --- | --- |
| Errors | Usually HTTP `200` even when something failed. Check the `errors` array next to `data` (partial results are possible) | HTTP status codes tell the outcome |
| Caching | Hard to use HTTP/CDN caching because requests are mostly POSTs to one URL, so you need client-side caches or persisted queries | Native HTTP caching per URL |
| Performance risk | Naive resolvers cause the **N+1 problem** (1 query for restaurants + N for each one's dishes), fixed with batching (e.g., DataLoader). Clients can also send expensive deeply nested queries, so limit depth/complexity | Cost is fixed per endpoint |
| Authorization | Must be enforced per field/resolver, not just per endpoint | Per endpoint/resource |
| Versioning | Evolve the schema by adding fields and deprecating old ones (`@deprecated`) | Versioned URLs or headers |
| File uploads, rate limiting | Not built in, need extra conventions (rate limiting by query cost, not request count) | Straightforward |

---

## Conclusion

GraphQL makes sense where clients need different slices of related data, such as a Zomato-like app with many screens, or many client types sharing one backend. The client asks for what it needs from one endpoint instead of the server deciding the response shape. For simple, resource-oriented CRUD or heavy caching needs, plain REST is often the easier choice.
