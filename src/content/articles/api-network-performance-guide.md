---
title: Understanding Network Performance - A Simple Guide
meta_title: Network Performance Guide for API Design | CS Primer
description: Latency, bandwidth, throughput, jitter and the bandwidth-delay product, with a worked example of where the time goes in a single HTTPS API call.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

When you click a link or make an API call, various factors affect how quickly you get a response. Let's break down the key terms with real-world examples.


| Term | Meaning | Example |
| --- | --- | --- |
| **Latency** | Time for a message to travel; usually measured as round-trip time (RTT = request + response travel) | A ping to the server takes 50ms round trip |
| **Bandwidth** | Maximum possible speed | Your ISP provides 100 Mbps internet connection |
| **Throughput** | Actual speed achieved | You download a file at 80 Mbps |
| **Jitter** | If latency varies across calls, that’s jitter | Lag in your video calls. |
| **Cache** | Temporarily stored data for faster access | Browser keeping a copy of a logo it already downloaded |
| **Proxy** | Network middleman | A company’s firewall. |

*Note - API technologies like RESTful, GraphQL at most basic level use socket interface for process identification, connection establishment and inter-process communication.*

![Diagram of DNS architecture](https://upload.wikimedia.org/wikipedia/commons/6/60/DNS_Architecture.svg)
*DNS lookups are one step in every request's latency budget. Image: Aaron Filbert, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:DNS_Architecture.svg).*

---

## Latency Breakdown

```sh
Latency = Transmission + Propagation + Queuing + Processing
```

- Transmission delay - Time to push bits onto the wire.
- Propagation delay - Travel time across the network.
- Queuing delay - Waiting at routers or switches.
- Processing delay - Time for servers to compute results.

---

## Bandwidth-Delay Product (BDP)

Bandwidth × RTT = how many bits the "pipe" can hold.

In simple terms it is **maximum amount of data that can be "in flight"** (sent but not yet acknowledged). To keep a fast, long path full, the sender's window (TCP window / buffers) must be at least the BDP, otherwise throughput is capped at window / RTT no matter how much bandwidth you have.

---

## Simple Example

Let's see what happens when you call `https://csprimer.in` from a 40 Mbps connection where the round trip time (RTT) to the server is 50 ms (25 ms each way):

- Bandwidth = 40 Mbps *(your connection speed)*
- Actual Throughput ≈ 32 Mbps *(due to network conditions)*
- RTT = 50 ms

Where the time goes on a brand new connection →

| Step | Cost | Why |
| --- | --- | --- |
| DNS lookup | ~10 ms | Resolver answers from its cache (an uncached lookup costs more) |
| TCP handshake | 50 ms | SYN → SYN-ACK is one full round trip |
| TLS 1.3 handshake | 50 ms | One more round trip before the request can be sent |
| Request + response travel | 50 ms | One round trip *(25 ms there, 25 ms back)* |
| Server processing | ~50 ms | Server prepares the response |
| **Total** | **~210 ms** | Before the first byte is usable by the app |

The same call on an already open (reused) connection costs only 50 + 50 = ~100 ms. This is why connection reuse (keep-alive, HTTP/2) and fewer round trips matter more than raw bandwidth for small API calls.

**BDP** = 40 Mbps × 0.05 s = 2 Mb = 250 KB → the network path can hold about 250 KB in flight.

Now the transfer: a small page of ~200 KB at 32 Mbps takes 200 KB × 8 / 32 Mbps = 1.6 Mb / 32 Mbps = **0.05 seconds** in the ideal case. A fresh TCP connection starts with a small congestion window (slow start), so a transfer this size needs several round trips and is usually slower than the ideal number. Rule of thumb: latency dominates small API responses, bandwidth dominates large downloads.