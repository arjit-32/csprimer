---
title: API Security Essentials (OWASP API Top 10)
meta_title: API Security and the OWASP API Top 10 | CS Primer
description: Walk through the OWASP API Security Top 10 (2023) with a coffee shop example and a concrete fix for each risk.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

APIs expose business logic directly, so attackers skip the UI and talk to your endpoints. The OWASP API Security Top 10 is a community-maintained awareness list of the most common API risks. The 2023 edition is the latest we are aware of, and it is a guideline, not a formal standard. Each item below has a coffee shop example and the fix.

![Padlock icon](https://upload.wikimedia.org/wikipedia/commons/5/59/Padlock.svg)
*Securing an API starts with the basics. Image: AJ Ashton, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Padlock.svg).*

---

## The 2023 List

| # | Risk | One-line meaning |
| --- | --- | --- |
| API1 | Broken Object Level Authorization (BOLA) | Access other users' objects by changing an ID |
| API2 | Broken Authentication | Weak or flawed identity checks |
| API3 | Broken Object Property Level Authorization | Reading or writing properties you should not |
| API4 | Unrestricted Resource Consumption | No limits on requests, size or cost |
| API5 | Broken Function Level Authorization | Calling privileged operations as a normal user |
| API6 | Unrestricted Access to Sensitive Business Flows | Automating flows like buying or signing up at abuse scale |
| API7 | Server Side Request Forgery (SSRF) | API fetches an attacker-chosen URL |
| API8 | Security Misconfiguration | Insecure defaults, verbose errors, open CORS |
| API9 | Improper Inventory Management | Forgotten old versions and undocumented endpoints |
| API10 | Unsafe Consumption of APIs | Blindly trusting third-party API data |

---

## API1: BOLA

Example: `GET /orders/ord_81` returns the order to any logged-in user, so a customer iterates IDs and reads strangers' orders.

- **Fix** - check ownership on *every* object access: `order.customer_id == token.sub`. Enforce it in a shared data-access layer, not per handler.
- Random IDs (UUIDs) help but do not replace the check. Returning `404` instead of `403` avoids confirming existence.

## API2: Broken Authentication

Example: `POST /login` has no lockout, tokens never expire, or JWTs accept `alg: none`.

- **Fix** - use a vetted identity provider, rate-limit login and reset flows, expire tokens, validate signature, `iss`, `aud` and `exp`, pin accepted algorithms. See [API Authentication and Authorization](/articles/api-authentication-authorization).

## API3: Broken Object Property Level Authorization

Combines excessive data exposure and mass assignment.

Example: `GET /customers/42` returns `loyalty_internal_score`; `PATCH /customers/42` with `{"role": "admin"}` is accepted.

- **Fix** - return explicit response DTOs (allowlist fields), accept only an allowlisted set of writable fields, mark server-controlled fields read-only in the schema.

```json
{ "name": "Sam", "role": "admin", "loyalty_points": 99999 }
```

A client must not be able to set `role` or `loyalty_points`.

## API4: Unrestricted Resource Consumption

Example: `GET /drinks?limit=1000000`, a 2 GB image upload, or an expensive search hammered thousands of times, driving up your cloud bill.

- **Fix** - cap page size, body size and upload size, set timeouts, rate-limit per credential, and quota costly operations. Return `429` with `Retry-After`. See [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting).

## API5: Broken Function Level Authorization

Example: a customer token calls `DELETE /drinks/9` or `POST /admin/refunds` because only the UI hides the button.

- **Fix** - deny by default; every route declares required role or scope; keep admin routes separate and tested with non-admin tokens.

## API6: Unrestricted Access to Sensitive Business Flows

The API works as designed but can be abused at scale.

Example: a bot buys every limited "holiday blend" via `POST /orders`, or farms free-drink coupons with fake sign-ups.

- **Fix** - per-account and per-device limits, bot detection, step-up checks (CAPTCHA, verification) on sensitive flows, anomaly alerts. Idempotency keys help against duplicates, see [Idempotency and Retries](/articles/api-idempotency-and-retries).

## API7: Server Side Request Forgery

Example: `POST /drinks` accepts `{"image_url": "http://169.254.169.254/latest/meta-data/"}` and the server fetches it, leaking cloud credentials.

- **Fix** - allowlist domains, resolve DNS and block private, loopback and link-local ranges, disable redirects, use an egress proxy, and do not return raw fetched content.

## API8: Security Misconfiguration

Example: stack traces in 500 responses, debug endpoints enabled, `Access-Control-Allow-Origin: *` on credentialed APIs, default admin passwords.

- **Fix** - hardened, repeatable configuration, generic error messages ([API Error Handling](/articles/api-error-handling)), minimal CORS allowlist, only needed HTTP methods, review in CI.

## API9: Improper Inventory Management

Example: `/v1/orders` was patched but `/v1-beta/orders` still runs without rate limits, or a staging API exposes production data.

- **Fix** - keep an inventory of hosts, versions and data flows, generate it from your OpenAPI files, retire old versions on schedule ([API Versioning and Deprecation](/articles/api-versioning-and-deprecation)), keep non-prod data synthetic.

## API10: Unsafe Consumption of APIs

Example: your shop calls a payments or supplier API and trusts its response, redirects or webhook payloads without validation.

- **Fix** - treat third-party data as untrusted input: validate against schemas, use TLS, verify webhook signatures, set timeouts, limit redirect following, handle errors safely.

---

## Practical Checklist

- **TLS everywhere** - HTTPS only, redirect or reject plain HTTP, send `Strict-Transport-Security`.
- **Validate input against a schema** - types, lengths, enums, rejecting unknown fields ([API Documentation with OpenAPI](/articles/api-openapi-documentation)).
- **Mass-assignment protection** - allowlist writable fields.
- **Rate limits and quotas** - per credential, with sensible body and page size caps.
- **Least privilege** - narrow scopes, per-service credentials, database users with minimal rights.
- **No secrets in URLs or logs** - redact `Authorization`, tokens and personal data.
- **Security headers** - `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` for sensitive responses ([API HTTP Caching](/articles/api-http-caching)), a restrictive `Content-Security-Policy` if you serve any HTML.
- **Dependency hygiene** - pin and scan dependencies, update promptly, remove unused packages.
- **Log and alert** - record auth failures and 403/429 spikes, without logging secrets.
- **Test** - include authorization tests that use another user's token.

Background reading: [API Design Guide](/articles/api-design-guide) and [REST Architecture](/articles/api-rest-architecture).
