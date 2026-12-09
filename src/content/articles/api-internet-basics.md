---
title: Crash course on Internet Basics
meta_title: Internet Basics for API Developers | CS Primer
description: A quick recap of how the Internet and the Web differ, what HTTP, TCP, IP, DNS and TLS do, and why that matters when you design and debug APIs.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Whether you’re building APIs or just consuming them, understanding how the Internet works is like knowing the roads before you start driving. In this post we will go through a brief overview of Computer Networks. *(This is only a recap, the Computer Networks series covers each layer in depth.)*

![Map of the internet drawn as a network of nodes](https://upload.wikimedia.org/wikipedia/commons/d/d2/Internet_map_1024.jpg)
*A visualization of the internet as a network. Image: The Opte Project, CC BY 2.5, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Internet_map_1024.jpg).*

## What *Is* the Internet?

Internet is a giant network of networks. Billions of devices - laptops, phones, servers  all connected together, talking via shared rules.

---

## What About the Web?

The **World Wide Web (WWW)** is a service that *uses* the Internet. It’s the collection of websites, documents and multimedia content that your browser fetches *(chrome, firefox etc)* when you go to say, `https://csprimer.in`.

---

## What Are Web Protocols?

Web protocols are rules that help different parts of the Internet talk to each other. When you use a web browser, it shows you information from a server in form of a web page. This information travels between your browser and the server using a protocol called *HTTP*.

Other examples of protocols are - FTP and SMTP (file transfer and email), which, like HTTP, sit on top of lower-level transport protocols (TCP or UDP) and IP.

---

## HTTP - The Language of the Web

When you type a URL into your browser or call an API, you're using *HTTP (Hypertext Transfer Protocol)* - a request/response based protocol.

**Example:**

```sh
GET /hello HTTP/1.1
Host: csprimer.in
```

*GET* is the HTTP method (retrieve data), */hello* is the API *endpoint.* Headers carry metadata, for example *Authorization: Bearer <token> (credentials for the request, often a JWT)* and *Content-Type: application/json (which kind of data is being sent)*. We cover methods, headers and status codes in [HTTP - The Backbone of API Communication](/articles/api-http-backbone).

The server replies with something like:

```sh
HTTP/1.1 200 OK
Content-Type: text/html

<html><body>Hello world!</body></html>
```

---

## Where Does TCP/IP Fit In?

HTTP relies on lower-level protocols for correct communication between you and websites.

- **DNS (Domain Name System) -** Turns a name like `csprimer.in` into an IP address, like a phone book.
- **TCP (Transmission Control Protocol) -** Think of this like sending a set of numbered envelopes, it guarantees that all your data arrives and in the correct order. Before any data flows, client and server do a handshake, which costs one round trip.
- **TLS (Transport Layer Security) -** Encrypts the connection and proves the server's identity. This is the "S" in HTTPS, and it adds its own handshake (one extra round trip with TLS 1.3).
- **IP (Internet Protocol) -** This handles *where* the data goes *(its like the mailing address)*, but does not guarantee delivery.
- **UDP (User Datagram Protocol) -** A lighter alternative to TCP with no delivery guarantees. HTTP/3 runs over QUIC, which is built on UDP and adds its own reliability and encryption.

---

## Conclusion

Understanding this stack helps you write faster, more reliable APIs, and debug tricky issues like latency, dropped packets, DNS failures or TLS certificate errors. Next, in [What Happens During an API Call?](/articles/api-call-process) we follow a single request through these layers.

