---
title: WebSockets - For Real-Time APIs
meta_title: WebSockets for Real-Time APIs | CS Primer
description: How the WebSocket handshake and full-duplex connection work, how WebSockets compare with HTTP, polling and SSE, and what to plan for in production (heartbeats, auth, reconnects, scaling).
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

HTTP is great for request-response communication, but it struggles with real-time use cases like live chats, multiplayer games or collaborative editors, where the server must send data the moment it's available.
That’s where WebSockets shine.

![Diagram of a WebSocket connection between client and server](https://upload.wikimedia.org/wikipedia/commons/1/10/Websocket_connection.png)
*A WebSocket keeps a persistent two-way connection open. Image: Brivadeneira, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Websocket_connection.png).*

---

## Why use WebSockets instead of HTTP ?

WebSockets start life as an HTTP request, so they can use the same ports (80/443), TLS and most existing proxies and load balancers. The client makes the initial connection using HTTP and then upgrades to the WebSocket protocol (RFC 6455). Some old proxies still block or time out upgraded connections, which is a common production problem.

| **Characteristic** | **HTTP** | **WebSocket** |
| --- | --- | --- |
| Communication Style | Request-response, the client always initiates | Full-duplex (both sides send any time) |
| Connection Type | Stateless requests, over connections that may be reused (keep-alive, HTTP/2) | Persistent, stays open until closed |
| Connection Lifecycle | Connection can be reused, but each exchange is a separate request | Single long-lived connection |
| Message Initiation | Client-only | Both client and server |
| Server Push | Requires workarounds (polling, SSE) | Native support |
| Overhead | Headers sent with each request | One-time handshake, then only a few bytes of framing per message |
| State Management | Requires external mechanisms (cookies, tokens) | State lives on the connection, but you must handle it yourself when scaling |
| Best Used For | Regular web requests, CRUD operations | Real-time updates, streaming data |

---

## How WebSockets Work ?

1. The client sends an **HTTP request** with an `Upgrade` header, plus a random key and a version:
    
    ```http
    GET /chat HTTP/1.1
    Host: example.com
    Upgrade: websocket
    Connection: Upgrade
    Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
    Sec-WebSocket-Version: 13
    ```
    
2. The server accepts and switches protocols. `Sec-WebSocket-Accept` is derived from the client's key, which proves the server really speaks WebSocket:
    
    ```http
    HTTP/1.1 101 Switching Protocols
    Upgrade: websocket
    Connection: Upgrade
    Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
    ```
    
3. The connection is upgraded from HTTP to WebSocket.
4. Both sides can now send and receive messages *asynchronously*, without re-opening the connection. Use `wss://` (WebSocket over TLS) the same way you use `https://`.

---

## HTTP workarounds !

Though if you are using HTTP for near real-time apps, following are the workarounds - 

- Short Polling - Client repeatedly asks for updates. Simple, but wasteful and updates arrive late (up to the polling interval).
- Long Polling - Client holds a request open until there is an update, then immediately asks again. Lower delay, but still one HTTP request per update.
- HTTP Streaming / [Server-Sent Events](/articles/api-event-driven-updates) - Keeps one connection open to stream data from server to client. Works but is one-directional.

---

## Things to Plan for in Production

- **Heartbeats** - Idle connections get dropped by proxies and load balancers. Send ping/pong frames periodically to keep them alive and detect dead peers.
- **Reconnection** - The browser WebSocket API does *not* reconnect automatically (SSE does). Clients need reconnect with backoff, and a way to resume missed messages (e.g., last seen message id).
- **Authentication** - Browsers can't set an `Authorization` header on a WebSocket handshake. Authenticate with a cookie, a short-lived token in the URL or a first message, and validate the `Origin` header to prevent cross-site hijacking.
- **Scaling** - Connections are stateful and pinned to one server. To broadcast across servers you need a pub/sub backplane (Redis, Kafka etc.) and a load balancer that supports long-lived connections.
- **Backpressure** - A slow client can pile up buffered messages on the server, so cap queues or drop/close slow connections.
- **Do you need it?** - If data only flows from server to client, SSE is simpler. If updates are rare, polling or webhooks may be enough.

---

## Conclusion

Despite using TCP like HTTP, WebSockets are more efficient for frequent two-way messages because they avoid re-sending HTTP headers with every message and avoid a new request per message. The trade-off is that you give up HTTP's simple stateless model, caching and tooling, so use them only when you really need low-latency, two-way communication.
