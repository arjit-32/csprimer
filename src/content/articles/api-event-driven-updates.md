---
title: Event-Driven Protocols for Asynchronous Updates
meta_title: Event-Driven APIs - Webhooks, SSE, WebSub | CS Primer
description: How servers deliver events without polling - webhooks (with signatures, retries and dedupe), Server-Sent Events, WebSub and WebSockets - and how to choose between them.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Event-driven architecture communicates through events such as “payment succeeded”, “order shipped”, or “user created”. When an event occurs, producers publish or send an event, and interested consumers receive it asynchronously through a delivery mechanism such as a webhook, WebSocket, Server-Sent Events (SSE), a message broker, or a push-notification service. The key idea is that consumers do not repeatedly poll for changes; instead, updates are delivered when events occur.

In this article let's discuss the main event-driven techniques for APIs.

![Publish-subscribe diagram with publishers and subscribers](https://upload.wikimedia.org/wikipedia/commons/e/ee/DDS_pub_sub.svg)
*Publishers emit events and subscribers receive them. Image: Mathieu.clabaut, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:DDS_pub_sub.svg).*

## Webhooks

An event-driven architectural pattern *(not a protocol)* built on standard HTTP. A source system sends an outbound HTTP POST request to a pre-configured destination URL when an event occurs. *Usecases -  Payment processing notification, order status updates.*


### How it works ?
- Create a receiver endpoint: expose an HTTPS URL that accepts incoming POST requests (for example, /webhooks/orders).
- Register that URL with the source system: paste the endpoint into the provider’s webhook configuration page (for example, Stripe, GitHub, or your internal event source).
- Receive events: when the event occurs, the source system sends an HTTP POST request containing a JSON payload to the registered URL.

This is primarily server-to-server communication. The HTTP request is short-lived: the sender connects, delivers the payload, receives a response (typically 2xx), and closes the connection.

**Important Note:**
A webhook does not push directly into a user’s browser or phone. It pushes into a server endpoint you control (or a provider-controlled endpoint). If a user interface updates instantly afterward, that usually happens through a separate real-time delivery mechanism such as WebSockets, SSE, or a mobile push-notification service.

### Making webhooks reliable

The sender is a different system, on a different network, so plan for the failures -

- **Verify the sender** - Anyone can POST to your URL. Providers sign each payload (usually an HMAC of the raw body with a shared secret, sent in a header, e.g. Stripe-Signature, X-Hub-Signature-256). Recompute it over the *raw* body and compare in constant time. Also check a timestamp to reject replays.
- **Respond fast** - Return `2xx` as soon as the event is stored (e.g., put it on a queue) and process it afterwards. Senders time out after a few seconds and treat a slow or non-2xx response as a failure.
- **Expect retries and duplicates** - Providers retry failed deliveries (usually with backoff for hours or days), so delivery is *at-least-once*. Dedupe using the event id so a retry doesn't charge or ship twice. See [Idempotency and Retries](/articles/api-idempotency-and-retries).
- **Don't rely on order** - Events can arrive out of order. Use timestamps/version numbers, or re-fetch the resource from the provider's API when it matters.

### How the UI updates after a webhook

```text
[Step 1: Webhook]    Provider (e.g. Stripe) ───(HTTP POST)───► Your backend server
                                                                      │
[Step 2: WebSocket]  Your user's browser/phone ◄───(open connection)──┘
```

Step 1: The webhook notifies your backend that an event occurred.

Step 2: The backend then forwards the update to connected clients through a persistent channel (WebSocket or SSE) or through a mobile push-notification service.

This separation is important: webhooks are usually server-to-server; real-time UI delivery is usually a different mechanism.

---

## Server-Sent Events (SSE)

A web standard that allows a server to continuously push text-based updates to a client over a single long-lived HTTP connection. Unlike traditional request-response communication, the client establishes the connection once and the server can keep sending new events whenever data changes. SSE also provides built-in automatic reconnection if the connection drops. One limitation is that it supports only text-based data (typically UTF-8) and does not natively support binary data. *Use cases - Live stock prices, sports score updates, news feeds, monitoring dashboards.*

### How it works ?

- The client opens a connection: A browser or application sends a normal HTTP request to a special SSE endpoint. *(e.g., Your stock trading app connects to `/stock-prices/stream`.)*

- The server keeps the connection open: Instead of sending a response and closing the connection, the server keeps the HTTP connection alive. *(e.g., The stock server keeps the connection active throughout the trading session.)*

- The server pushes updates: Whenever new data is available, the server streams it through the existing connection. *(e.g., Every time a stock price changes, the server immediately sends the updated price to the app.)*

- Automatic reconnection: If the network drops or the connection is interrupted, the client automatically attempts to reconnect. *(e.g., If your laptop briefly loses Wi-Fi, the stock app reconnects automatically when the network returns.)*

SSE provides **one-way communication** from the server to the client. If the client needs to send data back, it must use a separate HTTP request.

On the wire it is just a long HTTP response with `Content-Type: text/event-stream`, where each event is a few `field: value` lines ended by a blank line -

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache

id: 41
event: price
data: {"symbol":"INFY","price":1520.5}

id: 42
event: price
data: {"symbol":"INFY","price":1521.0}
```

The browser's `EventSource` API parses this, reconnects automatically and sends the last `id` it saw in a `Last-Event-ID` header so the server can resume where it left off.

Things to know: `EventSource` only does GET and can't set custom headers (use cookies, or a fetch-based client for bearer tokens); on HTTP/1.1 browsers allow only ~6 connections per host, which HTTP/2 removes; and proxies that buffer responses can delay events.


---

## WebSub (PubSub)

An open publish-subscribe protocol (a W3C Recommendation, formerly PubSubHubbub) built on HTTP that enables content distribution between publishers and subscribers through an intermediary called a Hub. Instead of repeatedly polling for updates, subscribers receive notifications whenever new content is published. It works like a webhook with a broker: the Hub POSTs the new content to a callback URL the subscriber registered, after verifying that the subscriber really wants it. WebSub is useful when a single publisher must distribute updates efficiently to many subscribers.


*Use cases - Blog update notifications, RSS feed subscriptions, news distribution, podcast publishing platforms.*


### Core Components

- **Publisher:** The content producer that creates or updates information for a specific topic. It notifies one or more Hubs whenever new content becomes available.

- **Hub:** The intermediary responsible for managing subscriptions and distributing updates from publishers to subscribers.

- **Subscriber:** The consumer interested in a particular topic. It registers with a Hub and receives notifications whenever the topic is updated.


### How it works ?

- The publisher registers a topic: A content source exposes a topic URL and advertises one or more Hubs. *(e.g., A technology blog exposes a feed for new articles.)*

- The subscriber subscribes: A consumer registers interest in the topic through the Hub. *(e.g., A news aggregation service subscribes to the blog's feed.)*

- The publisher publishes an update: When new content is created, the publisher notifies the Hub. *(e.g., A new article is posted on the blog.)*

- The Hub distributes notifications: The Hub sends update notifications to all subscribers interested in that topic. *(e.g., Every subscribed news reader immediately receives a notification about the new article.)*

This creates a loosely coupled architecture where publishers and subscribers do not need direct knowledge of each other.

> **Note:** While WebSub standardizes publish-subscribe communication over HTTP, it is relatively uncommon in modern backend systems. Today, internal publish-subscribe architectures are more often implemented using technologies such as Apache Kafka, RabbitMQ, and cloud messaging services. WebSub remains most relevant for content syndication, feed distribution, and open-web publishing ecosystems.

---

## WebSockets

A persistent, full-duplex connection between client and server, started with an HTTP upgrade request. Both sides can send messages at any time, which makes it the right tool for chat, multiplayer games, collaborative editing and live trading dashboards.

We cover the handshake, comparison with HTTP and production concerns (heartbeats, reconnects, auth, scaling) in [WebSockets - For Real-Time APIs](/articles/api-websockets-realtime).

---

## Which One Should I Use?

| Need | Use | Direction | Notes |
| --- | --- | --- | --- |
| Tell another system (server) that something happened | Webhook | Server → server | Needs a public URL, signatures, retries, dedupe |
| Live updates to a browser, server → client only | SSE | Server → client | Plain HTTP, auto-reconnect, text only |
| Two-way low-latency messaging | WebSocket | Both | Stateful connections, harder to scale |
| Rare updates, simplest thing that works | Polling / long polling | Client → server | Works everywhere, wasteful at scale |
| One publisher, many independent subscribers across organizations | WebSub | Hub → subscribers | Mostly feeds and content syndication |
| Many internal services reacting to events | Message broker (Kafka, RabbitMQ, cloud pub/sub) | Broker → consumers | Durable, replayable, not an HTTP API for clients |
