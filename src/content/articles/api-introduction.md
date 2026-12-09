---
title: Introduction to APIs
meta_title: Introduction to APIs - What They Are and Why They Matter | CS Primer
description: What an API is, what an endpoint is (URI vs URL vs URN), the main types of APIs, and the SLI/SLO/SLA terms you will meet when APIs are treated as products.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

![Diagram showing the structure of an API](https://upload.wikimedia.org/wikipedia/commons/a/a9/API_structure.png)
*The basic structure of an API. Image: Oliviameza3, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:API_structure.png).*

## What is an API ?

An API (Application Programming Interface) is a contract that lets one piece of software use the functionality of another without knowing how it is built. The contract says what you can ask for (operations), what you must send (inputs) and what you get back (outputs and errors).

The idea is old: an operating system's system calls and a language's standard library are APIs too. What changed in the 2000s is that APIs moved onto the network (web APIs over HTTP), so software running on different machines, owned by different companies, could talk to each other. This series is about those *web APIs*.

---

## What is an API Endpoint?

An API endpoint is simply a specific location on a server where your app sends a request and expects a response.

### URI vs URL vs URN

- URI ( Uniform Resource Identifier ) is  general term for anything that identifies a resource.
- URL ( Uniform Resource Locator ) is a type of URI that specifies location of resource on internet. It identifies *“where”.*
    
    Example - **https://www.csprimer.in/page.html**
    
- URN ( Uniform Resource Name ) is a type of URI that identifies a resource by name instead of location. It identifies *“what” .*
    
    Example - **urn:isbn:0451450523**
    
> In everyday API work almost everything you call is a URL, and people use "URI" and "URL" interchangeably. The URL/URN split is informal in modern specs (RFC 3986).

---

## Benefits of APIs

1. Hiding complexity - You don't need to know how Google Maps works internally, just ask what you want.
2. Improved modularity - Teams can build parts of a system independently, as long as they agree on the contract.
3. Efficient development - Use existing APIs instead of re-inventing the wheel. *Example - just use Stripe for payments*

---

## Types of APIs

1. **Public APIs** - Open to any external developer, usually after signing up for a key. They can be free or paid. *Example: Google Maps API lets apps show locations or directions.*
2. **Private APIs** - Used only within the organization. *Example: A bank's internal API for checking customer balances between systems.*
3. **Partner APIs** - Shared with specific business partners under an agreement. *Example: Amazon shares APIs with delivery partners to track packages.*
4. **Composite APIs** - Bundle several calls into one, so the client makes a single request instead of a chain of them. *Example: instead of separate calls to add an item to the cart, apply a coupon and fetch the total, the client makes one call that does all three.*

---

## Business-Side of APIs

Many APIs are products: customers pay for them and expect them to be reliable. So let's look at some business terms -

- *SLI* (Service Level Indicator) is a quantitative measure of the service being provided.
    
    👉 “How fast does the API respond?”
    
- *SLO* (Service Level Objective) is a target set for one or more SLIs.
    
    👉 “99.9% of requests succeed, and 95% of requests complete in under 200ms.”
    
- *SLA* (Service Level Agreement) is a contract between customer and provider, usually with consequences (like service credits) if the targets are missed.

*Quick math: 99.9% availability allows about 43 minutes of downtime in a 30-day month (30 × 24 × 60 × 0.001 = 43.2). 99.99% allows about 4.3 minutes.*

Latency targets are usually written as percentiles (p95, p99) rather than averages, because averages hide slow outliers.
