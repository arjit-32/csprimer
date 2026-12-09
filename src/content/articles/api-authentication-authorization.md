---
title: API Authentication and Authorization
meta_title: API Authentication and Authorization | CS Primer
description: Choose and apply API keys, bearer tokens, OAuth 2.0 and mTLS correctly, and return the right 401, 403 or 404 for each failure.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

Authentication answers "who is calling?" and authorization answers "what may they do?". The Auth series covers how sessions, JWTs and OAuth work internally. This article is the API-side view: which credential to pick for which caller, how to send it, and how to fail correctly. We use the coffee shop API (`/drinks`, `/orders`, `/customers`) as the running example.

![OAuth logo](https://upload.wikimedia.org/wikipedia/commons/d/d2/Oauth_logo.svg)
*OAuth is the standard for delegated authorization. Image: Chris Messina, CC BY-SA 3.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Oauth_logo.svg).*

---

## Choosing a Credential

| Caller | Typical credential | Why |
| --- | --- | --- |
| Anonymous reader of public data | None (or an API key for quota only) | `GET /drinks` is the public menu |
| Your own backend or partner server | API key, or OAuth client credentials, or mTLS | No human is present |
| Third-party app acting for a customer | OAuth 2.0 authorization code + PKCE | Customer consents, app never sees the password |
| Your own SPA or mobile app | OAuth 2.0 authorization code + PKCE, or a session cookie for a same-site SPA | Short-lived tokens, no embedded secrets |

- **API key** - a long random string that identifies a *project*, not a person. Simple, but usually long-lived and all-powerful. Good for identification, quotas and server-to-server use. Never ship one inside a mobile app or browser bundle - anyone can extract it.
- **Bearer token** - any token where *possession is proof*. Whoever holds it can use it, so protect it like a password.
- **OAuth 2.0 access token** - a bearer token issued by an authorization server, short-lived, carrying scopes and often a user identity. It may be a JWT or an opaque string; clients should treat it as opaque either way.

---

## The Authorization Header

Credentials go in the `Authorization` header (RFC 9110). Bearer tokens are defined by RFC 6750.

```http
GET /orders/ord_81 HTTP/1.1
Host: api.coffee.example
Authorization: Bearer eyJhbGciOiJFUzI1NiIs...
```

API keys have no single standard. Common conventions are `Authorization: Bearer <key>` or a custom header such as `X-API-Key`. Pick one and document it.

**What never goes in a URL**

- Tokens, API keys, passwords - URLs end up in access logs, browser history, proxies and `Referer` headers.
- `GET /orders?api_key=abc` is a leak waiting to happen. Use headers.
- Exceptions need care: signed, short-lived, single-purpose URLs (e.g. a pre-signed receipt download) are fine because the signature is scoped and expires.

---

## Scopes vs Roles

- **Roles** describe *who* someone is: `customer`, `barista`, `admin`. Good for internal permission models.
- **Scopes** describe *what a token may do*: `drinks:read`, `orders:write`. They limit a token, so a third-party app can be granted less than the user can do.
- Effective permission is the **intersection**: the user's rights AND the token's scopes AND an object-level check ("is this *their* order?").

```json
{
  "sub": "cust_42",
  "scope": "orders:read orders:write",
  "aud": "https://api.coffee.example",
  "exp": 1796083200
}
```

Always validate signature, `exp`, `iss` and `aud`. Scope checks never replace ownership checks; see [API Security Essentials](/articles/api-security-owasp).

---

## 401 vs 403 vs 404

| Situation | Status | Notes |
| --- | --- | --- |
| Missing, expired or invalid credential | **401 Unauthorized** | Include `WWW-Authenticate: Bearer` |
| Valid credential, not allowed | **403 Forbidden** | Caller is known, action denied |
| Resource exists but caller must not learn that | **404 Not Found** | Hides existence, e.g. another customer's order |

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer error="invalid_token", error_description="The access token expired"
Content-Type: application/problem+json

{ "type": "https://api.coffee.example/problems/invalid-token", "title": "Token expired", "status": 401 }
```

Despite its name, 401 means *unauthenticated*. For the error body format see [API Error Handling](/articles/api-error-handling).

---

## Lifetime and Rotation

- Access tokens: minutes (5 - 60 is typical). A leaked token then expires on its own.
- Refresh tokens: longer-lived, stored securely, and **rotated** on each use so a stolen one is detected on reuse. RFC 9700 (OAuth 2.0 Security Best Current Practice) recommends this for public clients.
- API keys: allow **multiple active keys per project** so clients can rotate without downtime. Show the key once, store only a hash server-side, support revocation, and prefix keys (`cs_live_...`) so secret scanners can find leaks.
- OAuth 2.1 consolidates these practices but, as far as we know, is still an IETF draft rather than a published standard. Follow RFC 9700 today.

---

## Service-to-Service

- **Client credentials grant** (OAuth 2.0) - the service authenticates to the authorization server with its own ID and secret, gets a short-lived token with narrow scopes, and calls the API with it.
- **mTLS** - both sides present certificates during the TLS handshake. Strong for internal meshes and regulated partners; OAuth can bind tokens to a certificate (RFC 8705).
- **Sender-constrained tokens** such as DPoP (RFC 9449) make a stolen bearer token useless without a private key.
- Give each service its own identity and least-privilege scopes, never a shared "god" key.

---

## CORS in One Minute

CORS (Cross-Origin Resource Sharing) is a **browser** rule that lets a server declare which other origins may *read* its responses from JavaScript.

```http
Access-Control-Allow-Origin: https://shop.coffee.example
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Allow-Methods: GET, POST
```

- It is **not authentication** and does not stop curl, scripts or servers from calling your API.
- It protects users' browsers from other sites reading their data, nothing more.
- Avoid `Access-Control-Allow-Origin: *` on credentialed APIs; browsers reject `*` with cookies anyway. Echo only origins from an allowlist.

---

## Rate Limiting per Credential

Limit by API key, token subject or client ID, not just by IP (many users share an IP, and attackers rotate them). Answer with `429 Too Many Requests` and `Retry-After`.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
```

Quota headers like `RateLimit` / `RateLimit-Policy` are an IETF draft (httpapi working group), not yet a standard, so many APIs still use `X-RateLimit-*` conventions. Document whichever you choose. Pair limits with scopes: a read-only key can get a higher limit than one that can place orders. See also [API Performance Patterns](/articles/api-performance-patterns).
