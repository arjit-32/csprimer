---
title: API Versioning and Deprecation
meta_title: API Versioning and Deprecation | CS Primer
description: Evolve an API without breaking consumers using additive changes, a versioning strategy, and Deprecation and Sunset headers.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

Once someone depends on your API, every change is a risk. The goal of versioning is not to ship `v2` often, it is to change the API *without surprising consumers*. This article covers what counts as breaking, the main versioning strategies, and how to retire old behavior politely, using the coffee shop API as the example.

![Semantic versioning illustration](https://upload.wikimedia.org/wikipedia/commons/0/0b/Semver.svg)
*Semantic versioning communicates the impact of a change. Image: Rino ap Codkelden, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Semver.svg).*

---

## Breaking vs Non-Breaking Changes

| Change | Breaking? |
| --- | --- |
| Add a new endpoint (`GET /drinks/{id}/reviews`) | No |
| Add an optional request field or query parameter | No |
| Add a field to a response (`"caffeine_mg"`) | Usually no, if clients are tolerant |
| Add a new enum value (`"status": "refunded"`) | Often yes - clients with exhaustive switches break |
| Remove or rename a field, endpoint or enum value | Yes |
| Change a field type (`price: 4.5` to `"4.50"`) | Yes |
| Make an optional request field required | Yes |
| Tighten validation (shorter max length) | Yes |
| Change meaning or units (`size` ml to oz) | Yes |
| Change status codes or error format | Yes |
| Change default sort or page size | Often yes |

Rule of thumb: if a correct existing client could fail, it is breaking.

---

## Additive Evolution and Tolerant Readers

Most changes can be made additively, so a new version is rarely needed.

- **Tolerant reader** - clients ignore unknown fields and handle unknown enum values with a default branch. Document this expectation in your API guide.
- **Add, don't change** - introduce `price_cents` next to `price`, deprecate the old one, remove it later.
- Prefer strings for enums that may grow, and document that new values can appear.
- Never reuse a removed field name with a new meaning.

---

## Versioning Strategies

| Strategy | Example | Pros | Cons |
| --- | --- | --- | --- |
| **URI path** | `/v1/drinks` | Obvious, easy to route, cache and log | Version is part of the "resource identity"; whole-API bumps |
| **Header / media type** | `Accept: application/vnd.coffee.v2+json` | Clean URLs, per-representation versions | Hidden, harder to test in a browser, caching needs `Vary: Accept` |
| **Query parameter** | `/drinks?version=2` | Easy to try | Easy to forget, pollutes cache keys |
| **Date-based** | `Coffee-Version: 2026-12-01` | Fine-grained, tiny changes, pinned per account | Needs infrastructure to translate between versions |

Stripe popularizes the date-based model: an account is pinned to the version it first used, and may opt in per request with a `Stripe-Version` header. It works well but requires compatibility layers for every dated change. For most teams, **URI major versions plus additive changes inside a version** is the simplest choice. Whichever you pick, bump the major version only for genuinely breaking changes.

---

## Deprecation Process

1. **Announce** - changelog entry, email to registered developers, docs banner.
2. **Mark in responses** - machine-readable headers (below).
3. **Measure** - log usage per version and per client so you know who is still calling.
4. **Reach out** - contact the heaviest remaining users directly.
5. **Brownout** (optional) - briefly return errors on the old version to flush out forgotten callers.
6. **Sunset** - after the promised date, respond `410 Gone` with a pointer to the migration guide.

Give a realistic window (6 to 12 months for public APIs is common) and honor it.

---

## Deprecation and Sunset Headers

Two HTTP response headers make this machine-readable.

- `Deprecation` - **RFC 9745** (published March 2025, Standards Track). Value is a structured-field Date, written as `@` plus Unix seconds. It says the resource *is or will be* deprecated from that moment.
- `Sunset` - **RFC 8594** (2019, Informational). Value is an HTTP-date. It says when the resource is expected to stop responding.
- `Link` with `rel="deprecation"` (RFC 9745) and `rel="sunset"` (RFC 8594) can point to docs.

```http
HTTP/1.1 200 OK
Deprecation: @1767225600
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: <https://docs.coffee.example/migrate-v2>; rel="deprecation"; type="text/html"
Link: <https://docs.coffee.example/sunset-v1>; rel="sunset"
```

`@1767225600` is 2026-01-01 00:00:00 UTC. Keep Sunset later than or equal to the Deprecation date. Clients and gateways can alert on these headers automatically.

---

## Communication and Changelog

- Publish a dated, public changelog marking each entry **breaking**, **deprecation** or **additive**.
- Provide a migration guide with before/after request examples.
- Offer a sandbox with the new version before the old one is deprecated.
- Subscribe developers to a low-volume mailing list or RSS feed.

---

## Supporting Two Versions

- Share business logic; version only the **edges** (routes, serializers, validators), mapping `v1` and `v2` onto one core model.
- Keep the number of live versions small (ideally two).
- Test both against the same fixtures so `v1` does not silently regress.
- Do not backport features to old versions; that removes the incentive to migrate.

---

## Contract Tests

Consumer-driven contract testing (for example with Pact) lets each consumer publish the requests and responses it relies on. The provider runs those contracts in CI, so removing a field a known consumer uses fails the build before release. Combine with schema diffing of your OpenAPI file; see [API Documentation with OpenAPI](/articles/api-openapi-documentation).

Related: [API Design Guide](/articles/api-design-guide), [REST Resource Design](/articles/api-rest-resource-design).
