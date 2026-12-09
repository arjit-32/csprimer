---
title: Client-Server Communication in APIs
meta_title: Client-Server Communication in APIs | CS Primer
description: Who is the client and who is the server, and how the three main communication patterns (request-response, push, publish-subscribe) map to HTTP, WebSockets, SSE and message brokers.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Client-server communication is the way devices interact with each other over a network.

Now that we understand how the Internet works, let’s zoom in on **how computers talk to each other** in the world of APIs. Whether it’s your app hitting a backend service or two microservices exchanging data - it’s all *client-server communication powered by API protocols*.

![Diagram of communication between two hosts across OSI layers](https://upload.wikimedia.org/wikipedia/commons/4/41/OSI-model-Communication.svg)
*Data moves down and up the network layers between client and server. Image: Runtux, Public domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:OSI-model-Communication.svg).*

---

## What’s Client-Server Communication?

At its core, it's simple:

- The client is whoever initiates the conversation (like a web browser, mobile app, or a script making an API call).
- The server is who responds with the data or functionality (your backend service, database, or cloud function).

These are roles, not machine types: a backend service is a server to your app but a client of the payment provider's API, and a webhook flips the roles for a moment.

They talk over a network (usually the Internet), using protocols like **HTTP, WebSocket or gRPC**. Request-response is the most common pattern, but not the only one, as we see below.

---

## Communication Patterns

### 1. Request-Response

Most common pattern where the client makes a request and waits for the server's response. *Example: REST APIs, database queries.* It is simple and works well with caching, but the server cannot start the conversation.

### 2. Push-Based

The server sends updates to clients without being asked, over a connection the client keeps open. *Example: WebSocket, Server-Sent Events.* See [WebSockets](/articles/api-websockets-realtime) and [Event-Driven Protocols](/articles/api-event-driven-updates).

### 3. Publish-Subscribe

Publishers send messages to a broker or hub, which delivers them to every client subscribed to that topic, so publishers and subscribers don't know about each other. *Example: Kafka topics, RabbitMQ exchanges, cloud pub/sub services, WebSub.* (A plain work queue is different: each message goes to just one consumer.)

