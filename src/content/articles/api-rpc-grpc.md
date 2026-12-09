---
title: RPC and gRPC - Function Oriented APIs
meta_title: RPC and gRPC Explained - Protobuf, HTTP/2, Streaming | CS Primer
description: How RPC makes remote calls look like local functions, and how gRPC adds protobuf schemas, HTTP/2 transport, four streaming modes and generated clients, along with its limits (browsers, debugging, load balancing).
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Let's take *Uber,* where different microservices handle different tasks (rider profiles, pricing, tracking). These services need to talk to each other quickly and often. REST with JSON over HTTP would work, but text encoding and per-call overhead add up at that volume. What if one service could directly call a function in another just like local code ?

That’s the idea behind Remote Procedure Calls (RPCs) and gRPC is the modern, high-performance version of it.

![Diagram of a remote procedure call between client and server](https://upload.wikimedia.org/wikipedia/commons/a/a7/DiagramaRPC.png)
*A remote procedure call looks like a local function call. Image: PabloAparicioAdrianAntonioGonzalez, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:DiagramaRPC.png).*

---

## What is RPC ?

RPC (Remote Procedure Call) allows a program to execute a function on another machine, hiding the complexities of the network.

Example Usage-

Imagine the *TripService* just calling:

```python
pricing_service.CalculateFare(trip_id=987)
```

Under the hood a network call is made, but it feels local. That is also the danger: a remote call can be slow, fail, time out or run twice, which a local function call never does. Good RPC code sets timeouts (deadlines) and handles errors explicitly.

---

## How RPCs Work ?

At its core, RPC architecture consists of:

- **Client Stub**: Represents the remote function on the client side.
- **Server Stub**: Implements the function on the server side.
- **IDL (Interface Definition Language)**: Declares available functions and their parameters.
- **IDL Compiler**: Generates compatible client/server code in chosen languages.
- **Marshalling/Unmarshalling**: Converts request and response data to/from a transmittable format.

Despite being synchronous by nature, modern RPC systems can support asynchronous behavior and streaming.

---

## Enter gRPC - Fast, Modern RPC

**gRPC** is Google's open-source RPC framework, designed for the cloud-native world. It improves upon traditional RPC with:

- Protocol Buffers (protobuf) as the default schema/IDL and serialization format. Messages are compact binary, only field numbers go on the wire.
- HTTP/2 transport, which gives multiplexing and bi-directional streaming over one connection
- Support for **multiple languages** (Python, Go, Java, C++, etc.)
- Auto-generated, **strongly typed** code for client and server
- Built-in deadlines/timeouts, cancellation, and its own status codes (e.g., `NOT_FOUND`, `DEADLINE_EXCEEDED`, `UNAVAILABLE`), which are not HTTP status codes

A service is declared in a `.proto` file -

```protobuf
syntax = "proto3";

service Pricing {
  rpc CalculateFare (FareRequest) returns (FareReply);
}

message FareRequest { int64 trip_id = 1; }
message FareReply   { double amount = 1; string currency = 2; }
```

The numbers (`= 1`, `= 2`) identify fields on the wire. To keep old and new clients compatible, you may add new fields but never change the number or type of an existing one, and never reuse a number.

### Four kinds of calls

| Kind | Flow | Example |
| --- | --- | --- |
| Unary | 1 request, 1 response | `CalculateFare` |
| Server streaming | 1 request, stream of responses | Live driver location updates |
| Client streaming | Stream of requests, 1 response | Uploading a batch of GPS points |
| Bidirectional streaming | Both sides stream independently | Chat, live collaboration |

### Limitations

- Browsers can't call gRPC directly (they can't control HTTP/2 framing), so you need gRPC-Web or a proxy. This is why gRPC is mostly used between services and less for public APIs.
- Binary messages are not readable in a terminal, so you need tools like `grpcurl` or Postman for debugging.
- Long-lived HTTP/2 connections can pin all traffic to one backend, so load balancing needs to be request-aware (L7 / client-side), not just per connection.

---

## Summary

RPC allows services to call functions in remote systems as if they were local, abstracting away networking. gRPC takes it further, bringing in speed, structure, and tooling suited for microservice-heavy, distributed environments.
