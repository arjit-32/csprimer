---
title: Complete Guide to API Design
meta_title: Complete Guide to API Design Decisions | CS Primer
description: A decision guide for designing an API - integration strategy, choosing REST, GraphQL or gRPC, picking data formats and HTTP versions, plus versioning, security and evolution basics with pointers to deeper articles.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Designing an API is not just about creating endpoints - it’s about making intentional decisions about how an API will allow different software components to interact and exchange data with one another. 

## API Integration Approaches

Depending on your system’s maturity and goals, you can introduce an API in three ways:

- **🔩 Bolt-On Strategy**  - Build an API for existing system. It’s quick, but existing tech debt can leak through.
- **🌱 Greenfield Strategy** - Build a brand new API from the ground up. Can use newer technologies.
- **🎭 Facade Strategy** - Add a new API layer in front of a legacy system, replacing it piece by piece over time without downtime.

---

## Choosing the Architecture

As discussed in earlier articles ([REST](/articles/api-rest-architecture), [GraphQL](/articles/api-graphql-modern-apps), [RPC and gRPC](/articles/api-rpc-grpc)), each architecture style is meant for a different kind of communication.

| Style | Type | Best For | When to Use |
| --- | --- | --- | --- |
| **REST** | Architectural Style | CRUD operations, resource-focused services | Standard web/mobile APIs |
| **GraphQL** | Query Language & API Style | Fine-grained client control, varied data needs | Mobile apps, dashboards, data-heavy UIs |
| **gRPC** | Protocol & Framework | High-performance, service-to-service calls | Microservices, internal APIs, streaming needs |

In most of the cases we are dealing with REST api style, but other protocols and styles include -

- SOAP: XML-based protocol for enterprise systems
- [WebSocket](/articles/api-websockets-realtime): For real-time bidirectional communication
- SSE (Server-Sent Events): For server to client streaming
- Webhooks: For event-driven HTTP callbacks (SSE and webhooks are covered in [Event-Driven Protocols](/articles/api-event-driven-updates))

### Choosing the Right Data Format

Once your architecture is chosen, the data format follows naturally:

- If you're using **REST →** JSON is used mostly because of readability in case of public APIs, though other types (XML, YAML) are allowed as well. Binary data is usually sent via `multipart/form-data`, and file references are returned as URLs in the JSON response.
- **GraphQL →** The results we get are in JSON. Binary data and files work similarly *(multipart forms are a community convention here, and URLs in JSON)*.
- If you're using **gRPC →** Protocol Buffers (Protobuf) is the default and by far the most common choice, and is efficient for service to service communication.

`Note` - For any architecture, large binary data (files, images, videos) is best handled through dedicated upload endpoints, or by letting the client upload straight to object storage with a pre-signed URL, and then referenced via URLs in the response payload.

### Choosing the HTTP Protocol Version

When using REST (or HTTP-based GraphQL):

| HTTP Version | When to Use |
| --- | --- |
| **HTTP/1.1** | Simple request-response, universal support, easy to debug |
| **HTTP/2** | Many parallel requests over one connection (e.g., search, content feeds, gRPC). Server push is deprecated, don't design around it |
| **HTTP/3** | Mobile and lossy or long-distance networks, where QUIC's faster setup and no TCP head-of-line blocking help |

In practice the version is negotiated by the client, server and CDN, so you mostly just make sure your gateway or CDN supports the newer ones.

---

## API Versioning

You will need versioning once your API changes in ways that can break clients. The common strategies are URL path (`/v1/tasks`, the most popular as it is simple and highly visible), a header (`Accept: application/vnd.api.v2+json`, keeps URLs clean but is harder to test and cache) and hostname (`v2.api.example.com`, full isolation but more infrastructure). Adding fields and endpoints is non-breaking and doesn't need a new version.

Choosing a strategy, what counts as a breaking change, and how to deprecate and retire old versions are covered in [API Versioning and Deprecation](/articles/api-versioning-and-deprecation).

---

## Key Things to Remember

### Security

APIs often expose sensitive functionality. At a minimum, you should handle: **Authentication (AuthN)** - Verify *who* the caller is and **Authorization (AuthZ)** which checks *what* the caller is allowed to do.

Common patterns are OAuth 2.0 for delegated access (e.g., “Log in with Google”), tokens such as JWTs for sessions, and API keys, which identify the calling *application* (not a user) and suit public or limited use. Always use HTTPS. Details are in [API Authentication and Authorization](/articles/api-authentication-authorization) and [API Security and the OWASP API Top 10](/articles/api-security-owasp).

### Validation & Prototyping

Before you commit to full development, mock the endpoints, either with a microframework (e.g., hapi.js, FastAPI) or a mock server generated from an OpenAPI description. Return static responses and validate routes, methods, and URL patterns. This approach reduces rework and enables frontend/backend teams to work in parallel. See [API Documentation with OpenAPI](/articles/api-openapi-documentation).

### Evolving Your API Gracefully

A well-designed API should evolve *without breaking clients*.

- Introduce new endpoints, fields or optional parameters without removing or renaming old ones.
- Ask clients to ignore fields they don't recognize, so adding a field is never a breaking change.
- Offer filtering, field selection and pagination so clients can ask for what they need as data grows (see [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting)).

### Where to Go Next

- Model resources and URLs well - [REST Resource Design](/articles/api-rest-resource-design)
- Return useful errors - [API Error Handling](/articles/api-error-handling)
- Make retries safe - [Idempotency and Retries](/articles/api-idempotency-and-retries)

---

## Summary

A well-designed API isn’t just functional  it’s intuitive, scalable, and evolves without friction. By making the right choices early on from architecture and data formats to security and versioning you ensure your API stands the test of time.
