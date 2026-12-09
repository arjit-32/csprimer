---
title: What Happens During an API Call?
meta_title: What Happens During an API Call? | CS Primer
description: Follow one API request step by step, from the tap in the UI through DNS, TCP, TLS and HTTP to the server's response, and learn where each step can fail.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

So you understand what an API is, you understand how internet works !

But how do APIs work? What does your app actually *do* when it sends a request to an API like Google Maps or Zomato?

![Diagram of a client sending a request and receiving a response](https://upload.wikimedia.org/wikipedia/commons/8/83/Ajax_request_response.svg)
*A client sends a request and the server returns a response. Image: Adius, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ajax_request_response.svg).*

## Step 1: A User Triggers an Action

Imagine a user taps *“Track My Order”*.

This tells the app *“Go fetch the latest order status from the server”.*

---

## Step 2: The App Makes an HTTP Request

```bash
GET https://api.foodapp.com/v1/orders/123
```

---

## Step 3: Networking Stack Does Its Thing

Before the HTTP request can leave the device, a few things happen under the hood:

- **DNS (Domain Name System)** - Looks up *api.foodapp.com* and finds its IP, like `203.0.113.10`.
- **TCP (Transmission Control Protocol)** - Opens a connection to that IP on port 443 (handshake), then breaks the request into packets and ensures reliable, ordered delivery. *IP* routes those packets (like the address on a letter).
- **TLS** - Because the URL is `https://`, client and server also negotiate encryption and the server proves its identity with a certificate.

Only after this setup is the HTTP request itself sent. If a connection to this server is already open, DNS, TCP and TLS are skipped.

---

## Step 4: Server Receives and Processes the Request

The server gets the request, looks up data from a *database* or other useful things and assembles a response.

The server sends a response like:

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "orderId": "123",
  "status": "On the way"
}
```

---

## Step 5: The Client Gets a Response

The response returns over the same connection. If all goes well we get a `200 OK`. The app then parses the JSON and updates the UI.

---

## What Can Go Wrong?

Each step has its own failure mode, which is useful when debugging -

- DNS fails - the hostname can't be resolved, the request never leaves the device.
- TCP/TLS fails - connection refused, timeout, or an invalid/expired certificate.
- Server returns `4xx` - the request was wrong (bad input, not logged in, not found). Retrying the same request won't help.
- Server returns `5xx` - the server failed. Retrying later may help.
- No response at all - the call timed out. The client doesn't know whether the server processed the request, which is why retries need care (see [Idempotency and Retries](/articles/api-idempotency-and-retries)).
